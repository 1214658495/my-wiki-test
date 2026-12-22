#!/usr/bin/env python3
"""
SENSING Wiki Unified Feishu Base -> Aliyun OSS Sync Engine

Single source of truth: Feishu Base (`scripts/wiki-base.config.json`)
  - Table 1 (`产品资源总表`): generates `configs/models.csv` (UTF-8 BOM, RFC-4180)
  - Table 2 (`产品认证总表`): generates `configs/certifications.csv` (UTF-8 BOM, Excel-friendly) +
    incrementally downloads new/updated certificate PDF attachments and overlays the reference watermark.

Modes:
  --dry-run         Read-only preview + URL health check (default if --pack not passed)
  --pack            Generate OSS upload package in C:\\Users\\Lenovo\\work\\wiki_docs\\Certifications\\OSS_upload_base_<YYYYMMDD>
  --force-all-pdfs  Re-download & re-watermark all PDF attachments even if file_token unchanged
  --sync-repo       Also update `src/data/certifiedProducts.js` in the repo for static fallback/search sync
  --skip-url-check  Skip concurrent HTTP HEAD check on models.csv URLs
  --upload-oss      (Future full-auto) Upload generated files directly to Aliyun OSS using
                    ALIYUN_OSS_ACCESS_KEY_ID / ALIYUN_OSS_ACCESS_KEY_SECRET env vars (requires `oss2`)
"""

import argparse
import csv
import datetime
import io
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
CONFIG_PATH = os.path.join(REPO_ROOT, "scripts", "wiki-base.config.json")
DEFAULT_WORK_ROOT = r"C:\Users\Lenovo\work\wiki_docs\Certifications"
LARK_CLI = shutil.which("lark-cli") or shutil.which("lark-cli.cmd") or shutil.which("lark-cli.exe") or "lark-cli"

MODEL_URL_COLS = [
    ("规格书(中文)", "datasheetZhUrl", "datasheet/huojiaDatasheet/"),
    ("规格书(英文)", "datasheetEnUrl", "datasheet/huojiaDatasheet/"),
    ("3D数模链接", "model3dUrl", "3d-models/"),
    ("SerDes初始化脚本", "registerConfigUrl", "serdesConfigs/"),
    ("图像样张链接", "imageSamplesUrl", "samples/"),
    ("参考源码链接", "sourceCodeUrl", "sourceCode/"),
]

CSV_EXPORT_COLS = [
    "modelName",
    "description",
    "datasheetUrl",
    "datasheetZhUrl",
    "datasheetEnUrl",
    "model3dUrl",
    "registerConfigUrl",
    "imageSamplesUrl",
    "sourceCodeUrl",
]

CERT_MAP = [
    ("ce", "CE", "CE 覆盖子型号", "CE 证书PDF"),
    ("fcc", "FCC", "FCC 覆盖子型号", "FCC 证书PDF"),
    ("pse", "PSE", "PSE 覆盖子型号", "PSE 证书PDF"),
    ("rcm", "RCM", "澳洲RCM 覆盖子型号", "澳洲RCM 证书PDF"),
    ("kc", "KC", "KC 覆盖子型号", "KC 证书PDF"),
    ("rohs", "RoHS", "RoHS 覆盖子型号", "RoHS 证书PDF"),
]

CERTIFICATIONS_META = [
    {"key": "ce", "code": "CE", "label": {"en": "CE", "zh-Hans": "CE"}, "region": {"en": "EU", "zh-Hans": "欧盟"}, "fullName": {"en": "CE Compliance (European Union)", "zh-Hans": "CE 认证（欧盟市场准入）"}},
    {"key": "fcc", "code": "FCC", "label": {"en": "FCC", "zh-Hans": "FCC"}, "region": {"en": "US", "zh-Hans": "美国"}, "fullName": {"en": "FCC Compliance (United States)", "zh-Hans": "FCC 认证（美国市场准入）"}},
    {"key": "pse", "code": "PSE", "label": {"en": "PSE", "zh-Hans": "PSE"}, "region": {"en": "Japan", "zh-Hans": "日本"}, "fullName": {"en": "PSE Compliance (Japan)", "zh-Hans": "PSE 认证（日本市场准入）"}},
    {"key": "rcm", "code": "RCM", "label": {"en": "RCM (AU)", "zh-Hans": "澳洲认证"}, "region": {"en": "Australia", "zh-Hans": "澳大利亚"}, "fullName": {"en": "Australia Regulatory Compliance (RCM)", "zh-Hans": "澳洲合规认证（RCM）"}},
    {"key": "kc", "code": "KC", "label": {"en": "KC", "zh-Hans": "KC"}, "region": {"en": "Korea", "zh-Hans": "韩国"}, "fullName": {"en": "KC Certification (South Korea)", "zh-Hans": "KC 认证（韩国市场准入）"}},
    {"key": "rohs", "code": "RoHS", "label": {"en": "RoHS", "zh-Hans": "RoHS"}, "region": {"en": "Environmental", "zh-Hans": "环保指令"}, "fullName": {"en": "RoHS Directive Compliance", "zh-Hans": "RoHS 环保指令符合性报告"}},
]

CATEGORIES_META = [
    {"key": "all", "label": {"en": "All Products", "zh-Hans": "全部产品"}},
    {"key": "camera", "label": {"en": "Cameras", "zh-Hans": "摄像头"}},
    {"key": "hardware", "label": {"en": "Grabbers & Adapter Boards", "zh-Hans": "采集卡与转接板"}},
]


def run_lark(args, cwd=None, retries=4):
    for attempt in range(retries):
        proc = subprocess.run(
            [LARK_CLI] + args,
            cwd=cwd,
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
        )
        if proc.returncode == 0 and proc.stdout.strip():
            return json.loads(proc.stdout)
        err = (proc.stderr or proc.stdout or f"exit={proc.returncode}").strip()
        if any(k in err.lower() for k in ("1254291", "rate", "99991400", "timeout", "too many")) and attempt < retries - 1:
            time.sleep(1.5 * (attempt + 1))
            continue
        raise RuntimeError(f"lark-cli error ({proc.returncode}): {err}")


def fetch_all_records(base_token, table_id, identity="user"):
    records = []
    offset = 0
    tmp_dir = tempfile.mkdtemp(prefix="wiki_base_read_")
    try:
        while True:
            out_file = os.path.join(tmp_dir, f"page_{offset}.ndjson")
            res = run_lark(
                [
                    "base", "+record-list",
                    "--base-token", base_token,
                    "--table-id", table_id,
                    "--limit", "2000",
                    "--offset", str(offset),
                    "--format", "ndjson",
                    "--output", out_file,
                    "--as", identity,
                ],
                cwd=tmp_dir,
            )
            page_rows = []
            if os.path.exists(out_file):
                with open(out_file, encoding="utf-8") as f:
                    for line in f:
                        if line.strip():
                            page_rows.append(json.loads(line))
            records.extend(page_rows)
            data = res.get("data", res)
            has_more = bool(data.get("has_more"))
            if not has_more or not page_rows:
                break
            offset += len(page_rows)
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)
    return records


def cell_text(val):
    if val is None:
        return ""
    if isinstance(val, str):
        return val.strip()
    if isinstance(val, (int, float, bool)):
        return str(val).strip()
    if isinstance(val, list):
        parts = []
        for item in val:
            if isinstance(item, str):
                parts.append(item)
            elif isinstance(item, dict):
                parts.append(str(item.get("text") or item.get("name") or item.get("link") or ""))
        return "".join(parts).strip()
    if isinstance(val, dict):
        return str(val.get("text") or val.get("link") or val.get("name") or "").strip()
    return str(val).strip()


def normalize_oss_url(raw, oss_base, default_prefix):
    s = re.sub(r"[\r\n]+", "", cell_text(raw)).strip()
    if not s:
        return ""
    # Extract URL if pasted as Markdown link [label](url)
    md_m = re.match(r"^\[[^\]]*\]\((https?://[^)]+)\)$", s)
    if md_m:
        s = md_m.group(1).strip()
    if s.startswith("http://docs.sensing-world.com/"):
        s = oss_base + s[len("http://docs.sensing-world.com/"):]
    if not re.match(r"^https?://", s, re.I):
        s = s.lstrip("/")
        if "/" not in s and default_prefix:
            s = default_prefix + s
        encoded = "/".join(urllib.parse.quote(urllib.parse.unquote(seg), safe="-_.~") for seg in s.split("/"))
        return oss_base + encoded
    return s.replace(" ", "%20")


def parse_models_table(records, oss_base):
    def sort_key(r):
        v = r.get("排序")
        try:
            return (0, float(v)) if v is not None else (1, 0.0)
        except (TypeError, ValueError):
            return (1, 0.0)

    ordered = sorted(records, key=sort_key)
    out = []
    seen = set()
    warnings = []

    for r in ordered:
        model = cell_text(r.get("产品型号"))
        if not model:
            continue
        low = model.lower()
        if low in seen:
            warnings.append(f"[产品资源总表] 发现重复型号（已跳过重复行）：{model}")
            continue
        seen.add(low)

        desc = cell_text(r.get("产品简介"))
        is_disc = bool(r.get("已停产"))
        if is_disc and not re.search(r"discontinued", desc, re.I):
            desc = (desc.rstrip(".。") + ". Discontinued") if desc else "Discontinued"
        elif not is_disc and re.search(r"discontinued", desc, re.I):
            # Preserve explicit text if user typed Discontinued manually without checking checkbox
            pass

        row = {"modelName": model, "description": desc}
        for cn_col, csv_col, prefix in MODEL_URL_COLS:
            url = normalize_oss_url(r.get(cn_col), oss_base, prefix)
            if url and not url.startswith("https://"):
                warnings.append(f"[产品资源总表] {model} 的「{cn_col}」不是 HTTPS 链接：{url}")
            row[csv_col] = url
        # Backward-compatible fallback column for cached old frontends (new DownloadCenter prefers Zh/En columns)
        legacy_raw = normalize_oss_url(r.get("规格书链接"), oss_base, "datasheet/huojiaDatasheet/")
        row["datasheetUrl"] = row["datasheetEnUrl"] or row["datasheetZhUrl"] or legacy_raw
        out.append(row)

    return out, warnings


def slugify_id(model, used_ids):
    base = re.sub(r"[^a-z0-9]+", "-", model.lower()).strip("-") or "product"
    if base not in used_ids:
        used_ids.add(base)
        return base
    i = 2
    while f"{base}-{i}" in used_ids:
        i += 1
    slug = f"{base}-{i}"
    used_ids.add(slug)
    return slug


def safe_filename_prefix(model):
    s = re.sub(r"\s*/\s*", "_", model.strip())
    s = re.sub(r"[^A-Za-z0-9\-_]+", "_", s)
    s = re.sub(r"_+", "_", s).strip("_")
    return s or "Model"


def parse_list_cell(val):
    raw = cell_text(val)
    if not raw:
        return []
    # Split on newlines/commas/semicolons ONLY outside parentheses (...) / （...）
    parts = []
    buf = []
    depth = 0
    for ch in raw:
        if ch in "(（":
            depth += 1
            buf.append(ch)
        elif ch in ")）":
            depth = max(0, depth - 1)
            buf.append(ch)
        elif depth == 0 and ch in "\r\n,，、;；":
            token = "".join(buf).strip()
            if token:
                parts.append(token)
            buf = []
        else:
            buf.append(ch)
    tail = "".join(buf).strip()
    if tail:
        parts.append(tail)

    seen = set()
    out = []
    for p in parts:
        if p not in seen:
            seen.add(p)
            out.append(p)
    return out


def auto_en_type(zh):
    s = (zh or "").strip()
    if not s:
        return "Certified Product"
    reps = [
        ("图像采集卡", "Frame Grabber"),
        ("采集卡", "Frame Grabber"),
        ("转接板", "Adapter Board"),
        ("全局曝光", "Global Shutter "),
        ("双目机器人摄像头", "Stereo Robotics Camera"),
        ("单目机器人摄像头", "Monocular Robotics Camera"),
        ("机器人摄像头", "Robotics Camera"),
        ("摄像头", "Camera"),
        ("事件相机", "Event-Based Camera"),
    ]
    for a, b in reps:
        s = s.replace(a, b)
    return re.sub(r"\s+", " ", s).strip()


def parse_certs_table(records):
    def sort_key(r):
        v = r.get("排序")
        try:
            return (0, float(v)) if v is not None else (1, 0.0)
        except (TypeError, ValueError):
            return (1, 0.0)

    ordered = sorted(records, key=sort_key)
    products = []
    attachment_jobs = []
    used_ids = set()
    warnings = []
    latest_ts = 0

    for r in ordered:
        model = cell_text(r.get("产品主型号"))
        if not model:
            continue
        rec_id = r.get("record_id", "")

        # Track latest updated_at timestamp if available
        ua = r.get("最后更新时间")
        if isinstance(ua, (int, float)) and ua > latest_ts:
            latest_ts = ua

        adv_raw = cell_text(r.get("高级元数据(勿手改)"))
        adv = {}
        if adv_raw:
            try:
                adv = json.loads(adv_raw)
            except json.JSONDecodeError:
                warnings.append(f"[产品认证总表] {model} 的「高级元数据」JSON 无法解析，已自动忽略")

        pid = adv.get("id")
        if not pid or pid in used_ids:
            pid = slugify_id(model, used_ids)
        else:
            used_ids.add(pid)

        cat_val = r.get("产品分类")
        cat_text = cat_val[0] if isinstance(cat_val, list) and cat_val else cell_text(cat_val)
        category = "hardware" if "采集卡" in cat_text or "转接板" in cat_text or cat_text == "hardware" else "camera"

        type_zh = cell_text(r.get("产品类型(中文)"))
        type_en = cell_text(r.get("产品类型(英文)")) or auto_en_type(type_zh)
        aliases = parse_list_cell(r.get("别名与搜索词"))
        resource_model = cell_text(r.get("资源下载关联型号")) or None
        note_zh = cell_text(r.get("备注说明(中文)"))
        note_en = cell_text(r.get("备注说明(英文)"))

        cert_file_hints = adv.get("certFileNames") if isinstance(adv.get("certFileNames"), dict) else {}
        certs = {}
        cert_files = {}

        for cert_key, cert_code, sub_col, att_col in CERT_MAP:
            subs = parse_list_cell(r.get(sub_col))
            att_val = r.get(att_col)
            att_item = None
            if isinstance(att_val, list) and att_val:
                # Use the last uploaded attachment in the cell
                att_item = att_val[-1] if isinstance(att_val[-1], dict) else None

            if att_item and not subs:
                subs = [model]

            certs[cert_key] = subs if subs else None

            if att_item and att_item.get("file_token"):
                rel_path = cert_file_hints.get(cert_key)
                if not rel_path or not re.match(r"^[\w\-./%]+\.pdf$", rel_path, re.I):
                    rel_path = f"certifications/{safe_filename_prefix(model)}_{cert_code.upper()}.pdf"
                cert_files[cert_key] = rel_path
                attachment_jobs.append({
                    "cacheKey": f"{pid}:{cert_key}",
                    "productId": pid,
                    "model": model,
                    "certKey": cert_key,
                    "certCode": cert_code,
                    "recordId": rec_id,
                    "fileToken": att_item["file_token"],
                    "sourceName": att_item.get("name") or os.path.basename(rel_path),
                    "ossRelPath": rel_path,
                })

        item = {
            "id": pid,
            "model": model,
        }
        if aliases:
            item["aliases"] = aliases
        item["category"] = category
        item["productType"] = {"en": type_en, "zh-Hans": type_zh or type_en}
        item["discontinued"] = bool(r.get("已停产"))

        for adv_k in ("docPath", "pdfFile", "pdfLabel"):
            if adv.get(adv_k) is not None:
                item[adv_k] = adv[adv_k]

        item["resourceModel"] = resource_model

        for adv_k in ("extraResourceModel", "replacementModel", "replacement", "relatedDocs"):
            if adv.get(adv_k) is not None:
                item[adv_k] = adv[adv_k]

        if note_zh or note_en:
            item["note"] = {"en": note_en or note_zh, "zh-Hans": note_zh or note_en}
        if cert_files:
            item["certFiles"] = cert_files
        item["certs"] = certs

        products.append(item)

    if latest_ts > 0:
        ts_sec = latest_ts / 1000.0 if latest_ts > 1e11 else latest_ts
        last_updated = datetime.datetime.fromtimestamp(ts_sec).strftime("%Y-%m-%d")
    else:
        last_updated = datetime.date.today().strftime("%Y-%m-%d")

    return products, attachment_jobs, last_updated, warnings


def watermark_pdf(src_pdf, dst_pdf, text="FOR REFERENCE ONLY  ·  SENSING TECH"):
    import fitz

    os.makedirs(os.path.dirname(os.path.abspath(dst_pdf)), exist_ok=True)
    doc = fitz.open(src_pdf)
    pages = len(doc)
    for page in doc:
        rect = page.rect
        w, h = rect.width, rect.height
        font_size = max(16, min(28, int(min(w, h) * 0.036)))
        step_x = max(240, w * 0.56)
        step_y = max(180, h * 0.30)
        y = h * 0.16
        row_idx = 0
        while y < h * 0.96:
            x = (w * 0.08) if (row_idx % 2 == 0) else (w * 0.24)
            while x < w * 0.95:
                pivot = fitz.Point(x, y)
                page.insert_text(
                    pivot,
                    text,
                    fontsize=font_size,
                    fontname="helv",
                    color=(0.45, 0.50, 0.52),
                    fill_opacity=0.16,
                    morph=(pivot, fitz.Matrix(-32)),
                    overlay=True,
                )
                x += step_x
            y += step_y
            row_idx += 1
    doc.save(dst_pdf, garbage=3, deflate=True)
    doc.close()
    return pages


def head_check_urls(urls, max_workers=12):
    unique = sorted(set(u for u in urls if u))
    results = {}

    def probe(u):
        req = urllib.request.Request(u, method="HEAD", headers={"User-Agent": "SENSING-Wiki-Sync/1.0"})
        try:
            with urllib.request.urlopen(req, timeout=10) as resp:
                return u, resp.status
        except urllib.error.HTTPError as e:
            return u, e.code
        except Exception as e:
            return u, f"ERR:{e}"

    with ThreadPoolExecutor(max_workers=max_workers) as pool:
        futs = [pool.submit(probe, u) for u in unique]
        for fut in as_completed(futs):
            u, st = fut.result()
            results[u] = st
    return results


def serialize_models_csv(rows):
    buf = io.StringIO()
    writer = csv.writer(buf, lineterminator="\r\n")
    writer.writerow(CSV_EXPORT_COLS)
    for r in rows:
        writer.writerow([r.get(c, "") for c in CSV_EXPORT_COLS])
    return "\ufeff" + buf.getvalue()


CERT_CSV_EXPORT_COLS = [
    "id",
    "model",
    "category",
    "discontinued",
    "productTypeZh",
    "productTypeEn",
    "aliases",
    "resourceModel",
    "ceModels",
    "ceFile",
    "fccModels",
    "fccFile",
    "pseModels",
    "pseFile",
    "rcmModels",
    "rcmFile",
    "kcModels",
    "kcFile",
    "rohsModels",
    "rohsFile",
    "noteZh",
    "noteEn",
    "docPath",
    "extraResourceModel",
    "replacementModel",
    "relatedDocs",
    "lastUpdated",
]


def serialize_certifications_csv(products, last_updated):
    buf = io.StringIO()
    writer = csv.writer(buf, lineterminator="\r\n")
    writer.writerow(CERT_CSV_EXPORT_COLS)
    for p in products:
        certs = p.get("certs") or {}
        cfiles = p.get("certFiles") or {}
        rel_docs = "; ".join(
            f"{d.get('label', '')}|{d.get('path', '')}"
            for d in (p.get("relatedDocs") or [])
            if d.get("label") and d.get("path")
        )
        row = {
            "id": p.get("id", ""),
            "model": p.get("model", ""),
            "category": p.get("category", "camera"),
            "discontinued": "true" if p.get("discontinued") else "false",
            "productTypeZh": (p.get("productType") or {}).get("zh-Hans", ""),
            "productTypeEn": (p.get("productType") or {}).get("en", ""),
            "aliases": ", ".join(p.get("aliases") or []),
            "resourceModel": p.get("resourceModel") or "",
            "noteZh": (p.get("note") or {}).get("zh-Hans", ""),
            "noteEn": (p.get("note") or {}).get("en", ""),
            "docPath": p.get("docPath") or "",
            "extraResourceModel": p.get("extraResourceModel") or "",
            "replacementModel": p.get("replacementModel") or "",
            "relatedDocs": rel_docs,
            "lastUpdated": last_updated,
        }
        for key in ("ce", "fcc", "pse", "rcm", "kc", "rohs"):
            subs = certs.get(key)
            row[f"{key}Models"] = "\n".join(subs) if isinstance(subs, list) and subs else ""
            row[f"{key}File"] = cfiles.get(key) or ""
        writer.writerow([row.get(c, "") for c in CERT_CSV_EXPORT_COLS])
    return "\ufeff" + buf.getvalue()


def write_certified_products_js(dst_path, last_updated, products):
    lines = [
        "/**",
        " * SENSING Certified Products Registry",
        " * Synced from Feishu Base (`scripts/sync-wiki-base.py --sync-repo`).",
        f" * Last updated: {last_updated}",
        " */",
        "",
        f"export const CERTIFICATION_LAST_UPDATED = {json.dumps(last_updated, ensure_ascii=False)};",
        "",
        f"export const CERTIFICATIONS = {json.dumps(CERTIFICATIONS_META, ensure_ascii=False, indent=2)};",
        "",
        f"export const PRODUCT_CATEGORIES = {json.dumps(CATEGORIES_META, ensure_ascii=False, indent=2)};",
        "",
        f"export const CERTIFIED_PRODUCTS = {json.dumps(products, ensure_ascii=False, indent=2)};",
        "",
    ]
    with open(dst_path, "w", encoding="utf-8", newline="\n") as f:
        f.write("\n".join(lines))


def upload_to_oss(cfg, out_dir, new_pdf_rel_paths):
    ak = os.environ.get("ALIYUN_OSS_ACCESS_KEY_ID")
    sk = os.environ.get("ALIYUN_OSS_ACCESS_KEY_SECRET")
    if not ak or not sk:
        raise RuntimeError("Missing ALIYUN_OSS_ACCESS_KEY_ID / ALIYUN_OSS_ACCESS_KEY_SECRET env vars")
    try:
        import oss2
    except ImportError as exc:
        raise RuntimeError("Python package `oss2` not installed. Run: pip install oss2") from exc

    endpoint = f"https://{cfg['ossRegion']}.aliyuncs.com"
    auth = oss2.Auth(ak, sk)
    bucket = oss2.Bucket(auth, endpoint, cfg["ossBucket"])

    targets = [
        ("configs/models.csv", "text/csv; charset=utf-8"),
        ("configs/certifications.csv", "text/csv; charset=utf-8"),
    ] + [(rel, "application/pdf") for rel in new_pdf_rel_paths]

    for rel, content_type in targets:
        local_path = os.path.join(out_dir, rel.replace("/", os.sep))
        if not os.path.exists(local_path):
            continue
        bucket.put_object_from_file(rel, local_path, headers={"Content-Type": content_type})
        print(f"  [OSS Uploaded] {rel}")


def main():
    parser = argparse.ArgumentParser(description="SENSING Feishu Base -> Wiki OSS Unified Sync")
    parser.add_argument("--config", default=CONFIG_PATH, help="Path to wiki-base.config.json")
    parser.add_argument("--work-root", default=DEFAULT_WORK_ROOT, help="Output folder root outside Git repo")
    parser.add_argument("--as", dest="identity", default="user", choices=["user", "bot"], help="lark-cli identity")
    parser.add_argument("--dry-run", action="store_true", help="Read-only preview & audit (default)")
    parser.add_argument("--pack", action="store_true", help="Generate OSS upload bundle outside Git repo")
    parser.add_argument("--force-all-pdfs", action="store_true", help="Re-download & re-watermark all PDF attachments")
    parser.add_argument("--sync-repo", action="store_true", help="Also write updated src/data/certifiedProducts.js")
    parser.add_argument("--skip-url-check", action="store_true", help="Skip HTTP HEAD checks on models.csv URLs")
    parser.add_argument("--upload-oss", action="store_true", help="Upload packed files directly to Aliyun OSS (requires RAM AK/SK)")
    args = parser.parse_args()

    cfg = json.load(open(args.config, encoding="utf-8"))
    base_token = cfg["baseToken"]
    models_tbl = cfg["modelsTableId"]
    certs_tbl = cfg["certsTableId"]
    oss_base = cfg["ossBaseUrl"]

    dry_run = args.dry_run or (not args.pack and not args.sync_repo and not args.upload_oss)
    cache_path = os.path.join(args.work_root, "feishu_base_sync_cache.json")
    cache = {"uploadedAttachments": {}}
    if os.path.exists(cache_path):
        try:
            cache = json.load(open(cache_path, encoding="utf-8"))
        except Exception:
            cache = {"uploadedAttachments": {}}
    cached_atts = cache.setdefault("uploadedAttachments", {})

    print(f"[1/4] 正在读取飞书多维表格：{cfg.get('baseName', base_token)}")
    raw_models = fetch_all_records(base_token, models_tbl, identity=args.identity)
    raw_certs = fetch_all_records(base_token, certs_tbl, identity=args.identity)

    models_rows, model_warns = parse_models_table(raw_models, oss_base)
    cert_products, att_jobs, last_updated, cert_warns = parse_certs_table(raw_certs)

    all_warns = model_warns + cert_warns
    print(f"      产品资源总表：{len(models_rows)} 个型号 | 产品认证总表：{len(cert_products)} 个系列，{len(att_jobs)} 份证书附件")

    # Determine which PDF attachments need incremental download & watermarking
    to_download = []
    for job in att_jobs:
        prev = cached_atts.get(job["cacheKey"])
        if args.force_all_pdfs or not prev or prev.get("file_token") != job["fileToken"] or prev.get("ossRelPath") != job["ossRelPath"]:
            to_download.append(job)

    print(f"[2/4] 证书 PDF 增量检测：需新下载并加水印 {len(to_download)} 份（已缓存跳过 {len(att_jobs) - len(to_download)} 份）")
    for j in to_download:
        print(f"      + 待处理：{j['model']} [{j['certCode']}] -> {j['ossRelPath']}")

    # URL health check on models.csv
    broken_model_urls = []
    if not args.skip_url_check:
        all_urls = [r[c[1]] for r in models_rows for c in MODEL_URL_COLS if r.get(c[1])]
        print(f"[3/4] 正在巡检产品资源链接（共 {len(set(all_urls))} 个去重 URL）...")
        statuses = head_check_urls(all_urls)
        for r in models_rows:
            for cn_col, csv_col, _ in MODEL_URL_COLS:
                u = r.get(csv_col)
                if u and statuses.get(u) != 200:
                    broken_model_urls.append((r["modelName"], cn_col, statuses.get(u), u))
        print(f"      链接巡检结果：{len(all_urls) - len(broken_model_urls)}/{len(all_urls)} HTTP 200，异常 {len(broken_model_urls)} 条")
        for m, col, st, u in broken_model_urls[:20]:
            print(f"      ! [{st}] {m} ({col}): {u}")
    else:
        print("[3/4] 已跳过线上 URL 巡检（--skip-url-check）")

    if all_warns:
        print("      数据提醒：")
        for w in all_warns:
            print(f"      * {w}")

    if dry_run:
        print("\n[完成] 当前为只读预览（--dry-run），未写入任何文件。加 --pack 即可生成 OSS 上传包。")
        return

    # Pack outputs
    today_tag = datetime.date.today().strftime("%Y%m%d")
    out_dir = os.path.join(args.work_root, f"OSS_upload_base_{today_tag}")
    raw_dir = os.path.join(args.work_root, "raw_originals")
    os.makedirs(os.path.join(out_dir, "configs"), exist_ok=True)
    os.makedirs(raw_dir, exist_ok=True)

    # Download & watermark incremental PDFs
    processed_pdfs = []
    if to_download:
        print(f"[4/4] 正在增量下载并加参考水印（{len(to_download)} 份）...")
        dl_tmp = tempfile.mkdtemp(prefix="wiki_base_dl_")
        try:
            for job in to_download:
                local_tmp_pdf = os.path.join(dl_tmp, f"{job['productId']}_{job['certKey']}.pdf")
                run_lark(
                    [
                        "base", "+record-download-attachment",
                        "--base-token", base_token,
                        "--table-id", certs_tbl,
                        "--record-id", job["recordId"],
                        "--file-token", job["fileToken"],
                        "--output", local_tmp_pdf,
                        "--overwrite",
                        "--as", args.identity,
                    ],
                    cwd=dl_tmp,
                )
                fname = os.path.basename(job["ossRelPath"])
                raw_backup = os.path.join(raw_dir, fname)
                shutil.copy2(local_tmp_pdf, raw_backup)

                wm_dst = os.path.join(out_dir, job["ossRelPath"].replace("/", os.sep))
                pages = watermark_pdf(local_tmp_pdf, wm_dst)
                processed_pdfs.append(job["ossRelPath"])
                cached_atts[job["cacheKey"]] = {
                    "record_id": job["recordId"],
                    "file_token": job["fileToken"],
                    "ossRelPath": job["ossRelPath"],
                    "sourceName": job["sourceName"],
                }
                print(f"      ✓ 已加水印（{pages} 页）-> {job['ossRelPath']}")
        finally:
            shutil.rmtree(dl_tmp, ignore_errors=True)
    else:
        print("[4/4] 无新增或变更证书 PDF，直接导出最新配置文件...")

    # Write models.csv & certifications.csv (both Excel-friendly UTF-8 BOM CSV)
    models_csv_path = os.path.join(out_dir, "configs", "models.csv")
    with open(models_csv_path, "w", encoding="utf-8", newline="") as f:
        f.write(serialize_models_csv(models_rows))

    certs_csv_path = os.path.join(out_dir, "configs", "certifications.csv")
    with open(certs_csv_path, "w", encoding="utf-8", newline="") as f:
        f.write(serialize_certifications_csv(cert_products, last_updated))

    # Save updated cache
    cache["lastSyncedAt"] = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    with open(cache_path, "w", encoding="utf-8") as f:
        json.dump(cache, f, ensure_ascii=False, indent=2)

    # Write clear Chinese upload instructions
    guide_lines = [
        "====================================================================",
        "SENSING Wiki 飞书多维表格同步产物 — 阿里云 OSS 上传说明",
        "====================================================================",
        f"同步时间：{cache['lastSyncedAt']}",
        f"数据源：{cfg.get('baseUrl', base_token)}",
        f"产品资源型号数：{len(models_rows)} 个（链接异常：{len(broken_model_urls)} 条）",
        f"产品认证系列数：{len(cert_products)} 个（更新日期：{last_updated}）",
        f"本次新增/更新水印证书：{len(processed_pdfs)} 份",
        "",
        "【上传至阿里云 OSS Bucket：sgword-service】",
        "1. 将 configs/ 下的以下两份 CSV 覆盖上传到 OSS 的 configs/ 目录：",
        "   - configs/models.csv",
        "   - configs/certifications.csv",
    ]
    if processed_pdfs:
        guide_lines.append("2. 将 certifications/ 下的新增水印 PDF 上传到 OSS 的 certifications/ 目录：")
        for rel in processed_pdfs:
            guide_lines.append(f"   - {rel}")
    else:
        guide_lines.append("2. 本次无新增/变更证书 PDF，无需重复上传 certifications/ 目录。")
    if broken_model_urls:
        guide_lines.append("")
        guide_lines.append("【注意：发现以下待排查的资源链接（建议在飞书总表中修正）】")
        for m, col, st, u in broken_model_urls:
            guide_lines.append(f"   - [{st}] {m} ({col}): {u}")
    guide_lines.append("")
    with open(os.path.join(out_dir, "上传操作说明.txt"), "w", encoding="utf-8") as f:
        f.write("\r\n".join(guide_lines))

    if args.sync_repo:
        js_dst = os.path.join(REPO_ROOT, "src", "data", "certifiedProducts.js")
        write_certified_products_js(js_dst, last_updated, cert_products)
        print(f"      ✓ 已同步更新仓库静态数据：{js_dst}")

    if args.upload_oss:
        print("      正在上传至阿里云 OSS...")
        upload_to_oss(cfg, out_dir, processed_pdfs)

    print(f"\n[全部完成] OSS 上传包已生成：{out_dir}")


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""
SENSING Product Certifications Maintenance & Sync Tool

Reads the Feishu compliance overview workbook (.xlsx Drive file or online Feishu Sheet),
compares it against `src/data/certifiedProducts.js`, and optionally downloads new/missing
certificate PDFs (`*_Cer.pdf`), strips internal reports/drawings/proxy certs, applies the
standard diagonal reference watermark, and builds an OSS upload package.

Safety:
  - Default mode is READ-ONLY (`--dry-run`): inspects Feishu and prints a clean diff report.
  - Never modifies Feishu files, never commits to Git, and never writes PDFs inside the repo.
  - Watermarked upload bundles are written outside the repo (default:
    `C:\\Users\\Lenovo\\work\\wiki_docs\\Certifications\\OSS_upload_<YYYYMMDD>`).

Examples:
  # 1. Dry-run diff against the current Feishu Excel source (safe, read-only)
  python scripts/sync-certifications.py --dry-run

  # 2. Download missing/new certificates, add reference watermarks, and export OSS JSON
  python scripts/sync-certifications.py --pack

  # 3. Use a future online Feishu spreadsheet URL instead of the Drive .xlsx file
  python scripts/sync-certifications.py --url "https://autosensee.feishu.cn/sheets/<TOKEN>" --sheet-name "按型号检索" --dry-run

  # 4. Watermark a single manually obtained certificate PDF for OSS upload
  python scripts/sync-certifications.py --watermark-file "C:\\path\\to\\Model_CE.pdf" --output "C:\\path\\to\\out\\Model_CE.pdf"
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
from concurrent.futures import ThreadPoolExecutor, as_completed

DEFAULT_FEISHU_URL = "https://autosensee.feishu.cn/file/Qexbb74m1oIQtSxS9tJcQQbwnie"
DEFAULT_WORK_ROOT = r"C:\Users\Lenovo\work\wiki_docs\Certifications"
REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
LARK_CLI = shutil.which("lark-cli") or shutil.which("lark-cli.cmd") or shutil.which("lark-cli.exe") or "lark-cli"

CERT_COLUMNS = [
    ("CE认证", "ce", "CE"),
    ("FCC认证", "fcc", "FCC"),
    ("PSE认证", "pse", "PSE"),
    ("澳洲认证", "rcm", "RCM"),
    ("KC认证", "kc", "KC"),
    ("ROHS", "rohs", "RoHS"),
]


def run_lark(args, cwd=None):
    for attempt in range(3):
        proc = subprocess.run(
            [LARK_CLI] + args,
            cwd=cwd,
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
        )
        stdout = (proc.stdout or "").strip()
        stderr = (proc.stderr or "").strip()
        if proc.returncode == 0 and stdout:
            try:
                return True, json.loads(stdout), stderr
            except json.JSONDecodeError:
                return True, stdout, stderr
        err = stderr or stdout or f"exit={proc.returncode}"
        if any(k in err.lower() for k in ("rate", "99991400", "timeout")):
            time.sleep(1.5 * (attempt + 1))
            continue
        return False, err, stderr
    return False, "RATE_LIMIT_RETRY_EXHAUSTED", ""


def load_current_registry():
    """Load current `src/data/certifiedProducts.js` via Node for exact parity."""
    node_script = (
        "import(process.argv[1]).then(m => console.log(JSON.stringify({"
        "lastUpdated: m.CERTIFICATION_LAST_UPDATED, products: m.CERTIFIED_PRODUCTS"
        "})));"
    )
    js_url = "file:///" + os.path.join(REPO_ROOT, "src", "data", "certifiedProducts.js").replace("\\", "/")
    proc = subprocess.run(
        ["node", "-e", node_script, js_url],
        capture_output=True,
        text=True,
        encoding="utf-8",
        check=True,
    )
    return json.loads(proc.stdout)


def normalize_model_key(name):
    s = (name or "").strip()
    s = re.sub(r"（.*?）|\(.*?\)", "", s).strip()
    aliases = {
        "SG2-IMX390C-5200-G2A-xxx": "SG2-IMX390C-5200-G2A-Hxxx",
        "RedFox-D3xx": "RedFox-D3Gx",
        "SHW3G": "SHW3G / SHF3G",
    }
    return aliases.get(s, s)


def parse_links_cell(text):
    links = []
    for line in str(text or "").splitlines():
        m = re.match(r"^([^：:]+)[：:]\s*(https://\S+)", line.strip())
        if not m:
            continue
        cert_label, url = m.group(1).strip(), m.group(2).strip()
        tm = re.search(r"/(folder|file)/([A-Za-z0-9]+)", url)
        if tm:
            links.append({
                "cert_label": cert_label,
                "kind": tm.group(1),
                "token": tm.group(2),
                "url": url,
            })
    return links


def parse_submodels_cell(text):
    """Parse per-cert sub-model lines like `CE认证：A、B、C` into dict."""
    result = {}
    for line in str(text or "").splitlines():
        m = re.match(r"^([^：:]+)[：:]\s*(.+)$", line.strip())
        if not m:
            continue
        cert_label = m.group(1).strip()
        raw_items = re.split(r"[、,，\n]+", m.group(2).strip())
        items = [x.strip() for x in raw_items if x.strip()]
        result[cert_label] = items
    return result


def read_rows_from_xlsx(xlsx_path, sheet_name="按型号检索"):
    import openpyxl

    wb = openpyxl.load_workbook(xlsx_path, data_only=True)
    target = sheet_name if sheet_name in wb.sheetnames else wb.sheetnames[-1]
    ws = wb[target]
    headers = [str(ws.cell(1, c).value or "").strip() for c in range(1, ws.max_column + 1)]
    rows = []
    for r in range(2, ws.max_row + 1):
        row = {headers[c - 1]: ws.cell(r, c).value for c in range(1, ws.max_column + 1)}
        if not any(row.values()):
            continue
        rows.append(row)
    return target, rows


def read_rows_from_feishu_sheet(url, sheet_name=None):
    ok, info, _ = run_lark(["sheets", "+workbook-info", "--url", url, "--as", "user"])
    if not ok:
        raise RuntimeError(f"Failed to read workbook info: {info}")
    sheets = info.get("data", {}).get("sheets", [])
    visible = [s for s in sheets if s.get("resource_type") == "sheet" and not s.get("is_hidden")]
    chosen = None
    if sheet_name:
        for s in visible:
            if s.get("sheet_name") == sheet_name or s.get("title") == sheet_name:
                chosen = s
                break
    if not chosen and len(visible) == 1:
        chosen = visible[0]
    if not chosen:
        names = [s.get("sheet_name") or s.get("title") for s in visible]
        raise RuntimeError(f"Multiple sheets found ({names}); pass --sheet-name explicitly.")

    sid = chosen["sheet_id"]
    ok, csv_res, _ = run_lark(["sheets", "+csv-get", "--url", url, "--sheet-id", sid, "--as", "user"])
    if not ok:
        raise RuntimeError(f"Failed to read sheet CSV: {csv_res}")
    annotated = csv_res.get("data", {}).get("annotated_csv", "")
    clean_lines = [re.sub(r"^\[row=\d+\]\s*", "", ln) for ln in annotated.splitlines()]
    reader = list(csv.reader(io.StringIO("\n".join(clean_lines))))
    # Find header row containing 主型号
    header_idx = 0
    for idx, r in enumerate(reader[:5]):
        if any("主型号" in cell for cell in r):
            header_idx = idx
            break
    headers = [c.strip() for c in reader[header_idx]]
    rows = []
    for r in reader[header_idx + 1:]:
        if not any(cell.strip() for cell in r):
            continue
        if any(k in (r[0] or "") for k in ("各认证项目", "图例说明", "✓", "未进行", "—")):
            break
        row = {headers[i]: (r[i] if i < len(r) else "") for i in range(len(headers)) if headers[i]}
        rows.append(row)
    return chosen.get("sheet_name") or chosen.get("title"), rows


def list_folder_cert_files(folder_token):
    queue = [folder_token]
    visited = set()
    files = []
    errors = []
    while queue:
        ftok = queue.pop(0)
        page_token = ""
        while True:
            params = {"folder_token": ftok, "page_size": 200}
            if page_token:
                params["page_token"] = page_token
            ok, data, _ = run_lark([
                "drive", "files", "list",
                "--params", json.dumps(params, ensure_ascii=False),
                "--as", "user", "--format", "json",
            ])
            if not ok:
                errors.append(str(data))
                break
            payload = data.get("data", data) if isinstance(data, dict) else {}
            for item in payload.get("files") or []:
                itok = item.get("token", "")
                if itok in visited:
                    continue
                visited.add(itok)
                if item.get("type") == "folder":
                    queue.append(itok)
                else:
                    files.append(item)
            if not payload.get("has_more"):
                break
            page_token = payload.get("next_page_token") or ""
            if not page_token:
                break
    return files, errors


def pick_public_certificate(files):
    for f in files:
        name = (f.get("name") or "").lower()
        if not name.endswith(".pdf"):
            continue
        if any(bad in name for bad in ("report", "报告", "photo", "layout", "appearance", "符合性申明", "declaration")):
            continue
        if "cer" in name:
            return f
    return None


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
                    fill_opacity=0.14,
                    morph=(pivot, fitz.Matrix(-32)),
                    overlay=True,
                )
                x += step_x
            y += step_y
            row_idx += 1
    doc.save(dst_pdf, garbage=3, deflate=True)
    doc.close()
    return pages


def clean_filename_prefix(model_name):
    return re.sub(r"[^A-Za-z0-9\-_]+", "_", model_name.strip()).strip("_")


def main():
    parser = argparse.ArgumentParser(description="SENSING Feishu Certifications Sync & Watermark Tool")
    parser.add_argument("--url", default=DEFAULT_FEISHU_URL, help="Feishu Drive .xlsx or Sheet URL")
    parser.add_argument("--local-xlsx", help="Optional local .xlsx path instead of downloading from Feishu")
    parser.add_argument("--sheet-name", default="按型号检索", help="Sheet name inside workbook")
    parser.add_argument("--work-root", default=DEFAULT_WORK_ROOT, help="External output root outside git repo")
    parser.add_argument("--dry-run", action="store_true", help="Read-only diff against src/data/certifiedProducts.js (default)")
    parser.add_argument("--pack", action="store_true", help="Download missing/new certificate PDFs, watermark them, and export OSS JSON")
    parser.add_argument("--watermark-file", help="Standalone mode: add reference watermark to one local PDF")
    parser.add_argument("--output", help="Output path when using --watermark-file")
    args = parser.parse_args()

    if args.watermark_file:
        if not args.output:
            parser.error("--output is required when using --watermark-file")
        pages = watermark_pdf(args.watermark_file, args.output)
        print(f"Watermarked ({pages} pages) -> {args.output}")
        return

    dry_run = args.dry_run or (not args.pack)
    registry = load_current_registry()
    current_by_model = {p["model"]: p for p in registry["products"]}

    # Load source table
    tmp_dir = None
    try:
        if args.local_xlsx:
            sheet_used, rows = read_rows_from_xlsx(args.local_xlsx, args.sheet_name)
        elif "/sheets/" in args.url:
            sheet_used, rows = read_rows_from_feishu_sheet(args.url, args.sheet_name)
        else:
            tmp_dir = tempfile.mkdtemp(prefix="sensing_cert_sync_")
            ok, res, _ = run_lark(
                ["drive", "+download", "--url", args.url, "--output", "./source.xlsx", "--overwrite", "--as", "user"],
                cwd=tmp_dir,
            )
            if not ok:
                raise RuntimeError(f"Failed to download Feishu source file: {res}")
            sheet_used, rows = read_rows_from_xlsx(os.path.join(tmp_dir, "source.xlsx"), args.sheet_name)
    finally:
        if tmp_dir:
            shutil.rmtree(tmp_dir, ignore_errors=True)

    print(f"Source sheet: {sheet_used} | Rows: {len(rows)} | Current Wiki products: {len(registry['products'])}")

    # Aggregate Feishu rows by normalized main model (skipping proxy/agent certs)
    feishu_models = {}
    folder_tasks = []
    for row in rows:
        raw_model = str(row.get("主型号") or "").strip()
        if not raw_model:
            continue
        if "韩国代理" in raw_model:
            continue
        norm_model = normalize_model_key(raw_model)
        bucket = feishu_models.setdefault(norm_model, {"certs": set(), "submodels": {}, "links": []})
        subs = parse_submodels_cell(row.get("子型号"))
        for col_name, cert_key, _ in CERT_COLUMNS:
            val = str(row.get(col_name) or "").strip()
            if val and val not in ("未进行", "-", "—"):
                bucket["certs"].add(cert_key)
                if col_name in subs:
                    bucket["submodels"].setdefault(cert_key, set()).update(subs[col_name])
        for lk in parse_links_cell(row.get("报告证书链接")):
            bucket["links"].append(lk)
            for col_name, cert_key, suffix in CERT_COLUMNS:
                if lk["cert_label"] == col_name and cert_key != "rohs" and lk["kind"] == "folder":
                    folder_tasks.append((norm_model, cert_key, suffix, lk["token"]))

    # Diff report
    new_models = []
    cert_diffs = []
    for model, info in feishu_models.items():
        if model not in current_by_model:
            new_models.append((model, sorted(info["certs"])))
            continue
        cur = current_by_model[model]
        cur_certs = {k for k, v in (cur.get("certs") or {}).items() if isinstance(v, list) and len(v) > 0}
        added_certs = sorted(info["certs"] - cur_certs)
        if added_certs:
            cert_diffs.append((model, added_certs))

    print("\n=== DIFF SUMMARY ===")
    print(f"New main models in Feishu not yet in Wiki: {len(new_models)}")
    for m, cs in new_models:
        print(f"  + {m}: {', '.join(cs)}")
    print(f"Existing models with newly added certifications: {len(cert_diffs)}")
    for m, cs in cert_diffs:
        print(f"  ~ {m}: +{', '.join(cs)}")

    # Identify certificates that are not yet attached in `certFiles`
    missing_cert_files = []
    for norm_model, cert_key, suffix, folder_token in folder_tasks:
        cur = current_by_model.get(norm_model)
        has_file = bool(cur and (cur.get("certFiles") or {}).get(cert_key))
        if not has_file:
            missing_cert_files.append((norm_model, cert_key, suffix, folder_token))

    print(f"Certifications missing an OSS certFiles entry: {len(missing_cert_files)}")
    for m, ck, _, ftok in missing_cert_files:
        print(f"  * {m} [{ck.upper()}] (folder={ftok})")

    if dry_run:
        print("\n[dry-run] Complete. Re-run with `--pack` to download & watermark missing certificates and export OSS JSON.")
        return

    # Pack mode: export OSS JSON + download & watermark any missing cert PDFs
    today = datetime.date.today().strftime("%Y%m%d")
    upload_dir = os.path.join(args.work_root, f"OSS_upload_{today}")
    cert_out_dir = os.path.join(upload_dir, "certifications")
    raw_dir = os.path.join(args.work_root, "raw_originals")
    cfg_out_path = os.path.join(upload_dir, "configs", "certifications.json")
    os.makedirs(cert_out_dir, exist_ok=True)
    os.makedirs(raw_dir, exist_ok=True)

    # Export current certifications.json via Node exporter
    subprocess.run(
        ["node", os.path.join(REPO_ROOT, "scripts", "export-certifications-json.cjs"), "--out", cfg_out_path],
        check=True,
    )

    if not missing_cert_files:
        print("\nAll existing Feishu folder certificates are already mapped in certifiedProducts.js.")
        print(f"OSS JSON exported to: {cfg_out_path}")
        return

    print(f"\nFetching & watermarking {len(missing_cert_files)} missing certificates...")

    def fetch_missing(item):
        norm_model, cert_key, suffix, folder_token = item
        files, errs = list_folder_cert_files(folder_token)
        if errs:
            return (norm_model, cert_key, False, f"LIST_ERR: {errs}")
        cer = pick_public_certificate(files)
        if not cer:
            return (norm_model, cert_key, False, "NO_CER_PDF_FOUND")
        out_name = f"{clean_filename_prefix(norm_model)}_{suffix}.pdf"
        ok, err, _ = run_lark(
            ["drive", "+download", "--file-token", cer["token"], "--output", "./" + out_name, "--overwrite", "--as", "user"],
            cwd=raw_dir,
        )
        if not ok:
            return (norm_model, cert_key, False, f"DOWNLOAD_ERR: {err}")
        pages = watermark_pdf(os.path.join(raw_dir, out_name), os.path.join(cert_out_dir, out_name))
        return (norm_model, cert_key, True, f"certifications/{out_name} ({pages} pages)")

    with ThreadPoolExecutor(max_workers=4) as ex:
        for res in as_completed([ex.submit(fetch_missing, it) for it in missing_cert_files]):
            m, ck, ok, msg = res.result()
            status = "OK" if ok else "FAIL"
            print(f"  [{status}] {m} {ck.upper()} -> {msg}")

    print(f"\nUpload bundle ready at: {upload_dir}")


if __name__ == "__main__":
    main()

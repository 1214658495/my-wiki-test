import React, { useEffect, useMemo, useState } from 'react';
import Link from '@docusaurus/Link';
import { useLocation } from '@docusaurus/router';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import Papa from 'papaparse';
import {
  CERTIFICATION_LAST_UPDATED,
  CERTIFICATIONS,
  CERTIFIED_PRODUCTS,
  PRODUCT_CATEGORIES,
} from '@site/src/data/certifiedProducts';
import styles from './styles.module.css';

const OSS_BASE_URL = 'https://sgword-service.oss-cn-heyuan.aliyuncs.com/';
const OSS_CERTIFICATIONS_CSV_URL = `${OSS_BASE_URL}configs/certifications.csv`;
const OSS_CERTIFICATIONS_JSON_URL = `${OSS_BASE_URL}configs/certifications.json`;
const LEAD_API_URL = 'https://ai-api.sensing-world.com/api/lead';
const REGISTERED_USER_KEY = 'sensing_registered_user';

const TEXT = {
  en: {
    eyebrow: 'Global Market Access · Compliance Matrix',
    summaryTotal: 'Certified Product Series',
    summaryCameras: (cam, hw) => `${cam} camera series · ${hw} grabber & adapter models`,
    updatedLabel: 'Last updated:',
    searchPlaceholder: 'Search main model, certified sub-model (e.g., SHW3H, SG3S11AFSK, Astra S36)...',
    clearSearch: 'Clear search',
    showDiscontinued: (n) => `Include discontinued models (${n})`,
    showDiscontinuedMatches: (n) => `Show ${n} matching discontinued ${n === 1 ? 'model' : 'models'}`,
    resetFilters: 'Reset filters',
    resultStats: (shown, total) => `Showing ${shown} of ${total} product series`,
    certDownloadTip: 'Click any certified badge with a download mark to preview or download the reference certificate PDF.',
    colModel: 'Product Series',
    colSubmodels: 'Covered Sub-Models',
    colDatasheet: 'Downloads',
    discontinuedBadge: 'Discontinued',
    productDocLink: 'Product Docs',
    relatedDocsLabel: 'Related product docs:',
    downloadResource: 'Download',
    extraResourceLink: (m) => `Download ${m} resources`,
    contactSupport: 'Contact Support',
    replacementLink: (m) => `Suggested replacement: ${m}`,
    viewSubmodels: (n) => `View ${n} covered ${n === 1 ? 'model' : 'models'}`,
    hideSubmodels: 'Hide details',
    matchedBadge: (n) => `${n} matched`,
    submodelHeading: (region, count) => `${region} (${count})`,
    certPdfBtn: 'Certificate PDF',
    requestReportBtn: 'Request via Email',
    expandAll: 'Expand all sub-models',
    collapseAll: 'Collapse all',
    emptyTitle: 'No certified products match your current filter',
    emptyHint: 'Try clearing one or more certification filters, shortening the model keyword, or enabling discontinued models.',
    certDownloadTitle: (model, cert) => `Preview / Download ${model} ${cert} reference certificate PDF`,
    certEmailOnlyTitle: (cert) => `${cert} certified — full report available on request via support@sensing-world.com`,
    certNoAria: (cert) => `${cert}: Not certified`,
    userVerified: (name, email) => `Certificate & resource downloads unlocked as ${name} (${email})`,
    resetUser: 'Change details',
    modalTitle: 'Download Reference Certificate',
    modalSubtitle: 'Share your contact details once to unlock all SENSING certificates, datasheets, 3D models, and technical files.',
    nameLabel: 'Name',
    namePlaceholder: 'Your full name',
    companyLabel: 'Company',
    companyPlaceholder: 'Your company or organization',
    emailLabel: 'Work Email',
    emailPlaceholder: 'name@company.com',
    submitBtn: 'Unlock & View Certificate',
    submittingBtn: 'Submitting...',
    cancelBtn: 'Cancel',
    closeAria: 'Close dialog',
    requestTitle: 'Need Unwatermarked Certificates or Full Test Reports?',
    requestDesc:
      'Reference certificates can be previewed and downloaded directly by clicking the certified badges above. For unwatermarked official copies or full EMC / RoHS test reports required for customs clearance or audits, email our technical support team with your model and required certification.',
    requestCta: 'Request Full Report via Email',
    resourcesCta: 'Open Product Resources',
    requestEmailSubject: 'Certificate / Compliance Report Request',
  },
  'zh-Hans': {
    eyebrow: '全球市场准入 · 合规认证清单',
    summaryTotal: '已认证产品系列',
    summaryCameras: (cam, hw) => `${cam} 个摄像头系列 · ${hw} 款采集卡与转接板`,
    updatedLabel: '最近更新：',
    searchPlaceholder: '搜索主型号、认证覆盖子型号（如 SHW3H、SG3S11AFSK、Astra S36）...',
    clearSearch: '清空搜索',
    showDiscontinued: (n) => `包含已停产型号（${n}）`,
    showDiscontinuedMatches: (n) => `查看已停产型号中的 ${n} 个匹配项`,
    resetFilters: '重置筛选',
    resultStats: (shown, total) => `当前显示 ${shown} / ${total} 个产品系列`,
    certDownloadTip: '点击表格中带边框的已认证标识，或展开明细后点击「证书 PDF」，即可预览与下载参考版证书。',
    colModel: '产品主型号',
    colSubmodels: '认证子型号明细',
    colDatasheet: '资源下载',
    discontinuedBadge: '已停产',
    productDocLink: '产品文档',
    relatedDocsLabel: '关联产品文档：',
    downloadResource: '资源下载',
    extraResourceLink: (m) => `下载 ${m} 资源`,
    contactSupport: '联系支持',
    replacementLink: (m) => `替代型号：${m}`,
    viewSubmodels: (n) => `查看 ${n} 个覆盖型号`,
    hideSubmodels: '收起明细',
    matchedBadge: (n) => `命中 ${n} 项`,
    submodelHeading: (region, count) => `${region}（${count}）`,
    certPdfBtn: '证书 PDF',
    requestReportBtn: '邮件申请',
    expandAll: '展开全部子型号',
    collapseAll: '全部收起',
    emptyTitle: '没有符合当前筛选条件的已认证产品',
    emptyHint: '可尝试减少认证筛选条件、缩短型号关键词，或勾选「包含已停产型号」。',
    certDownloadTitle: (model, cert) => `预览 / 下载 ${model} ${cert} 参考版证书 PDF`,
    certEmailOnlyTitle: (cert) => `已通过 ${cert} 认证；完整检测报告或原件请联系 support@sensing-world.com 申请`,
    certNoAria: (cert) => `${cert}：未认证`,
    userVerified: (name, email) => `已解锁证书与资料下载权限：${name}（${email}）`,
    resetUser: '更换信息',
    modalTitle: '获取产品认证证书',
    modalSubtitle: '填写一次联系信息即可解锁全站认证证书、规格书、3D 数模与初始化脚本下载，无需重复登记。',
    nameLabel: '姓名',
    namePlaceholder: '请输入您的姓名',
    companyLabel: '公司 / 机构',
    companyPlaceholder: '请输入公司或团队名称',
    emailLabel: '工作邮箱',
    emailPlaceholder: 'name@company.com',
    submitBtn: '确认并查看证书',
    submittingBtn: '提交中...',
    cancelBtn: '取消',
    closeAria: '关闭弹窗',
    requestTitle: '需要无水印原件证书或完整测试报告？',
    requestDesc:
      '点击表格中已认证标识即可在线预览并下载参考水印版证书 PDF。如需用于清关或审核的无水印正式原件或完整 EMC / RoHS 测试报告，请发邮件至技术支持团队并注明完整型号与所需认证项目。',
    requestCta: '邮件申请完整报告',
    resourcesCta: '前往产品资源中心',
    requestEmailSubject: '产品出口认证证书与测试报告申请',
  },
};

function safeReadRegisteredUser() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(REGISTERED_USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.name === 'string' && typeof parsed.email === 'string') {
      return parsed;
    }
    window.localStorage.removeItem(REGISTERED_USER_KEY);
    return null;
  } catch {
    try {
      window.localStorage.removeItem(REGISTERED_USER_KEY);
    } catch {
      // ignore storage errors
    }
    return null;
  }
}

function isValidRemotePayload(payload) {
  if (!payload || typeof payload !== 'object') return false;
  if (!Array.isArray(payload.products) || payload.products.length === 0) return false;
  return payload.products.every(
    (p) =>
      p &&
      typeof p.id === 'string' &&
      typeof p.model === 'string' &&
      p.productType &&
      typeof p.productType === 'object' &&
      p.certs &&
      typeof p.certs === 'object'
  );
}

function splitListOutsideParens(raw) {
  const s = String(raw || '').trim();
  if (!s) return [];
  const parts = [];
  let buf = '';
  let depth = 0;
  for (let i = 0; i < s.length; i += 1) {
    const ch = s[i];
    if (ch === '(' || ch === '（') {
      depth += 1;
      buf += ch;
    } else if (ch === ')' || ch === '）') {
      depth = Math.max(0, depth - 1);
      buf += ch;
    } else if (depth === 0 && /[\r\n,，、;；]/.test(ch)) {
      const token = buf.trim();
      if (token) parts.push(token);
      buf = '';
    } else {
      buf += ch;
    }
  }
  if (buf.trim()) parts.push(buf.trim());
  return Array.from(new Set(parts));
}

function normalizeCertFileRelPath(raw) {
  let s = String(raw || '').replace(/[\r\n]+/g, '').trim();
  if (!s) return '';
  if (s.startsWith(OSS_BASE_URL)) {
    s = s.slice(OSS_BASE_URL.length);
  }
  s = s.replace(/^\/+/, '');
  if (!s.includes('/')) {
    s = `certifications/${s}`;
  }
  if (!/^[\w\-./%]+\.pdf$/i.test(s) || s.includes('..') || s.startsWith('/')) {
    return '';
  }
  return s;
}

function parseRelatedDocsCell(raw) {
  const s = String(raw || '').trim();
  if (!s) return [];
  return s
    .split(/[;\r\n]+/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((entry) => {
      const idx = entry.indexOf('|');
      if (idx <= 0) return null;
      const label = entry.slice(0, idx).trim();
      const path = entry.slice(idx + 1).trim();
      return label && path ? { label, path } : null;
    })
    .filter(Boolean);
}

const FEISHU_CERT_COL_MAP = {
  ce: { models: 'CE 覆盖子型号', file: 'CE 证书PDF' },
  fcc: { models: 'FCC 覆盖子型号', file: 'FCC 证书PDF' },
  pse: { models: 'PSE 覆盖子型号', file: 'PSE 证书PDF' },
  rcm: { models: '澳洲RCM 覆盖子型号', file: '澳洲RCM 证书PDF' },
  kc: { models: 'KC 覆盖子型号', file: 'KC 证书PDF' },
  rohs: { models: 'RoHS 覆盖子型号', file: 'RoHS 证书PDF' },
};

function normalizeDateStr(raw) {
  const m = String(raw || '').match(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (!m) return '';
  return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
}

function parseCertificationsCsv(rawCsvText) {
  const cleanText = String(rawCsvText || '').replace(/^\uFEFF/, '');
  const parsed = Papa.parse(cleanText, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
    transform: (v) => (typeof v === 'string' ? v.trim() : v),
  });
  const rows = parsed.data || [];
  if (!rows.length) return null;

  // Respect Feishu Base numeric sort order column if present
  const sortedRows = [...rows];
  if (sortedRows.some((r) => r['排序'] !== undefined && r['排序'] !== '')) {
    sortedRows.sort((a, b) => {
      const sa = a['排序'] !== undefined && a['排序'] !== '' && !Number.isNaN(Number(a['排序']))
        ? Number(a['排序'])
        : Number.MAX_SAFE_INTEGER;
      const sb = b['排序'] !== undefined && b['排序'] !== '' && !Number.isNaN(Number(b['排序']))
        ? Number(b['排序'])
        : Number.MAX_SAFE_INTEGER;
      return sa - sb;
    });
  }

  const products = [];
  const usedIds = new Set();
  let maxUpdated = '';

  for (const row of sortedRows) {
    const model = (row.model || row['产品主型号'] || '').trim();
    if (!model) continue;

    let adv = {};
    const advRaw = (row['高级元数据(勿手改)'] || '').trim();
    if (advRaw) {
      try {
        const parsedAdv = JSON.parse(advRaw);
        if (parsedAdv && typeof parsedAdv === 'object') adv = parsedAdv;
      } catch {
        // ignore malformed metadata json
      }
    }

    let id = (row.id || adv.id || '').trim();
    if (!id || usedIds.has(id)) {
      const base =
        model
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '') || 'product';
      id = base;
      let n = 2;
      while (usedIds.has(id)) {
        id = `${base}-${n}`;
        n += 1;
      }
    }
    usedIds.add(id);

    const catText = (row.category || row['产品分类'] || '').trim();
    const category =
      catText.toLowerCase() === 'hardware' || /采集卡|转接板/.test(catText)
        ? 'hardware'
        : 'camera';

    const discRaw = (row.discontinued || row['已停产'] || '').toLowerCase();
    const discontinued = ['true', '1', 'yes', 'y', '是', '已停产', '停产', '✓', '☑', '√', '勾选', '已勾选'].includes(
      discRaw
    );

    const typeZh = (row.productTypeZh || row['产品类型(中文)'] || '').trim();
    const typeEn = (row.productTypeEn || row['产品类型(英文)'] || '').trim();
    const aliases = splitListOutsideParens(row.aliases || row['别名与搜索词']);
    const advFileHints =
      adv.certFileNames && typeof adv.certFileNames === 'object' ? adv.certFileNames : {};

    const certs = {};
    const certFiles = {};
    for (const c of CERTIFICATIONS) {
      const cnCols = FEISHU_CERT_COL_MAP[c.key] || {};
      const subs = splitListOutsideParens(row[`${c.key}Models`] || row[cnCols.models]);
      const hasEnFileCol = Object.prototype.hasOwnProperty.call(row, `${c.key}File`);
      let relPath = '';
      if (hasEnFileCol) {
        relPath = normalizeCertFileRelPath(row[`${c.key}File`]);
      } else {
        // Direct Feishu Base CSV export: attachment columns may contain filenames OR export blank;
        // preserve canonical OSS watermarked path stored in 高级元数据(勿手改) while the cert is active.
        const rawCnFile = row[cnCols.file] || '';
        const lastToken = String(rawCnFile)
          .split(/[\r\n,]+/)
          .map((s) => s.trim())
          .filter(Boolean)
          .pop();
        if (rawCnFile) {
          relPath =
            normalizeCertFileRelPath(advFileHints[c.key]) ||
            normalizeCertFileRelPath(lastToken);
        } else if (subs.length > 0 && advFileHints[c.key]) {
          relPath = normalizeCertFileRelPath(advFileHints[c.key]);
        }
      }
      if (relPath) certFiles[c.key] = relPath;
      if (subs.length > 0) {
        certs[c.key] = subs;
      } else if (relPath) {
        certs[c.key] = [model];
      } else {
        certs[c.key] = null;
      }
    }

    const item = {
      id,
      model,
      category,
      productType: {
        en: typeEn || typeZh || 'Certified Product',
        'zh-Hans': typeZh || typeEn || '已认证产品',
      },
      discontinued,
      resourceModel: (row.resourceModel || row['资源下载关联型号'] || '').trim() || null,
      certs,
    };

    if (aliases.length > 0) item.aliases = aliases;
    if (Object.keys(certFiles).length > 0) item.certFiles = certFiles;

    const docPath = (row.docPath || adv.docPath || '').trim();
    if (docPath) item.docPath = docPath;

    const extraRes = (row.extraResourceModel || adv.extraResourceModel || '').trim();
    if (extraRes) item.extraResourceModel = extraRes;

    const repl = (row.replacementModel || adv.replacementModel || '').trim();
    if (repl) item.replacementModel = repl;

    const relatedDocs = row.relatedDocs
      ? parseRelatedDocsCell(row.relatedDocs)
      : Array.isArray(adv.relatedDocs)
        ? adv.relatedDocs
        : [];
    if (relatedDocs.length > 0) item.relatedDocs = relatedDocs;

    const noteZh = (row.noteZh || row['备注说明(中文)'] || '').trim();
    const noteEn = (row.noteEn || row['备注说明(英文)'] || '').trim();
    if (noteZh || noteEn) {
      item.note = { en: noteEn || noteZh, 'zh-Hans': noteZh || noteEn };
    }

    const upd = normalizeDateStr(row.lastUpdated || row['最后更新时间']);
    if (upd && upd > maxUpdated) {
      maxUpdated = upd;
    }

    products.push(item);
  }

  return {
    schemaVersion: 1,
    lastUpdated: maxUpdated || CERTIFICATION_LAST_UPDATED,
    products,
  };
}

function getUniqueSubmodels(certs) {
  const set = new Set();
  for (const cert of CERTIFICATIONS) {
    const list = certs[cert.key];
    if (Array.isArray(list)) {
      for (const item of list) set.add(item);
    }
  }
  return Array.from(set);
}

function getMatchedSubmodels(product, tokens) {
  if (tokens.length === 0) return new Set();
  const matched = new Set();
  for (const cert of CERTIFICATIONS) {
    const list = product.certs[cert.key];
    if (!Array.isArray(list)) continue;
    for (const sub of list) {
      const lower = sub.toLowerCase();
      if (tokens.every((tk) => lower.includes(tk))) {
        matched.add(sub);
      }
    }
  }
  return matched;
}

function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}

function DownloadIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" x2="12" y1="15" y2="3" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function ChevronIcon({ open }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`${styles.chevron} ${open ? styles.chevronOpen : ''}`}
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

function CertAuthModal({ t, pendingCert, onSubmit, onClose }) {
  const [formData, setFormData] = useState({ name: '', company: '', email: '' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleaned = {
      name: formData.name.trim(),
      company: formData.company.trim(),
      email: formData.email.trim(),
    };
    if (!cleaned.name || !cleaned.company || !cleaned.email) return;
    setSubmitting(true);
    await onSubmit(cleaned);
    setSubmitting(false);
  };

  return (
    <div
      className={styles.modalBackdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="cert-reg-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={styles.modalDialog}>
        <div className={styles.modalHeader}>
          <h3 id="cert-reg-title" className={styles.modalTitle}>
            {t.modalTitle}
          </h3>
          <button
            type="button"
            className={styles.modalCloseBtn}
            onClick={onClose}
            aria-label={t.closeAria}
          >
            ✕
          </button>
        </div>

        {pendingCert && (
          <div className={styles.modalTargetBadge}>
            <span>{pendingCert.displayLabel}</span>
          </div>
        )}

        <p className={styles.modalSubtitle}>{t.modalSubtitle}</p>

        <form onSubmit={handleSubmit}>
          <div className={styles.formGroup}>
            <label className={styles.formLabel}>
              {t.nameLabel} <span className={styles.required}>*</span>
            </label>
            <input
              type="text"
              className={styles.formInput}
              placeholder={t.namePlaceholder}
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
              autoFocus
            />
          </div>
          <div className={styles.formGroup}>
            <label className={styles.formLabel}>
              {t.companyLabel} <span className={styles.required}>*</span>
            </label>
            <input
              type="text"
              className={styles.formInput}
              placeholder={t.companyPlaceholder}
              value={formData.company}
              onChange={(e) => setFormData({ ...formData, company: e.target.value })}
              required
            />
          </div>
          <div className={styles.formGroup}>
            <label className={styles.formLabel}>
              {t.emailLabel} <span className={styles.required}>*</span>
            </label>
            <input
              type="email"
              className={styles.formInput}
              placeholder={t.emailPlaceholder}
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              required
            />
          </div>
          <div className={styles.modalActions}>
            <button type="submit" className={styles.modalSubmitBtn} disabled={submitting}>
              {submitting ? t.submittingBtn : t.submitBtn}
            </button>
            <button type="button" className={styles.modalCancelBtn} onClick={onClose}>
              {t.cancelBtn}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function CertifiedProducts() {
  const { i18n } = useDocusaurusContext();
  const locale = i18n?.currentLocale === 'zh-Hans' ? 'zh-Hans' : 'en';
  const isZh = locale === 'zh-Hans';
  const t = TEXT[locale];
  const location = useLocation();

  const [products, setProducts] = useState(CERTIFIED_PRODUCTS);
  const [lastUpdated, setLastUpdated] = useState(CERTIFICATION_LAST_UPDATED);
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedCerts, setSelectedCerts] = useState([]);
  const [showDiscontinued, setShowDiscontinued] = useState(false);
  const [expandedIds, setExpandedIds] = useState(() => new Set());
  const [registeredUser, setRegisteredUser] = useState(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [pendingCert, setPendingCert] = useState(null);

  useEffect(() => {
    setRegisteredUser(safeReadRegisteredUser());
  }, []);

  // Live refresh from OSS configs/certifications.csv (primary, Excel-friendly),
  // falling back to legacy configs/certifications.json, then bundled static data.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const applyPayload = (payload) => {
        if (cancelled || !isValidRemotePayload(payload)) return false;
        setProducts(payload.products);
        if (typeof payload.lastUpdated === 'string' && payload.lastUpdated.trim()) {
          setLastUpdated(payload.lastUpdated.trim());
        }
        return true;
      };

      try {
        const csvRes = await fetch(`${OSS_CERTIFICATIONS_CSV_URL}?t=${Date.now()}`);
        if (csvRes.ok) {
          const csvText = await csvRes.text();
          if (applyPayload(parseCertificationsCsv(csvText))) return;
        }
      } catch {
        // Fall through to legacy JSON / bundled static data.
      }

      try {
        const jsonRes = await fetch(`${OSS_CERTIFICATIONS_JSON_URL}?t=${Date.now()}`);
        if (jsonRes.ok) {
          const payload = await jsonRes.json();
          applyPayload(payload);
        }
      } catch {
        // Silently keep static bundled certification data as fallback.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Optional deep links: ?q=SHW3H&cert=ce,fcc&cat=camera&discontinued=1
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const qParam = params.get('q') || params.get('model');
    const catParam = params.get('cat');
    const certParam = params.get('cert');
    const discParam = params.get('discontinued');

    if (qParam) setQuery(qParam);
    if (catParam && PRODUCT_CATEGORIES.some((c) => c.key === catParam)) {
      setSelectedCategory(catParam);
    }
    if (certParam) {
      const validKeys = new Set(CERTIFICATIONS.map((c) => c.key));
      const parsed = certParam
        .toLowerCase()
        .split(',')
        .map((s) => s.trim())
        .filter((s) => validKeys.has(s));
      if (parsed.length > 0) setSelectedCerts(parsed);
    }
    if (discParam === '1' || discParam === 'true') {
      setShowDiscontinued(true);
    }
  }, [location.search]);

  const docLink = (path) => (isZh ? `/zh-Hans${path}` : path);

  const getResourceHref = (modelName) => {
    const base = isZh ? '/zh-Hans/docs/4_0_Resources' : '/docs/4_0_Resources';
    return `${base}?model=${encodeURIComponent(modelName)}`;
  };

  const getPdfViewerHref = (relPath) => {
    const base = isZh ? '/zh-Hans/pdf-viewer' : '/pdf-viewer';
    return `${base}?file=${encodeURIComponent(relPath)}`;
  };

  const logDownloadToBackend = async (userInfo, fileName) => {
    try {
      const response = await fetch(LEAD_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...userInfo, fileName }),
      });
      if (!response.ok) {
        console.warn('Lead API returned non-OK status:', response.status);
      }
    } catch (err) {
      console.warn('Failed to log certificate download record:', err);
    }
  };

  const handleCertDownloadRequest = (product, cert) => {
    const relPath = product.certFiles?.[cert.key];
    if (!relPath) return;

    const viewerUrl = getPdfViewerHref(relPath);
    const leadFileName = `[Cert] ${product.model} - ${cert.code}`;
    const displayLabel = `${product.model} · ${cert.label[locale]}`;
    const user = safeReadRegisteredUser();

    if (user) {
      logDownloadToBackend(user, leadFileName);
      window.open(viewerUrl, '_blank', 'noopener,noreferrer');
    } else {
      setPendingCert({ viewerUrl, leadFileName, displayLabel });
      setShowAuthModal(true);
    }
  };

  const handleRegisterSubmit = async (userInfo) => {
    try {
      window.localStorage.setItem(REGISTERED_USER_KEY, JSON.stringify(userInfo));
    } catch {
      // ignore storage quota errors
    }
    setRegisteredUser(userInfo);
    setShowAuthModal(false);

    if (pendingCert) {
      await logDownloadToBackend(userInfo, pendingCert.leadFileName);
      window.open(pendingCert.viewerUrl, '_blank', 'noopener,noreferrer');
      setPendingCert(null);
    }
  };

  const handleResetUser = () => {
    try {
      window.localStorage.removeItem(REGISTERED_USER_KEY);
    } catch {
      // ignore
    }
    setRegisteredUser(null);
  };

  const discontinuedCount = useMemo(
    () => products.filter((p) => p.discontinued).length,
    [products]
  );

  const stats = useMemo(() => {
    const pool = showDiscontinued
      ? products
      : products.filter((p) => !p.discontinued);
    const cameras = pool.filter((p) => p.category !== 'hardware').length;
    const hardware = pool.filter((p) => p.category === 'hardware').length;
    const perCert = {};
    for (const c of CERTIFICATIONS) {
      perCert[c.key] = pool.filter((p) => Array.isArray(p.certs[c.key]) && p.certs[c.key].length > 0).length;
    }
    return {
      total: pool.length,
      cameras,
      hardware,
      perCert,
    };
  }, [products, showDiscontinued]);

  const categoryCounts = useMemo(() => {
    const counts = { all: 0 };
    for (const c of PRODUCT_CATEGORIES) counts[c.key] = 0;
    for (const p of products) {
      if (!showDiscontinued && p.discontinued) continue;
      counts.all += 1;
      counts[p.category] = (counts[p.category] || 0) + 1;
    }
    return counts;
  }, [products, showDiscontinued]);

  const tokens = useMemo(
    () =>
      query
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .filter(Boolean),
    [query]
  );

  // When searching for a specific sub-model, auto-expand matching rows while keeping manual toggle responsive.
  useEffect(() => {
    if (tokens.length === 0) return;
    const hitIds = [];
    for (const product of products) {
      if (getMatchedSubmodels(product, tokens).size > 0) {
        hitIds.push(product.id);
      }
    }
    if (hitIds.length > 0) {
      setExpandedIds((prev) => {
        const next = new Set(prev);
        for (const id of hitIds) next.add(id);
        return next;
      });
    }
  }, [products, tokens]);

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      if (!showDiscontinued && product.discontinued) return false;
      if (selectedCategory !== 'all' && product.category !== selectedCategory) return false;
      if (selectedCerts.length > 0) {
        const hasAll = selectedCerts.every(
          (certKey) => Array.isArray(product.certs[certKey]) && product.certs[certKey].length > 0
        );
        if (!hasAll) return false;
      }
      if (tokens.length > 0) {
        const allSubmodels = getUniqueSubmodels(product.certs);
        const searchable = [
          product.model,
          ...(product.aliases || []),
          product.productType.en,
          product.productType['zh-Hans'],
          product.note?.en || '',
          product.note?.['zh-Hans'] || '',
          ...allSubmodels,
        ]
          .join(' ')
          .toLowerCase();
        if (!tokens.every((tk) => searchable.includes(tk))) return false;
      }
      return true;
    });
  }, [products, showDiscontinued, selectedCategory, selectedCerts, tokens]);

  const hiddenDiscontinuedMatches = useMemo(() => {
    if (showDiscontinued || filteredProducts.length > 0) return 0;
    return products.filter((product) => {
      if (!product.discontinued) return false;
      if (selectedCategory !== 'all' && product.category !== selectedCategory) return false;
      if (selectedCerts.length > 0) {
        const hasAll = selectedCerts.every(
          (certKey) => Array.isArray(product.certs[certKey]) && product.certs[certKey].length > 0
        );
        if (!hasAll) return false;
      }
      if (tokens.length > 0) {
        const allSubmodels = getUniqueSubmodels(product.certs);
        const searchable = [
          product.model,
          ...(product.aliases || []),
          product.productType.en,
          product.productType['zh-Hans'],
          product.note?.en || '',
          product.note?.['zh-Hans'] || '',
          ...allSubmodels,
        ]
          .join(' ')
          .toLowerCase();
        if (!tokens.every((tk) => searchable.includes(tk))) return false;
      }
      return true;
    }).length;
  }, [products, showDiscontinued, filteredProducts.length, selectedCategory, selectedCerts, tokens]);

  const toggleCertFilter = (certKey) => {
    setSelectedCerts((prev) =>
      prev.includes(certKey) ? prev.filter((k) => k !== certKey) : [...prev, certKey]
    );
  };

  const toggleExpandRow = (id) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleExpandAll = () => {
    setExpandedIds(new Set(filteredProducts.map((p) => p.id)));
  };

  const handleCollapseAll = () => {
    setExpandedIds(new Set());
  };

  const handleResetFilters = () => {
    setQuery('');
    setSelectedCategory('all');
    setSelectedCerts([]);
    setShowDiscontinued(false);
  };

  const hasActiveFilters =
    query.trim().length > 0 ||
    selectedCategory !== 'all' ||
    selectedCerts.length > 0 ||
    showDiscontinued;

  const allExpanded =
    filteredProducts.length > 0 && filteredProducts.every((p) => expandedIds.has(p.id));

  return (
    <div className={styles.wrapper}>
      {/* Overview Summary Strip */}
      <section className={styles.overviewCard} aria-label={t.eyebrow}>
        <div className={styles.overviewHead}>
          <div>
            <p className={styles.eyebrow}>{t.eyebrow}</p>
            <div className={styles.overviewMainMetric}>
              <span className={styles.bigCount}>{stats.total}</span>
              <div>
                <div className={styles.metricTitle}>{t.summaryTotal}</div>
                <div className={styles.metricSub}>{t.summaryCameras(stats.cameras, stats.hardware)}</div>
              </div>
            </div>
          </div>
          <div className={styles.updatedBadge}>
            <span>{t.updatedLabel}</span>
            <strong>{lastUpdated}</strong>
          </div>
        </div>

        <div className={styles.certStatGrid}>
          {CERTIFICATIONS.map((cert) => {
            const active = selectedCerts.includes(cert.key);
            return (
              <button
                key={cert.key}
                type="button"
                className={`${styles.certStatPill} ${active ? styles.certStatPillActive : ''}`}
                onClick={() => toggleCertFilter(cert.key)}
                title={cert.fullName[locale]}
                aria-pressed={active}
              >
                <span className={styles.certStatName}>{cert.label[locale]}</span>
                <span className={styles.certStatRegion}>{cert.region[locale]}</span>
                <span className={styles.certStatCount}>
                  {stats.perCert[cert.key]}/{stats.total}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Filter & Search Toolbar */}
      <section className={styles.toolbar}>
        <div className={styles.categoryTabs} role="tablist">
          {PRODUCT_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                role="tab"
                aria-selected={active}
                className={`${styles.catTab} ${active ? styles.catTabActive : ''}`}
                onClick={() => setSelectedCategory(cat.key)}
              >
                <span>{cat.label[locale]}</span>
                <span className={styles.catCount}>{categoryCounts[cat.key] || 0}</span>
              </button>
            );
          })}
        </div>

        <div className={styles.searchControls}>
          <div className={styles.searchBox}>
            <span className={styles.searchIcon}>
              <SearchIcon />
            </span>
            <input
              type="text"
              className={styles.searchInput}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              aria-label={t.searchPlaceholder}
            />
            {query && (
              <button
                type="button"
                className={styles.clearBtn}
                onClick={() => setQuery('')}
                aria-label={t.clearSearch}
              >
                ✕
              </button>
            )}
          </div>

          <label className={styles.toggleLabel}>
            <input
              type="checkbox"
              checked={showDiscontinued}
              onChange={(e) => setShowDiscontinued(e.target.checked)}
            />
            <span>{t.showDiscontinued(discontinuedCount)}</span>
          </label>
        </div>

        {registeredUser && (
          <div className={styles.userStatusBar}>
            <span>{t.userVerified(registeredUser.name, registeredUser.email)}</span>
            <button type="button" className={styles.textActionBtn} onClick={handleResetUser}>
              {t.resetUser}
            </button>
          </div>
        )}

        <div className={styles.metaBar}>
          <div className={styles.metaLeft}>
            <span className={styles.resultStats}>
              {t.resultStats(filteredProducts.length, stats.total)}
            </span>
            <span className={styles.metaDivider}>·</span>
            <span className={styles.certTipText}>{t.certDownloadTip}</span>
          </div>
          <div className={styles.metaActions}>
            {filteredProducts.length > 0 && (
              <button
                type="button"
                className={styles.textActionBtn}
                onClick={allExpanded ? handleCollapseAll : handleExpandAll}
              >
                {allExpanded ? t.collapseAll : t.expandAll}
              </button>
            )}
            {hasActiveFilters && (
              <button
                type="button"
                className={styles.textActionBtn}
                onClick={handleResetFilters}
              >
                {t.resetFilters}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Main Compliance Matrix Table */}
      {filteredProducts.length === 0 ? (
        <div className={styles.emptyState}>
          <p className={styles.emptyTitle}>{t.emptyTitle}</p>
          <p className={styles.emptyHint}>{t.emptyHint}</p>
          <div className={styles.emptyActions}>
            {hiddenDiscontinuedMatches > 0 && (
              <button
                type="button"
                className={styles.resetPrimaryBtn}
                onClick={() => setShowDiscontinued(true)}
              >
                {t.showDiscontinuedMatches(hiddenDiscontinuedMatches)}
              </button>
            )}
            <button
              type="button"
              className={hiddenDiscontinuedMatches > 0 ? styles.requestSecondaryBtn : styles.resetPrimaryBtn}
              onClick={handleResetFilters}
            >
              {t.resetFilters}
            </button>
          </div>
        </div>
      ) : (
        <div className={styles.tableScroll}>
          <table className={styles.matrixTable}>
            <thead>
              <tr>
                <th className={styles.colModel}>{t.colModel}</th>
                {CERTIFICATIONS.map((cert) => (
                  <th key={cert.key} className={styles.colCert} title={cert.fullName[locale]}>
                    <span className={styles.certHeaderCode}>{cert.label[locale]}</span>
                  </th>
                ))}
                <th className={styles.colSubmodels}>{t.colSubmodels}</th>
                <th className={styles.colActions}>{t.colDatasheet}</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map((product) => {
                const uniqueSubmodels = getUniqueSubmodels(product.certs);
                const matchedSubmodels = getMatchedSubmodels(product, tokens);
                const isExpanded = expandedIds.has(product.id);
                const hasNote = Boolean(product.note && product.note[locale]);
                const hasRelatedDocs = Array.isArray(product.relatedDocs) && product.relatedDocs.length > 0;

                return (
                  <React.Fragment key={product.id}>
                    <tr className={`${styles.mainRow} ${product.discontinued ? styles.discontinuedRow : ''}`}>
                      <td className={styles.modelCell}>
                        <div className={styles.modelTitleLine}>
                          {product.docPath ? (
                            <Link className={styles.modelLink} to={docLink(product.docPath)}>
                              {product.model}
                            </Link>
                          ) : (
                            <span className={styles.modelName}>{product.model}</span>
                          )}
                          {product.discontinued && (
                            <span className={styles.discontinuedTag}>{t.discontinuedBadge}</span>
                          )}
                        </div>
                        <div className={styles.productType}>{product.productType[locale]}</div>
                        {product.docPath && (
                          <div className={styles.docMiniWrap}>
                            <Link className={styles.docMiniLink} to={docLink(product.docPath)}>
                              {t.productDocLink} →
                            </Link>
                          </div>
                        )}
                      </td>

                      {CERTIFICATIONS.map((cert) => {
                        const covered = Array.isArray(product.certs[cert.key]) && product.certs[cert.key].length > 0;
                        const certFile = product.certFiles?.[cert.key];
                        return (
                          <td key={cert.key} className={styles.certCell}>
                            {covered ? (
                              certFile ? (
                                <button
                                  type="button"
                                  className={styles.certPassBtn}
                                  onClick={() => handleCertDownloadRequest(product, cert)}
                                  title={t.certDownloadTitle(product.model, cert.label[locale])}
                                  aria-label={t.certDownloadTitle(product.model, cert.label[locale])}
                                >
                                  <CheckIcon />
                                </button>
                              ) : (
                                <span
                                  className={styles.certPass}
                                  title={t.certEmailOnlyTitle(cert.label[locale])}
                                  aria-label={t.certEmailOnlyTitle(cert.label[locale])}
                                >
                                  <CheckIcon />
                                </span>
                              )
                            ) : (
                              <span
                                className={styles.certNone}
                                title={t.certNoAria(cert.label[locale])}
                                aria-label={t.certNoAria(cert.label[locale])}
                              >
                                —
                              </span>
                            )}
                          </td>
                        );
                      })}

                      <td className={styles.submodelCell}>
                        <button
                          type="button"
                          className={`${styles.expandBtn} ${isExpanded ? styles.expandBtnOpen : ''}`}
                          onClick={() => toggleExpandRow(product.id)}
                          aria-expanded={isExpanded}
                        >
                          <span>
                            {isExpanded
                              ? t.hideSubmodels
                              : t.viewSubmodels(uniqueSubmodels.length)}
                          </span>
                          {matchedSubmodels.size > 0 && (
                            <span className={styles.matchPill}>
                              {t.matchedBadge(matchedSubmodels.size)}
                            </span>
                          )}
                          <ChevronIcon open={isExpanded} />
                        </button>
                      </td>

                      <td className={styles.actionsCell}>
                        <div className={styles.actionStack}>
                          {product.resourceModel ? (
                            <Link
                              className={`${styles.actionBtn} ${styles.actionBtnDownload}`}
                              to={getResourceHref(product.resourceModel)}
                            >
                              <DownloadIcon />
                              <span>{t.downloadResource}</span>
                            </Link>
                          ) : (
                            <a
                              className={`${styles.actionBtn} ${styles.actionBtnMuted}`}
                              href={`mailto:support@sensing-world.com?subject=${encodeURIComponent(
                                `${t.requestEmailSubject}: ${product.model}`
                              )}`}
                            >
                              <span>{t.contactSupport}</span>
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr className={styles.detailRow}>
                        <td colSpan={CERTIFICATIONS.length + 3} className={styles.detailCell}>
                          <div className={styles.detailInner}>
                            {(hasNote || hasRelatedDocs) && (
                              <div className={styles.detailNote}>
                                {hasNote && <span>{product.note[locale]}</span>}
                                {product.replacementModel && (
                                  <>
                                    {' '}
                                    <Link to={getResourceHref(product.replacementModel)}>
                                      {t.replacementLink(product.replacementModel)} →
                                    </Link>
                                  </>
                                )}
                                {product.extraResourceModel && (
                                  <>
                                    {' '}
                                    <Link to={getResourceHref(product.extraResourceModel)}>
                                      {t.extraResourceLink(product.extraResourceModel)} →
                                    </Link>
                                  </>
                                )}
                                {hasRelatedDocs && (
                                  <div className={styles.relatedDocsLine}>
                                    <span>{t.relatedDocsLabel}</span>
                                    {product.relatedDocs.map((rd) => (
                                      <Link
                                        key={rd.path}
                                        className={styles.relatedDocLink}
                                        to={docLink(rd.path)}
                                      >
                                        {rd.label} →
                                      </Link>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}
                            <div className={styles.certDetailGrid}>
                              {CERTIFICATIONS.map((cert) => {
                                const list = product.certs[cert.key];
                                if (!Array.isArray(list) || list.length === 0) return null;
                                const certFile = product.certFiles?.[cert.key];
                                return (
                                  <div key={cert.key} className={styles.certDetailGroup}>
                                    <div className={styles.certDetailHeader}>
                                      <div className={styles.certDetailTitle}>
                                        <span className={styles.certMiniBadge}>{cert.label[locale]}</span>
                                        <span className={styles.certDetailCount}>
                                          {t.submodelHeading(cert.region[locale], list.length)}
                                        </span>
                                      </div>
                                      {certFile ? (
                                        <button
                                          type="button"
                                          className={styles.certDetailDownloadBtn}
                                          onClick={() => handleCertDownloadRequest(product, cert)}
                                        >
                                          <DownloadIcon size={12} />
                                          <span>{t.certPdfBtn}</span>
                                        </button>
                                      ) : (
                                        <a
                                          className={styles.certDetailMailLink}
                                          href={`mailto:support@sensing-world.com?subject=${encodeURIComponent(
                                            `${t.requestEmailSubject}: ${product.model} (${cert.code})`
                                          )}`}
                                        >
                                          {t.requestReportBtn}
                                        </a>
                                      )}
                                    </div>
                                    <div className={styles.submodelChips}>
                                      {list.map((sub) => {
                                        const isHit = matchedSubmodels.has(sub);
                                        return (
                                          <code
                                            key={`${cert.key}-${sub}`}
                                            className={`${styles.submodelChip} ${
                                              isHit ? styles.submodelChipHit : ''
                                            }`}
                                          >
                                            {sub}
                                          </code>
                                        );
                                      })}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Certificate Request Banner */}
      <section className={styles.requestBanner}>
        <div className={styles.requestCopy}>
          <h3>{t.requestTitle}</h3>
          <p>{t.requestDesc}</p>
        </div>
        <div className={styles.requestActions}>
          <a
            className={styles.requestPrimaryBtn}
            href={`mailto:support@sensing-world.com?subject=${encodeURIComponent(
              t.requestEmailSubject
            )}`}
          >
            {t.requestCta}
          </a>
          <Link className={styles.requestSecondaryBtn} to={docLink('/docs/4_0_Resources')}>
            {t.resourcesCta} →
          </Link>
        </div>
      </section>

      {showAuthModal && (
        <CertAuthModal
          t={t}
          pendingCert={pendingCert}
          onSubmit={handleRegisterSubmit}
          onClose={() => {
            setShowAuthModal(false);
            setPendingCert(null);
          }}
        />
      )}

      {/* Visually hidden static index of all covered sub-models so local search indexes every sub-model */}
      <div className={styles.srOnlySearchIndex} aria-hidden="true">
        {products.map((p) => (
          <span key={`idx-${p.id}`}>
            {p.model} {(p.aliases || []).join(' ')} {getUniqueSubmodels(p.certs).join(' ')}{' '}
          </span>
        ))}
      </div>
    </div>
  );
}

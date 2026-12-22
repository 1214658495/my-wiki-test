import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation } from '@docusaurus/router';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import Papa from 'papaparse';
import styles from './DownloadCenter.module.css';

const OSS_BASE_URL = 'https://sgword-service.oss-cn-heyuan.aliyuncs.com/';
const OSS_INTRINSICS_BASE_URL = `${OSS_BASE_URL}intrinsics/`;
const OSS_MODELS_CSV_URL = `${OSS_BASE_URL}configs/models.csv`;
const LEAD_API_URL = 'https://ai-api.sensing-world.com/api/lead';
const REGISTERED_USER_KEY = 'sensing_registered_user';

const POPULAR_MODELS = [
  'Astra S56D',
  'Astra S56Y',
  'Astra S36A',
  'Astra S56C',
  'SYW2G',
  'SHW5G',
  'M3A',
  'SG3S-ISX031C',
  'TRD1 G2A',
  'PANDA',
];

const TEXT = {
  en: {
    modelTabTitle: 'Search by Product Model',
    modelTabDesc: 'Datasheets, 3D models, SerDes init scripts & image samples',
    snTabTitle: 'Search by SN (Intrinsics)',
    snTabDesc: 'Download the unit-specific factory calibration (.txt) file',
    modelPlaceholder: 'Enter model or keyword (e.g., Astra S56D, ISX031, TRD1 G2A)',
    snPlaceholder: 'Enter full camera SN (e.g., H190S-E01220525)',
    searchBtn: 'Search',
    searchingBtn: 'Searching...',
    clearAria: 'Clear search',
    popularLabel: 'Popular:',
    browseAll: (count) => (count > 0 ? `Browse all (${count})` : 'Browse all models'),
    snHelperText: 'Standard GMSL cameras from 2023 onward (SN year code F / G / H / I) are factory calibrated by default.',
    snGuideLink: 'View Intrinsic Parameters Guide →',
    snGuideHref: '/docs/1_1_Serdes_Camera/GMSL_Camera/Getting_Started/Camera_Intrinsic_Parameters',
    emptyKeyword: 'Please enter a product model keyword or SN code.',
    loadDbError: 'Unable to load the product database. Please try again later.',
    networkError: 'Network request failed. Please check your connection or contact technical support.',
    noModelTitle: 'No matching product model found',
    noModelHint: 'Try a shorter keyword (such as "S56", "ISX031", or "TRD1"), or click "Browse all" above.',
    noSnTitle: (sn) => `No online intrinsic file found for SN [${sn}]`,
    noSnTips: [
      'Double-check the SN printed on the camera housing label (case-insensitive, no spaces).',
      'Standard GMSL units manufactured before 2023 (year code D / E) were calibrated only on request.',
      'You can also read intrinsics directly from the camera via I2C using our guide, or email support@sensing-world.com with your model and SN.',
    ],
    resultsHeading: (isAll) => (isAll ? 'All Product Resources' : 'Matching Product Resources'),
    resultsCount: (n) => `${n} ${n === 1 ? 'model' : 'models'}`,
    discontinued: 'Discontinued',
    previewPdf: 'Preview PDF',
    previewShort: 'Preview',
    datasheet: 'Datasheet',
    datasheetEn: 'Datasheet (EN)',
    datasheetZh: 'Datasheet (CN)',
    model3d: '3D Model',
    initScript: 'SerDes Init Script',
    imageSamples: 'Image Samples',
    sourceCode: 'Source Code',
    noFilesYet: 'No downloadable files listed for this model yet.',
    snFoundTitle: 'Intrinsic calibration file is ready',
    snFoundLabel: 'Serial Number (SN):',
    snDownloadBtn: 'Download Intrinsic File (.txt)',
    snDownloadingBtn: 'Downloading...',
    downloadTxtFailed: 'Failed to download the intrinsic file. Please try again or contact support@sensing-world.com.',
    userVerified: (name, email) => `Download access unlocked as ${name} (${email})`,
    resetUser: 'Change details',
    modalTitle: 'Access Product Resources',
    modalSubtitle: 'Share your contact details once to unlock all SENSING datasheets, 3D models, and configuration files.',
    nameLabel: 'Name',
    namePlaceholder: 'Your full name',
    companyLabel: 'Company',
    companyPlaceholder: 'Your company or organization',
    emailLabel: 'Work Email',
    emailPlaceholder: 'name@company.com',
    submitBtn: 'Unlock & Download',
    submittingBtn: 'Submitting...',
    cancelBtn: 'Cancel',
    closeAria: 'Close dialog',
  },
  'zh-Hans': {
    modelTabTitle: '按产品型号查找',
    modelTabDesc: '规格书 · 3D 数模 · 初始化脚本 · 样张',
    snTabTitle: '按序列号（SN）查内参',
    snTabDesc: '下载该台摄像头专属的出厂标定文件（.txt）',
    modelPlaceholder: '输入型号或关键词（如 Astra S56D、ISX031、TRD1 G2A）',
    snPlaceholder: '输入机身标签完整 SN 码（如 H190S-E01220525）',
    searchBtn: '查询',
    searchingBtn: '查询中...',
    clearAria: '清空输入',
    popularLabel: '常用型号：',
    browseAll: (count) => (count > 0 ? `浏览全部（${count}）` : '浏览全部型号'),
    snHelperText: '常规 GMSL 摄像头自 2023 年（SN 年份字母 F / G / H / I）起默认出厂标定内参。',
    snGuideLink: '查看摄像头内参完整指南 →',
    snGuideHref: '/zh-Hans/docs/1_1_Serdes_Camera/GMSL_Camera/Getting_Started/Camera_Intrinsic_Parameters',
    emptyKeyword: '请输入产品型号关键词或设备 SN 码。',
    loadDbError: '暂时无法加载产品资源清单，请稍后重试。',
    networkError: '网络请求失败，请检查网络连接或联系技术支持。',
    noModelTitle: '未找到匹配的产品型号',
    noModelHint: '建议缩短关键词重试（例如输入 S56、ISX031、TRD1），或点击上方「浏览全部」直接查找。',
    noSnTitle: (sn) => `未在线查到 SN [${sn}] 对应的内参文件`,
    noSnTips: [
      '请核对机身白色标签上的完整 SN 码是否拼写无误（不区分大小写，无需空格）。',
      '2023 年之前（年份字母 D / E）生产的常规 GMSL 摄像头默认未出厂标定。',
      '您也可参照《摄像头内参指南》直接通过 I2C 从设备内部读取，或发送型号与 SN 至 support@sensing-world.com。',
    ],
    resultsHeading: (isAll) => (isAll ? '全部产品资源' : '匹配到的产品资源'),
    resultsCount: (n) => `共 ${n} 个型号`,
    discontinued: '已停产',
    previewPdf: '在线预览',
    previewShort: '预览',
    datasheet: '规格书',
    datasheetEn: '规格书（英文）',
    datasheetZh: '规格书（中文）',
    model3d: '3D 数模',
    initScript: 'SerDes 初始化脚本',
    imageSamples: '图像样张',
    sourceCode: '参考源码',
    noFilesYet: '该型号暂未上传可下载文件。',
    snFoundTitle: '已找到对应的出厂内参文件',
    snFoundLabel: '设备序列号（SN）：',
    snDownloadBtn: '下载内参文件 (.txt)',
    snDownloadingBtn: '正在下载...',
    downloadTxtFailed: '内参文件下载失败，请稍后重试或联系 support@sensing-world.com。',
    userVerified: (name, email) => `已解锁资源下载权限：${name}（${email}）`,
    resetUser: '更换信息',
    modalTitle: '获取产品技术资源',
    modalSubtitle: '填写一次联系信息即可解锁全部规格书、3D 数模与初始化脚本下载，无需重复登记。',
    nameLabel: '姓名',
    namePlaceholder: '请输入您的姓名',
    companyLabel: '公司 / 机构',
    companyPlaceholder: '请输入公司或团队名称',
    emailLabel: '工作邮箱',
    emailPlaceholder: 'name@company.com',
    submitBtn: '确认并下载',
    submittingBtn: '提交中...',
    cancelBtn: '取消',
    closeAria: '关闭弹窗',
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

function normalizeOssResourceUrl(raw, defaultPrefix) {
  let s = String(raw || '').replace(/[\r\n]+/g, '').trim();
  if (!s) return '';
  const mdMatch = s.match(/^\[[^\]]*\]\((https?:\/\/[^)]+)\)$/);
  if (mdMatch) s = mdMatch[1].trim();
  if (s.startsWith('http://docs.sensing-world.com/')) {
    s = OSS_BASE_URL + s.slice('http://docs.sensing-world.com/'.length);
  }
  if (!/^https?:\/\//i.test(s)) {
    s = s.replace(/^\/+/, '');
    if (!s.includes('/') && defaultPrefix) {
      s = `${defaultPrefix}${s}`;
    }
    const encoded = s
      .split('/')
      .map((seg) => {
        try {
          return encodeURIComponent(decodeURIComponent(seg));
        } catch {
          return encodeURIComponent(seg);
        }
      })
      .join('/');
    return OSS_BASE_URL + encoded;
  }
  return s.replace(/ /g, '%20');
}

function normalizeModelRow(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const modelName = String(raw.modelName || raw['产品型号'] || '').trim();
  if (!modelName) return null;

  let description = String(raw.description || raw['产品简介'] || '').trim();
  const discFlag = String(raw.discontinued || raw['已停产'] || '')
    .trim()
    .toLowerCase();
  const isDiscChecked = ['true', '1', 'yes', 'y', '是', '已停产', '停产', '✓', '☑', '√', '勾选', '已勾选'].includes(
    discFlag
  );
  if (isDiscChecked && !/discontinued|停产/i.test(description)) {
    description = description
      ? `${description.replace(/[.。]+$/, '')}. Discontinued`
      : 'Discontinued';
  }

  const sortRaw = raw['排序'] ?? raw.sortOrder ?? '';
  const sortOrder = sortRaw !== '' && !Number.isNaN(Number(sortRaw)) ? Number(sortRaw) : null;

  return {
    modelName,
    description,
    datasheetUrl: normalizeOssResourceUrl(
      raw.datasheetUrl || raw['规格书链接'] || '',
      'datasheet/huojiaDatasheet/'
    ),
    datasheetZhUrl: normalizeOssResourceUrl(
      raw.datasheetZhUrl || raw['规格书(中文)'] || raw['规格书（中文）'] || '',
      'datasheet/huojiaDatasheet/'
    ),
    datasheetEnUrl: normalizeOssResourceUrl(
      raw.datasheetEnUrl || raw['规格书(英文)'] || raw['规格书（英文）'] || '',
      'datasheet/huojiaDatasheet/'
    ),
    model3dUrl: normalizeOssResourceUrl(
      raw.model3dUrl || raw['3D数模链接'] || '',
      '3d-models/'
    ),
    registerConfigUrl: normalizeOssResourceUrl(
      raw.registerConfigUrl || raw['SerDes初始化脚本'] || '',
      'serdesConfigs/'
    ),
    imageSamplesUrl: normalizeOssResourceUrl(
      raw.imageSamplesUrl || raw['图像样张链接'] || '',
      'samples/'
    ),
    sourceCodeUrl: normalizeOssResourceUrl(
      raw.sourceCodeUrl || raw['参考源码链接'] || '',
      'sourceCode/'
    ),
    _sortOrder: sortOrder,
  };
}

function getPdfPreviewUrl(rawUrl, isZh) {
  if (!rawUrl || !rawUrl.startsWith(OSS_BASE_URL)) return null;
  const relPath = rawUrl.slice(OSS_BASE_URL.length);
  if (!/^[\w\-./%]+\.pdf$/i.test(relPath) || relPath.includes('..') || relPath.startsWith('/')) {
    return null;
  }
  const base = isZh ? '/zh-Hans/pdf-viewer' : '/pdf-viewer';
  return `${base}?file=${encodeURIComponent(relPath)}`;
}

function getDatasheetEntries(item, isZh, t) {
  const zhUrl = (item.datasheetZhUrl || '').trim();
  const enUrl = (item.datasheetEnUrl || '').trim();
  const entries = [];

  if (zhUrl || enUrl) {
    const ordered = isZh
      ? [
          { key: 'zh', url: zhUrl, label: t.datasheetZh, leadTag: 'Datasheet-CN' },
          { key: 'en', url: enUrl, label: t.datasheetEn, leadTag: 'Datasheet-EN' },
        ]
      : [
          { key: 'en', url: enUrl, label: t.datasheetEn, leadTag: 'Datasheet-EN' },
          { key: 'zh', url: zhUrl, label: t.datasheetZh, leadTag: 'Datasheet-CN' },
        ];
    for (const entry of ordered) {
      if (entry.url) {
        entries.push({
          ...entry,
          primary: entries.length === 0,
          previewUrl: getPdfPreviewUrl(entry.url, isZh),
        });
      }
    }
    return entries;
  }

  const legacyUrl = (item.datasheetUrl || '').trim();
  if (legacyUrl) {
    entries.push({
      key: 'default',
      url: legacyUrl,
      label: t.datasheet,
      leadTag: 'Datasheet',
      primary: true,
      previewUrl: getPdfPreviewUrl(legacyUrl, isZh),
    });
  }
  return entries;
}

function filterAndSortModels(models, query) {
  const tokens = query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  if (tokens.length === 0) return [];

  const fullLower = query.trim().toLowerCase();
  const scored = [];

  for (const item of models) {
    const name = (item.modelName || '').trim();
    if (!name) continue;
    const desc = (item.description || '').trim();
    const nameLower = name.toLowerCase();
    const combined = `${nameLower} ${desc.toLowerCase()}`;

    if (!tokens.every((token) => combined.includes(token))) continue;

    let rank = 4;
    if (nameLower === fullLower) rank = 0;
    else if (nameLower.startsWith(fullLower)) rank = 1;
    else if (nameLower.includes(fullLower)) rank = 2;
    else if (tokens.every((token) => nameLower.includes(token))) rank = 3;

    scored.push({ item, rank });
  }

  scored.sort((a, b) => a.rank - b.rank || a.item.modelName.localeCompare(b.item.modelName));
  return scored.map((entry) => entry.item);
}

function SearchIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}

function ModelIcon() {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
      <path d="m3.3 7 8.7 5 8.7-5" />
      <path d="M12 22V12" />
    </svg>
  );
}

function SnIcon() {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 7V5a2 2 0 0 1 2-2h2" />
      <path d="M17 3h2a2 2 0 0 1 2 2v2" />
      <path d="M21 17v2a2 2 0 0 1-2 2h-2" />
      <path d="M7 21H5a2 2 0 0 1-2-2v-2" />
      <path d="M7 8v8" />
      <path d="M11 8v8" />
      <path d="M15 8v8" />
      <path d="M17 8v8" />
    </svg>
  );
}

function DocIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
      <polyline points="14 2 14 8 20 8" />
    </svg>
  );
}

function EyeIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" x2="12" y1="15" y2="3" />
    </svg>
  );
}

function UserRegistrationModal({ t, onSubmit, onClose }) {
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
      aria-labelledby="dc-reg-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={styles.modalDialog}>
        <div className={styles.modalHeader}>
          <h3 id="dc-reg-title" className={styles.modalTitle}>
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

export default function DownloadCenter() {
  const { i18n } = useDocusaurusContext();
  const isZh = i18n?.currentLocale === 'zh-Hans';
  const t = TEXT[isZh ? 'zh-Hans' : 'en'];
  const location = useLocation();

  const [searchType, setSearchType] = useState('model');
  const [keyword, setKeyword] = useState('');
  const [loading, setLoading] = useState(false);
  const [downloadingSn, setDownloadingSn] = useState(false);
  const [results, setResults] = useState(null);
  const [browsingAll, setBrowsingAll] = useState(false);
  const [snFound, setSnFound] = useState(null);
  const [notFoundSn, setNotFoundSn] = useState('');
  const [notFoundModel, setNotFoundModel] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [pendingDownload, setPendingDownload] = useState(null);
  const [registeredUser, setRegisteredUser] = useState(null);
  const [cachedModels, setCachedModels] = useState(null);

  const modelsPromiseRef = useRef(null);
  const modelsRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    setRegisteredUser(safeReadRegisteredUser());
  }, []);

  const loadModels = useCallback(async () => {
    if (modelsRef.current) return modelsRef.current;
    if (modelsPromiseRef.current) return modelsPromiseRef.current;

    const promise = (async () => {
      const res = await fetch(`${OSS_MODELS_CSV_URL}?t=${Date.now()}`);
      if (!res.ok) {
        throw new Error('DB_LOAD_FAILED');
      }
      const rawText = await res.text();
      const csvText = rawText.replace(/^\uFEFF/, '');
      const parsed = Papa.parse(csvText, {
        header: true,
        skipEmptyLines: true,
        transformHeader: (h) => h.trim(),
        transform: (v) => (typeof v === 'string' ? v.trim() : v),
      });
      const valid = (parsed.data || [])
        .map(normalizeModelRow)
        .filter(Boolean);
      if (valid.some((r) => r._sortOrder !== null)) {
        valid.sort((a, b) => {
          const sa = a._sortOrder === null ? Number.MAX_SAFE_INTEGER : a._sortOrder;
          const sb = b._sortOrder === null ? Number.MAX_SAFE_INTEGER : b._sortOrder;
          return sa - sb;
        });
      }
      modelsRef.current = valid;
      setCachedModels(valid);
      return valid;
    })().catch((err) => {
      modelsPromiseRef.current = null;
      throw err;
    });

    modelsPromiseRef.current = promise;
    return promise;
  }, []);

  // Preload the compact models CSV in background for instant search response.
  useEffect(() => {
    loadModels().catch(() => {
      // Silently ignore on initial mount; search click will retry and surface error.
    });
  }, [loadModels]);

  const resetFeedback = () => {
    setErrorMsg('');
    setNotFoundModel(false);
    setNotFoundSn('');
  };

  const handleTabSwitch = (type) => {
    setSearchType(type);
    setKeyword('');
    setResults(null);
    setBrowsingAll(false);
    setSnFound(null);
    resetFeedback();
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
      console.warn('Failed to log download record:', err);
    }
  };

  const forceDownloadTxt = async (url, filename) => {
    setDownloadingSn(true);
    setErrorMsg('');
    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = blobUrl;
      a.download = `${filename}.txt`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(blobUrl);
      document.body.removeChild(a);
    } catch (err) {
      console.error('SN txt download failed:', err);
      setErrorMsg(t.downloadTxtFailed);
    } finally {
      setDownloadingSn(false);
    }
  };

  const handleDownloadRequest = (url, fileName, directDownload = false) => {
    const user = safeReadRegisteredUser();

    if (user || directDownload) {
      if (user) {
        logDownloadToBackend(user, fileName);
      }
      if (directDownload) {
        forceDownloadTxt(url, fileName);
      } else {
        window.open(url, '_blank', 'noopener,noreferrer');
      }
    } else {
      setPendingDownload({ url, fileName, directDownload });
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

    if (pendingDownload) {
      await logDownloadToBackend(userInfo, pendingDownload.fileName);
      if (pendingDownload.directDownload) {
        forceDownloadTxt(pendingDownload.url, pendingDownload.fileName);
      } else {
        window.open(pendingDownload.url, '_blank', 'noopener,noreferrer');
      }
      setPendingDownload(null);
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

  const runModelSearch = useCallback(
    async (queryText) => {
      const kw = queryText.trim();
      if (!kw) {
        setResults(null);
        setBrowsingAll(false);
        setNotFoundModel(false);
        setErrorMsg(t.emptyKeyword);
        return;
      }

      setLoading(true);
      resetFeedback();
      setBrowsingAll(false);
      setSnFound(null);

      try {
        const models = await loadModels();
        const matched = filterAndSortModels(models, kw);
        if (matched.length > 0) {
          setResults(matched);
        } else {
          setResults(null);
          setNotFoundModel(true);
        }
      } catch (error) {
        console.error(error);
        setResults(null);
        setErrorMsg(error.message === 'DB_LOAD_FAILED' ? t.loadDbError : t.networkError);
      } finally {
        setLoading(false);
      }
    },
    [loadModels, t.emptyKeyword, t.loadDbError, t.networkError]
  );

  const runSnSearch = useCallback(
    async (snText) => {
      const cleanSn = snText.trim().toUpperCase();
      if (!cleanSn) {
        setSnFound(null);
        setNotFoundSn('');
        setErrorMsg(t.emptyKeyword);
        return;
      }

      setLoading(true);
      resetFeedback();
      setResults(null);
      setBrowsingAll(false);
      setSnFound(null);

      try {
        const targetUrl = `${OSS_INTRINSICS_BASE_URL}${encodeURIComponent(cleanSn)}.txt`;
        const response = await fetch(targetUrl, { method: 'HEAD' });
        if (response.ok) {
          setSnFound({ sn: cleanSn, url: targetUrl });
        } else {
          setNotFoundSn(cleanSn);
        }
      } catch (error) {
        console.error(error);
        setErrorMsg(t.networkError);
      } finally {
        setLoading(false);
      }
    },
    [t.emptyKeyword, t.networkError]
  );

  const handleBrowseAll = async () => {
    setLoading(true);
    resetFeedback();
    setSnFound(null);
    setKeyword('');
    try {
      const models = await loadModels();
      setResults(models);
      setBrowsingAll(true);
    } catch (error) {
      console.error(error);
      setErrorMsg(error.message === 'DB_LOAD_FAILED' ? t.loadDbError : t.networkError);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    if (searchType === 'model') {
      runModelSearch(keyword);
    } else {
      runSnSearch(keyword);
    }
  };

  const handleKeywordChange = (value) => {
    setKeyword(value);
    if (searchType === 'model') {
      const trimmed = value.trim();
      if (!trimmed) {
        setResults(null);
        setBrowsingAll(false);
        resetFeedback();
        return;
      }
      if (modelsRef.current) {
        const matched = filterAndSortModels(modelsRef.current, trimmed);
        setBrowsingAll(false);
        setErrorMsg('');
        if (matched.length > 0) {
          setResults(matched);
          setNotFoundModel(false);
        } else {
          setResults(null);
          setNotFoundModel(true);
        }
      }
    } else if (!value.trim()) {
      setSnFound(null);
      resetFeedback();
    }
  };

  // Deep link support:
  //   ?model=<modelName> -> model tab + auto search
  //   ?sn=<SN>           -> SN tab + auto search
  //   ?tab=sn|model      -> switch to target tab directly
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const modelParam = params.get('model');
    const snParam = params.get('sn');
    const tabParam = (params.get('tab') || '').toLowerCase();

    if (snParam) {
      setSearchType('sn');
      setKeyword(snParam);
      runSnSearch(snParam);
      return;
    }

    if (modelParam) {
      setSearchType('model');
      setKeyword(modelParam);
      runModelSearch(modelParam);
      return;
    }

    if (tabParam === 'sn') {
      setSearchType('sn');
      setKeyword('');
      setResults(null);
      setBrowsingAll(false);
      setSnFound(null);
      resetFeedback();
      setTimeout(() => inputRef.current?.focus(), 60);
    } else if (tabParam === 'model') {
      setSearchType('model');
    }
  }, [location.search, runModelSearch, runSnSearch]);

  return (
    <div className={styles.container}>
      <div className={styles.modeGrid} role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={searchType === 'model'}
          className={`${styles.modeCard} ${searchType === 'model' ? styles.modeCardActive : ''}`}
          onClick={() => handleTabSwitch('model')}
        >
          <span className={styles.modeIcon}>
            <ModelIcon />
          </span>
          <span className={styles.modeBody}>
            <span className={styles.modeTitle}>{t.modelTabTitle}</span>
            <span className={styles.modeDesc}>{t.modelTabDesc}</span>
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={searchType === 'sn'}
          className={`${styles.modeCard} ${searchType === 'sn' ? styles.modeCardActive : ''}`}
          onClick={() => handleTabSwitch('sn')}
        >
          <span className={styles.modeIcon}>
            <SnIcon />
          </span>
          <span className={styles.modeBody}>
            <span className={styles.modeTitle}>{t.snTabTitle}</span>
            <span className={styles.modeDesc}>{t.snTabDesc}</span>
          </span>
        </button>
      </div>

      <div className={styles.searchRow}>
        <div className={styles.inputWrap}>
          <span className={styles.inputIcon}>
            <SearchIcon />
          </span>
          <input
            ref={inputRef}
            type="text"
            className={styles.searchInput}
            value={keyword}
            onChange={(e) => handleKeywordChange(e.target.value)}
            placeholder={searchType === 'model' ? t.modelPlaceholder : t.snPlaceholder}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSearch();
            }}
          />
          {keyword && (
            <button
              type="button"
              className={styles.clearBtn}
              onClick={() => handleKeywordChange('')}
              aria-label={t.clearAria}
            >
              ✕
            </button>
          )}
        </div>
        <button
          type="button"
          className={styles.searchBtn}
          onClick={handleSearch}
          disabled={loading}
        >
          {loading ? t.searchingBtn : t.searchBtn}
        </button>
      </div>

      {searchType === 'model' ? (
        <div className={styles.quickBar}>
          <span className={styles.quickLabel}>{t.popularLabel}</span>
          {POPULAR_MODELS.map((model) => (
            <button
              key={model}
              type="button"
              className={styles.chip}
              onClick={() => {
                setKeyword(model);
                runModelSearch(model);
              }}
            >
              {model}
            </button>
          ))}
          <button
            type="button"
            className={`${styles.chip} ${styles.chipBrowse}`}
            onClick={handleBrowseAll}
          >
            {t.browseAll(cachedModels ? cachedModels.length : 0)}
          </button>
        </div>
      ) : (
        <div className={styles.snHelper}>
          <span>{t.snHelperText}</span>
          <a href={t.snGuideHref}>{t.snGuideLink}</a>
        </div>
      )}

      {errorMsg && (
        <div className={`${styles.feedbackBox} ${styles.feedbackError}`} role="alert">
          {errorMsg}
        </div>
      )}

      {notFoundModel && (
        <div className={`${styles.feedbackBox} ${styles.feedbackWarn}`} role="status">
          <p className={styles.feedbackTitle}>{t.noModelTitle}</p>
          <div>{t.noModelHint}</div>
        </div>
      )}

      {notFoundSn && (
        <div className={`${styles.feedbackBox} ${styles.feedbackWarn}`} role="status">
          <p className={styles.feedbackTitle}>{t.noSnTitle(notFoundSn)}</p>
          <ul className={styles.feedbackList}>
            {t.noSnTips.map((tip, idx) => (
              <li key={idx}>{tip}</li>
            ))}
          </ul>
          <div style={{ marginTop: '0.65rem' }}>
            <a href={t.snGuideHref}>{t.snGuideLink}</a>
          </div>
        </div>
      )}

      {results && results.length > 0 && (
        <div className={styles.resultsWrap}>
          <div className={styles.resultsHeader}>
            <h3 className={styles.resultsTitle}>{t.resultsHeading(browsingAll)}</h3>
            <span className={styles.resultsCount}>{t.resultsCount(results.length)}</span>
          </div>
          <div className={styles.resultList}>
            {results.map((item, index) => {
              const isDiscontinued = /discontinued|停产/i.test(item.description || '');
              const datasheets = getDatasheetEntries(item, isZh, t);
              const hasAnyFile = Boolean(
                datasheets.length > 0 ||
                  item.model3dUrl ||
                  item.registerConfigUrl ||
                  item.imageSamplesUrl ||
                  item.sourceCodeUrl
              );

              return (
                <div key={`${item.modelName}-${index}`} className={styles.resultCard}>
                  <div className={styles.resultTop}>
                    <span className={styles.modelName}>{item.modelName}</span>
                    {isDiscontinued && (
                      <span className={styles.discontinuedTag}>{t.discontinued}</span>
                    )}
                  </div>
                  {item.description && <p className={styles.modelDesc}>{item.description}</p>}

                  {hasAnyFile ? (
                    <div className={styles.resourceActions}>
                      {datasheets.map((ds) =>
                        ds.previewUrl ? (
                          <span
                            key={ds.key}
                            className={`${styles.resBtnGroup} ${
                              ds.primary ? styles.resBtnGroupPrimary : ''
                            }`}
                          >
                            <button
                              type="button"
                              className={styles.resGroupMain}
                              onClick={() =>
                                handleDownloadRequest(ds.url, `${item.modelName}-${ds.leadTag}`)
                              }
                            >
                              <DocIcon />
                              {ds.label}
                            </button>
                            <button
                              type="button"
                              className={styles.resGroupPreview}
                              title={`${ds.label} · ${t.previewPdf}`}
                              onClick={() =>
                                handleDownloadRequest(
                                  ds.previewUrl,
                                  `${item.modelName}-${ds.leadTag}-Preview`
                                )
                              }
                            >
                              <EyeIcon />
                              {t.previewShort}
                            </button>
                          </span>
                        ) : (
                          <button
                            key={ds.key}
                            type="button"
                            className={`${styles.resBtn} ${
                              ds.primary ? styles.resBtnPrimary : ''
                            }`}
                            onClick={() =>
                              handleDownloadRequest(ds.url, `${item.modelName}-${ds.leadTag}`)
                            }
                          >
                            <DocIcon />
                            {ds.label}
                          </button>
                        )
                      )}
                      {item.model3dUrl && (
                        <button
                          type="button"
                          className={styles.resBtn}
                          onClick={() =>
                            handleDownloadRequest(item.model3dUrl, `${item.modelName}-3DModel`)
                          }
                        >
                          <DownloadIcon />
                          {t.model3d}
                        </button>
                      )}
                      {item.registerConfigUrl && (
                        <button
                          type="button"
                          className={styles.resBtn}
                          onClick={() =>
                            handleDownloadRequest(
                              item.registerConfigUrl,
                              `${item.modelName}-SerDesInit`
                            )
                          }
                        >
                          <DownloadIcon />
                          {t.initScript}
                        </button>
                      )}
                      {item.imageSamplesUrl && (
                        <button
                          type="button"
                          className={styles.resBtn}
                          onClick={() =>
                            handleDownloadRequest(
                              item.imageSamplesUrl,
                              `${item.modelName}-ImageSamples`
                            )
                          }
                        >
                          <DownloadIcon />
                          {t.imageSamples}
                        </button>
                      )}
                      {item.sourceCodeUrl && (
                        <button
                          type="button"
                          className={styles.resBtn}
                          onClick={() =>
                            handleDownloadRequest(
                              item.sourceCodeUrl,
                              `${item.modelName}-SourceCode`
                            )
                          }
                        >
                          <DownloadIcon />
                          {t.sourceCode}
                        </button>
                      )}
                    </div>
                  ) : (
                    <span className={styles.noFilesHint}>{t.noFilesYet}</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {snFound && (
        <div className={styles.snSuccessCard} role="status">
          <div className={styles.snSuccessHead}>
            <div>
              <p className={styles.snSuccessTitle}>{t.snFoundTitle}</p>
              <p className={styles.snSuccessMeta}>
                <strong>{t.snFoundLabel}</strong> <code>{snFound.sn}</code>
              </p>
            </div>
            <button
              type="button"
              className={styles.snDownloadBtn}
              disabled={downloadingSn}
              onClick={() => handleDownloadRequest(snFound.url, snFound.sn, true)}
            >
              <DownloadIcon />
              {downloadingSn ? t.snDownloadingBtn : t.snDownloadBtn}
            </button>
          </div>
        </div>
      )}

      {registeredUser && (
        <div className={styles.userStrip}>
          <span className={styles.userStatus}>
            <span className={styles.userDot} aria-hidden="true" />
            {t.userVerified(registeredUser.name, registeredUser.email)}
          </span>
          <button type="button" className={styles.resetUserBtn} onClick={handleResetUser}>
            {t.resetUser}
          </button>
        </div>
      )}

      {showAuthModal && (
        <UserRegistrationModal
          t={t}
          onSubmit={handleRegisterSubmit}
          onClose={() => {
            setShowAuthModal(false);
            setPendingDownload(null);
          }}
        />
      )}
    </div>
  );
}

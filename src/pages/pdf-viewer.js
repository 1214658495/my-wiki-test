import React, { useCallback, useEffect, useRef, useState } from 'react';
import Layout from '@theme/Layout';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import { useLocation } from '@docusaurus/router';
import styles from './pdf-viewer.module.css';

// 站内 PDF 预览页: /pdf-viewer?file=datasheet/huojiaDatasheet/<name>.pdf
// OSS 默认域名对 PDF 强制 Content-Disposition: attachment, 浏览器无法直接预览,
// 因此这里通过 CORS 拉取文件, 用 pdf.js 按可视区域懒渲染到页面中.
// 只接受 OSS bucket 内的相对路径, 不接受任意外部 URL.
const OSS_BASE = 'https://sgword-service.oss-cn-heyuan.aliyuncs.com/';
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.25;

const TEXT = {
  en: {
    title: 'Datasheet Preview',
    loading: 'Loading PDF document…',
    loadingHint: 'Large datasheets are rendered page by page as you scroll.',
    missingTitle: 'No PDF File Specified',
    missing: 'Add a valid ?file= parameter pointing to a SENSING datasheet PDF.',
    invalidTitle: 'Invalid File Path',
    invalid: 'Only relative .pdf paths inside the SENSING resource bucket are supported.',
    failedTitle: 'Unable to Preview PDF',
    failed: 'The PDF could not be rendered in the browser. You can retry or download the file directly.',
    retry: 'Retry',
    download: 'Download PDF',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    resetZoom: 'Reset zoom to 100%',
    prevPage: 'Previous page',
    nextPage: 'Next page',
    pageOf: (cur, total) => `${cur} / ${total}`,
    renderingPage: (n) => `Rendering page ${n}…`,
    pageTag: (n) => `P.${n}`,
  },
  'zh-Hans': {
    title: '规格书预览',
    loading: '正在加载 PDF 规格书…',
    loadingHint: '多页规格书将随滚动按需渲染，提升浏览流畅度。',
    missingTitle: '未指定 PDF 文件',
    missing: '请通过有效的 ?file= 参数指定需要预览的规格书路径。',
    invalidTitle: '文件路径无效',
    invalid: '仅支持预览森云资源库内的相对 .pdf 文件路径。',
    failedTitle: 'PDF 预览加载失败',
    failed: '浏览器未能完成在线渲染，您可以重试或直接下载原始 PDF 文件查看。',
    retry: '重新加载',
    download: '下载 PDF',
    zoomIn: '放大',
    zoomOut: '缩小',
    resetZoom: '重置为 100% 适配宽度',
    prevPage: '上一页',
    nextPage: '下一页',
    pageOf: (cur, total) => `第 ${cur} / ${total} 页`,
    renderingPage: (n) => `正在渲染第 ${n} 页…`,
    pageTag: (n) => `第 ${n} 页`,
  },
};

function safeDecodeFileName(rawName) {
  try {
    return decodeURIComponent(rawName);
  } catch {
    return rawName;
  }
}

function resolveFile(search) {
  const file = new URLSearchParams(search).get('file');
  if (!file) return { error: 'missing' };
  const trimmed = file.trim();
  // 仅允许 bucket 内的 .pdf 相对路径
  if (!/^[\w\-./%]+\.pdf$/i.test(trimmed) || trimmed.includes('..') || trimmed.startsWith('/')) {
    return { error: 'invalid' };
  }
  const rawName = trimmed.split('/').pop() || 'document.pdf';
  return { url: OSS_BASE + trimmed, name: safeDecodeFileName(rawName) };
}

function PdfPage({
  pdf,
  pageNumber,
  containerWidth,
  zoom,
  defaultAspect,
  t,
  onRegisterRef,
}) {
  const wrapperRef = useRef(null);
  const canvasRef = useRef(null);
  const renderedKeyRef = useRef('');
  const [isNearViewport, setIsNearViewport] = useState(pageNumber <= 2);
  const [rendered, setRendered] = useState(false);
  const [aspectRatio, setAspectRatio] = useState(defaultAspect || 1.414);

  useEffect(() => {
    onRegisterRef(pageNumber, wrapperRef.current);
    return () => onRegisterRef(pageNumber, null);
  }, [pageNumber, onRegisterRef]);

  useEffect(() => {
    const node = wrapperRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setIsNearViewport(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsNearViewport(true);
        } else {
          setIsNearViewport(false);
        }
      },
      { rootMargin: '500px 0px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const targetCssWidth = Math.max(240, Math.floor(containerWidth * zoom));
  const targetCssHeight = Math.max(200, Math.floor(targetCssWidth * aspectRatio));
  const dprSnapshot = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  const renderKey = `${targetCssWidth}:${dprSnapshot}`;

  useEffect(() => {
    if (!pdf || !isNearViewport || containerWidth <= 0) return undefined;
    if (renderedKeyRef.current === renderKey) return undefined;

    let cancelled = false;
    let renderTask = null;

    (async () => {
      try {
        const page = await pdf.getPage(pageNumber);
        if (cancelled) return;

        const base = page.getViewport({ scale: 1 });
        const pageAspect = base.height / base.width;
        setAspectRatio(pageAspect);

        const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        const scale = (containerWidth / base.width) * zoom;
        const viewport = page.getViewport({ scale: scale * dpr });

        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;

        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        canvas.style.width = `${Math.floor(viewport.width / dpr)}px`;
        canvas.style.height = `${Math.floor(viewport.height / dpr)}px`;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        renderTask = page.render({ canvasContext: ctx, viewport });
        await renderTask.promise;

        if (!cancelled) {
          renderedKeyRef.current = renderKey;
          setRendered(true);
        }
      } catch (err) {
        if (!cancelled && err?.name !== 'RenderingCancelledException') {
          console.error(`[pdf-viewer] page ${pageNumber} render error:`, err);
        }
      }
    })();

    return () => {
      cancelled = true;
      if (renderTask) {
        try {
          renderTask.cancel();
        } catch {
          // ignore cancellation errors
        }
      }
    };
  }, [pdf, pageNumber, isNearViewport, containerWidth, zoom, renderKey]);

  return (
    <div
      ref={wrapperRef}
      data-page-number={pageNumber}
      className={styles.pageFrame}
      style={{ width: `${targetCssWidth}px`, minHeight: `${targetCssHeight}px` }}
    >
      <canvas ref={canvasRef} className={styles.pageCanvas} />
      {!rendered && (
        <div className={styles.pagePlaceholder}>{t.renderingPage(pageNumber)}</div>
      )}
      <span className={styles.pageBadge}>{t.pageTag(pageNumber)}</span>
    </div>
  );
}

export default function PdfViewer() {
  const { i18n } = useDocusaurusContext();
  const t = TEXT[i18n.currentLocale] || TEXT.en;
  const location = useLocation();

  // SSR 阶段拿不到 query, 挂载后再解析, 避免 hydration 不一致
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const { url, name, error } = mounted ? resolveFile(location.search) : {};

  const hostRef = useRef(null);
  const pageRefs = useRef(new Map());

  const [pdf, setPdf] = useState(null);
  const [defaultAspect, setDefaultAspect] = useState(1.414);
  const [status, setStatus] = useState('loading');
  const [zoom, setZoom] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [containerWidth, setContainerWidth] = useState(0);
  const [reloadNonce, setReloadNonce] = useState(0);

  const registerPageRef = useCallback((pageNum, el) => {
    if (el) {
      pageRefs.current.set(pageNum, el);
    } else {
      pageRefs.current.delete(pageNum);
    }
  }, []);

  useEffect(() => {
    if (error) {
      setPdf(null);
      setStatus(error);
    }
  }, [error]);

  // 监听阅读容器宽度变化（防抖重绘）
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    const measure = () => {
      const nextWidth = Math.floor(host.clientWidth);
      if (nextWidth > 0) {
        setContainerWidth((prev) => (Math.abs(prev - nextWidth) > 8 ? nextWidth : prev || nextWidth));
      }
    };

    measure();

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }

    let timer = null;
    const ro = new ResizeObserver(() => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(measure, 160);
    });
    ro.observe(host);

    return () => {
      if (timer) clearTimeout(timer);
      ro.disconnect();
    };
  }, [mounted, status]);

  // 加载 PDF 文档
  useEffect(() => {
    if (!url) return undefined;
    let cancelled = false;
    let loadingTask = null;

    setStatus('loading');
    setPdf(null);
    setCurrentPage(1);

    (async () => {
      try {
        const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
        pdfjs.GlobalWorkerOptions.workerSrc = new URL(
          'pdfjs-dist/legacy/build/pdf.worker.min.mjs',
          import.meta.url
        ).toString();

        loadingTask = pdfjs.getDocument({ url });
        const doc = await loadingTask.promise;
        if (cancelled) return;

        // 读取首页比例用于其余未渲染页的精准骨架占位
        try {
          const firstPage = await doc.getPage(1);
          if (!cancelled) {
            const vp = firstPage.getViewport({ scale: 1 });
            if (vp.width > 0 && vp.height > 0) {
              setDefaultAspect(vp.height / vp.width);
            }
          }
        } catch {
          // fallback to A4 aspect ratio
        }

        if (!cancelled) {
          setPdf(doc);
          setStatus('ready');
        }
      } catch (e) {
        console.error('[pdf-viewer] load failed:', e);
        if (!cancelled) setStatus('failed');
      }
    })();

    return () => {
      cancelled = true;
      if (loadingTask) {
        try {
          loadingTask.destroy();
        } catch {
          // ignore
        }
      }
    };
  }, [url, reloadNonce]);

  // 随滚动更新当前页码
  useEffect(() => {
    if (!pdf || typeof IntersectionObserver === 'undefined') return undefined;

    const ratios = new Map();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const pageNum = Number(entry.target.getAttribute('data-page-number'));
          if (pageNum) {
            ratios.set(pageNum, entry.intersectionRatio);
          }
        }
        let bestPage = null;
        let bestRatio = 0;
        ratios.forEach((ratio, pNum) => {
          if (ratio > bestRatio) {
            bestRatio = ratio;
            bestPage = pNum;
          }
        });
        if (bestPage !== null) {
          setCurrentPage(bestPage);
        }
      },
      { threshold: [0.1, 0.35, 0.6, 0.85] }
    );

    pageRefs.current.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [pdf, status]);

  const scrollToPage = (targetPage) => {
    if (!pdf) return;
    const clamped = Math.max(1, Math.min(pdf.numPages, targetPage));
    const el = pageRefs.current.get(clamped);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setCurrentPage(clamped);
    }
  };

  const pageNumbers = pdf ? Array.from({ length: pdf.numPages }, (_, idx) => idx + 1) : [];

  return (
    <Layout title={name ? `${name} - ${t.title}` : t.title} noFooter>
      <div className={styles.pageShell}>
        <div className={styles.toolbar}>
          <div className={styles.toolbarInner}>
            <div className={styles.titleGroup}>
              <span className={styles.pdfBadge}>PDF</span>
              <h1 className={styles.docTitle} title={name || t.title}>
                {name || t.title}
              </h1>
            </div>

            <div className={styles.controls}>
              {pdf && (
                <>
                  <div className={styles.controlGroup}>
                    <button
                      type="button"
                      className={styles.iconBtn}
                      title={t.prevPage}
                      aria-label={t.prevPage}
                      disabled={currentPage <= 1}
                      onClick={() => scrollToPage(currentPage - 1)}
                    >
                      ‹
                    </button>
                    <span className={styles.pageIndicator}>
                      {t.pageOf(currentPage, pdf.numPages)}
                    </span>
                    <button
                      type="button"
                      className={styles.iconBtn}
                      title={t.nextPage}
                      aria-label={t.nextPage}
                      disabled={currentPage >= pdf.numPages}
                      onClick={() => scrollToPage(currentPage + 1)}
                    >
                      ›
                    </button>
                  </div>

                  <div className={styles.controlGroup}>
                    <button
                      type="button"
                      className={styles.iconBtn}
                      title={t.zoomOut}
                      aria-label={t.zoomOut}
                      disabled={zoom <= MIN_ZOOM}
                      onClick={() => setZoom((z) => Math.max(MIN_ZOOM, +(z - ZOOM_STEP).toFixed(2)))}
                    >
                      −
                    </button>
                    <button
                      type="button"
                      className={styles.metricBtn}
                      title={t.resetZoom}
                      onClick={() => setZoom(1)}
                    >
                      {Math.round(zoom * 100)}%
                    </button>
                    <button
                      type="button"
                      className={styles.iconBtn}
                      title={t.zoomIn}
                      aria-label={t.zoomIn}
                      disabled={zoom >= MAX_ZOOM}
                      onClick={() => setZoom((z) => Math.min(MAX_ZOOM, +(z + ZOOM_STEP).toFixed(2)))}
                    >
                      +
                    </button>
                  </div>
                </>
              )}

              {url && (
                <a className={styles.downloadBtn} href={url} download>
                  {t.download}
                </a>
              )}
            </div>
          </div>
        </div>

        <main className={styles.viewerMain}>
          {status === 'loading' && (
            <div className={styles.stateCard} role="status">
              <div className={styles.spinner} aria-hidden="true" />
              <p className={styles.stateTitle}>{t.loading}</p>
              <p className={styles.stateDesc}>{t.loadingHint}</p>
            </div>
          )}

          {status === 'missing' && (
            <div className={`${styles.stateCard} ${styles.stateCardError}`} role="alert">
              <p className={styles.stateTitle}>{t.missingTitle}</p>
              <p className={styles.stateDesc}>{t.missing}</p>
            </div>
          )}

          {status === 'invalid' && (
            <div className={`${styles.stateCard} ${styles.stateCardError}`} role="alert">
              <p className={styles.stateTitle}>{t.invalidTitle}</p>
              <p className={styles.stateDesc}>{t.invalid}</p>
            </div>
          )}

          {status === 'failed' && (
            <div className={`${styles.stateCard} ${styles.stateCardError}`} role="alert">
              <p className={styles.stateTitle}>{t.failedTitle}</p>
              <p className={styles.stateDesc}>{t.failed}</p>
              <div className={styles.stateActions}>
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  onClick={() => setReloadNonce((n) => n + 1)}
                >
                  {t.retry}
                </button>
                {url && (
                  <a className={styles.downloadBtn} href={url} download>
                    {t.download}
                  </a>
                )}
              </div>
            </div>
          )}

          <div ref={hostRef} className={styles.pagesHost}>
            {status === 'ready' &&
              containerWidth > 0 &&
              pageNumbers.map((pageNum) => (
                <PdfPage
                  key={`${url}-${pageNum}`}
                  pdf={pdf}
                  pageNumber={pageNum}
                  containerWidth={containerWidth}
                  zoom={zoom}
                  defaultAspect={defaultAspect}
                  t={t}
                  onRegisterRef={registerPageRef}
                />
              ))}
          </div>
        </main>
      </div>
    </Layout>
  );
}

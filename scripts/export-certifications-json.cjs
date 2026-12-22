#!/usr/bin/env node
/**
 * Export `src/data/certifiedProducts.js` to an OSS-ready `certifications.json`
 * and optionally verify all referenced certificate PDF URLs on Aliyun OSS.
 *
 * Usage:
 *   node scripts/export-certifications-json.cjs --out <output.json>
 *   node scripts/export-certifications-json.cjs --check-oss
 *   node scripts/export-certifications-json.cjs --out <output.json> --check-oss
 */

const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const Papa = require('papaparse');

const OSS_BASE = 'https://sgword-service.oss-cn-heyuan.aliyuncs.com/';
const OSS_CSV_REL = 'configs/certifications.csv';
const OSS_JSON_REL = 'configs/certifications.json';
const CERT_CSV_COLS = [
  'id', 'model', 'category', 'discontinued', 'productTypeZh', 'productTypeEn',
  'aliases', 'resourceModel',
  'ceModels', 'ceFile', 'fccModels', 'fccFile', 'pseModels', 'pseFile',
  'rcmModels', 'rcmFile', 'kcModels', 'kcFile', 'rohsModels', 'rohsFile',
  'noteZh', 'noteEn', 'docPath', 'extraResourceModel', 'replacementModel',
  'relatedDocs', 'lastUpdated',
];

function parseArgs(argv) {
  const args = { out: null, outCsv: null, checkOss: false };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--out' && argv[i + 1]) {
      args.out = argv[++i];
    } else if (a === '--out-csv' && argv[i + 1]) {
      args.outCsv = argv[++i];
    } else if (a === '--check-oss') {
      args.checkOss = true;
    } else if (a === '--help' || a === '-h') {
      console.log(
        'Usage: node scripts/export-certifications-json.cjs [--out-csv <path.csv>] [--out <path.json>] [--check-oss]\n' +
        '  --out-csv <path>  Write Excel-friendly UTF-8 BOM certifications.csv (primary OSS configs/certifications.csv)\n' +
        '  --out <path>      Write legacy certifications.json (optional)\n' +
        '  --check-oss       Verify all certFiles PDFs and configs/certifications.csv|.json via HTTP HEAD'
      );
      process.exit(0);
    }
  }
  return args;
}

function toCertificationsCsv(payload) {
  const rows = payload.products.map((p) => {
    const certs = p.certs || {};
    const cfiles = p.certFiles || {};
    const relDocs = (p.relatedDocs || [])
      .filter((d) => d && d.label && d.path)
      .map((d) => `${d.label}|${d.path}`)
      .join('; ');
    const obj = {
      id: p.id || '',
      model: p.model || '',
      category: p.category || 'camera',
      discontinued: p.discontinued ? 'true' : 'false',
      productTypeZh: p.productType?.['zh-Hans'] || '',
      productTypeEn: p.productType?.en || '',
      aliases: (p.aliases || []).join(', '),
      resourceModel: p.resourceModel || '',
      noteZh: p.note?.['zh-Hans'] || '',
      noteEn: p.note?.en || '',
      docPath: p.docPath || '',
      extraResourceModel: p.extraResourceModel || '',
      replacementModel: p.replacementModel || '',
      relatedDocs: relDocs,
      lastUpdated: payload.lastUpdated || '',
    };
    for (const k of ['ce', 'fcc', 'pse', 'rcm', 'kc', 'rohs']) {
      obj[`${k}Models`] = Array.isArray(certs[k]) ? certs[k].join('\n') : '';
      obj[`${k}File`] = cfiles[k] || '';
    }
    return CERT_CSV_COLS.map((c) => obj[c] ?? '');
  });
  return '\uFEFF' + Papa.unparse({ fields: CERT_CSV_COLS, data: rows }, { newline: '\r\n' }) + '\r\n';
}

async function checkUrl(url) {
  try {
    const res = await fetch(url, {
      method: 'HEAD',
      headers: { Origin: 'https://wiki.sensing-world.com' },
    });
    return {
      ok: res.status === 200,
      status: res.status,
      size: res.headers.get('content-length'),
      cors: res.headers.get('access-control-allow-origin'),
    };
  } catch (err) {
    return { ok: false, status: 'ERR', error: err.message };
  }
}

async function main() {
  const args = parseArgs(process.argv);
  const dataPath = path.resolve(__dirname, '../src/data/certifiedProducts.js');
  const mod = await import(pathToFileURL(dataPath).href);

  const payload = {
    schemaVersion: 1,
    lastUpdated: mod.CERTIFICATION_LAST_UPDATED,
    products: mod.CERTIFIED_PRODUCTS,
  };

  // Basic integrity checks
  const seenIds = new Set();
  const certPaths = [];
  for (const p of payload.products) {
    if (!p.id || seenIds.has(p.id)) {
      throw new Error(`Duplicate or missing product id: ${p.id}`);
    }
    seenIds.add(p.id);
    if (p.certFiles) {
      for (const [certKey, relPath] of Object.entries(p.certFiles)) {
        if (!relPath) continue;
        if (!/^[\w\-./%]+\.pdf$/i.test(relPath) || relPath.includes('..') || relPath.startsWith('/')) {
          throw new Error(`Invalid OSS PDF path for ${p.id}.${certKey}: ${relPath}`);
        }
        certPaths.push({ id: p.id, certKey, relPath });
      }
    }
  }

  console.log(
    `Loaded certifiedProducts.js: lastUpdated=${payload.lastUpdated}, products=${payload.products.length}, certFiles=${certPaths.length}`
  );

  if (args.outCsv) {
    const outPath = path.resolve(args.outCsv);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, toCertificationsCsv(payload), 'utf8');
    console.log(`Exported OSS CSV -> ${outPath}`);
  }

  if (args.out) {
    const outPath = path.resolve(args.out);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, JSON.stringify(payload, null, 2) + '\n', 'utf8');
    console.log(`Exported OSS JSON -> ${outPath}`);
  }

  if (args.checkOss) {
    console.log(`\nChecking ${certPaths.length} certificate PDFs on OSS...`);
    let okCount = 0;
    const failed = [];
    for (const item of certPaths) {
      const r = await checkUrl(OSS_BASE + item.relPath);
      if (r.ok) {
        okCount += 1;
      } else {
        failed.push({ ...item, status: r.status, error: r.error || '' });
      }
    }
    const csvStatus = await checkUrl(OSS_BASE + OSS_CSV_REL);
    const jsonStatus = await checkUrl(OSS_BASE + OSS_JSON_REL);
    console.log(`PDF check: ${okCount}/${certPaths.length} HTTP 200`);
    if (failed.length > 0) {
      console.error('Failed PDFs:');
      for (const f of failed) {
        console.error(`  - [${f.status}] ${f.relPath} (${f.id}.${f.certKey}) ${f.error}`);
      }
    }
    console.log(
      `OSS ${OSS_CSV_REL}: HTTP ${csvStatus.status}` +
      (csvStatus.ok ? ` (CORS=${csvStatus.cors})` : ' (not uploaded yet; site falls back to JSON/static data)')
    );
    console.log(
      `OSS ${OSS_JSON_REL}: HTTP ${jsonStatus.status}` +
      (jsonStatus.ok ? ` (CORS=${jsonStatus.cors}, fallback)` : ' (absent)')
    );
    if (failed.length > 0) {
      process.exitCode = 1;
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

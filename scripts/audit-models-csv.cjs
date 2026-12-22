#!/usr/bin/env node
/**
 * Audit Aliyun OSS `configs/models.csv` (or a local CSV file) for:
 * - CSV parse errors, duplicate models, missing descriptions
 * - Dirty whitespace/newlines inside URLs, non-HTTPS `http://` links
 * - Broken HTTP links (concurrent HEAD check)
 *
 * Usage:
 *   node scripts/audit-models-csv.cjs
 *   node scripts/audit-models-csv.cjs --file "C:\path\to\models.csv"
 */

const fs = require('fs');
const path = require('path');
const Papa = require('papaparse');

const OSS_MODELS_CSV_URL = 'https://sgword-service.oss-cn-heyuan.aliyuncs.com/configs/models.csv';
const OSS_BASE_URL = 'https://sgword-service.oss-cn-heyuan.aliyuncs.com/';
const URL_COLS = [
  'datasheetZhUrl',
  'datasheetEnUrl',
  'datasheetUrl',
  'model3dUrl',
  'registerConfigUrl',
  'imageSamplesUrl',
  'sourceCodeUrl',
];

function parseArgs(argv) {
  const args = { file: null, skipNetwork: false };
  for (let i = 2; i < argv.length; i++) {
    if (argv[i] === '--file' && argv[i + 1]) {
      args.file = path.resolve(argv[++i]);
    } else if (argv[i] === '--skip-network') {
      args.skipNetwork = true;
    } else if (argv[i] === '--help' || argv[i] === '-h') {
      console.log(
        'Usage: node scripts/audit-models-csv.cjs [--file <local-models.csv>] [--skip-network]\n' +
        'Checks CSV integrity, dirty URLs, non-HTTPS links, and HTTP 200 status for all resource URLs.'
      );
      process.exit(0);
    }
  }
  return args;
}

async function main() {
  const args = parseArgs(process.argv);
  let rawText;
  if (args.file) {
    rawText = fs.readFileSync(args.file, 'utf8');
    console.log(`Auditing local CSV: ${args.file}`);
  } else {
    const res = await fetch(`${OSS_MODELS_CSV_URL}?t=${Date.now()}`);
    if (!res.ok) throw new Error(`Failed to fetch OSS models.csv: HTTP ${res.status}`);
    rawText = await res.text();
    console.log(`Auditing live OSS CSV: ${OSS_MODELS_CSV_URL}`);
  }

  const parsed = Papa.parse(rawText.replace(/^\uFEFF/, ''), {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });

  const rows = parsed.data || [];
  const seen = new Map();
  const dups = [];
  const dirtyUrls = [];
  const nonHttps = [];
  const noDesc = [];
  const urlRefs = [];

  for (let i = 0; i < rows.length; i++) {
    const rowNum = i + 2;
    const r = rows[i];
    const model = (r.modelName || '').trim();
    if (!model) continue;

    const key = model.toLowerCase();
    if (seen.has(key)) dups.push({ row: rowNum, model, firstRow: seen.get(key) });
    else seen.set(key, rowNum);

    if (!(r.description || '').trim()) noDesc.push(model);

    const seenRowUrls = new Set();
    for (const col of URL_COLS) {
      const raw = r[col] || '';
      if (!raw) continue;
      if (/[\r\n]|^\s|\s$/.test(raw)) {
        dirtyUrls.push({ row: rowNum, model, col, value: JSON.stringify(raw) });
      }
      const clean = raw.trim();
      // Skip duplicate fallback check if datasheetUrl merely mirrors datasheetEnUrl or datasheetZhUrl
      if (col === 'datasheetUrl' && seenRowUrls.has(clean)) continue;
      seenRowUrls.add(clean);
      if (!clean.startsWith('https://')) {
        nonHttps.push({ row: rowNum, model, col, url: clean });
      }
      urlRefs.push({ row: rowNum, model, col, url: clean });
    }
  }

  console.log(
    `Rows: ${rows.length} | Parse errors: ${parsed.errors.length} | Duplicates: ${dups.length} | ` +
    `Blank descriptions: ${noDesc.length} | Dirty whitespace URLs: ${dirtyUrls.length} | Non-HTTPS URLs: ${nonHttps.length}`
  );
  if (dups.length) console.error('Duplicates:', dups);
  if (dirtyUrls.length) console.warn('Dirty URLs:', dirtyUrls);
  if (nonHttps.length) console.warn('Non-HTTPS URLs:', nonHttps);

  let broken = [];
  if (!args.skipNetwork) {
    const uniqueUrls = [...new Set(urlRefs.map((x) => x.url))];
    const statusMap = new Map();
    const queue = [...uniqueUrls];
    async function worker() {
      while (queue.length) {
        const u = queue.shift();
        try {
          const r = await fetch(u, { method: 'HEAD' });
          statusMap.set(u, r.status);
        } catch (err) {
          statusMap.set(u, `ERR:${err.message}`);
        }
      }
    }
    await Promise.all(Array.from({ length: 12 }, worker));
    broken = urlRefs.filter((x) => statusMap.get(x.url) !== 200);
    console.log(`URL HEAD check: ${urlRefs.length - broken.length}/${urlRefs.length} HTTP 200 (${uniqueUrls.length} unique URLs)`);
    for (const b of broken) {
      console.error(`  BROKEN [${statusMap.get(b.url)}] row=${b.row} ${b.model} (${b.col}): ${b.url}`);
    }
  }

  if (parsed.errors.length || dups.length || broken.length || dirtyUrls.length || nonHttps.length) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

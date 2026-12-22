#!/usr/bin/env node
/**
 * Build the standalone, offline-ready single-file HTML tool ("SENSING Wiki 资料维护工具")
 * for non-technical staff to maintain BOTH:
 *   1. Product Resources (`configs/models.csv`) — form editor, OSS URL normalizer, live 404 audit, UTF-8 BOM export
 *   2. Product Certifications (`configs/certifications.json` + watermarked `certifications/*.pdf`)
 *
 * Usage:
 *   node scripts/build-cert-manager.cjs
 *   node scripts/build-cert-manager.cjs --models-csv <path/to/models.csv> --out <output.html>
 */

const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const Papa = require('papaparse');

const DEFAULT_OUT = path.resolve(
  'C:\\Users\\Lenovo\\work\\wiki_docs\\Certifications\\SENSING-Wiki资料维护工具.html'
);
const DEFAULT_MODELS_CSV = path.resolve(
  'C:\\Users\\Lenovo\\work\\wiki_docs\\Certifications\\OSS_upload_base_20261222\\configs\\models.csv'
);
const MODEL_COLS = [
  'modelName',
  'description',
  'datasheetUrl',
  'datasheetZhUrl',
  'datasheetEnUrl',
  'model3dUrl',
  'registerConfigUrl',
  'imageSamplesUrl',
  'sourceCodeUrl',
];

function parseArgs(argv) {
  const args = { out: DEFAULT_OUT, modelsCsv: DEFAULT_MODELS_CSV };
  for (let i = 2; i < argv.length; i++) {
    if (argv[i] === '--out' && argv[i + 1]) {
      args.out = path.resolve(argv[++i]);
    } else if (argv[i] === '--models-csv' && argv[i + 1]) {
      args.modelsCsv = path.resolve(argv[++i]);
    } else if (argv[i] === '--help' || argv[i] === '-h') {
      console.log(
        'Usage: node scripts/build-cert-manager.cjs [--models-csv <models.csv>] [--out <output.html>]\n' +
        `Default models seed: ${DEFAULT_MODELS_CSV}\n` +
        `Default output:      ${DEFAULT_OUT}`
      );
      process.exit(0);
    }
  }
  return args;
}

function safeInlineScript(code) {
  return code.replace(/<\/script/gi, '<\\/script');
}

function safeInlineJson(obj) {
  return JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function loadSeedModels(csvPath) {
  if (!csvPath || !fs.existsSync(csvPath)) {
    return [];
  }
  const raw = fs.readFileSync(csvPath, 'utf8').replace(/^\uFEFF/, '');
  const parsed = Papa.parse(raw, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
    transform: (v) => (typeof v === 'string' ? v.replace(/[\r\n]+/g, '').trim() : ''),
  });
  return (parsed.data || [])
    .filter((r) => r && r.modelName)
    .map((r) => {
      const clean = {};
      for (const c of MODEL_COLS) clean[c] = r[c] || '';
      return clean;
    });
}

async function main() {
  const args = parseArgs(process.argv);
  const repoRoot = path.resolve(__dirname, '..');
  const templatePath = path.join(repoRoot, 'tools', 'cert-manager', 'template.html');
  const pdfLibPath = path.join(repoRoot, 'tools', 'cert-manager', 'vendor', 'pdf-lib.min.js');
  const dataPath = path.join(repoRoot, 'src', 'data', 'certifiedProducts.js');

  if (!fs.existsSync(templatePath)) {
    throw new Error(`Missing template: ${templatePath}`);
  }
  if (!fs.existsSync(pdfLibPath)) {
    throw new Error(`Missing offline @cantoo/pdf-lib bundle: ${pdfLibPath}`);
  }

  const mod = await import(pathToFileURL(dataPath).href);
  const seedPayload = {
    schemaVersion: 1,
    lastUpdated: mod.CERTIFICATION_LAST_UPDATED,
    products: mod.CERTIFIED_PRODUCTS,
  };
  const seedModels = loadSeedModels(args.modelsCsv);
  const metaSeed = {
    certifications: mod.CERTIFICATIONS,
    categories: mod.PRODUCT_CATEGORIES,
    builtAt: new Date().toISOString().slice(0, 10),
  };

  let html = fs.readFileSync(templatePath, 'utf8');
  const pdfLibCode = fs.readFileSync(pdfLibPath, 'utf8');

  const placeholders = [
    '/*__INLINE_PDFLIB__*/',
    '/*__SEED_PAYLOAD__*/',
    '/*__SEED_META__*/',
    '/*__SEED_MODELS__*/',
  ];
  for (const ph of placeholders) {
    if (!html.includes(ph)) {
      throw new Error(`Template missing placeholder: ${ph}`);
    }
  }

  html = html.replace('/*__INLINE_PDFLIB__*/', () => safeInlineScript(pdfLibCode));
  html = html.replace('/*__SEED_PAYLOAD__*/', () => safeInlineJson(seedPayload));
  html = html.replace('/*__SEED_META__*/', () => safeInlineJson(metaSeed));
  html = html.replace('/*__SEED_MODELS__*/', () => safeInlineJson(seedModels));

  fs.mkdirSync(path.dirname(args.out), { recursive: true });
  fs.writeFileSync(args.out, html, 'utf8');

  const sizeKb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
  console.log(
    `Built unified Wiki data manager -> ${args.out} (${sizeKb} KB, models=${seedModels.length}, certProducts=${seedPayload.products.length}, lastUpdated=${seedPayload.lastUpdated})`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

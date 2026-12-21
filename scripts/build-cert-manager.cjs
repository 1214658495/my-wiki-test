#!/usr/bin/env node
/**
 * Build the standalone, offline-ready single-file HTML tool for non-technical staff
 * to maintain SENSING's product certifications, watermark new certificate PDFs in the browser,
 * and export an OSS upload bundle (configs/certifications.json + certifications/*.pdf).
 *
 * Usage:
 *   node scripts/build-cert-manager.cjs
 *   node scripts/build-cert-manager.cjs --out "C:\path\to\SENSING-产品认证清单维护工具.html"
 */

const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const DEFAULT_OUT = path.resolve(
  'C:\\Users\\Lenovo\\work\\wiki_docs\\Certifications\\SENSING-产品认证清单维护工具.html'
);

function parseArgs(argv) {
  const args = { out: DEFAULT_OUT };
  for (let i = 2; i < argv.length; i++) {
    if (argv[i] === '--out' && argv[i + 1]) {
      args.out = path.resolve(argv[++i]);
    } else if (argv[i] === '--help' || argv[i] === '-h') {
      console.log(
        'Usage: node scripts/build-cert-manager.cjs [--out <output.html>]\n' +
        `Default output: ${DEFAULT_OUT}`
      );
      process.exit(0);
    }
  }
  return args;
}

function safeInlineScript(code) {
  // Prevent accidental premature closing of inline <script> tag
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
    throw new Error(`Missing offline pdf-lib bundle: ${pdfLibPath}`);
  }

  const mod = await import(pathToFileURL(dataPath).href);
  const seedPayload = {
    schemaVersion: 1,
    lastUpdated: mod.CERTIFICATION_LAST_UPDATED,
    products: mod.CERTIFIED_PRODUCTS,
  };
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
  ];
  for (const ph of placeholders) {
    if (!html.includes(ph)) {
      throw new Error(`Template missing placeholder: ${ph}`);
    }
  }

  html = html.replace('/*__INLINE_PDFLIB__*/', () => safeInlineScript(pdfLibCode));
  html = html.replace('/*__SEED_PAYLOAD__*/', () => safeInlineJson(seedPayload));
  html = html.replace('/*__SEED_META__*/', () => safeInlineJson(metaSeed));

  fs.mkdirSync(path.dirname(args.out), { recursive: true });
  fs.writeFileSync(args.out, html, 'utf8');

  const sizeKb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
  console.log(
    `Built standalone certification manager -> ${args.out} (${sizeKb} KB, seed products=${seedPayload.products.length}, lastUpdated=${seedPayload.lastUpdated})`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

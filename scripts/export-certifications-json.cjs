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

const OSS_BASE = 'https://sgword-service.oss-cn-heyuan.aliyuncs.com/';
const OSS_JSON_REL = 'configs/certifications.json';

function parseArgs(argv) {
  const args = { out: null, checkOss: false };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--out' && argv[i + 1]) {
      args.out = argv[++i];
    } else if (a === '--check-oss') {
      args.checkOss = true;
    } else if (a === '--help' || a === '-h') {
      console.log(
        'Usage: node scripts/export-certifications-json.cjs [--out <path>] [--check-oss]\n' +
        '  --out <path>   Write OSS-ready certifications.json (upload to OSS configs/certifications.json)\n' +
        '  --check-oss    Verify all configured certFiles PDFs and configs/certifications.json via HTTP HEAD'
      );
      process.exit(0);
    }
  }
  return args;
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
    const jsonStatus = await checkUrl(OSS_BASE + OSS_JSON_REL);
    console.log(`PDF check: ${okCount}/${certPaths.length} HTTP 200`);
    if (failed.length > 0) {
      console.error('Failed PDFs:');
      for (const f of failed) {
        console.error(`  - [${f.status}] ${f.relPath} (${f.id}.${f.certKey}) ${f.error}`);
      }
    }
    console.log(
      `OSS ${OSS_JSON_REL}: HTTP ${jsonStatus.status}` +
      (jsonStatus.ok ? ` (CORS=${jsonStatus.cors}, ${jsonStatus.size} bytes)` : ' (not uploaded yet; site uses bundled static data)')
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

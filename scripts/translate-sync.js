/**
 * Synchronize translated Docusaurus docs.
 *
 * Usage:
 *   node scripts/translate-sync.js
 *   node scripts/translate-sync.js --dry-run
 *   node scripts/translate-sync.js --file=path/to/doc.md
 *
 * Required for translation runs:
 *   OPENAI_API_KEY=sk-...
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const {generateSidebars} = require('../generate-sidebar');

const CONFIG = {
  docsDir: './docs',
  i18nDir: './i18n/zh-Hans/docusaurus-plugin-content-docs/current',
  hashCacheFile: './scripts/cache/file_hashes.json',
  currentJsonFile: './i18n/zh-Hans/docusaurus-plugin-content-docs/current.json',
  openaiModel: 'gpt-4o',
  batchSize: 5,
};

function log(message, type = 'info') {
  const timestamp = new Date().toISOString().slice(11, 19);
  const prefix = type === 'error' ? 'ERROR' : type === 'warn' ? 'WARN' : 'INFO';
  console.log(`[${timestamp}] ${prefix} ${message}`);
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function normalizeRelPath(filePath) {
  return filePath.replace(/\\/g, '/').replace(/^\.\//, '');
}

function computeHash(content) {
  return crypto.createHash('sha256').update(content).digest('hex');
}

function readText(filePath) {
  return fs.readFileSync(filePath, 'utf8');
}

function writeText(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), {recursive: true});
  fs.writeFileSync(filePath, content, 'utf8');
}

function getFileHash(filePath) {
  try {
    return computeHash(readText(filePath));
  } catch {
    return null;
  }
}

function loadJsonFile(filePath) {
  try {
    return fs.existsSync(filePath) ? JSON.parse(readText(filePath)) : {};
  } catch {
    return {};
  }
}

function loadHashCache(hashCacheFile = CONFIG.hashCacheFile) {
  return loadJsonFile(hashCacheFile);
}

function saveHashCache(cache, hashCacheFile = CONFIG.hashCacheFile) {
  writeText(hashCacheFile, JSON.stringify(cache, null, 2));
}

function createSyncState(config = CONFIG) {
  return {
    config,
    hashCache: loadJsonFile(config.hashCacheFile),
    currentJson: loadJsonFile(config.currentJsonFile),
    hashCacheDirty: false,
    currentJsonDirty: false,
  };
}

function flushSyncState(state) {
  if (state.currentJsonDirty) {
    writeText(state.config.currentJsonFile, JSON.stringify(state.currentJson, null, 2));
    state.currentJsonDirty = false;
  }
  if (state.hashCacheDirty) {
    saveHashCache(state.hashCache, state.config.hashCacheFile);
    state.hashCacheDirty = false;
  }
}

function getAllSourceFiles(dir, baseDir = '') {
  const files = [];

  for (const item of fs.readdirSync(dir)) {
    const fullPath = path.join(dir, item);
    const relativePath = baseDir ? path.posix.join(baseDir, item) : item;

    if (fs.statSync(fullPath).isDirectory()) {
      files.push(...getAllSourceFiles(fullPath, relativePath));
    } else if (item.endsWith('.md') || item.endsWith('.mdx') || item === '_category_.json') {
      files.push(relativePath);
    }
  }

  return files;
}

function detectChanges(config = CONFIG) {
  log('Detecting changed docs...');

  const hashCache = loadHashCache(config.hashCacheFile);
  const changes = {new: [], updated: [], unchanged: []};

  for (const file of getAllSourceFiles(config.docsDir)) {
    const docsPath = path.join(config.docsDir, file);
    const i18nPath = path.join(config.i18nDir, file);
    const currentHash = getFileHash(docsPath);
    const cachedHash = hashCache[file];

    if (!fs.existsSync(i18nPath)) {
      changes.new.push(file);
      log(`New: ${file}`, 'warn');
    } else if (currentHash && currentHash !== cachedHash) {
      changes.updated.push(file);
      log(`Updated: ${file}`, 'warn');
    } else {
      changes.unchanged.push(file);
    }
  }

  log(`Detected ${changes.new.length} new, ${changes.updated.length} updated, ${changes.unchanged.length} unchanged files.`);
  return changes;
}

async function translateWithOpenAI(text, retries = 3) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY is not set.');
  }

  for (let attempt = 0; attempt < retries; attempt += 1) {
    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: CONFIG.openaiModel,
          messages: [
            {
              role: 'system',
              content: 'You are a professional technical documentation translator. Translate English to Simplified Chinese. Preserve Markdown, MDX, front matter, code blocks, links, paths, and product names. Translate "rolling shutter" as "卷帘曝光" and "global shutter" as "全局曝光"; never use "快门". Translate "camera" / "camera module" as "摄像头" (not "相机" or "模组"), except fixed terms such as 事件相机, 深度相机, 相机标定 and 相机内参. Return only the translated document.',
            },
            {
              role: 'user',
              content: text,
            },
          ],
          temperature: 0.3,
        }),
      });

      if (!response.ok) {
        throw new Error(`OpenAI API error ${response.status}: ${await response.text()}`);
      }

      const data = await response.json();
      return data.choices[0].message.content;
    } catch (error) {
      if (attempt === retries - 1) {
        throw error;
      }
      log(`Translation failed, retrying (${attempt + 1}/${retries})...`, 'warn');
      await sleep(2 ** attempt * 1000);
    }
  }
}

function stageCurrentJsonEntry(state, englishLabel, chineseLabel) {
  const key = `sidebar.tutorialSidebar.category.${englishLabel}`;
  state.currentJson[key] = {
    message: chineseLabel,
    description: `The label for category ${englishLabel} in sidebar tutorialSidebar`,
  };
  // generate-sidebar.js emits a single-doc category as a labeled doc item
  state.currentJson[`sidebar.tutorialSidebar.doc.${englishLabel}`] = {
    message: chineseLabel,
    description: `The label for the doc item ${englishLabel} in sidebar tutorialSidebar`,
  };
  state.currentJsonDirty = true;
}

async function translateCategoryFile(
  filePath,
  englishPath,
  i18nPath,
  state,
  dryRun = false,
  translator = translateWithOpenAI
) {
  log(`Sync category: ${path.dirname(englishPath)}`);

  if (dryRun) {
    log('  [dry-run] Would sync category label', 'warn');
    return;
  }

  const rawEnglish = readText(englishPath);
  const englishData = JSON.parse(rawEnglish);
  const i18nData = fs.existsSync(i18nPath)
    ? JSON.parse(readText(i18nPath))
    : {position: englishData.position, link: englishData.link};

  if (englishData.label) {
    const translatedLabel = (await translator(englishData.label)).trim();
    i18nData.label = translatedLabel;
    stageCurrentJsonEntry(state, englishData.label, translatedLabel);
  }

  writeText(i18nPath, JSON.stringify(i18nData, null, 2));
  state.hashCache[filePath] = computeHash(rawEnglish);
  state.hashCacheDirty = true;
}

async function translateFile(filePath, state, dryRun = false, translator = translateWithOpenAI) {
  const normalizedPath = normalizeRelPath(filePath);
  const fullPath = path.join(state.config.docsDir, normalizedPath);
  const i18nPath = path.join(state.config.i18nDir, normalizedPath);

  if (path.basename(normalizedPath) === '_category_.json') {
    await translateCategoryFile(normalizedPath, fullPath, i18nPath, state, dryRun, translator);
    return;
  }

  log(`Translate file: ${normalizedPath}`);

  if (dryRun) {
    log('  [dry-run] Would translate file', 'warn');
    return;
  }

  const content = readText(fullPath);
  const translated = await translator(content);
  writeText(i18nPath, translated);

  state.hashCache[normalizedPath] = computeHash(content);
  state.hashCacheDirty = true;
}

async function processBatches(filesToTranslate, state, dryRun = false, translator = translateWithOpenAI) {
  const failures = [];
  const batchSize = state.config.batchSize || CONFIG.batchSize;

  for (let i = 0; i < filesToTranslate.length; i += batchSize) {
    const batch = filesToTranslate.slice(i, i + batchSize);
    log(`Processing batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(filesToTranslate.length / batchSize)}`);
    const settled = await Promise.allSettled(
      batch.map(file => translateFile(file, state, dryRun, translator))
    );

    if (!dryRun) {
      flushSyncState(state);
    }

    settled.forEach((result, idx) => {
      if (result.status === 'rejected') {
        const failedFile = batch[idx];
        const reason = result.reason instanceof Error ? result.reason.message : String(result.reason);
        log(`Failed to sync ${failedFile}: ${reason}`, 'error');
        failures.push({file: failedFile, error: reason});
      }
    });
  }

  return failures;
}

function regenerateSidebars() {
  log('Regenerating sidebars.js...');
  generateSidebars();
  log('sidebars.js updated');
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const fileArg = args.find(arg => arg.startsWith('--file='));
  const state = createSyncState(CONFIG);

  log('Translation sync started');

  let failures = [];
  if (fileArg) {
    const targetFile = normalizeRelPath(fileArg.replace('--file=', ''));
    await translateFile(targetFile, state, dryRun);
    if (!dryRun) {
      flushSyncState(state);
    }
  } else {
    const changes = detectChanges(CONFIG);
    const filesToTranslate = [...changes.new, ...changes.updated];
    failures = await processBatches(filesToTranslate, state, dryRun);
  }

  if (!dryRun) {
    regenerateSidebars();
  }

  if (failures.length > 0) {
    throw new Error(`Translation sync finished with ${failures.length} failed file(s).`);
  }

  log(dryRun ? 'Dry run complete' : 'Translation sync complete');
}

if (require.main === module) {
  main().catch(error => {
    log(error.message, 'error');
    process.exit(1);
  });
}

module.exports = {
  CONFIG,
  computeHash,
  createSyncState,
  detectChanges,
  flushSyncState,
  normalizeRelPath,
  processBatches,
  translateFile,
};

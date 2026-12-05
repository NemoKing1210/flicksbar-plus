/**
 * i18n consistency check.
 *
 *  - every key used in src/ must exist in EVERY locale;
 *  - every locale must define exactly the English key set;
 *  - placeholders (`{name}`) must match English;
 *  - keys defined but never used are errors.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'src');
const localesDir = join(src, 'i18n', 'locales');

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      if (name === 'locales') continue;
      yield* walk(path);
    } else if (name.endsWith('.js')) {
      yield path;
    }
  }
}

async function loadLocales() {
  const out = {};
  for (const name of readdirSync(localesDir)) {
    if (name === 'index.js' || !name.endsWith('.js')) continue;
    const module = await import(pathToFileURL(join(localesDir, name)).href);
    out[name.replace(/\.js$/, '')] = module.default;
  }
  return out;
}

function usedKeys() {
  const keys = new Set();
  // Any string literal shaped like `namespace.key` counts, not only `t('…')`
  // calls: some keys are passed around as variables (section titles).
  const literal = /['"`]((?:menu|button|panel|common)\.[A-Za-z0-9.-]+)['"`]/g;
  for (const file of walk(src)) {
    const text = readFileSync(file, 'utf8');
    for (const match of text.matchAll(literal)) keys.add(match[1]);
  }
  return keys;
}

function placeholders(value) {
  return [...String(value).matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
}

const locales = await loadLocales();
const english = locales.en || {};
const used = usedKeys();
let errors = 0;

console.log(`used keys: ${used.size}`);

for (const [locale, map] of Object.entries(locales)) {
  const missing = [...used].filter((key) => !(key in map)).sort();
  if (missing.length) {
    errors += missing.length;
    console.error(`\n✖ "${locale}" is missing ${missing.length} used key(s):`);
    for (const key of missing) console.error(`    ${key}`);
  }

  const extra = Object.keys(map).filter((key) => !used.has(key)).sort();
  if (extra.length) {
    errors += extra.length;
    console.error(`\n✖ "${locale}" defines ${extra.length} unused key(s):`);
    for (const key of extra) console.error(`    ${key}`);
  }

  for (const key of Object.keys(map)) {
    if (typeof map[key] !== 'string' || !map[key].trim()) {
      errors += 1;
      console.error(`\n✖ "${locale}" has an empty value for "${key}"`);
      continue;
    }
    if (!(key in english)) continue;
    const want = placeholders(english[key]);
    const got = placeholders(map[key]);
    if (JSON.stringify(want) !== JSON.stringify(got)) {
      errors += 1;
      console.error(
        `\n✖ "${locale}/${key}" placeholders differ: expected {${want.join(', ')}}, got {${got.join(', ')}}`,
      );
    }
  }
}

const missingSections = Object.keys(locales).filter((locale) => locale !== 'en');
if (!locales.en) {
  errors += 1;
  console.error('\n✖ the English locale is required');
}
if (!missingSections.length) {
  errors += 1;
  console.error('\n✖ at least one non-English locale is required');
}

if (errors) {
  console.error(`\ni18n check failed with ${errors} error(s).`);
  process.exit(1);
}

console.log(`ok  ${Object.keys(locales).length} locales, ${used.size} keys`);

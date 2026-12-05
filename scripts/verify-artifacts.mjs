import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ARTIFACT_FILES } from './lib/artifacts.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');

function hash(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

for (const name of ARTIFACT_FILES) {
  const built = join(dist, name);
  const install = join(root, name);
  if (!existsSync(built) || !existsSync(install)) {
    console.error(`verify-artifacts: missing ${name}; run npm run build`);
    process.exit(1);
  }
  if (hash(built) !== hash(install)) {
    console.error(`verify-artifacts: ${name} differs from dist/${name}`);
    process.exit(1);
  }
  console.log(`ok  dist ↔ root  ${name}`);
}

const EXPECTED_GRANTS = ['GM_getValue', 'GM_registerMenuCommand', 'GM_setValue'].sort();
const EXPECTED_MATCHES = ['https://kinopoisk.ru/*', 'https://www.kinopoisk.ru/*'].sort();
const meta = readFileSync(join(root, 'flicksbar-plus.meta.js'), 'utf8');

function valuesOf(key) {
  return [...meta.matchAll(new RegExp(`^// @${key}\\s+(\\S+)`, 'gm'))]
    .map((match) => match[1])
    .sort();
}

const grants = valuesOf('grant');
if (JSON.stringify(grants) !== JSON.stringify(EXPECTED_GRANTS)) {
  console.error(`verify-artifacts: unexpected @grant: ${grants.join(', ') || 'none'}`);
  process.exit(1);
}
console.log(`ok  grant        ${grants.length}/${EXPECTED_GRANTS.length} expected`);

const matches = valuesOf('match');
if (JSON.stringify(matches) !== JSON.stringify(EXPECTED_MATCHES)) {
  console.error(`verify-artifacts: unexpected @match: ${matches.join(', ') || 'none'}`);
  process.exit(1);
}
console.log(`ok  match        ${matches.length}/${EXPECTED_MATCHES.length} expected`);

for (const key of ['updateURL', 'downloadURL']) {
  const value = valuesOf(key)[0] || '';
  if (!value.includes('/NemoKing1210/flicksbar-plus/main/flicksbar-plus.user.js')) {
    console.error(`verify-artifacts: unexpected @${key}: ${value || 'missing'}`);
    process.exit(1);
  }
  console.log(`ok  ${key.padEnd(12)} ${value}`);
}

if (!/@run-at\s+document-start/.test(meta)) {
  console.error('verify-artifacts: expected @run-at document-start');
  process.exit(1);
}
console.log('ok  run-at       document-start');

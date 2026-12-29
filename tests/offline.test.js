import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { withList } from '../tools/list-files.js';

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const sw = read('sw.js');

test('the offline list is up to date (if not, run: npm run release)', () => assert.ok(withList(sw) === sw));
test('every file the app loads is in the offline list', () => {
  const need = [...read('index.html').matchAll(/(?:src|href)="([^"#]+)"/g)].map(m => m[1])
    .concat([...read('css/fonts.css').matchAll(/url\(\.\.\/([^)]+)\)/g)].map(m => m[1]))
    .concat(JSON.parse(read('manifest.webmanifest')).icons.map(i => i.src));
  assert.ok(need.length > 20);
  for (const f of need) { assert.ok(sw.includes(`'${f}'`), f); assert.ok(existsSync(new URL('../' + f, import.meta.url)), f); }
});

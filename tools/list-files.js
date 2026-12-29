// Writes the list of files that the app stores for offline use into sw.js.
// Run "npm run release" after changing any file. A test fails if you forget.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const inside = folder => readdirSync(new URL(folder, root)).sort().map(f => folder + f);

export function makeList() {
  const files = ['index.html', 'manifest.webmanifest', 'icon.svg', ...inside('css/'), ...inside('js/'), ...inside('icons/'),
    ...inside('fonts/').filter(f => f.endsWith('.woff2')), 'vendor/katex/katex.mjs'];
  const lines = files.map(f => `  '${f}': '${createHash('sha256').update(readFileSync(new URL(f, root))).digest('base64')}'`);
  const version = createHash('sha256').update(lines.join()).digest('hex').slice(0, 8);
  return `// LIST START\nconst VERSION = '${version}';\nconst FILES = {\n${lines.join(',\n')}\n};\n// LIST END`;
}
export const withList = text => text.replace(/\/\/ LIST START[\s\S]*\/\/ LIST END/, () => makeList());

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const sw = new URL('sw.js', root);
  writeFileSync(sw, withList(readFileSync(sw, 'utf8')));
}

// Fails if the first download (the entry script) grows past the budget in docs/SPEC.md.
import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const BUDGET_KB = 150;
const html = readFileSync('dist/index.html', 'utf8');
const entry = /src="\/assets\/(index-[^"]+\.js)"/.exec(html)?.[1];
if (!entry) {
  console.error('check-size: no entry script found in dist/index.html. Run the build first.');
  process.exit(2);
}
const kb = gzipSync(readFileSync(`dist/assets/${entry}`)).length / 1024;
const chunks = readdirSync('dist/assets').filter((f) => f.endsWith('.js')).length;
console.log(`entry ${entry}: ${kb.toFixed(1)} KB gzipped (budget ${BUDGET_KB} KB), ${chunks} script files in all`);
if (kb > BUDGET_KB) {
  console.error('check-size: over budget.');
  process.exit(1);
}

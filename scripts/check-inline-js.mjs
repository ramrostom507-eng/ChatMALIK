import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
let checked = 0;
for (let index = 0; index < scripts.length; index++) {
  const attributes = scripts[index][1] || '';
  const source = scripts[index][2] || '';
  if (/\bsrc\s*=/.test(attributes) || !source.trim()) continue;
  if (/type\s*=\s*["']application\/(ld\+json|json)["']/i.test(attributes)) continue;
  new vm.Script(source, { filename: 'index.html:inline-script-' + (index + 1) });
  checked++;
}
if (!checked) throw new Error('No inline JavaScript blocks were found.');
console.log('Syntax OK: ' + checked + ' inline JavaScript blocks in index.html.');

// Prints every recordable line as JSON: [{who, key, text}], pulled straight from index.html
// so the recordings always match the on-screen script.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const grab = name => { const a = html.indexOf(`const ${name} = {`); const b = html.indexOf('\n};', a); return html.slice(a, b + 3); };
const ctx = {}; vm.runInNewContext(grab('CUTS').replace('const CUTS', 'this.CUTS') + grab('LINES').replace('const LINES', 'this.LINES'), ctx);
const out = [];
for (const [id, steps] of Object.entries(ctx.CUTS)) steps.forEach((s, i) => out.push({who: s.w, key: `${id}-${i}`, text: s.t}));
for (const [key, text] of Object.entries(ctx.LINES)) out.push({who: 'trig', key, text});
console.log(JSON.stringify(out, null, 1));

// Prints every narrated text as {lang: {id: [[sentence, …], …paragraphs]}}, split exactly as the app splits it.
import { cpSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const dir = mkdtempSync(join(tmpdir(), 'burgos-'));
cpSync(new URL('../js', import.meta.url), dir, { recursive: true });
writeFileSync(join(dir, 'package.json'), '{"type":"module"}');
const { STOPS, PREAMBLE } = await import(join(dir, 'stops.js')), { intro } = await import(join(dir, 'es.js')), { reading } = await import(join(dir, 'santamaria.js'));
const split = (p) => p.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g).map((s) => s.trim()), out = { es: {}, en: {} };
out.es.intro = intro.map(split); out.en.intro = PREAMBLE.map(split);
for (const s of STOPS) { out.es[s.id] = reading(s, 'es').s.map(split); out.en[s.id] = s.s.map(split); }
console.log(JSON.stringify(out));

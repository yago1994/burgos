// Bundle the same data the player reads, without requiring a package.json.
const { buildSync } = require('esbuild');
const fs = require('node:fs');
const code = buildSync({stdin: {contents: `
  import {STOPS, PREAMBLE} from './js/stops.js';
  import {intro} from './js/es.js';
  import {reading} from './js/santamaria.js';
  export default [{id:'intro',n:0,t:'Jesuitas',es:intro,en:PREAMBLE},
    ...STOPS.map(s=>({id:s.id,n:s.n,t:reading(s,'es').t,es:reading(s,'es').s,en:s.s}))];
`, resolveDir: process.cwd()}, bundle:true,format:'cjs',write:false}).outputFiles[0].text;
const target = {};
Function('module',code)(target);
const rows = target.exports.default;
if (process.argv.includes('--json')) console.log(JSON.stringify(rows));
else fs.writeFileSync('Guiones.md', '# Burgos · Guiones para el paseo\n\nLa salida está junto a Jesuitas. La parada 2 ya está grabada y aprobada.\n\n'+rows.map(r=>
  '## '+(r.n || 'Salida')+' · '+r.t+'\n\n### Español\n\n'+r.es.join('\n\n')+'\n\n### English\n\n'+r.en.join('\n\n')
).join('\n\n')+'\n');

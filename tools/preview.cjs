const fs = require('fs');
const { buildSync } = require('esbuild');
const data = file => 'data:'+ (file.endsWith('jpg')?'image/jpeg':file.endsWith('json')?'application/json':'audio/mp4')+';base64,'+fs.readFileSync(file).toString('base64');
const bundle=buildSync({entryPoints:['js/app.js'],bundle:true,format:'iife',write:false,define:{'import.meta.url':'"https://burgos.invalid/js/cathedral.js"'},minify:true,legalComments:'inline'}).outputFiles[0].text;
let html=fs.readFileSync('index.html','utf8').replace(/<link rel="manifest".*?\n/,'\n').replace(/<link rel="preconnect".*?\n/,'\n');
const imgs=Object.fromEntries(fs.readdirSync('old').filter(n=>n.endsWith('.jpg')).map(n=>['old/'+n,data('old/'+n)]));
const walk = process.argv.includes('--walk');
const cues={}, m4a=[];
for (const dir of ['audio','audio/es','audio/en']) {
  for (const name of fs.readdirSync(dir)) {
    const file=dir+'/'+name;
    if (!walk && !['organ.m4a','river.m4a','santamaria.m4a','santamaria.json'].includes(name)) continue;
    if (name.endsWith('.m4a')) m4a.push(file);
    if (name.endsWith('.json')) cues[file]=JSON.parse(fs.readFileSync(file));
  }
}
const intro=`
window.sampleOnly=${!walk};
window.previewCues=${JSON.stringify(cues)};
const pictures=${JSON.stringify(imgs)}, embedded=${JSON.stringify(Object.fromEntries(m4a.map(n=>[n,data(n)])))};
const imageSrc = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');
Object.defineProperty(HTMLImageElement.prototype, 'src', {...imageSrc, set(path){imageSrc.set.call(this,pictures[path] || path)}});
document.querySelector('.plate').style.backgroundImage='url('+pictures['old/map.jpg']+')';
const originalFetch=window.fetch;
window.fetch=(url,...args)=>String(url).endsWith('/cathedral.json')?originalFetch('${data('js/cathedral.json')}'):originalFetch(url,...args);
const Media=window.Audio;
window.Audio=function(path){return new Media(embedded[path]||path)};
`;
const end=walk ? `document.getElementById('startEs').click();` : `document.getElementById('sample').click();document.getElementById('es').click();document.getElementById('stop').classList.add('enter');`;
html=html.replace(/<script type="module".*?<\/script>/,()=>'<script>'+intro+bundle.replace(/<\/script/gi,'<\\/script')+end+'</script>');
fs.writeFileSync(walk?'Burgos.html':'Santa-Maria.html',html);

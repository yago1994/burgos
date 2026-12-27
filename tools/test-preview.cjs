const fs=require('fs'),assert=require('node:assert/strict');
const { JSDOM }=require('jsdom');
const tracks=[],spoken=[],levels=[];
let failing=false;
const {window}=new JSDOM(fs.readFileSync('Santa-Maria.html','utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://test.invalid/',beforeParse(w){
  w.matchMedia=()=>({matches:true});w.fetch=fetch;
  w.HTMLElement.prototype.scrollIntoView=()=>{};
  w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:()=>()=>{}});
  w.SpeechSynthesisUtterance=class{constructor(t){this.text=t}};
  w.speechSynthesis={speak(s){spoken.push(s)},cancel(){},getVoices:()=>[]};
  w.Audio=class{constructor(path){this.path=path;this.readyState=4;this.duration=70;this.currentTime=0;this.paused=true;tracks.push(this)}
   play(){if(failing)return Promise.reject(Error());this.paused=false;return Promise.resolve()}
   pause(){this.paused=true}};
  w.AudioContext=class{resume(){return Promise.resolve()} createGain(){return {connect(){},disconnect(){},gain:{value:0,cancelScheduledValues(){},setValueAtTime(){},linearRampToValueAtTime(v){levels.push(v)}}}} createMediaElementSource(){return {connect(g){return g},disconnect(){}}}};
}});
const d=window.document,$=k=>d.getElementById(k),flush=()=>new Promise(r=>setImmediate(r));
(async()=>{
assert.equal($('stop').hidden,false);assert.equal($('st').textContent,'Una puerta para un emperador');
assert.equal(tracks.length,0);
$('listen').click();await flush();assert.equal(spoken.length,0);
assert.equal(tracks.length,3);
for(const [i,name] of ['river','organ','es/santamaria'].entries()){
 assert.ok(tracks[i].path==='data:audio/mp4;base64,'+fs.readFileSync('audio/'+name+'.m4a','base64'));
}
$('listen').click();$('posters').click();assert.equal($('pt').textContent,'Carteles');$('pback').click();

for(const lang of ['es','en']){
 $(lang).click();
 const cues=window.previewCues['audio/'+lang+'/santamaria.json'];
 assert.equal(d.querySelectorAll('#story .s').length, cues.length);
 $('listen').click();await flush();
 let voice=tracks.at(-1);
 assert.ok(!voice.paused);
 assert.ok(voice.path==='data:audio/mp4;base64,'+fs.readFileSync('audio/'+lang+'/santamaria.m4a','base64'));
 for(let i=0;i<cues.length;i++) {
   voice.currentTime=cues[i]+.01;voice.ontimeupdate();
   assert.ok(d.querySelectorAll('#story .s')[i].classList.contains('on'));
 }
 console.log(lang,cues.length,'cues checked');
 $('listen').click();assert.ok(tracks.every(t=>t.paused));
 const pos=voice.currentTime;
 $('listen').click();await flush();assert.equal(voice.currentTime,pos);assert.ok(!voice.paused);
 assert.ok(tracks.slice(-2).every(t=>t.currentTime===pos&&!t.paused));
 const slider=d.querySelector('[data-track=organ]');slider.value=35;slider.oninput();
 assert.equal(JSON.parse(window.localStorage.getItem('burgos-survey-jesuitas')).levels.organ,35);
 $('hero').click();assert.ok(tracks.every(t=>t.paused));$('pback').click();
 assert.equal($('listen').textContent,lang==='en'?'Listen':'Escuchar');
}
assert.ok(levels.includes(.8*.24));assert.ok(levels.includes(.35*.24));
$('es').click();$('sound').click();assert.equal($('sound').getAttribute('aria-pressed'),'false');
failing=true;
$('listen').click();await flush();assert.equal(spoken.at(-1).lang,'es-ES');
assert.ok(spoken.at(-1).text.startsWith('Has llegado'));
spoken.at(-1).onend();assert.ok(spoken.at(-1).text.startsWith('Frente'));
$('listen').click();$('listen').click();assert.ok(spoken.at(-1).text.startsWith('Frente'));
$('en').click();$('listen').click();await flush();assert.equal(spoken.at(-1).lang,'en-GB');
$('tomap').click();assert.ok(tracks.every(t=>t.paused));
console.log('media pause, resume, language, mixing, navigation, fallback all passed');
window.close();
})().catch(err=>{console.error(err);window.close();process.exitCode=1;});

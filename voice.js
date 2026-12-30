// Voice lines and hit sounds. One file per line, so any of them can be swapped by replacing the mp3.
window.MemeVoice=(function(){
const W=['mason','bulalo'],M=['punch','kick','power','taunt','ultimate'],FX=['hit','heavy','block','ko','street','moped','cheer','ooh','smash','an-title','an-choose','an-r1','an-r2','an-r3','an-fight','an-ko','an-time','an-mason','an-bulalo','an-perfect','an-air'],buf={},live={},log=[],
// every fighter has more than one line per move, all from the original clips; they take turns
TAKES={mason:{punch:['MATIGAS KA?!','BUMABA KA DIYAN!','IKAW MAY KASALANAN!'],kick:['BABANATAN NA KITA!','LALABAN KA?!'],power:['ANONG PETSA? ANONG ORAS?!','INAABALA MO ORAS KO!','SINO PRESIDENTE? BBM!']},
 bulalo:{punch:["SA'N 'YUNG PRUWEBA?",'ANG CUP NOODLES, PARE, NODILS!'],kick:['MAY LAMAN!','MGA BUTO-BUTO!'],power:['NODILS, PARE!','BAKIT AKO BIBIGYAN NG CUP NOODLES?!',"PA'NO N'YA SUTSUTIN 'YUNG NOODLES?!"]}},
MORE=[...W.flatMap(w=>Object.entries(TAKES[w]).flatMap(([m,L])=>L.slice(1).map((_,i)=>w+'-'+m+(i+2)))),'mason-win1','mason-air','bulalo-win1'],turn={};let ctx=null,out=null,off=false,clock=()=>performance.now()/1000;
try{off=localStorage.getItem('mf-mute')==='1'}catch(e){}
function wake(){if(!ctx){try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}   // iPhone: play even with the side switch on silent
const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ctx=new A();const c=ctx.createDynamicsCompressor();out=ctx.createGain();out.gain.value=off?0:1;out.connect(c);c.connect(ctx.destination);
 for(const n of[...W.flatMap(w=>M.map(m=>w+'-'+m)),...MORE,...FX])fetch('voice/'+n+'.mp3').then(r=>{if(!r.ok)throw Error(n+' '+r.status);return r.arrayBuffer()}).then(b=>new Promise((y,n)=>ctx.decodeAudioData(b,y,n))).then(b=>{buf[n]=b;if(n==='street'&&amb)street(amb)}).catch(e=>console.warn('sound',e.message))}
 if(ctx.state!=='running')ctx.resume().catch(()=>{})}
for(const e of['pointerdown','pointerup','keydown'])addEventListener(e,wake,true);
document.addEventListener('visibilitychange',()=>{if(ctx)document.hidden?ctx.suspend():ctx.resume()});
// the street under everything: a seamless loop, plus a moped going by now and then. quiet in the menu, up during a match
let amb=0,ambN=null,nextMoped=6;
function street(v){if(v!==amb)log.push([+clock().toFixed(3),'street',v]);amb=v;if(!ctx||!buf.street)return;if(!ambN){const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=buf.street;s.loop=true;s.loopStart=.2;s.loopEnd=32.2;g.gain.value=0;s.connect(g);g.connect(out);s.start(0,.2);ambN={s,g}}ambN.g.gain.setTargetAtTime(v,ctx.currentTime,.6)}
let calling=null;
function start(n,v){log.push([+clock().toFixed(3),n,v]);if(!ctx||!buf[n])return null;const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=buf[n];g.gain.value=v;s.connect(g);g.connect(out);s.start();return{s,g}}
return{log,buf,len:{},
 // says the next line for this move and returns its words, so the text always matches the voice
 next(w,m,words){m=MemeRig.KIND[m]||m;const L=TAKES[w][m];if(!L){this.say(w,m);return words}const p=live[w],now=clock()*1000;if(p&&now<p.end&&p.m===m)return L[p.i];const i=(turn[w+m]=((turn[w+m]===undefined?-1:turn[w+m])+1)%L.length);this.say(w,m+(i?i+1:''));Object.assign(live[w],{m,i});return L[i]},setClock(f){clock=f},
 // a fighter says one line at a time; pressing the same move again lets the line finish
 say(w,m){const n=w+'-'+m,p=live[w],now=clock()*1000;if(p&&p.n===n&&now<p.end)return;if(p&&p.v){try{p.v.g.gain.setTargetAtTime(0,ctx.currentTime,.015);p.v.s.stop(ctx.currentTime+.08)}catch(e){}}live[w]={n,v:start(n,1),end:now+(buf[n]?buf[n].duration:this.len[n]||0)*1000}},
 // true while that line is still being said
 saying(w,m){const p=live[w];return!!p&&p.n===w+'-'+m&&clock()*1000<p.end},
 fx(n,v=.6){start(n,v)},street,
 traffic(dt){if((nextMoped-=dt)<=0){nextMoped=11+Math.random()*14;start('moped',.22)}},
 // the announcer never talks over himself
 call(n){if(calling&&ctx){try{calling.g.gain.setTargetAtTime(0,ctx.currentTime,.02);calling.s.stop(ctx.currentTime+.1)}catch(e){}}calling=start('an-'+n,1)},get muted(){return off},mute(x){off=x;if(out)out.gain.value=x?0:1;try{localStorage.setItem('mf-mute',x?'1':'0')}catch(e){}}}})();

// Online fights. Both phones run the same fight at 60 steps a second and swap only button presses, each tagged with the step it
// belongs to. A press is played a few steps late on both sides, so it has time to arrive: the same idea as delay-based netcode.
(function(){
const LINK=location.href.split('#')[0],TICK=1000/60,BTN=['','punch','kick','power','ultimate','launch'];
const enc=(x,y,b)=>String.fromCharCode(48+(x+1)+(y+1)*3+Math.max(0,BTN.indexOf(b))*9),dec=c=>{const v=c.charCodeAt(0)-48;return v>=0&&v<54?[v%3-1,Math.floor(v/3)%3-1,BTN[Math.floor(v/9)]]:[0,0,'']};
// The two phones talk straight to each other (WebRTC). PeerJS's free public server only introduces them: the room code is the address.
function link(code,host){return new Promise((ok,no)=>{const id='meme-fighters-ph-'+code,opt=window.MEME_PEER||{},P=host?new Peer(id,opt):new Peer(opt);let conn=null,fn=null,err=null,dead=false,done=false,theirs=null;
 const list=()=>{const a=[{sameTab:true,peer:'me',presence:{}}];if(conn&&conn.open)a.push({sameTab:false,peer:'friend',presence:theirs?{d:theirs}:{}});return a},tell=()=>{if(fn&&!dead)fn({peers:list()})};
 const R={onPeers(f,e){fn=f;err=e;setTimeout(tell,0)},async presence(p){if(conn&&conn.open&&conn.dataChannel&&conn.dataChannel.bufferedAmount<20000)conn.send(p.d)},async leave(){dead=true;try{if(conn)conn.close()}catch(e){}setTimeout(()=>{try{P.destroy()}catch(e){}},300)}};
 const end=()=>{if(!dead){conn=null;tell()}},hook=c=>{conn=c;let last=performance.now();c.on('data',d=>{last=performance.now();if(d&&typeof d==='object'){theirs=d;tell()}});c.on('close',end);c.on('error',end);
  const iv=setInterval(()=>{if(dead||conn!==c){clearInterval(iv);return}if(performance.now()-last>15000){clearInterval(iv);try{c.close()}catch(e){}end()}},1000)};
 const fail=t=>{if(!done){done=true;dead=true;try{P.destroy()}catch(e){}no(Object.assign(Error(t),{code:t}))}};
 P.on('open',()=>{if(host){done=true;ok(R)}else{const c=P.connect(id,{serialization:'json',reliable:false});c.on('open',()=>{done=true;hook(c);ok(R);tell()});c.on('close',()=>fail('full'));setTimeout(()=>fail('timeout'),15000)}});
 if(host)P.on('connection',c=>{if(conn){c.on('open',()=>{c.send({h:1,o:'taken'});setTimeout(()=>c.close(),400)});return}c.on('open',()=>{if(conn){c.close();return}hook(c);tell()})});
 P.on('disconnected',()=>{if(!dead&&!P.destroyed)try{P.reconnect()}catch(e){}});   // only the introduction server dropped; the fight goes on
 P.on('error',e=>fail(e.type||'error'));setTimeout(()=>fail('timeout'),20000)})}
window.MemeNet=function(){
 let room=null,host=false,pick='mason',n=0,opp=null,od=null,mine='',lastSend=0,seen=[0,0],rtt=[],got=0,quitting=false;
 let on=false,t=0,D=8,sent=0,out='',outAt=0,inn={},need=0,ack=0,acc=0,btn='',stall=0,stalls=0,theirStalls=0,bumped=0,hist={},chk=null,chkd=-1,fixes=0,step=null,G=null;
 const cb={state:()=>{},start:()=>{},left:()=>{}};
 const now=()=>Math.round(performance.now());
 async function join(code,isHost,p){await leave();quitting=false;host=isHost;pick=p||'mason';n=1;opp=od=null;rtt=[];got=0;const got1=await link(code,isHost);if(quitting){got1.leave();return}room=got1;const r=room;r.onPeers(c=>r===room&&peers(c.peers),e=>{if(r===room)gone('lost')});push(true)}
 function peers(P){const me=P.find(p=>p.sameTab);if(me)mine=me.peer;const o=P.filter(p=>!p.sameTab&&p.presence&&p.presence.d&&typeof p.presence.d==='object');
  let q=opp&&o.find(p=>p.peer===opp);
  if(opp&&!q&&!P.some(p=>p.peer===opp)){gone('left');return}
  if(!q){q=o.find(p=>host?p.presence.d.h===0:p.presence.d.h===1);if(!q)return;if(!host&&q.presence.d.o==='taken'){gone('full');return}opp=q.peer}
  read(q.presence.d)}
 function read(d){if(d===od)return;if(d.v&&window.MF_V&&d.v!==window.MF_V){gone('old');return}od=d;if(typeof d.p==='number'&&d.p!==seen[0])seen=[d.p,now()];
  if(Array.isArray(d.e)&&d.e[0]>0){const r=now()-d.e[0]-(+d.e[1]||0);if(r>=0&&r<5000&&d.e[0]!==got){got=d.e[0];rtt.push(r);if(rtt.length>12)rtt.shift()}}
  if(!host&&(d.f==='mason'||d.f==='bulalo'))pick=d.f==='mason'?'bulalo':'mason';
  if(on&&d.n===n&&typeof d.i==='string'&&d.i.length<=400&&Number.isInteger(d.t)&&d.t>=0){for(let k=0;k<d.i.length;k++)if(d.t+k>=t)inn[d.t+k]=d.i[k];while(inn[need]!==undefined)need++;
   if(Number.isInteger(d.k)&&d.k>ack&&d.k<=sent)ack=d.k;
   if(+d.w>theirStalls){if(+d.w-theirStalls>=8&&now()-bumped>700&&D<26){D+=2;bumped=now();theirStalls=+d.w}}
   if(!host&&Array.isArray(d.c)&&d.c.length===9&&d.c.every(Number.isFinite)&&d.c[0]>chkd)chk=d.c}
  if(!on)cb.state({friend:true,want:Number.isInteger(d.r)&&d.r>=n,ping:ping()});maybe()}
 const ping=()=>rtt.length?[...rtt].sort((a,b)=>a-b)[Math.floor(rtt.length*.7)]:0;
 let armed=0;
 function maybe(){if(on||!od||!armed||!(od.r>=n))return;if(rtt.length<4&&now()-armed<4000)return;begin()}
 function begin(){on=true;t=0;sent=0;out='';outAt=0;inn={};need=0;ack=0;acc=0;btn='';stall=stalls=theirStalls=0;hist={};chk=null;chkd=-1;fixes=0;bumped=now();D=Math.max(5,Math.min(20,Math.ceil((ping()/2+45)/TICK)));for(let k=0;k<D;k++){out+=enc(0,0,'');sent++}cb.start(pick,n);push(true)}
 function want(){armed=now();push(true);maybe()}
 // everything the friend still needs, whole every time, so a lost message costs nothing
 function push(force){if(!room)return;const T=now();if(!force&&T-lastSend<(on?24:150))return;lastSend=T;if(on&&ack>outAt){out=out.slice(ack-outAt);outAt=ack}
  const d={v:window.MF_V,h:host?1:0,r:armed?n:n-1,p:T,e:[seen[0],T-seen[1]]};if(host){d.f=pick;d.o=''}if(on){d.n=n;d.t=outAt;d.i=out.slice(0,360);d.k=need;d.w=stalls;if(host&&hist.c)d.c=hist.c}room.presence({d}).catch(()=>{})}
 setInterval(()=>{if(room){push();maybe()}},50);
 const snap=S=>{const a=S.mason,b=S.bulalo;return[a.x,a.y,a.hp,a.mt,b.x,b.y,b.hp,b.mt].map(v=>Math.round(v*1e4)/1e4)};
 function frame(ms,X){G=X.G;const free=G.phase==='end'||G.phase==='menu';if(G.phase==='menu'){on=false;armed=0;n++;X.step(ms/1000);push(true);return}
  acc=Math.min(acc+ms,TICK*9);let did=0;
  while(acc>=TICK){if(!free&&G.phase!=='end'&&inn[t]===undefined){stall+=TICK;stalls++;if(stall>900)cb.state({wait:true,secs:stall/1000});acc=Math.min(acc,TICK);break}
   if(stall>900)cb.state({wait:false});stall=0;
   while(sent<=t+D){out+=enc(G.inp.x,G.inp.y,btn);btn='';sent++}
   const raw=[G.inp.x,G.inp.y],A=dec(out[t-outAt]||own[t]||'4'),B=dec(inn[t]||'4');own[t+D]=out[t+D-outAt];delete own[t-2];
   G.inp.x=A[0];G.inp.y=A[1];if(A[2])G.feed(G.inp,A[2]);G.ai.x=B[0];G.ai.y=B[1];if(B[2])G.feed(G.ai,B[2]);
   acc-=TICK;did++;X.step(1/60,acc<TICK);G.inp.x=raw[0];G.inp.y=raw[1];
   if(t%20===0&&G.S.mason){const s=snap(G.S);if(host)hist.c=[t,...s];else{hist[t]=s;delete hist[t-600]}}
   delete inn[t];t++;if(G.phase==='menu')break}
  // the two phones can round a number differently: now and then the room's owner sends the real positions and health
  if(chk){const h=hist[chk[0]],S=G.S;if(h&&S.mason){chkd=chk[0];const d=chk.slice(1).map((v,i)=>v-h[i]);[['x',0,.02],['hp',2,.01],['mt',3,.01]].forEach(([k,i,m])=>['mason','bulalo'].forEach((w,j)=>{const v=d[i+j*4];if(Math.abs(v)>m){S[w][k]+=v;if(k!=='x')S[w][k]=Math.max(0,Math.min(100,S[w][k]));fixes++;for(const q in hist)if(Array.isArray(hist[q])&&+q>chk[0])hist[q][i+j*4]+=v}}));chk=null}else if(!h&&chk[0]<t-600)chk=null}
  push()}
 const own={};
 function gone(why){const was=!!room;on=false;armed=0;const r=room;room=null;opp=od=null;if(r)r.leave().catch(()=>{});if(was&&!quitting)cb.left(why)}
 async function leave(){quitting=true;gone('me')}
 return{cb,join,leave,want,frame,ping,link:c=>LINK+'#room-'+c,press:m=>{btn=m},get on(){return on},get inRoom(){return!!room},get host(){return host},get pick(){return pick},get info(){return{t,D,stalls,fixes,ping:ping(),need}},code:()=>{let s='';const a=new Uint32Array(4);crypto.getRandomValues(a);for(const v of a)s+='abcdefghjkmnpqrstuvwxyz'[v%23];return s}}}
})();

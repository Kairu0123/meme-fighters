// The fight: movement, blocking, hits, meter, rounds, a computer opponent, and the landscape touch controls.
(function(){
const NAME={mason:'Boss Mason',bulalo:'Bulalord'},SPEED=3.0,RUN=6.6,EDGE=9.5,NEAR=1.25,ROUND=60;
// reach in metres, stun in seconds, low = goes over a crouching fighter
const HIT={punch:{dmg:6,reach:2.15,stun:.3,push:1.6,high:1},kick:{dmg:10,reach:2.6,stun:.5,push:3.4},power:{dmg:16,reach:2.6,stun:.6,push:5,down:1,chip:.2,cost:25},launch:{dmg:7,reach:2.15,stun:.7,push:1.2,chip:0,up:1},ultimate:{dmg:25,reach:99,stun:.6,push:4,down:1,chip:.2,cost:100},
 // directions: over = crouching can't block it, low = standing can't block it, anti = catches jumpers, body = folds them over
 fpunch:{dmg:9,reach:2.35,stun:.46,push:2.2},bpunch:{dmg:9,reach:2.2,stun:.42,push:2,anti:1},rpunch:{dmg:10,reach:2.45,stun:.5,push:5.2,body:1},
 fkick:{dmg:11,reach:2.6,stun:.5,push:5},bkick:{dmg:9,reach:2.45,stun:.5,push:2.6},dkick:{dmg:7,reach:2.55,stun:.6,push:1.6,down:1,low:1},rkick:{dmg:12,reach:2.75,stun:.6,push:4.6,down:1}},
KIND=MemeRig.KIND,OWN={mason:{fpunch:{over:1}},bulalo:{fpunch:{body:1,reach:2.6,push:3},rkick:{low:1,dmg:9,push:2.4}}},
TIER={punch:1,kick:2,launch:2,power:3,ultimate:4};for(const k in KIND)TIER[k]=TIER[KIND[k]];
// joystick + button: which attack comes out. A dash or a run beats the direction; in the air there is only the plain punch and kick
const command=(o,I,face)=>{const b=I.buf;if(b!=='punch'&&b!=='kick'||o.air)return b;const c=b==='punch'?'punch':'kick';if(o.dash>0&&o.dd>0||o.run)return'r'+c;if(I.y<-.5)return b==='punch'?'launch':'dkick';const d=I.x*face;return d>.5?'f'+c:d<-.5?'b'+c:b};
// a hit that connects can flow into another move: punch, kick, punch, kick. The fourth hit always knocks down
// dash: seconds, distance. Same timing as Ryu's in Street Fighter 6 (19 and 23 frames); going back is slower and shorter.
const DASH={f:[.317,2.0],b:[.383,1.5]};
// launcher, then up to three hits in the air; the last one slams them into the road, so nobody is ever stuck in it
const ROOM={mason:{kick:1.95,punch:1.5,power:1.45,launch:1.3},bulalo:{kick:2.05,punch:1.5,power:1.4,launch:1.3}},room=(w,m)=>ROOM[w][m]||({fkick:1.9,bkick:1.7,dkick:1.85,fpunch:1.5,bpunch:1.25})[m]||0,AIRHITS=3,ROLL=.46;
const CHAIN=4,chains=(a,b)=>{a=KIND[a]||a;b=KIND[b]||b;return b==='launch'?a==='punch'||a==='kick':b==='power'||b==='ultimate'?TIER[b]>TIER[a]:(a==='punch'||a==='kick')&&a!==b};
// seconds before standing at which each stage of getting up starts
const GETUP={mason:[['situp',.80,.24],['kneel',.46,.25],['rise',.17,.18]],bulalo:[['situp',.60,.18],['kneel',.34,.18],['rise',.12,.13]]},LIE={mason:1.12,bulalo:.88},
// a blocked hit still shoves: how fast the blocker slides back, by move and by who throws it
SHOVE={punch:2.6,kick:4.8,power:6.6,ultimate:7,launch:4.2},HEAVY={mason:1.2,bulalo:1};
window.MemeFight=function(X){ // X: F, stage, say, play(who,move), setMe(who), cine(), end()
const F=X.F,stage=X.stage,el=(t,c,p,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!==undefined)e.innerHTML=h;p&&p.append(e);return e};
const hud=el('div','hud',stage),side=w=>{const e=el('div','side '+w,hud,`<div class="nm"><span>${NAME[w]}</span><em></em></div><div class="hp"><u></u><b></b></div><div class="mt"><b></b></div>`);return{name:e.querySelector('.nm span'),hp:e.querySelector('.hp b'),lag:e.querySelector('.hp u'),mt:e.querySelector('.mt b'),box:e.querySelector('.mt'),win:e.querySelector('em')}};
const H={mason:side('mason')};const clock=el('div','clock',hud,'60');H.bulalo=side('bulalo');
const snd=el('button','snd',hud);const paintSnd=()=>{snd.textContent=MemeVoice.muted?'Sound off':'Sound on';snd.setAttribute('aria-pressed',!MemeVoice.muted)};paintSnd();snd.onclick=()=>{MemeVoice.mute(!MemeVoice.muted);paintSnd()};
const quit=el('button','snd quit',hud,'Menu');quit.onclick=()=>{if(net.inRoom)net.leave();wait('');live=false;phase='menu';slow=0;X.halt();S.mason=S.bulalo=undefined;reset();showMenu(false);draw()};
const pad=el('div','pad',stage),zone=el('div','zone',pad),stick=el('div','stick',pad,'<i></i>'),nub=stick.firstChild,btns=el('div','btns',pad);
const KEY={punch:'J',kick:'K',power:'L',ultimate:'I'},B={};for(const m of['punch','kick','power','ultimate']){B[m]=el('button','b-'+m,btns,`<span>${m==='ultimate'?'Ulti':m}</span><kbd>${KEY[m]}</kbd>`);B[m].setAttribute('aria-label',m)}
const menu=el('div','menu',stage);const turn=el('div','turn',document.body,'<div><b></b>Turn your phone sideways</div>');
const S={};let on=false,live=false,me='mason',cpu='bulalo',time=ROUND,round=1,phase='menu',pt=0,slow=0,clk=0,mode='pvc';
const inp={x:0,y:0,buf:'',bt:0},ai={x:0,y:0,buf:'',bt:0};
const other=w=>w==='mason'?'bulalo':'mason';
function reset(){X.hush&&X.hush();for(const w of['mason','bulalo']){const f=F[w],o=S[w]||(S[w]={wins:0,mt:25});Object.assign(o,{walkin:0,z:0,zv:0,goal:null,jug:0,roll:0,px:0,pushcd:0,dash:0,dd:0,dcd:0,slide:0,scr:0,x:w==='mason'?-1.9:1.9,run:false,pre:0,land:0,fk:false,held:0,tap:0,tdir:0,was:0,y:0,vy:0,vx:0,jx:0,shk:0,flying:false,bounce:false,hp:100,lag:100,st:0,down:0,safe:0,combo:0,walk:0,air:false,hitDone:false});f.boost=0;f.setBase('guard',.2,true)}time=ROUND;inp.buf=ai.buf='';inp.x=inp.y=ai.x=ai.y=0;for(const w in mind)delete mind[w]}
function start(w,md){mode=md||'pvc';stage.classList.toggle('watch',mode==='cvc');me=w;cpu=other(w);S.mason=S.bulalo=undefined;reset();round=1;menu.hidden=true;stage.classList.add('playing');X.halt();if(X.stage3&&X.stage3.m)X.stage3.reset();X.setMe(mode==='net'?'mason':me);if(mode==='net'){F.mason.t=0;F.bulalo.t=1.3}for(const w in H)H[w].name.textContent=NAME[w]+(mode==='net'&&w===me?' (you)':'');MemeVoice.street(.6);H.mason.win.textContent=H.bulalo.win.textContent='';go('intro');draw()}
function go(p){phase=p;pt=0;live=p==='fight';if(p==='intro'){X.say(round>2?'Final round':'Round '+round);MemeVoice.call('r'+Math.min(3,round))}if(p==='fight'){X.say('Fight!');MemeVoice.call('fight')}}
const busy=w=>!!(F[w].step||F[w].clip),free=w=>{const o=S[w];return !busy(w)&&o.st<=0&&o.down<=0&&!(o.roll>0)};
function wreck(q,o,p){if(X.stage3.smash(q,o.x,Math.sign(o.vx)||1,p)){X.jolt(.15);X.dust(q.x,10,q.z);MemeVoice.fx('smash',.9);MemeVoice.fx('ooh',.45);buzz(50)}}
function roll(w,o,f,dt){const k=1-o.roll/ROLL,fwd=o.rd===(Math.sign(S[other(w)].x-o.x)||1),i=Math.min(4,Math.floor(k*5));if(i!==o.ri){o.ri=i;f.setBase('roll'+((fwd?i:4-i)+1),ROLL/5*1.05)}
 o.roll-=dt;o.x+=o.rd*2.7/ROLL*(1.35-.7*k)*dt;if(o.roll<=0){o.roll=0;f.setBase('guard',.16);f.thud(1.2);X.dust(o.x,3)}}
function attack(w,m){const o=S[w],h=HIT[m];if((h.cost||0)>o.mt||F[other(w)].move==='ultimate'&&F[other(w)].step)return false;o.mt-=h.cost||0;o.hitDone=false;if(o.dash>0){if(o.dd>0)o.vx+=(Math.sign(S[other(w)].x-o.x)||1)*4.2;o.dash=0}if(o.run){o.vx+=(Math.sign(S[other(w)].x-o.x)||1)*5;o.run=false}o.n=(o.n||0)+1;if(m==='ultimate'){const e=other(w);if(S[e].down<=0)F[e].setBase('guard',.1,true);S[e].vx=0;o.y=0;o.vy=0;o.air=false}F[w].airb=o.air||o.y>.3;X.play(w,m);return true}
// called at the moment a move reaches full stretch
function hit(f,step){if(!on||step.quiet||!step.hit)return;const w=f.who,e=other(w),o=S[w],t=S[e],m=f.move,K=KIND[m]||m,h=OWN[w][m]?Object.assign({},HIT[m],OWN[w][m]):HIT[m];if(!h||!live)return;const g=F[e],d=Math.abs(o.x-t.x),low=(g.base==='crouch'||g.base==='lowblock');
 const jug=t.flying&&t.jug>0&&o.y>.4&&(K==='punch'||K==='kick');
 if(m!=='ultimate'&&(g.move==='ultimate'&&g.step||d>h.reach+(jug?.5:0)||t.safe>0||t.down>0&&!jug||Math.abs(o.y-t.y)>(h.anti?2.7:1.5)||(h.high&&low&&!o.air)))return;
 o.hitDone=true;const I=e===me?inp:ai,dir=Math.sign(t.x-o.x)||1,back=I.x*dir>.35,block=back&&!busy(e)&&!t.air&&t.st<=0&&!(t.dash>0)&&!(h.over&&I.y<-.4)&&!(h.low&&I.y>=-.4);t.dash=0;let dm=h.dmg*f.power*(K==='kick'?(w==='mason'?.92:1.14):1);   // the flying kick is riskier than the standing one, so it hits harder
 if(o.combo&&t.st>0)dm*=Math.max(.5,1-.12*o.combo);if(jug)dm*=.75;
 if(block){dm*=h.chip||0;t.st=K==='punch'?.24:.34;t.cp=0;g.setBase(I.y<-.4?'lowblock':'block',.05,true);g.whip('block',(K==='punch'?.8:1.25)*HEAVY[w]);g.stag=0;t.blocked=1;t.vx=dir*SHOVE[K]*HEAVY[w];t.shk=.05;t.slide=.3;if(K!=='punch')X.jolt(.03*HEAVY[w]);if(Math.abs(t.x)>EDGE-.6&&m!=='ultimate')o.vx-=dir*SHOVE[K]*.8;X.spark(f,'block',dir);MemeVoice.fx('block',.5)}
 else{o.combo=t.st>0?o.combo+1:1;t.blocked=0;const fall=h.up||jug||h.down||o.combo>=4||t.air||(K==='kick'&&o.combo>=3);t.st=h.stun+(K==='punch'?.05:0);t.vx=dir*(m==='punch'?(w==='mason'?3.3:2.6):h.push);t.shk=fall?.13:.08;g.struck(fall?'fly':K==='punch'&&!h.body?'hurt':'fold',K==='kick'||h.body?'mid':'high',(K==='punch'?(w==='mason'?1.2:1.0):1.2)*Math.min(1.3,f.power));if(fall){const hv=m==='power'||m==='rkick'&&!h.low||m==='ultimate'||jug&&t.jug<=1||t.down>0;t.hard=hv?1.25:1;t.goal=!h.up&&!(jug&&t.jug>1)&&X.stage3&&(hv||K==='kick')?X.stage3.near(t.x+dir*h.push*.22,hv?2.3:1.3):null;t.down=LIE[e];t.flying=true;t.bounce=true;t.air=false;t.vy=h.low?3.4:K==='kick'?5.2:4.4;t.vx=dir*h.push*.9;t.y=Math.max(t.y,.05);
   if(h.up){t.jug=AIRHITS;t.vy=9.4;t.vx=dir*.5;t.shk=.1;MemeVoice.fx('ooh',.5)}   // straight up, high enough to follow
   else if(jug){t.jug--;o.airN=(o.airN||0)+1;if(t.jug>0){t.vy=4.6;t.vx=dir*.7;o.vy=4.6;const gp=Math.abs(t.x-o.x);o.jx=dir*(.35+Math.max(0,gp-.95)*3.2)}else{t.vy=-13;t.vx=dir*4.5;o.vy=2.2;o.jx=0;X.jolt(.09);MemeVoice.call('air');MemeVoice.fx('cheer',.4)}}
   else{t.jug=0;o.combo=0}if(h.up)o.airN=0}X.spark(f,fall?'heavy':K,dir);MemeVoice.fx(h.dmg*f.power>9?'heavy':'hit',.7)}
 t.hp=Math.max(0,t.hp-dm);o.mt=Math.min(100,o.mt+(block?3:h.dmg*1.3));t.mt=Math.min(100,t.mt+h.dmg*.9);if(m!=='ultimate')g.freeze=f.freeze;if(t.hp<=0){t.down=9;if(!t.flying){t.flying=t.bounce=true;t.vy=5.6;t.vx=dir*4;t.y=.05;t.shk=.15;g.struck('fly','high',1.2)}}buzz(block?8:18+h.dmg)}
const buzz=n=>{if(matchMedia('(pointer:coarse)').matches&&navigator.vibrate)try{navigator.vibrate(n)}catch(e){}};
function drive(w,I,dt){const f=F[w],o=S[w],e=S[other(w)],face=Math.sign(e.x-o.x)||1;o.safe=Math.max(0,o.safe-dt);o.dcd=Math.max(0,o.dcd-dt);if(o.st>0||o.down>0)o.dash=0;if(I.bt>0&&!(f.freeze>0)&&(I.bt-=dt)<=0)I.buf='';
 if(f.freeze>0)return;
 if(o.roll>0){roll(w,o,f,dt);o.px=I.x;return}
 if(o.flying){if(o.y<=0&&o.vy<0)o.jug=0;o.vy-=(o.vy<0?(w==='mason'?40:34):18)*dt;o.y+=o.vy*dt;o.x+=o.vx*dt*.5;if(o.goal){const gz=o.goal.z+.35;o.zv=0;o.z=(o.z||0)+(gz-(o.z||0))*Math.min(1,dt*7.5);if(!o.goal.broken&&o.z<gz+.75&&o.y<1.7&&Math.abs(o.x-o.goal.x)<o.goal.hw+1.1)wreck(o.goal,o,1.1)}if(o.bounce&&o.vy<0&&f.base==='fly')f.setBase('drop',.13);if(o.y+(o.bounce?f.gap||0:0)<=0&&o.vy<0){o.y=0;const M=w==='mason';if(o.bounce){o.bounce=false;const v=-o.vy;X.dust(o.x,M?11:8,o.z);X.jolt(M?.15:.10);X.crack(o.x-face*.35,(M?2.5:1.9)*(o.hard||1),M?12:8,o.z||0);if(o.goal&&!o.goal.broken)wreck(o.goal,o,1);MemeVoice.fx('heavy',M?.85:.65);buzz(M?45:32);f.setBase('slam',.03);f.whip('slam',Math.min(1.3,v*.13)*(M?1.1:1));f.freeze=M?.09:.07;o.vy=M?1.7:2.3;o.y=.01;o.vx*=.45}else{o.flying=false;o.jug=0;X.dust(o.x,M?4:3,o.z);X.jolt(M?.035:.02);MemeVoice.fx('hit',.3);f.setBase('down',.12);f.whip('slam',.35)}}}
 else if(o.down>0){if(o.hp>0&&live&&Math.abs(I.x)>.5&&Math.sign(I.x)!==Math.sign(o.px)&&o.down>.25){ // tap a direction on the ground: roll that way and be back on your feet
   o.roll=ROLL;o.zv=-(o.z||0)/ROLL;o.rd=Math.sign(I.x);o.down=0;o.st=0;o.safe=ROLL+.12;o.ri=-1;X.dust(o.x,3);MemeVoice.fx('block',.25)}
  else if(o.hp>0){const was=o.down;o.down-=dt;for(const[k,t,d]of GETUP[w])if(was>t&&o.down<=t){f.setBase(k,d);if(k==='kneel')X.dust(o.x,1,o.z)}if(o.down<=0){o.safe=.5;if(o.z<-.4){ // up out of the wreckage: one jump back on to the road
    o.safe=.75;o.st=0;o.air=true;o.pre=0;o.y=.02;o.vy=7;o.jx=0;o.zv=-o.z/.5;f.setBase('jump',.08,true);f.thud(1.5);X.dust(o.x,5,o.z);MemeVoice.fx('block',.25)}else{o.st=.1;f.setBase('guard',.16)}}}}
 else if(o.st>0){if((o.st-=dt)<=0){o.st=0;f.soft=.4;f.setBase('guard',.26)}}
  // block and hit punch: shove the attacker away
 if(live&&I.buf==='punch'&&o.st>0&&o.blocked&&o.pushcd<=0&&!o.air){I.buf='';o.pushcd=1.1;o.st=.22;const u=S[other(w)];u.vx=face*(Math.abs(u.x)>EDGE-1?6:11);u.slide=.3;f.setBase('shoveoff',.05,true);f.whip('push',.8,1);X.dust(e.x,4);X.jolt(.04);MemeVoice.fx('heavy',.45)}
 o.pushcd=Math.max(0,o.pushcd-dt);
 // the launcher landed: up, or just another tap of punch or kick, jumps after them
 if(live&&busy(w)&&f.move==='launch'&&f.landed&&e.flying&&e.jug>0&&(I.y>.5||I.buf==='punch'||I.buf==='kick')){f.setBase('jump',.06,true);o.air=true;o.pre=0;o.y=.02;o.vy=Math.max(7.5,Math.min(11.2,Math.sqrt(2*22*Math.max(1.2,e.y+Math.max(0,e.vy)*.16+.35))));o.jx=face*Math.max(0,Math.abs(e.x-o.x)+.12-.90)*3.4;f.thud(2);X.dust(o.x,6);X.jolt(.04);I.buf='';o.chase=.14;return}
 if(o.chase>0)o.chase-=dt;
 // a move that connected can be cancelled into a stronger one
 if(I.buf&&live&&!(o.chase>0)){const m=command(o,I,face),can=free(w)&&!(o.dash>0&&o.dd<0)&&!(o.air&&(m==='power'||m==='launch'))||(busy(w)&&o.hitDone&&f.landed&&chains(f.move,m)&&(o.combo<CHAIN||TIER[m]>2||e.flying&&e.jug>0&&o.air)&&o.st<=0&&o.down<=0);const link=busy(w);if(can){f.quick=link;if(link&&!o.air){const gap=Math.abs(e.x-o.x);if(gap>1.75)o.vx+=face*Math.min(9,(gap-1.75)*8)}}if(can&&attack(w,m)){I.buf='';return}}
 const kicking=busy(w)&&(f.move==='kick'&&w==='bulalo'||f.move==='rkick'&&w==='mason');if(o.fk&&!kicking&&!o.air){f.thud(2.4);X.dust(o.x,4);X.jolt(.03)}o.fk=kicking;
 if(o.pre>0){if(!free(w))o.pre=0;else if((o.pre-=dt)<=0){o.air=true;o.vy=7.2;f.setBase('jump',.07);X.dust(o.x,3)}}
 else if(o.land>0&&free(w)){if((o.land-=dt)<=0)f.setBase('guard',.2)}
 else if(o.air){o.vy-=(o.vy<0?36:22)*dt;o.y+=o.vy*dt;o.x+=o.jx*dt;if(o.y<=0){const v=-o.vy;o.y=0;o.air=false;o.land=v>5?.085:.05;f.thud(v*.36);X.dust(o.x,v>5?6:3);X.jolt(v>5?(w==='mason'?.06:.04):.015);if(v>5)MemeVoice.fx('block',.3);if(free(w))f.setBase(v>5?'crouch':'guard',.05)}}
 else if(free(w)&&live){const back=I.x*face<-.35,fwd=I.x*face>.35,gap=Math.abs(e.x-o.x),threat=busy(other(w))&&gap<3.2;
  // two quick taps: forward runs, back hops away. Holding forward from far off also starts a run.
  const push=fwd?1:back?-1:0;o.tap=Math.max(0,o.tap-dt);let dash=I.dash||0;I.dash=0;if(push&&push!==o.was){if(o.tap>0&&o.tdir===push)dash=push;o.tap=.26;o.tdir=push}o.was=push;if(dash&&!(o.dash>0)&&o.dcd<=0&&!(dash>0&&gap<1.45)){o.dash=o.dT=dash>0?DASH.f[0]:DASH.b[0];o.dd=dash;o.run=false;f.setBase(dash>0?'dashF':'dashB',.06);f.thud(1);X.dust(o.x-face*dash*.3,3);MemeVoice.fx('block',.18)}
  o.held=fwd?o.held+dt:0;if(o.held>.35&&gap>3.4)o.run=true;
  if(o.run&&(!fwd||gap<1.75||I.y<-.5)){o.run=false;if(I.y<=.5){o.vx+=face*2.2;f.whip('stop',1,1);X.dust(o.x+face*.3)}}
  if(o.dash>0){const D=o.dd>0?DASH.f:DASH.b,u=1-o.dash/o.dT;o.dash-=dt;if(!(o.dd>0&&gap<1.4))o.x+=face*o.dd*D[1]/D[0]*1.5*(1-u*u)*dt;if(o.dash<=0){o.dcd=.1;if(o.dd>0&&fwd&&gap>1.9)o.run=true;else{f.thud(.9);f.whip('stop',.7,1);X.dust(o.x+face*o.dd*.25,2);f.setBase('guard',.12)}}}
  else if(I.y>.5){o.pre=.067;o.jx=Math.sign(I.x)*(Math.abs(I.x)>.35)*(o.run?5:3);o.run=false;f.setBase('crouch',.06)}
  else if(I.y<-.5)f.setBase(back?'lowblock':'crouch',.09);
  else if(back&&threat)f.setBase('block',.07);
  else if(o.run){if(!o.puff){X.dust(o.x-face*.2);o.puff=true}o.x+=face*RUN*dt;f.travel('run',RUN*dt)}
  else if(back||fwd){const v=SPEED*(back?.8:1);o.x+=Math.sign(I.x)*v*dt;f.travel('walk',(fwd?1:-1)*v*dt)}
  else{o.rest=(o.rest||0)+dt;const calm=o.rest>1&&gap>2.7&&!threat;f.setBase(calm?'easy':'guard',calm?.45:.16)}
  if(push||I.y)o.rest=0;if(!o.run)o.puff=false}
 // shoes scrape along the road while a blocked hit pushes the body back
 if(o.slide>0){o.slide-=dt;if((o.scr=(o.scr||0)-dt)<=0&&Math.abs(o.vx)>1){o.scr=.05;X.scrape(w)}}
 o.x+=o.vx*dt;o.vx*=Math.exp(-dt*(o.slide>0?5.5:7));
 // a kick needs room: while it winds up both give a little ground, so the leg never swings through a body
 if(busy(w)&&!f.landed&&!o.air&&room(w,f.move)&&!e.flying){const need=room(w,f.move)-Math.abs(e.x-o.x);if(need>0){const v=Math.min(need,dt*9);o.x=Math.max(-EDGE,Math.min(EDGE,o.x-face*v*.7));e.x=Math.max(-EDGE,Math.min(EDGE,e.x+face*v*.3))}}}
// The computer player. Its feet and its fists follow two separate plans at the same time, so it can creep in, dash, fake or back
// off while it picks its moment to swing. Plans it used lately become less likely, its mood changes every few seconds, and it
// watches what the opponent does most. It sees everything a moment late, like a person.
const LIKE={mason:{creep:1.2,press:1,fake:1.3,bait:1,charge:.7,back:1.3,backdash:.9,hold:1.4,shimmy:1,duck:.8,jump:.5,run:.7,guard:.5,rate:.9},
 bulalo:{creep:1,press:1.3,fake:1.2,bait:1.3,charge:1.3,back:.9,backdash:1.1,hold:.8,shimmy:1.3,duck:.6,jump:.8,run:1.1,guard:.43,rate:1.05}};
// which footwork makes sense from how far away
const FOOT={near:{back:3,backdash:2.4,shimmy:2.4,hold:1.6,duck:1.4,creep:.6,jump:.3},mid:{creep:2,fake:3,bait:2,charge:1.6,shimmy:2.2,back:1.6,backdash:1,hold:1.6,duck:.7,jump:.8},far:{creep:2.4,press:2.4,run:1.4,charge:1.2,bait:1.6,fake:1.2,hold:1.5,jump:.5,back:.5}};
const mind={},rn=(a,b)=>a+Math.random()*(b-a);
function pick(t){let n=0,k;for(k in t)n+=t[k];n*=Math.random();for(k in t)if((n-=t[k])<=0)return k;return k}
function brain(w,I,dt){const o=S[w],v=other(w),e=S[v],L=LIKE[w],late=mode==='pvc'?.3-.05*round:.2;
 const m=mind[w]||(mind[w]={seen:[],feet:[],ft:0,fists:[],ht:rn(.2,.9),met:null,used:{},mood:{},mt:0,calm:0,saw:{punch:1,kick:1,power:.5}});
 m.seen.push({t:clk,d:Math.abs(o.x-e.x),step:busy(v)?KIND[F[v].move]||F[v].move:'',raw:busy(v)?F[v].move:'',n:e.n||0,open:e.st>0&&e.down<=0,down:e.down>0,air:e.air,dash:e.dash>0&&e.dd>0,miss:busy(v)&&!!F[v].landed&&!e.hitDone&&F[v].move!=='taunt'});while(m.seen.length>1&&m.seen[1].t<=clk-late)m.seen.shift();
 const s=m.seen[0],d=Math.abs(o.x-e.x),to=Math.sign(e.x-o.x)||1,walk=(...p)=>{m.feet=p;m.ft=0},swing=(...p)=>{m.fists=p;m.ht=0};
 if((m.mt-=dt)<=0){m.mt=rn(1.8,4.5);m.mood={};for(const k in L)m.mood[k]=Math.exp(rn(-.8,.8));m.mood.rate=rn(.65,1.45)}   // a new mood
 const choose=t=>{const W={};for(const k in t)W[k]=t[k]*(L[k]||1)*(m.mood[k]||1)/(1+2.5*(m.used[k]||0));const k=pick(W);for(const q in m.used)m.used[q]*=.72;m.used[k]=(m.used[k]||0)+1;return k};
 if(o.down>0&&!o.flying){if(m.rs===undefined)m.rs=Math.random()<.42?rn(.15,.5):-1;else if(m.rs>0&&(m.rs-=dt)<=0){I.x=(Math.random()<.62?-1:1)*to;m.rs=-1;m.feet=[];m.fists=[];m.ft=.05;return}}else m.rs=undefined;
 if(o.st>0&&o.blocked&&!m.pb){m.pb=1;if(Math.random()<(mode==='pvc'?.12:.2)){press(I,'punch');return}}else if(o.st<=0)m.pb=0;
 // up they go: chase and hit them in the air
 if(e.flying&&e.jug>0&&o.hp>0&&(busy(w)&&F[w].move==='launch'&&F[w].landed||o.air)){if(!m.ch){m.ch=1;m.aj=rn(.03,.12);m.miss=Math.random()<(mode==='pvc'?.35:.2)?1+Math.floor(rn(0,3)):9}if((m.aj-=dt)<=0&&--m.miss>=0){m.aj=rn(.12,.2);press(I,F[w].step&&F[w].move==='punch'?'kick':'punch')}m.fists=[];m.feet=[];return}m.ch=0;
 if(o.st>0||o.down>0){m.feet=[];m.fists=[];m.ft=0;m.ht=rn(.05,.4);I.x=I.y=0;return}
 // an attack is coming: decide once what to do about it, leaning on what this opponent likes to throw
 if(s.step&&s.step!=='taunt'&&s.n!==m.met&&s.d<3.1){m.met=s.n;for(const k in m.saw)m.saw[k]*=.85;if(s.step in m.saw)m.saw[s.step]++;const T=m.saw.punch+m.saw.kick+m.saw.power,P=m.saw.punch/T;
  if(!busy(w)){const k=pick({block:L.guard*10,duck:s.step==='punch'?1+3*P:.2,backdash:s.step==='punch'?.7:1.6,jump:s.step==='kick'?.9:.3,trade:1,nothing:3.2});if(k==='block'){const lo=s.raw==='dkick'||s.raw==='rkick'&&v==='bulalo';walk([Math.random()<(lo?(mode==='pvc'?.4:.55):.12)?'low':'back',rn(.35,.6)]);m.fists=[];m.ht=rn(.3,.5)}else if(k==='duck'){walk(['duck',rn(.28,.42)]);swing(['wait',.3],[pick({punch:2,dkick:1.6,bpunch:1}),.3])}else if(k==='backdash')walk(['dashB',.36]);else if(k==='jump')walk(['jump',.1]);else if(k==='trade')swing(['punch',.3])}}
 // they swung and missed, or they are open after a hit: make them pay, never with the same string twice in a row
 const string=n=>{let k=Math.random()<.5?'punch':'kick';const p=[];for(let i=0;i<n;i++){p.push([k,i?rn(.28,.36):.14]);k=k==='punch'?'kick':'punch'}if(o.mt>=25&&Math.random()<.32)p[p.length-1]=['power',.3];else if(n>1&&Math.random()<.3)p[p.length-1]=[pick({launch:3,dkick:2,fkick:1.4,bkick:1}),.35];return p};
 if(s.miss&&s.n!==m.paid&&d<3.7){m.paid=s.n;if(Math.random()<.6){if(d>2.4)walk([d>2.9?'dashF':'come',d>2.9?.2:.12]);swing(['wait',d>2.4?.1:.01],...string(1+Math.floor(rn(0,3))))}}
 else if(s.open&&d<2.4&&!m.fists.length&&!busy(w)&&s.n+'/'+(e.hp|0)!==m.saw.last){m.saw.last=s.n+'/'+(e.hp|0);if(Math.random()<.75)swing(...string(1+Math.floor(rn(0,4))))}
 m.calm=s.step||busy(w)?0:m.calm+dt;
 // feet
 if((m.ft-=dt)<=0){I.x=I.y=0;
  if(!m.feet.length&&!busy(w)){
   if(s.down)walk(...(d<1.9?[[pick({back:2,dashB:1}),.34]]:[['wait',rn(.15,.5)],[pick({wait:1,come:2,back:.6}),rn(.1,.3)]]));
   else{const W=Object.assign({},d<2.05?FOOT.near:d<3.3?FOOT.mid:FOOT.far),closing=(m.d0||d)-d;m.d0=d;
    if(closing>.12&&d>2){for(const k of['creep','press','run'])if(W[k])W[k]*=.12;for(const k of['bait','charge'])if(W[k])W[k]*=.5;W.hold=(W.hold||0)+2.2;W.back=(W.back||0)+1;W.duck=(W.duck||0)+.4}   // they are coming in: don't stroll into each other
    if(m.calm>1.4){const g=1+Math.min(3,m.calm-1);for(const k of['creep','charge','press','bait'])if(W[k])W[k]*=g;for(const k of['hold','back','backdash'])if(W[k])W[k]/=g}
    const wall=EDGE-Math.abs(o.x)<1.6&&Math.sign(o.x)===-to;if(wall){W.back=W.backdash=0;W.jump=(W.jump||0)+1.6;W.creep=(W.creep||0)+1.5}   // back to the wall: get out
    const k=choose(W),q=rn(.7,1.4);
    if(k==='creep')walk(['come',.22*q],['wait',rn(.03,.25)]);
    else if(k==='press')walk(['come',.42*q],['back',rn(.06,.16)],['come',.26*q],['wait',rn(0,.2)]);
    else if(k==='fake')walk(['come',.18*q],['back',.24*q],['wait',rn(0,.25)]);
    else if(k==='bait')walk(['dashF',.33],['back',rn(.18,.42)]);
    else if(k==='charge'){walk(['dashF',.33],['wait',.1]);if(d<4.4)Math.random()<.5?swing(['wait',rn(.12,.24)],[pick({rpunch:1.3,rkick:1}),.4]):swing(['wait',rn(.14,.28)],...string(1+Math.floor(rn(0,3))))}
    else if(k==='run')walk(['run',rn(.2,.5)],['wait',.08]);
    else if(k==='back')walk(['back',.26*q],['wait',rn(.02,.2)]);
    else if(k==='backdash')walk(['dashB',.4],...(Math.random()<.4?[['wait',rn(.05,.3)],['dashF',.33]]:[]));
    else if(k==='shimmy'){const a=[];for(let i=2+Math.floor(rn(0,3));i--;)a.push([i%2?'back':'come',rn(.07,.17)]);walk(...a)}
    else if(k==='duck')walk(['duck',rn(.2,.45)]);
    else if(k==='jump')walk(['jump',.12]);
    else walk(['wait',rn(.15,.6)])}}
  if(m.feet.length){const[a,n]=m.feet.shift();m.ft=n;if(a==='come')I.x=to;else if(a==='back')I.x=-to;else if(a==='duck')I.y=-1;else if(a==='low'){I.x=-to;I.y=-1}else if(a==='dashF')I.dash=1;else if(a==='dashB')I.dash=-1;else if(a==='run'){I.x=to;o.run=true}else if(a==='jump'){I.y=1;I.x=d>2.2||EDGE-Math.abs(o.x)<1.6?to:-to}}}
 // fists
 if((m.ht-=dt)<=0){
  if(m.fists.length){const[a,n]=m.fists.shift();m.ht=n;if(a==='punch'||a==='kick')I.x=I.y=0;if(a!=='wait')press(I,a);if(!m.fists.length)m.ht+=rn(.15,.75)/(L.rate*(m.mood.rate||1))}
  else if(!busy(w)&&!s.down&&!(o.dash>0&&o.dd<0)){const hot=1+Math.min(2,m.calm*.5);
   if(o.mt>=100&&!busy(v)&&Math.random()<.22)swing(['ultimate',.3]);
   else if(d<2.1)swing(...(({jab:()=>[['punch',.3]],kick:()=>[['kick',.35]],string:()=>string(2+Math.floor(rn(0,3))),power:()=>[['power',.4]],up:()=>[['launch',.45]],over:()=>[['fpunch',.4]],sweep:()=>[['dkick',.4]],upper:()=>[['bpunch',.4]],round:()=>[['fkick',.4]],late:()=>[['wait',rn(.1,.35)],...string(1)]})[choose({jab:1.8,kick:1.4,string:2.8,late:1.3,up:.9,over:e.air?0:1.1,sweep:e.air?0:1.1,upper:e.air&&d<2?6:.6,round:.8,power:o.mt>=25&&(o.mt<75||Math.random()<.4)?1.3:0})])());
   else if(d<2.75&&Math.random()<.5*hot)swing(...(({poke:()=>[['kick',.35]],long:()=>[['fkick',.4]],axe:()=>[['bkick',.4]],far:()=>[['power',.4]],whiff:()=>[['punch',.4]]})[choose({poke:3,long:1.3,axe:1,far:o.mt>=25&&o.mt<75?1.2:0,whiff:.5})])());
   else m.ht=rn(.08,.3)}}
}
function press(I,m){if(phase==='end'&&pt>1.8&&I===inp&&mode!=='cvc'){X.say('');X.setMe(me);showMenu(true);return}if(mode==='net'&&I===inp){net.press(m);return}feed(I,m)}
function feed(I,m){I.buf=m;I.bt=.28}
function update(dt){if(!on)return dt;if(X.cine())return dt;clk2+=dt;if(slow>0){slow-=dt;dt*=.3}pt+=dt;
 if(phase==='intro'&&pt>1.45)go('fight');else if(phase==='fight'&&pt>.6&&pt-dt<=.6)X.say('');
 if(phase!=='menu'){if(live){if(api.auto)api.auto(dt,inp,ai,S,F);else if(mode!=='pvp'&&mode!=='net'){brain(cpu,ai,dt);if(mode==='cvc')brain(me,inp,dt)}clk+=dt;time=Math.max(0,time-dt)}MemeVoice.traffic(dt);if(phase==='end'){inp.x=inp.y=ai.x=ai.y=0;inp.buf=ai.buf=''}if(mode==='net'&&me==='bulalo'){drive(cpu,ai,dt);drive(me,inp,dt)}else{drive(me,inp,dt);drive(cpu,ai,dt)}if(phase==='end')pose(dt);
  const a=S.mason,b=S.bulalo;if(Math.abs(a.x-b.x)<NEAR&&Math.abs(a.y-b.y)<1.6&&!(a.down>0||b.down>0)){const p=(NEAR-Math.abs(a.x-b.x))/2,s=Math.sign(b.x-a.x)||1;a.x-=s*p;b.x+=s*p}
  const mid=(a.x+b.x)/2;for(const o of[a,b])o.x=Math.max(-EDGE,Math.min(EDGE,Math.max(mid-3.6,Math.min(mid+3.6,o.x))));
  if(Math.abs(a.x-b.x)<NEAR&&Math.max(Math.abs(a.x),Math.abs(b.x))>=EDGE&&!(a.down>0||b.down>0)&&Math.abs(a.y-b.y)<1.6){if(Math.abs(a.x)>=EDGE)b.x=a.x-Math.sign(a.x)*NEAR;else a.x=b.x-Math.sign(b.x)*NEAR}
  if(live&&(a.hp<=0||b.hp<=0||time<=0))over()}
 // the winner gets the last word
 if(phase==='ko'&&pt>1.5&&winner&&S[winner].wins<2&&!bragged&&!busy(winner)&&S[winner].down<=0&&S[winner].st<=0&&!S[winner].air){bragged=true;X.say('');X.play(winner,'taunt')}
 if(phase==='ko'&&pt>(winner&&S[winner].wins>=2?1.7:2.1)&&!busy('mason')&&!busy('bulalo'))after();
 for(const w in F){const o=S[w];if(!o)continue;if(phase!=='end'&&o.z&&o.down<=0&&!o.flying){if(o.zv)o.z=Math.min(0,o.z+o.zv*dt);else o.z*=Math.exp(-dt*6);if(o.z>-.02)o.z=o.zv=0}const won=phase==='end'&&w===winner,s=Math.sign(S[other(w)].x-o.x)||(w==='mason'?1:-1);if(!won&&o.down<=0&&!busy(w)&&!o.air&&!(o.roll>0))o.face=s;o.shk=f0(w)>0?o.shk:0;const jig=o.shk?Math.sin(clk2*95)*o.shk*Math.min(1,f0(w)/.1):0;X.place(w,o.x+jig,o.y,(o.face||s)*(o.yaw=(o.yaw||1.4)+((won?(o.away?1.15:o.wy):o.run?1.5:1.4)-(o.yaw||1.4))*Math.min(1,dt*(won?6:12))),o.z||0)}
 draw();return dt}
let clk2=0;const f0=w=>F[w].freeze||0;let winner='',bragged=false;
function over(){const a=S.mason,b=S.bulalo;live=false;inp.buf=ai.buf='';const ko=a.hp<=0||b.hp<=0;winner=a.hp===b.hp?'':a.hp>b.hp?'mason':'bulalo';if(winner)S[winner].wins++;phase='ko';pt=0;MemeVoice.call(ko?'ko':'time');if(ko){slow=.7;MemeVoice.fx('ko',.8)}bragged=false;X.say(ko?'K.O.!':'Time!');for(const w in H)H[w].win.textContent='★'.repeat(S[w].wins)}
// after the last K.O. the camera goes to the winner, who does the thing from their own video, in their own voice
const WIN={mason:5.7,bulalo:7.2},LINES={mason:[[1.4,'win1','PUTANG INA MO, MASON AKO, GAGO!',1]],bulalo:[[1.55,'win1','SINUSUTSOT...'],[2.95,'','SINUSUTSOT ANG BULALO, PARE!'],[4.6,'power2','BAKIT AKO BIBIGYAN NG CUP NOODLES?!']]};let said=0;
function pose(dt){const o=S[winner],f=F[winner],L=LINES[winner];
 // Mason walks up to the tricycle, the camera already sitting in the driver's seat, and says it to the driver's face
 if(winner==='mason'&&o.walkin){const v=1.62,p=SPOT.mason,d=Math.hypot(p.x-o.x,p.z-o.z),k=Math.min(1,v*dt/Math.max(d,1e-4));o.x+=(p.x-o.x)*k;o.z+=(p.z-o.z)*k;f.travel('stroll',Math.min(d,v*dt));if(d<.55&&!f.step)f.play('win');if(d<=v*dt)o.walkin=0}
 if(pt>.0&&pt>1.55&&said===0)X.say('');if(L[said]&&pt>=L[said][0]){const q=L[said++];X.say(q[2],q[3]?0:1);if(q[1])MemeVoice.say(winner,q[1])}
 const pf=winner==='mason'?4.8:6.1;if(pt>pf&&pt-dt<=pf&&S[winner].hp>=100&&!S[winner].lost)MemeVoice.call('perfect');
 }
// where each of them celebrates: Mason at the tricycle's driver, Bulalord at the bakery that gave him noodles
const SPOT={mason:{x:-3.15,y:0,z:-1.75,f:-1,yaw:-.26},bulalo:{x:3.85,y:.2,z:-4.7,f:1,yaw:.16}};
function after(){if(phase!=='ko')return;if(winner&&S[winner].wins>=2){phase='end';pt=0;said=0;X.hush&&X.hush();F.mason.boost=F.bulalo.boost=0;X.scene&&X.scene(winner);X.say(NAME[winner]+' wins!');X.setMe(winner);{const p=SPOT[winner],o=S[winner];o.x=p.x;o.y=p.y;o.z=p.z;o.face=p.f;o.wy=o.yaw=p.yaw;o.away=0;o.air=o.flying=false;o.vx=o.vy=0;const q=S[other(winner)];q.x=o.x+(winner==='mason'?2.6:-2.6);q.z=0}X.cut&&X.cut();if(winner==='mason'){const f=F.mason,o=S.mason;f.step=null;f.queue=[];f.freeze=0;f.setBase('guard',.01,true);o.x-=.80;o.z-=2.58;o.walkin=1}else F[winner].play('win');MemeVoice.call(winner);MemeVoice.fx('cheer',.5);setTimeout(()=>{if(phase==='end'&&on){X.say('');X.setMe(me);showMenu(true)}},WIN[winner]*1000)}else{round++;const k={mason:S.mason,bulalo:S.bulalo};reset();go('intro');void k}}
function draw(){for(const w in H){const o=S[w];if(!o)continue;o.lag+=(o.hp-o.lag)*(o.st>0||o.down>0?.0:.08);H[w].hp.style.transform=`scaleX(${o.hp/100})`;H[w].lag.style.transform=`scaleX(${Math.max(o.hp,o.lag)/100})`;H[w].mt.style.transform=`scaleX(${o.mt/100})`;H[w].box.classList.toggle('full',o.mt>=100)}
 clock.textContent=Math.ceil(time);const m=S[me];if(m){B.power.classList.toggle('off',m.mt<25);B.ultimate.classList.toggle('off',m.mt<100);B.ultimate.style.setProperty('--m',m.mt+'%')}}
const touch=()=>matchMedia('(pointer:coarse)').matches;
function showMenu(again){if(again&&mode==='net'&&net.inRoom){phase='menu';MemeVoice.street(.35);menu.hidden=false;stage.classList.remove('playing','watch');rematch();return}phase='menu';MemeVoice.street(.35);menu.hidden=false;stage.classList.remove('playing','watch');const t=touch(),b=(k,x)=>`<button data-s="${k}">${x}</button>`;
 const top=!again?'Best of 3 rounds.':mode==='pvc'||mode==='net'?(winner===me?'You won!':'You lost.'):NAME[winner]+' won.';
 menu.innerHTML=`<div class="ttl">Meme Fighters</div><p>${top} Choose how to play.</p><div class="row">${b('pvc','Player vs computer')}${b('online','Play a friend online')}${t?'':b('pvp','Player vs player')}${b('cvc','Computer vs computer')}</div><p class="how">${t?'Hold your phone sideways to fight.':'Player vs player shares one keyboard.'}</p><div class="lnks">${b('moves','Move list').replace('<button','<button class="lnk"')}${installed()?'':b('app',iPhone()?'Get the iPhone app':'Install the app').replace('<button','<button class="lnk"')}${b('view','See the moves up close').replace('<button','<button class="lnk"')}</div>`}
function choose(){MemeVoice.call('choose');const t=touch();menu.innerHTML=`<div class="ttl">Pick your fighter</div><div class="row"><button data-s="mason">Boss Mason</button><button data-s="bulalo">Bulalord</button></div><p class="how">${t?'Slide your left thumb to move. Up jumps, down crouches, away from the enemy blocks. Flick twice to dash. Hold down and punch to launch them, then keep tapping to hit them in the air. Knocked down? Push a side to roll. Blocking? Punch to shove them off.':'Move with the arrow keys or WASD. J punch, K kick, L power, I ultimate. Hold away to block. Tap toward or away twice to dash. Hold down and punch to launch them, then keep tapping to hit them in the air. Knocked down? Press a side to roll. Blocking? Punch to shove them off.'}</p><button class="lnk" data-s="back">Back</button>`}
// iPhones install web games from the share menu; Android and desktop Chrome hand us a real install button
let askInstall=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();askInstall=e});
const installed=()=>navigator.standalone||matchMedia('(display-mode:standalone)').matches||matchMedia('(display-mode:fullscreen)').matches,iPhone=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
function app(){if(askInstall){askInstall.prompt();askInstall=null;return}const sh='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M6 11H5v10h14V11h-1"/></svg>',L=iPhone()?[/FBAN|FBAV|Instagram|Messenger|TikTok|Line\//i.test(navigator.userAgent)?'Open this page in Safari first':'Open this page in Safari',`Tap Share ${sh} (it may be inside the ••• button)`,'Scroll down and tap Add to Home Screen','Keep Open as Web App on, then tap Add']:['Open the browser menu','Choose Install app, or Add to Home screen'];
 menu.innerHTML=`<div class="ttl sm">${iPhone()?'Get the iPhone app':'Install the app'}</div><ol class="steps">${L.map(x=>`<li><span>${x}</span></li>`).join('')}</ol><p class="how">It opens full screen from its own icon. Fights against the computer work without internet.</p><button class="lnk" data-s="back">Back</button>`}
function moves(){const r=(a,b)=>`<li><b>${a}</b><span>${b}</span></li>`;menu.innerHTML=`<div class="ttl sm">Move list</div><div class="mv"><ul>${r('Toward + punch','Slow heavy punch. Mason hits crouchers')}${r('Away + punch','Quick uppercut, stops jumpers')}${r('Down + punch','Launches them. Keep tapping in the air')}${r('Dash + punch','Shoulder tackle')}${r('Hit, then the other button','Combo, up to four hits')}</ul><ul>${r('Toward + kick','Roundhouse, pushes far')}${r('Away + kick','Axe kick from above')}${r('Down + kick','Sweep. They must block low')}${r('Dash + kick','Mason leaps, Bulalord slides')}${r('Away, or away + down','Block high, or block low')}</ul></div><button class="lnk" data-s="back">Back</button>`}
function pair(){menu.innerHTML=`<div class="ttl">Player vs player</div><div class="two"><p><b>Boss Mason</b>Move: W A S D<br>F punch, G kick<br>H power, T ultimate</p><p><b>Bulalord</b>Move: arrow keys<br>J punch, K kick<br>L power, I ultimate</p></div><div class="row"><button data-s="go2">Fight</button></div><button class="lnk" data-s="back">Back</button>`}
// ---- online: one friend makes a room, the other types its four letters or opens its link
const net=MemeNet(),wbox=el('div','wait',stage);wbox.hidden=true;const wait=s=>{wbox.textContent=s;wbox.hidden=!s};let code='',copied=0;
const page=(h,p,r,back)=>{menu.innerHTML=`<div class="ttl">${h}</div><p class="big"></p><div class="row">${r}</div><button class="lnk" data-s="${back||'back'}">${back==='nleave'?'Leave':'Back'}</button>`;menu.querySelector('.big').textContent=p};
function online(msg){page('Play online',msg||'Make a room and send your friend the code, or type the code they sent you.',`<button data-s="nmake">Make a room</button><span class="join"><input id="code" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Room code" placeholder="CODE"><button data-s="njoin">Join</button></span>`);const i=menu.querySelector('#code');i.value=code.toUpperCase();i.onkeydown=e=>{if(e.key==='Enter')menu.querySelector('[data-s=njoin]').click()}}
const WHY={'peer-unavailable':'No room with that code. Check the letters, and make sure your friend still has the game open.','unavailable-id':'That code is taken. Make a new room.',timeout:'Your phones could not reach each other. Try both on Wi-Fi, or make a new room.',full:'That room already has two players.',network:'No connection. Check your internet and try again.'};
async function enter(c,h,p){code=c;page('Play online','Connecting...','','nleave');try{await net.join(c,h,p)}catch(e){if(net.inRoom||menu.hidden||!menu.querySelector('[data-s=nleave]'))return;online(WHY[e.code]||'Could not connect. Try again.');return}if(!net.inRoom)return;net.want();if(h)room('Waiting for your friend. Send them this code:');else page('Room '+c.toUpperCase(),'Looking for your friend...','','nleave')}
function room(p){page('Room '+code.toUpperCase(),p,'<button data-s="ncopy">Copy the link</button>','nleave')}
function rematch(){page(winner===me?'You won!':winner?'You lost.':'Draw!','Fight again?','<button data-s="nagain">Rematch</button>','nleave')}
net.cb.state=s=>{if('wait'in s){wait(s.wait?'Waiting for your friend'+(s.secs>8?'. Tap Menu to stop.':'...'):'');return}if(phase==='menu'&&s.friend&&s.want&&menu.querySelector('[data-s=nagain]'))menu.querySelector('.big').textContent='Your friend wants a rematch!'};
net.cb.start=w=>{wait('');start(w,'net')};
net.cb.left=why=>{wait('');if(phase!=='menu'){live=false;phase='menu';slow=0;X.halt();S.mason=S.bulalo=undefined;reset();draw();stage.classList.remove('playing');menu.hidden=false}online(why==='old'?'One of you has an older version. Both close the game, open it again, then make a new room.':why==='full'?'That room already has two players.':why==='left'?'Your friend left the room.':'The connection was lost.')};
const full=()=>{try{if(matchMedia('(pointer:coarse)').matches&&document.fullscreenEnabled&&!document.fullscreenElement)document.documentElement.requestFullscreen().then(()=>screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape')).catch(()=>{})}catch(e){}};
function onlineKey(k,b){if(k==='online'){MemeVoice.call('choose');online()}
 else if(k==='nmake')page('Pick your fighter','Your friend gets the other one.','<button data-s="nmason">Boss Mason</button><button data-s="nbulalo">Bulalord</button>','online');
 else if(k==='nmason'||k==='nbulalo'){full();enter(net.code(),true,k.slice(1))}
 else if(k==='njoin'){const c=menu.querySelector('#code').value.trim().toLowerCase();if(!/^[a-z]{4}$/.test(c)){online('The code is four letters.');return}full();enter(c,false)}
 else if(k==='ncopy'){const u=net.link(code);navigator.clipboard.writeText(u).then(()=>{b.textContent='Copied!'}).catch(()=>{b.textContent=u;b.style.cssText='font-size:14px;user-select:text;text-transform:none;overflow-wrap:anywhere'})}
 else if(k==='nagain'){net.want();b.disabled=true;menu.querySelector('.big').textContent='Waiting for your friend...'}
 else if(k==='nleave'){net.leave();S.mason=S.bulalo=undefined;reset();showMenu(false)}
 else return false;return true}
menu.onclick=e=>{const b=e.target.closest('[data-s]');if(!b)return;const k=b.dataset.s;if(onlineKey(k,b))return;if(k==='moves'){moves();return}if(k==='app'){app();return}if(k==='view'){close();return}if(k==='pvc'){choose();return}if(k==='pvp'){pair();return}if(k==='back'){showMenu(false);return}try{if(matchMedia('(pointer:coarse)').matches&&document.fullscreenEnabled&&!document.fullscreenElement)document.documentElement.requestFullscreen().then(()=>screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape')).catch(()=>{})}catch(err){}if(k==='cvc')start('mason','cvc');else if(k==='go2')start('mason','pvp');else start(k)};
// ---- touch: a joystick that appears under the left thumb, four buttons under the right
const flat=()=>{const p=matchMedia('(orientation:portrait) and (pointer:coarse)').matches&&on;document.body.classList.toggle('turned',p);return p};let turned=false,shown=false;
function layout(){turned=flat();if(turned&&!shown){shown=true;turn.classList.add('on');setTimeout(()=>turn.classList.remove('on'),2600)}if(!turned)turn.classList.remove('on')}
addEventListener('resize',layout);
const R=46;let sid=null,ox=0,oy=0;
// when the phone is upright the whole game is drawn sideways, so turn the finger movement to match
const local=(dx,dy)=>turned?[dy,-dx]:[dx,dy];
function place(x,y){const r=stage.getBoundingClientRect();const p=turned?[y-r.top,r.right-x]:[x-r.left,y-r.top];stick.style.left=p[0]+'px';stick.style.top=p[1]+'px';stick.style.bottom='auto'}
zone.onpointerdown=e=>{if(sid!==null)return;sid=e.pointerId;ox=e.clientX;oy=e.clientY;zone.setPointerCapture(sid);place(ox,oy);stick.classList.add('held');e.preventDefault()};
zone.onpointermove=e=>{if(e.pointerId!==sid)return;let[dx,dy]=local(e.clientX-ox,e.clientY-oy);const l=Math.hypot(dx,dy)||1,k=Math.min(1,R/l);nub.style.transform=`translate(${dx*k}px,${dy*k}px)`;if(l<12){inp.x=inp.y=0;return}
 // eight directions, like an arcade stick
 const a=Math.round(Math.atan2(-dy,dx)/(Math.PI/4))*Math.PI/4;inp.x=Math.round(Math.cos(a));inp.y=Math.round(Math.sin(a))};
const let0=e=>{if(e.pointerId!==sid)return;sid=null;inp.x=inp.y=0;nub.style.transform='';stick.classList.remove('held');stick.removeAttribute('style')};zone.onpointerup=zone.onpointercancel=let0;
for(const m in B){B[m].onpointerdown=e=>{e.preventDefault();B[m].classList.add('dn');press(inp,m)};B[m].onpointerup=B[m].onpointercancel=B[m].onpointerleave=()=>B[m].classList.remove('dn')}
pad.oncontextmenu=e=>e.preventDefault();
const held=new Set(),P1={KeyA:[-1,0],KeyD:[1,0],KeyW:[0,1],KeyS:[0,-1]},P2={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]},A1={KeyF:'punch',KeyG:'kick',KeyH:'power',KeyT:'ultimate'},A2={KeyJ:'punch',KeyK:'kick',KeyL:'power',KeyI:'ultimate'};
const sum=(I,maps)=>{let x=0,y=0;for(const m of maps)for(const k in m)if(held.has(k)){x+=m[k][0];y+=m[k][1]}I.x=Math.sign(x);I.y=Math.sign(y)},axes=()=>{if(mode==='pvp'){sum(inp,[P1]);sum(ai,[P2])}else if(mode==='pvc'||mode==='net')sum(inp,[P1,P2])};
addEventListener('keydown',e=>{if(!on||phase==='menu'||!menu.hidden||mode==='cvc'||e.ctrlKey||e.metaKey||e.altKey)return;const c=e.code;if(P1[c]||P2[c]){held.add(c);axes();e.preventDefault()}else if(A1[c]||A2[c]){e.preventDefault();if(e.repeat)return;if(mode==='pvp')A1[c]?press(inp,A1[c]):press(ai,A2[c]);else press(inp,A1[c]||A2[c])}});
addEventListener('keyup',e=>{if(held.delete(e.code)&&on)axes()});addEventListener('blur',()=>{held.clear();if(on)axes()});
function open(){on=true;document.body.classList.add('fight');S.mason=S.bulalo=undefined;reset();phase='menu';showMenu(false);const h=/^#room-([a-z]{4})$/.exec(location.hash);if(h){code=h[1];online('Your friend is waiting in room '+code.toUpperCase()+'. Tap Join.')}layout();draw()}
function close(){on=false;MemeVoice.street(0);live=false;phase='menu';document.body.classList.remove('fight','turned');turn.classList.remove('on');stage.classList.remove('playing');for(const w in F){F[w].base='';F[w].setBase('guard',.2,true);F[w].base='';F[w].boost=0}X.leave()}
// bodies are solid: whoever is being hit gives way, otherwise both do; at the edge of the street the other one does
function apart(){const a=S.mason,b=S.bulalo,fa=F.mason,fb=F.bulalo;if(!a||!b||Math.abs(a.x-b.x)>4)return;fa.group.updateMatrixWorld(true);fb.group.updateMatrixWorld(true);MemeCollide.place(fa);MemeCollide.place(fb);const dir=Math.sign(a.x-b.x)||-1,land=[fa,fb].some(f=>f.step&&f.step.hit&&f.freeze>0),lim=land?.8:.22,dx=Math.max(-lim,Math.min(lim,MemeCollide.gap(fa,fb,dir)));if(!dx)return;let k=.5;const hitA=a.st>0||a.down>0,hitB=b.st>0||b.down>0;if(hitA!==hitB)k=hitA?1:0;else if(busy('mason')!==busy('bulalo'))k=busy('mason')?0:1;
 let na=a.x+dx*k,nb=b.x-dx*(1-k);const over=x=>Math.max(-EDGE,Math.min(EDGE,x))-x;const oa=over(na),ob=over(nb);na+=oa+ob;nb+=oa+ob;for(const[f,o,n]of[[fa,a,na],[fb,b,nb]]){f.group.position.x+=n-o.x;o.x=n;f.group.updateMatrixWorld(true)}}
const api={net,feed,apart,auto:null,open,close,start,hit,update,S,inp,ai,press,get mode(){return mode},get apartOn(){return phase!=='end'},get spot(){return SPOT[winner]},get pt(){return pt},get winner(){return winner},get round(){return round},get on(){return on},get phase(){return phase},get fighting(){return on&&phase!=='menu'},view(){const a=S.mason,b=S.bulalo;return{x:(a.x+b.x)/2,w:Math.abs(a.x-b.x),y:Math.max(a.y,b.y)}}};return api}
})();

// Poses, moves and freezes for the meme fighters. Needs THREE (r147) and GLTFLoader.
// +X is the character's own left. Arm poses are aimed by direction, so they mirror easily.
(function(){
const V=(a)=>new THREE.Vector3(a[0],a[1],a[2]), Q=()=>new THREE.Quaternion(), E=(a)=>Q().setFromEuler(new THREE.Euler(a[0]||0,a[1]||0,a[2]||0,'YXZ'));
// fingers: [index,middle,ring,pinky,thumb] 0 straight, 1 full fist
const FIST=[1,1,1,1,1],OPEN=[0,0,0,0,0],RELAX=[.3,.35,.4,.45,.3],POINT2=[0,0,1,1,.9],GRAB=[.55,.55,.6,.6,.35],VIDEO=[1,0,1,1,-.8],SPREAD=[.12,.08,.1,.16,-.15];
const FACE={rage:{m:[.72,.16],j:0,lid:.40,by:.034,bt:.55},calm:{m:[.85,.09],j:0,lid:.50,by:0,bt:.04},angry:{m:[.88,.15],j:0,lid:.40,by:-.018,bt:.24},shout:{m:[.98,.95],j:.05,lid:.58,by:.02,bt:.18},
 scream:{m:[1.08,1.5],j:.12,lid:.68,by:.035,bt:.26},slurp:{m:[.36,.5],j:.0,lid:.10,by:-.02,bt:.28},grin:{m:[1.15,.5],j:.02,lid:.50,by:.03,bt:.04},smug:{m:[1.0,.13],j:0,lid:.38,by:.02,bt:-.04},hurt:{m:[1.0,.7],j:.04,lid:.05,by:.02,bt:-.25},sad:{m:[.75,.12],j:0,lid:.5,by:.02,bt:-.3}};
const base={hips:[0,0,0],spine:[0,0,0],chest:[0,0,0],neck:[0,0,0],head:[0,0,0],legL:[-.1,.18,.16],legR:[-.1,-.18,-.16],shinL:[.2,0,0],shinR:[.2,0,0],footL:[-.08,.1,-.14],footR:[-.08,-.1,.14],
 aL:{u:[.42,-1,0],f:[.12,-1,.25],p:[-1,0,-.1],k:RELAX},aR:{u:[-.42,-1,0],f:[-.12,-1,.25],p:[1,0,-.1],k:RELAX},face:'calm',at:[0,0,0],hand:1,air:0};
// ft = where each shoe stands [left x, left z, right x, right z] and how tall the hips ride; a pose with its own legs drops it
const P=(o,b=base)=>{const q=Object.assign({},b,o);if(!('ft' in o)&&(o.legL||o.legR))delete q.ft;return q};
// feet, knees, hips and hands placed after stills of two well-known stances: Mason stands wide with the lead hand low
// and the rear fist at the chest; Bulalord leans in like a boxer with both fists at the chin
const guardM=P({ft:[.23,.43,-.29,-.43,.925],hips:[.04,-.62,0],spine:[.05,-.10,0],chest:[.04,-.14,0],head:[-.02,.88,0],legL:[-.5,.50,.2],legR:[.2,-.25,-.2],shinL:[.4,0,0],shinR:[.4,0,0],footL:[-.05,0,-.2],footR:[-.35,-.1,.25],
 aL:{u:[.44,-1,.14],f:[-.12,.30,1],p:[-.85,-.3,-.1],k:FIST},aR:{u:[-.62,-.84,.24],f:[.88,.62,.56],p:[.4,-.3,-.7],k:FIST},face:'angry'});
const guardB=P({ft:[.16,.40,-.23,-.40,.92],hips:[.18,-.30,.02],spine:[.20,.02,.03],chest:[.20,.04,.02],head:[-.42,.24,-.03],legL:[-.5,.24,.2],legR:[.1,-.30,-.2],shinL:[.5,0,0],shinR:[.5,0,0],footL:[-.1,0,-.15],footR:[-.5,0,.2],
 aL:{u:[.26,-.40,.90],f:[-.22,1,.26],p:[-.7,-.1,-.5],k:FIST},aR:{u:[-.28,-.62,.74],f:[.26,1,.10],p:[.7,0,-.5],k:FIST},face:'angry'});
// the same pose seen in a mirror, so both fighters keep their chest open to the camera
const flipE=v=>v&&[v[0],-(v[1]||0),-(v[2]||0)],flipV=v=>v&&[-v[0],v[1],v[2]],flipA=a=>({u:flipV(a.u),f:flipV(a.f),h:flipV(a.h),p:flipV(a.p),k:a.k});
const mirror=p=>{const o=Object.assign({},p);for(const n of['hips','spine','chest','neck','head'])o[n]=flipE(p[n]);for(const n of['leg','shin','foot']){o[n+'L']=flipE(p[n+'R']);o[n+'R']=flipE(p[n+'L'])}o.aL=flipA(p.aR);o.aR=flipA(p.aL);o.at=flipV(p.at);if(p.rp)o.rp=flipV(p.rp);if(p.ft)o.ft=[-p.ft[2],p.ft[3],-p.ft[0],p.ft[1],p.ft[4]];o.liL=p.liR||0;o.liR=p.liL||0;o.fkL=p.fkR||0;o.fkR=p.fkL||0;return o};
const flyKick=(g,f)=>P({air:.75,at:[0,0,.7],hips:[-.75,-1.45,.0],spine:[.1,.2,0],chest:[.15,.2,0],head:[.35,.85,.1],legL:[-1.15,.35,.75],shinL:[.05,0,0],footL:[-.5,0,0],legR:[-1.0,-.3,-.2],shinR:[1.9,0,0],footR:[.4,0,0],
 aL:{u:[.8,.1,.6],f:[.4,.5,.8],p:[0,-1,0],k:FIST},aR:{u:[-1,.35,-.3],f:[-.8,.7,-.1],p:[0,-1,0],k:FIST},face:f},g);
const crouch=(g)=>P({hips:[.34,-.34,0],spine:[.14,.02,0],chest:[.08,.02,0],head:[-.36,.36,0],legL:[-1.62,.28,.18],shinL:[1.95,0,0],legR:[-1.05,-.35,-.18],shinR:[2.02,0,0],footL:[-.35,0,0],footR:[-.7,0,0]},g);
// Mason's own kick: fkL lifts the left leg off the ground while the right one stays planted
const ARMS={aL:{u:[.8,-.7,.1],f:[.15,.5,.85],p:[-.6,-.4,-.4],k:FIST},aR:{u:[-.8,-.75,-.25],f:[-.05,.45,.85],p:[.6,-.4,-.4],k:FIST}};
const chamber=g=>P({fkL:1,hips:[-.05,-.45,0],spine:[.14,.05,0],chest:[.12,.1,0],head:[0,.3,0],legL:[-1.55,.1,.1],shinL:[1.75,0,0],footL:[-.1,0,0],legR:[.1,-.45,-.12],shinR:[.4,0,0],...ARMS,face:'angry'},g);
const shove=g=>P({fkL:1,at:[0,0,.6],hips:[-.42,-.5,0],spine:[.10,.1,0],chest:[.12,.1,0],head:[.18,.35,0],legL:[-1.36,.3,.05],shinL:[.06,0,0],footL:[-.15,0,0],legR:[.35,-.5,-.12],shinR:[.3,0,0],...ARMS,face:'shout'},g);
// s seconds to reach the pose, h seconds held, z = freeze strength (1 small .. 4 ultimate)
const MOVES={
 mason:{guard:guardM,
  // right straight: elbow loads behind the ribs, back foot and hips turn, right shoulder goes forward, fist lands level with the chin
  punch:{line:'MATIGAS KA?!',seq:[{p:P({at:[0,0,-.14],hips:[.04,-.38,0],spine:[.05,-.10,0],chest:[.06,-.14,0],head:[-.08,.78,0],legL:[-.26,.2,.08],shinL:[.18,0,0],legR:[.12,-.30,-.12],shinR:[.50,0,0],aL:{u:[.52,-.70,.52],f:[-.08,.95,.38],p:[-.7,0,-.5],k:FIST},aR:{u:[-.55,-.70,-.48],f:[.05,.58,.95],p:[.7,0,-.5],k:FIST}},guardM),s:.105,h:.015},
   {p:P({at:[0,0,.42],hips:[.12,.26,0],spine:[.10,.16,0],chest:[.08,.28,0],head:[-.12,-.62,0],legL:[-.66,.1,.08],shinL:[.62,0,0],legR:[.50,-.24,-.12],shinR:[.16,0,0],footR:[-.7,0,0],aR:{u:[-.60,.24,.78],f:[-.52,.32,.84],p:[0,-1,.2],k:POINT2},aL:{u:[.48,-.86,.16],f:[-.22,.85,.62],p:[-.7,0,-.5],k:FIST},face:'shout'},guardM),s:.06,h:.05,z:1,hit:1},
   {p:P({at:[0,0,.42],hips:[.16,.36,0],spine:[.12,.20,0],chest:[.12,.32,0],head:[-.14,-.80,0],legL:[-.62,.1,.08],shinL:[.60,0,0],legR:[.48,-.24,-.12],shinR:[.20,0,0],footR:[-.7,0,0],aR:{u:[-.42,-.10,.92],f:[.10,-.05,1],p:[.3,-1,0],k:FIST},aL:{u:[.48,-.86,.10],f:[-.22,.85,.62],p:[-.7,0,-.5],k:FIST},face:'shout'},guardM),s:.11,h:.03}]},
  kick:{line:'BABANATAN NA KITA!',seq:[{p:chamber(guardM),s:.10,h:.03},{p:shove(guardM),s:.06,h:.17,z:2,hit:1}]},
  power:{line:'ANONG PETSA? ANONG ORAS?!',seq:[{p:P({hips:[0,-.6,0],chest:[-.08,-.45,0],aR:{u:[-.8,-.4,-.4],f:[-.05,.8,.35],p:[.3,-.2,.9],k:SPREAD},face:'shout'},guardM),s:.18,h:.07},{p:P({at:[0,0,.3],hips:[.2,.35,0],spine:[.14,.2,0],chest:[.14,.3,0],head:[-.05,-.65,0],aR:{u:[-.3,.5,1],f:[.1,.62,1],h:[.05,1,-.1],p:[0,.1,1],k:SPREAD},aL:{u:[.7,-.8,-.2],f:[.3,-.8,.4],p:[-1,0,0],k:FIST},face:'scream'},guardM),s:.08,h:.30,z:2,hit:1}]},
  ultimate:{line:'OHHH, SIGEEE!',seq:[{p:P({at:[0,0,.5],hips:[.34,.0,-.04],spine:[.24,-.05,-.05],chest:[.2,-.1,-.06],head:[-.56,-.36,-.27],legL:[-.85,.1,.12],shinL:[.7,0,0],legR:[.45,-.3,-.12],w:1,
   aL:{u:[0,-1,.5],f:[-.45,-.1,.95],h:[-.25,.7,.65],p:[-.05,.65,-.75],k:VIDEO},aR:{u:[-.7,-.8,-.2],f:[-.5,-.8,.3],p:[1,0,0],k:RELAX},face:'scream',hand:1.9},guardM),s:.32,h:1.75,z:4,dark:1,hit:1,pov:1}]},
  taunt:{line:'VIDEO MO!',seq:[{p:P({hips:[0,-.1,.03],spine:[.1,0,0],chest:[.12,.1,0],head:[-.05,.1,.12],aL:{u:[.75,-.9,-.15],f:[-.75,-.35,.3],p:[-.3,-.6,-.6],k:RELAX},aR:{u:[-.75,-.9,-.15],f:[.75,-.35,.3],p:[.3,-.6,-.6],k:RELAX},face:'smug'}),s:.3,h:.5},{p:P({hips:[0,-.1,.03],spine:[.2,0,0],chest:[.2,.1,0],head:[-.15,.1,.16],aL:{u:[.75,-.9,-.15],f:[-.75,-.35,.3],p:[-.3,-.6,-.6],k:RELAX},aR:{u:[-.75,-.9,-.15],f:[.75,-.35,.3],p:[.3,-.6,-.6],k:RELAX},face:'grin'}),s:.18,h:.9}]}},
 bulalo:{guard:mirror(guardB),
  // loose hook: elbow lifts to shoulder height and stays bent, the body turn throws the fist around
  punch:{line:"SA'N 'YUNG PRUWEBA?",seq:[{p:P({at:[0,0,-.16],hips:[.03,-.42,.04],spine:[.04,-.10,.05],chest:[.04,-.16,.06],head:[-.06,.84,0],legL:[-.24,.2,.08],shinL:[.16,0,0],legR:[.10,-.30,-.10],shinR:[.52,0,0],aR:{u:[-.80,-.32,-.44],f:[.08,.55,.92],p:[.6,-.4,-.5],k:FIST},aL:{u:[.52,-.70,.52],f:[-.08,.95,.38],p:[-.7,0,-.5],k:FIST}},guardB),s:.11,h:.015},
   {p:P({at:[0,0,.50],hips:[.12,.34,.08],spine:[.10,.20,0],chest:[.08,.32,0],head:[-.12,-.74,0],legL:[-.68,.2,.08],shinL:[.64,0,0],legR:[.52,-.26,-.14],shinR:[.18,0,0],footR:[-.7,0,0],aR:{u:[-.82,.20,.56],f:[-.04,.34,.96],p:[.3,-1,.1],k:FIST},aL:{u:[.48,-.88,.08],f:[-.22,.85,.62],p:[-.7,0,-.5],k:FIST},face:'shout'},guardB),s:.06,h:.05,z:1,hit:1},
   {p:P({at:[0,0,.50],hips:[.16,.46,.08],spine:[.12,.24,-.04],chest:[.10,.34,-.06],head:[-.14,-.92,0],legL:[-.62,.2,.08],shinL:[.60,0,0],legR:[.48,-.26,-.14],shinR:[.22,0,0],footR:[-.7,0,0],aR:{u:[-.45,.05,.92],f:[.80,.05,.62],p:[.2,-1,.2],k:FIST},aL:{u:[.48,-.88,.02],f:[-.22,.85,.62],p:[-.7,0,-.5],k:FIST},face:'shout'},guardB),s:.11,h:.03}]},
  kick:{line:'MAY LAMAN!',seq:[{p:crouch(guardB),s:.09},{p:flyKick(guardB,'shout'),s:.11,h:.17,z:2,hit:1}]},
  power:{line:'NODILS, PARE!',seq:[{p:P({hips:[-.1,-.3,0],spine:[-.2,0,0],chest:[-.25,0,0],head:[-.2,.2,0],aL:{u:[1,-.5,-.4],f:[.4,.5,.4],p:[-1,0,0],k:FIST},aR:{u:[-1,-.5,-.4],f:[-.4,.5,.4],p:[1,0,0],k:FIST},face:'slurp'},guardB),s:.22,h:.06},{p:P({at:[0,0,.2],hips:[.35,-.2,0],spine:[.28,0,0],chest:[.22,0,0],head:[-.7,.12,0],aL:{u:[.95,-.6,-.35],f:[.75,-.35,.6],p:[-.2,.9,.3],k:SPREAD},aR:{u:[-.95,-.6,-.35],f:[-.75,-.35,.6],p:[.2,.9,.3],k:SPREAD},face:'scream'},guardB),s:.08,h:.30,z:2,hit:1}]},
  ultimate:{line:'SINUSUTSOT ANG BULALO, PARE!',seq:[{p:P({hips:[0,-.15,0],chest:[-.1,0,0],head:[-.05,.1,0],aL:{u:[.7,-.35,.7],f:[-.15,.35,1],p:[-.75,.55,-.2],k:GRAB},aR:{u:[-.7,-.35,.7],f:[.15,.35,1],p:[.75,.55,-.2],k:GRAB},face:'shout'},guardB),s:.2,h:.55,dark:1,scene:'slurp'},{p:P({hips:[.3,-.12,0],spine:[.22,0,0],chest:[.2,0,0],head:[-.12,.08,0],aL:{u:[.42,.12,.9],f:[-.76,1,.2],h:[-.75,.7,.2],p:[-.6,-.3,-.7],k:GRAB},aR:{u:[-.42,.12,.9],f:[.76,1,.2],h:[.75,.7,.2],p:[.6,-.3,-.7],k:GRAB},face:'slurp'},guardB),s:.14,h:.9,z:4,dark:1,hit:1,shake:1,scene:'slurp'}]},
  taunt:{line:"BAKIT KO BABAYARAN 'YUNG CUP NOODLES?!",seq:[{p:P({hips:[.05,0,0],chest:[.05,0,0],head:[-.05,.1,.06],aL:{u:[.7,-.8,.2],f:[.45,.15,1],p:[.1,1,0],k:SPREAD},aR:{u:[-.7,-.8,.2],f:[-.45,.15,1],p:[-.1,1,0],k:SPREAD},face:'shout'}),s:.25,h:.45},{p:P({hips:[.1,0,0],chest:[.12,0,0],head:[-.1,.1,-.06],aL:{u:[.7,-.85,.1],f:[.2,.7,.8],p:[-1,0,0],k:FIST},aR:{u:[-.7,-.85,.1],f:[-.2,.7,.8],p:[1,0,0],k:FIST},face:'angry'}),s:.14,h:.18},{p:P({hips:[.12,0,0],chest:[.16,0,0],head:[-.12,.1,-.06],aL:{u:[.7,-.85,.1],f:[.2,.25,1],p:[-1,0,0],k:FIST},aR:{u:[-.7,-.85,.1],f:[-.2,.25,1],p:[1,0,0],k:FIST},face:'shout'}),s:.1,h:.55}]}}};
// stances for the fight: walking, crouching, blocking, jumping, getting hit, lying down
// launcher: Mason's two-finger point and Bulalord's swinging open hand, thrown upward. 'air' versions are used off the ground
{const tuck={air:1,legL:[-1.1,.2,.15],shinL:[1.5,0,0],legR:[-.5,-.3,-.15],shinR:[1.3,0,0],footL:[.3,0,0],footR:[.4,0,0]},kickL={air:1,legL:[-1.35,.25,.25],shinL:[.05,0,0],footL:[-.4,0,0],legR:[-.55,-.3,-.2],shinR:[1.8,0,0],footR:[.4,0,0]};
for(const[w,g,k]of[['mason',guardM,POINT2],['bulalo',guardB,SPREAD]]){const M=MOVES[w],m=w==='mason';
 M.launch={line:M.power.line,seq:[{p:P({hips:[.40,-.42,0],spine:[.18,-.10,0],chest:[.12,-.16,0],head:[-.30,.40,0],legL:[-1.0,.25,.12],shinL:[1.25,0,0],legR:[-.35,-.35,-.14],shinR:[1.25,0,0],footR:[-.6,0,0],aR:{u:[-.72,-.80,-.30],f:[.02,-.40,1],p:[.5,-.4,-.6],k}},g),s:.10,h:.04},
  {p:P({at:[0,0,.30],hips:[-.06,.30,0],spine:[-.06,.16,0],chest:[-.10,.26,0],head:[-.18,-.40,0],legL:[-.36,.1,.08],shinL:[.22,0,0],legR:[.30,-.24,-.12],shinR:[.12,0,0],footR:[-.6,0,0],aR:{u:[-.34,.62,.80],f:[.04,1,.42],p:[.3,-.3,-.9],k},aL:{u:[.52,-.86,.0],f:[-.22,.80,.62],p:[-.7,0,-.5],k:FIST},face:'shout'},g),s:.07,h:.16,z:2,hit:1}]};
 M.punch.air=[{p:P({...tuck,hips:[-.05,-.35,0],chest:[-.06,-.2,0],aR:{u:[-.85,.30,-.10],f:[.1,.9,.3],p:[.6,-.4,-.5],k:FIST}},g),s:.05},{p:P({...tuck,at:[0,0,.2],hips:[.25,.25,0],spine:[.14,.1,0],chest:[.16,.28,0],head:[-.2,-.4,0],aR:{u:[-.45,-.05,.95],f:[.12,-.20,1],p:[.3,-1,0],k:FIST},face:'shout'},g),s:.05,h:.12,z:1,hit:1}];
 M.kick.air=m?[{p:P({...tuck,...ARMS,legL:[-1.5,.1,.1],shinL:[1.7,0,0],hips:[-.1,-.4,0]},g),s:.05},{p:P({...kickL,...ARMS,at:[0,0,.25],hips:[-.32,-.40,0],spine:[.10,.1,0],chest:[.12,.1,0],head:[.10,.35,0],face:'shout'},g),s:.06,h:.15,z:2,hit:1}]:[{p:M.kick.seq[1].p,s:.09,h:.14,z:2,hit:1}]}
// winning, straight from the clips. Mason: hands on his hips, leans in, waves it off. Bulalord: fists over the noodles, then sucks the marrow
const hip={aL:{u:[.80,-.72,-.42],f:[-.50,-.78,.34],p:[-.7,-.2,-.5],k:RELAX},aR:{u:[-.80,-.72,-.42],f:[.50,-.78,.34],p:[.7,-.2,-.5],k:RELAX}};
const guardMW=MOVES.mason.guard;
MOVES.mason.win={line:'',seq:[{p:P({at:[0,0,.12],hips:[.34,.0,-.04],spine:[.24,-.05,-.05],chest:[.2,-.1,-.06],head:[-.56,-.36,-.27],legL:[-.42,.1,.12],shinL:[.40,0,0],legR:[.12,-.2,-.12],w:1,
   aL:{u:[.55,-1.1,.30],f:[-.25,-.22,.95],h:[-.25,.7,.65],p:[-.05,.65,-.75],k:VIDEO},aR:{u:[-.7,-.8,-.2],f:[-.5,-.8,.3],p:[1,0,0],k:RELAX},face:'scream',hand:1.9},guardMW),s:.2,h:9}]};
const T=MOVES.bulalo.taunt.seq,U=MOVES.bulalo.ultimate.seq;// the whole rant from the interview, beat by beat: fists down, chopping hands, open hands, then the marrow
const beat=L=>L.map(([t,p,s],i)=>({p,s,h:Math.max(.02,(L[i+1]?L[i+1][0]:t+s+.8)-t-s)})),low=P({hips:[.05,0,0],spine:[.05,0,0],chest:[.06,0,0],head:[-.08,.1,0],aL:{u:[.6,-1,.1],f:[.15,-.5,.9],p:[-1,0,-.1],k:FIST},aR:{u:[-.6,-1,.1],f:[-.15,-.5,.9],p:[1,0,-.1],k:FIST},face:'angry'}),
 count=P({hips:[.08,.06,0],spine:[.06,0,0],chest:[.10,.10,0],head:[-.10,-.12,.04],aL:{u:[.7,-.8,.25],f:[-.35,.35,.95],p:[-.8,-.3,0],k:FIST},aR:{u:[-.70,-.62,.40],f:[.10,.62,.85],p:[.9,0,-.2],k:POINT2},face:'shout'}),chop=P({hips:[.12,.04,0],spine:[.08,0,0],chest:[.14,.06,0],head:[-.12,-.05,-.04],aL:{u:[.7,-.8,.25],f:[-.35,.25,.95],p:[-.8,-.3,0],k:FIST},aR:{u:[-.70,-.70,.45],f:[.12,.02,1],p:[.9,0,-.2],k:POINT2},face:'angry'});
MOVES.bulalo.win={line:'',seq:beat([[0,low,.35],[1.45,U[0].p,.2],[2.1,U[1].p,.14],[3.0,U[0].p,.12],[3.5,U[1].p,.12],[4.45,T[0].p,.2],[5.05,T[1].p,.14],[5.35,T[2].p,.10],[5.75,T[1].p,.14],[6.0,T[2].p,.10],[15,T[2].p,.1]])};
for(const m of['punch','kick','power','launch'])for(const q of[...MOVES.bulalo[m].seq,...(MOVES.bulalo[m].air||[])])q.p=mirror(q.p)}
// ---- attacks with a direction or out of a dash. KIND says which ordinary attack each one counts as.
// Timing follows real moves: overhead and body blow are slow, the short uppercut is the quickest heavy and leaves you open.
const KIND={fpunch:'punch',bpunch:'punch',rpunch:'punch',fkick:'kick',bkick:'kick',dkick:'kick',rkick:'kick'};
for(const[w,g]of[['mason',guardM],['bulalo',guardB]]){const M=MOVES[w],m=w==='mason',
 LG={legL:[-.68,.1,.08],shinL:[.66,0,0],legR:[.52,-.24,-.12],shinR:[.18,0,0],footR:[-.7,0,0]},LOAD={legL:[-.30,.2,.08],shinL:[.30,0,0],legR:[.02,-.30,-.12],shinR:[.60,0,0]},
 AL={u:[.48,-.86,.16],f:[-.22,.85,.62],p:[-.7,0,-.5],k:FIST},UP2={aL:{u:[.45,-.62,.62],f:[-.25,.95,.30],p:[-.7,0,-.5],k:FIST},aR:{u:[-.70,-.60,-.10],f:[.10,.60,.75],p:[.6,-.3,-.5],k:FIST}};
 // forward + punch. Mason: hammer fist from overhead. Bulalord: long step and a straight blow to the body
 M.fpunch={seq:m?[{p:P({...LOAD,at:[0,0,-.06],hips:[-.10,-.50,0],spine:[-.08,-.12,0],chest:[-.14,-.18,0],head:[.10,.80,0],aR:{u:[-.55,.80,-.15],f:[.10,.75,-.60],p:[.5,.3,.6],k:FIST},aL:{u:[.50,-.40,.75],f:[-.10,.80,.60],p:[-.7,0,-.5],k:FIST}},g),s:.19,h:.05},
   {p:P({...LG,at:[0,0,.44],hips:[.18,.24,0],spine:[.12,.12,0],chest:[.14,.22,0],head:[-.24,-.54,0],aR:{u:[-.40,.52,.86],f:[.08,.10,1],p:[.95,-.2,0],k:FIST},aL:AL,face:'shout'},g),s:.07,h:.14,z:2,hit:1}]
  :[{p:P({...LOAD,at:[0,0,-.12],hips:[.16,-.52,0],spine:[.08,-.14,0],chest:[.06,-.18,0],head:[-.18,.86,0],aR:{u:[-.60,-.62,-.58],f:[.02,.10,1],p:[.9,0,-.2],k:FIST},aL:{u:[.40,-.55,.75],f:[-.20,.55,.85],p:[-.7,0,-.5],k:FIST}},g),s:.18,h:.05},
   {p:P({at:[0,0,.54],hips:[.20,.36,0],spine:[.10,.16,0],chest:[.08,.26,0],head:[-.22,-.72,0],legL:[-.80,.1,.08],shinL:[.80,0,0],legR:[.50,-.24,-.12],shinR:[.16,0,0],footR:[-.8,0,0],aR:{u:[-.38,-.32,.88],f:[.10,-.10,1],p:[.3,-1,0],k:FIST},aL:{u:[.56,-.76,-.36],f:[-.05,.35,.95],p:[-.7,0,-.5],k:FIST},face:'shout'},g),s:.06,h:.14,z:2,hit:1}]};
 // back + punch: short rising uppercut, straight up in front of the body
 M.bpunch={seq:[{p:P({hips:[.30,-.40,0],spine:[.12,-.10,0],chest:[.10,-.14,0],head:[-.30,.60,0],legL:[-.62,.2,.10],shinL:[.95,0,0],legR:[-.10,-.30,-.12],shinR:[.95,0,0],footR:[-.4,0,0],aR:{u:[-.52,-.92,-.10],f:[.04,-.05,1],p:[.6,.6,0],k:FIST},aL:AL},g),s:.07,h:.02},
  {p:P({at:[0,0,.42],hips:[-.04,.40,0],spine:[-.06,.16,0],chest:[-.12,.26,0],head:[-.12,-.62,0],legL:[-.34,.1,.08],shinL:[.26,0,0],legR:[.28,-.24,-.12],shinR:[.12,0,0],footR:[-.6,0,0],aR:{u:[-.38,.18,.90],f:[.14,1,.10],p:[.2,0,-1],k:FIST},aL:AL,face:'shout'},g),s:.06,h:.22,z:2,hit:1}]};
 // forward + kick: the back leg swings round at rib height, standing leg turned out, body leaning away
 M.fkick={seq:[{p:P({...UP2,fkR:1,hips:[.02,.20,-.08],spine:[.08,.05,0],chest:[.08,.05,0],head:[-.05,-.15,0],legR:[-1.15,-.3,-.55],shinR:[1.70,0,0],legL:[-.05,.3,.14],shinL:[.30,0,0]},g),s:.13,h:.02},
  {p:P({fkR:1,at:[0,0,.45],hips:[-.05,1.10,-.40],spine:[.04,.10,-.10],chest:[.05,.08,-.08],head:[-.05,-.85,.35],legR:[-.25,-.15,-1.20],shinR:[.08,0,0],footR:[.45,0,0],legL:[-.02,.35,.42],shinL:[.28,0,0],aL:{u:[.55,-.55,.55],f:[-.35,.90,.30],p:[-.7,0,-.5],k:FIST},aR:{u:[-.72,-.68,-.35],f:[-.30,-.50,.70],p:[1,0,-.1],k:FIST},face:'shout'},g),s:.08,h:.16,z:2,hit:1}]};
 // back + kick: heel goes up high, then chops down
 M.bkick={seq:[{p:P({...UP2,fkR:1,at:[0,0,.10],hips:[-.30,.30,0],spine:[.10,.05,0],chest:[.14,.05,0],head:[.10,-.25,0],legR:[-2.05,-.05,-.10],shinR:[.18,0,0],footR:[.2,0,0],legL:[.24,.3,.12],shinL:[.22,0,0]},g),s:.13,h:.03},
  {p:P({...UP2,fkR:1,at:[0,0,.42],hips:[.12,.40,0],spine:[.14,.05,0],chest:[.16,.05,0],head:[-.22,-.40,0],legR:[-1.38,-.05,-.08],shinR:[.06,0,0],footR:[-.1,0,0],legL:[-.10,.3,.12],shinL:[.34,0,0],face:'shout'},g),s:.07,h:.14,z:2,hit:1}]};
 // down + kick: drops onto one bent leg and swings the other along the road
 M.dkick={seq:[{p:P({...UP2,hips:[.42,-.10,0],spine:[.16,0,0],chest:[.14,0,0],head:[-.45,.10,0],legL:[-1.30,.30,.20],shinL:[1.55,0,0],legR:[-.80,-.30,-.20],shinR:[1.55,0,0],footL:[-.35,0,0],footR:[-.7,0,0]},g),s:.10,h:.02},
  {p:P({fkR:1,at:[0,0,.35],hips:[.22,1.05,-.05],spine:[.24,.10,.05],chest:[.20,.05,.05],head:[-.38,-.95,.05],legL:[-1.62,.35,.25],shinL:[1.86,0,0],footL:[-.4,0,0],legR:[-.22,-.10,-1.06],shinR:[.06,0,0],footR:[.10,0,0],aL:{u:[.62,-.80,.25],f:[.10,-.60,.80],p:[0,-1,0],k:FIST},aR:{u:[-.60,-.72,-.35],f:[-.15,-.85,.35],p:[0,-.3,-1],k:SPREAD},face:'shout'},g),s:.08,h:.17,z:2,hit:1}]};
 // out of a dash or run + punch: shoulder first, arm folded across the ribs
 M.rpunch={seq:[{p:P({...LOAD,hips:[.26,-.10,0],spine:[.14,0,0],chest:[.10,0,0],head:[-.36,.15,0],aR:{u:[-.62,-.72,.10],f:[.70,.55,.45],p:[.4,-.3,-.7],k:FIST},aL:{u:[.52,-.78,.20],f:[-.10,.50,.85],p:[-.7,0,-.5],k:FIST}},g),s:.06},
  {p:P({at:[0,0,.36],hips:[.26,.78,.04],spine:[.16,.16,.06],chest:[.10,.18,.08],head:[-.32,-.92,-.05],legL:[-.62,.1,.08],shinL:[.62,0,0],legR:[.36,-.24,-.12],shinR:[.18,0,0],footR:[-.8,0,0],aR:{u:[-.80,-.52,.30],f:[.95,.15,.30],p:[.2,-.4,-.9],k:FIST},aL:{u:[.50,-.72,-.48],f:[-.10,.20,.95],p:[-.7,0,-.5],k:FIST},face:'scream'},g),s:.07,h:.17,z:2,hit:1}]};
 // out of a dash or run + kick. Mason leaps in side-on; Bulalord goes in low on his hip
 M.rkick={seq:m?[{p:crouch(g),s:.06},{p:P({air:.78,at:[0,0,.70],hips:[-.55,-1.25,0],spine:[.10,.15,0],chest:[.14,.15,0],head:[.25,.80,.05],legL:[-1.12,.35,.66],shinL:[.05,0,0],footL:[-.4,0,0],legR:[-1.15,-.30,-.15],shinR:[1.95,0,0],footR:[.4,0,0],aL:{u:[.75,-.35,.55],f:[.20,.70,.70],p:[-.4,-.6,-.5],k:FIST},aR:{u:[-.75,-.55,-.35],f:[.05,.45,.85],p:[.6,-.4,-.4],k:FIST},face:'shout'},g),s:.09,h:.17,z:2,hit:1}]
  :[{p:P({...UP2,hips:[.10,-.20,0],legL:[-1.35,.2,.12],shinL:[1.70,0,0],legR:[-.60,-.3,-.16],shinR:[1.60,0,0],footR:[-.6,0,0],head:[-.15,.20,0]},g),s:.07},{p:P({raw:1,rp:[0,-1.12,.35],hips:[-1.02,-.34,.06],spine:[.36,.05,0],chest:[.34,.05,0],head:[.28,.25,0],legL:[-.52,.05,.06],shinL:[.05,0,0],footL:[-.25,0,0],legR:[-1.02,-.25,-.30],shinR:[1.75,0,0],footR:[.2,0,0],aL:{u:[.55,-.35,.75],f:[-.05,.20,1],p:[0,-1,0],k:FIST},aR:{u:[-.60,-.72,-.50],f:[-.12,-.95,-.10],p:[0,-.4,-1],k:SPREAD},face:'shout'},g),s:.09,h:.20,z:2,hit:1}]};
 for(const k in KIND)M[k].line=M[KIND[k]].line;if(!m)for(const k in KIND)for(const q of M[k].seq)q.p=mirror(q.p)}
const BLOCK={aL:{u:[.35,-.45,1],f:[-.35,1,.25],p:[0,-.1,-1],k:FIST},aR:{u:[-.35,-.45,1],f:[.35,1,.25],p:[0,-.1,-1],k:FIST}},STANCE={},WALK={};
for(const[w,g]of[['mason',guardM],['bulalo',guardB]]){const low=crouch(g),M=w==='mason';
 // legs come from gait(); these are the two arm and body extremes it swings between
 const up=P({hips:[.10,.0,0],spine:[.06,.02,0],chest:[.05,.04,0],head:[-.10,.1,0],legL:[-.12,.12,.06],legR:[-.12,-.12,-.06],shinL:[.26,0,0],shinR:[.26,0,0],footL:[0,0,0],footR:[0,0,0]},g),lean=P({hips:[.34,.04,0],spine:[.16,0,0],chest:[.12,0,0],head:[-.42,.06,0],shinL:[.42,0,0],shinR:[.42,0,0],face:M?'shout':'angry'},up);
 WALK[w]={walk:[P({aL:{u:[.45,-.90,-.02],f:[-.02,.05,1],p:[-.8,0,-.2],k:FIST},aR:{u:[-.42,-.72,.55],f:[.12,.70,.75],p:[.7,0,-.4],k:FIST}},up),P({aL:{u:[.42,-.72,.55],f:[-.12,.70,.75],p:[-.7,0,-.4],k:FIST},aR:{u:[-.45,-.90,-.02],f:[.02,.05,1],p:[.8,0,-.2],k:FIST}},up)],
  run:[P({aL:{u:[.40,-.50,-.85],f:[.10,-.55,.75],p:[-1,0,0],k:FIST},aR:{u:[-.32,-.55,.75],f:[.22,.85,.60],p:[1,0,0],k:FIST}},lean),P({aL:{u:[.32,-.55,.75],f:[-.22,.85,.60],p:[-1,0,0],k:FIST},aR:{u:[-.40,-.50,-.85],f:[-.10,-.55,.75],p:[1,0,0],k:FIST}},lean)]};
 STANCE[w]={guard:g,easy:P(M?{ft:[.22,.38,-.27,-.38,.95],hips:[.02,-.58,.02],head:[-.02,.82,.05],aL:{u:[.42,-1,.06],f:[-.08,.16,1],p:[-.85,-.3,-.1],k:FIST},aR:{u:[-.66,-.88,.06],f:[.78,.68,.56],p:[.4,-.3,-.7],k:FIST}}:{ft:[.15,.36,-.22,-.36,.945],hips:[.14,-.30,.02],spine:[.15,.02,0],chest:[.15,.04,.03],head:[-.31,.24,-.05],aL:{u:[.28,-.54,.78],f:[-.16,.92,.44],p:[-.7,-.1,-.3],k:FIST},aR:{u:[-.30,-.72,.62],f:[.26,.96,.24],p:[.7,0,-.3],k:FIST}},g),walk:WALK[w].walk[0],run:WALK[w].run[0],step:P({legL:[-.56,.24,.16],legR:[.36,-.4,-.18],shinL:[.46,0,0],shinR:[.36,0,0]},g),crouch:low,
 // dashes: low and long, pushing off one leg; the body leads forward, or sits back with the fists still up
 dashF:P({ft:[.17,.60,-.20,-.52,.86],hips:[.34,M?-.45:-.25,0],spine:[.20,0,0],chest:[.12,0,0],head:[-.46,M?.60:.22,0]},g),
 // roll away from a knockdown in a tight ball. palms out: shove an attacker off while blocking
 ...Object.fromEntries([['roll1',-1.0,-1.05],['roll2',.45,-1.02],['roll3',1.9,-.92],['roll4',3.4,-.80],['roll5',4.9,-1.0]].map(([k,h,y])=>[k,P({raw:1,rp:[0,y,0],hips:[h,0,0],spine:[.55,0,0],chest:[.5,0,0],neck:[.2,0,0],head:[.45,0,0],legL:[-2.0,.15,.1],shinL:[2.0,0,0],legR:[-1.9,-.15,-.1],shinR:[2.0,0,0],footL:[.2,0,0],footR:[.2,0,0],aL:{u:[.35,-.75,.8],f:[-.3,-.5,.9],p:[0,-.2,-1],k:RELAX},aR:{u:[-.35,-.75,.8],f:[.3,-.5,.9],p:[0,-.2,-1],k:RELAX},face:'angry'},g)])),
 shoveoff:P({ft:[.21,.50,-.26,-.44,.88],hips:[.20,-.05,0],spine:[.16,0,0],chest:[.14,0,0],head:[-.24,.05,0],aL:{u:[.38,-.12,.95],f:[.02,.12,1],h:[0,1,.35],p:[0,-.1,1],k:SPREAD},aR:{u:[-.38,-.12,.95],f:[-.02,.12,1],h:[0,1,.35],p:[0,-.1,1],k:SPREAD},face:'shout'},g),
 dashB:P({ft:[.19,.52,-.24,-.46,.87],hips:[-.06,M?-.50:-.30,0],spine:[.02,0,0],chest:[.10,0,0],head:[.04,M?.66:.24,0]},g),
 block:P(Object.assign({hips:[.16,-.45,0],spine:[.16,.1,0],chest:[.14,.15,0],head:[.10,.3,0],legL:[-.78,.2,.10],shinL:[.80,0,0],legR:[.42,-.30,-.14],shinR:[.42,0,0]},BLOCK),g),lowblock:P(Object.assign({head:[.1,.3,0]},BLOCK),low),
 jump:P({air:1,hips:[.1,-.5,0],legL:[-1.1,.2,.15],shinL:[1.5,0,0],legR:[-.5,-.3,-.15],shinR:[1.3,0,0],footL:[.3,0,0],footR:[.4,0,0]},g),
 // head snaps back, one way or the other; body folds; hit while crouching
 hurt:P({at:[0,0,-.24],hips:[-.12,-.20,.04],spine:[-.18,.02,.06],chest:[-.20,.04,.08],neck:[-.10,0,0],head:[-.30,-.12,.16],legL:[-.40,.2,.09],shinL:[.22,0,0],legR:[.20,-.32,-.13],shinR:[.52,0,0],footR:[-.5,0,0],aL:{u:[.42,-.92,.20],f:[.02,-.56,.84],p:[-1,0,-.1],k:RELAX},aR:{u:[-.50,-.88,-.20],f:[-.06,-.74,.68],p:[1,0,-.1],k:RELAX},face:'hurt'},g),
 hurt2:P({at:[0,0,-.24],hips:[-.10,-.34,-.05],spine:[-.16,.04,-.08],chest:[-.18,.08,-.12],neck:[-.08,-.04,0],head:[-.24,-.06,-.26],legL:[-.34,.2,.09],shinL:[.28,0,0],legR:[.18,-.32,-.13],shinR:[.56,0,0],footR:[-.5,0,0],aL:{u:[.42,-.94,.06],f:[.06,-.80,.60],p:[-1,0,-.1],k:RELAX},aR:{u:[-.44,-.88,-.34],f:[.02,-.62,.78],p:[1,0,-.1],k:RELAX},face:'hurt'},g),
 fold:P({at:[0,0,-.32],hips:[.52,-.22,0],spine:[.36,.05,0],chest:[.32,.08,0],neck:[.05,0,0],head:[-.10,.25,.05],legL:[-.62,.2,.10],shinL:[.50,0,0],legR:[-.02,-.34,-.14],shinR:[.52,0,0],footR:[-.7,0,0],aL:{u:[.40,-.88,.38],f:[-.86,.04,.56],p:[0,.1,-1],k:RELAX},aR:{u:[-.40,-.90,.34],f:[.86,-.20,.58],p:[0,.1,-1],k:RELAX},face:'hurt'},g),
 lowhurt:P({at:[0,0,-.18],hips:[.10,-.28,.05],spine:[-.06,-.1,.05],chest:[-.16,-.1,.06],head:[-.45,-.2,.15],aL:{u:[.46,-.90,.18],f:[.04,-.50,.88],p:[-1,0,-.1],k:RELAX},aR:{u:[-.50,-.88,-.12],f:[-.04,-.66,.76],p:[1,0,-.1],k:RELAX},face:'hurt'},low),
 // the first moment of a launch: bent back about 45 degrees with the legs still trailing under the body
 lift:P({raw:1,rp:[0,-.10,-.16],hips:[-.42,-.22,.04],spine:[-.26,-.04,.04],chest:[-.30,-.04,.05],neck:[-.10,0,0],head:[-.38,.10,.08],legL:[.02,.18,.14],shinL:[.42,0,0],legR:[.42,-.18,-.14],shinR:[.40,0,0],footL:[.35,0,0],footR:[.45,0,0],aL:{u:[.52,-.60,.62],f:[.12,-.10,1],p:[-1,0,0],k:RELAX},aR:{u:[-.56,-.66,.50],f:[-.10,-.24,.96],p:[1,0,0],k:RELAX},face:'hurt'},g),
 fly:P({raw:1,rp:[0,-.45,-.3],hips:[-1.05,-.1,0],spine:[-.2,0,0],chest:[-.25,0,0],head:[-.35,.2,0],legL:[-.75,.15,.2],shinL:[.7,0,0],legR:[-.35,-.15,-.2],shinR:[.5,0,0],footL:[.4,0,0],footR:[.4,0,0],aL:{u:[.40,-.95,.10],f:[.04,-.97,.24],p:[-1,0,0],k:RELAX},aR:{u:[-.46,-.90,-.02],f:[-.02,-.90,.42],p:[1,0,0],k:RELAX},face:'hurt'},g),
 drop:P({raw:1,rp:[0,-.45,-.3],hips:[-1.42,-.13,0],spine:[-.02,0,0],chest:[-.06,0,0],neck:[.10,0,0],head:[.12,.2,0],legL:[-.80,.15,.22],shinL:[.85,0,0],legR:[-.50,-.15,-.24],shinR:[.62,0,0],footL:[.4,0,0],footR:[.4,0,0],aL:{u:[.40,-.95,.10],f:[.04,-.97,.24],p:[-1,0,0],k:RELAX},aR:{u:[-.46,-.90,-.02],f:[-.02,-.90,.42],p:[1,0,0],k:RELAX},face:'hurt'},g),
 situp:P({raw:1,rp:[0,-1.46,-.40],hips:[-.62,-.35,.10],spine:[.30,-.10,0],chest:[.28,-.10,0],head:[.25,.35,0],legL:[-1.35,.20,.12],shinL:[1.45,0,0],legR:[-.95,-.20,-.22],shinR:[.75,0,0],footL:[-.05,0,0],footR:[.1,0,0],aL:{u:[.55,-.45,.75],f:[-.1,-.1,1],p:[0,-1,0],k:RELAX},aR:{u:[-.65,-.75,-.55],f:[-.25,-1,-.25],p:[0,-.3,-1],k:SPREAD},face:'hurt'},g),
 kneel:P({hips:[.55,-.25,.04],spine:[.28,0,0],chest:[.22,.05,0],head:[-.45,.25,0],legL:[-1.75,.22,.12],shinL:[1.62,0,0],footL:[-.35,0,0],legR:[-.42,-.18,-.12],shinR:[1.72,0,0],footR:[-.30,0,0],aL:{u:[.45,-.75,.60],f:[-.15,-.55,.9],p:[0,-1,0],k:RELAX},aR:{u:[-.45,-1,.25],f:[-.05,-1,.35],p:[0,-.4,-1],k:SPREAD},face:'angry'},g),
 rise:P({hips:[.5,-.3,0],legL:[-.9,.25,.15],shinL:[1.2,0,0],shinR:[1.25,0,0],spine:[.25,0,0],chest:[.2,0,0],head:[-.35,.2,0],aL:{u:[.45,-.9,.5],f:[-.1,-.6,.9],p:[0,-.2,-1],k:RELAX}},low),
 // back hits the road first; arms, legs and head arrive a moment later
 slam:P({raw:1,rp:[0,-1.40,-.5],hips:[-1.5,-.15,0],spine:[.10,0,0],chest:[-.12,0,0],neck:[.04,0,0],head:[.02,.25,0],legL:[-.85,.15,.24],shinL:[.95,0,0],legR:[-.55,-.15,-.26],shinR:[.70,0,0],footL:[.4,0,0],footR:[.4,0,0],aL:{u:[.66,-.74,.02],f:[.46,-.82,.22],p:[0,0,-1],k:RELAX},aR:{u:[-.70,-.70,.02],f:[-.50,-.78,.24],p:[0,0,-1],k:RELAX},face:'hurt'}),
 down:P({raw:1,rp:[0,-1.38,-.5],hips:[-1.5,-.15,0],spine:[.05,0,0],chest:[.05,0,0],head:[.1,.35,0],legL:[-.12,.15,.2],shinL:[.3,0,0],legR:[-.05,-.15,-.22],shinR:[.12,0,0],footL:[.5,0,0],footR:[.5,0,0],aL:{u:[.62,-.78,-.04],f:[.34,-.92,.06],p:[0,0,-1],k:RELAX},aR:{u:[-.46,-.87,.14],f:[.66,-.42,.70],p:[.1,0,-1],k:RELAX},face:'hurt'})}}
for(const k in STANCE.bulalo)STANCE.bulalo[k]=mirror(STANCE.bulalo[k]);for(const k in WALK.bulalo)WALK.bulalo[k]=WALK.bulalo[k].map(mirror);
const RIGPOSE=P({legL:[0,.1,.2],legR:[0,-.1,-.2],shinL:[.05,0,0],shinR:[.05,0,0],aL:{u:[1,-.22,.05],f:[1,-.18,.16],p:[0,-.6,.8],k:OPEN},aR:{u:[-1,-.22,.05],f:[-1,-.18,.16],p:[0,-.6,.8],k:OPEN}});
const WALKLEN=1.75,RUNLEN=3.3;
const LIMB={mason:{punch:'handR',kick:'footL',power:'handR',fpunch:'handR',bpunch:'handR',fkick:'footR',bkick:'footR',dkick:'footR',rkick:'footL'},bulalo:{punch:'handL',kick:'footR',fpunch:'handL',bpunch:'handL',fkick:'footL',bkick:'footL',dkick:'footL',rkick:'footR'}};
const HEADS={launch:[[.18,0,-.08],[-.20,.04,.14]],punch:[[.20,.06,-.16],[.20,-.04,.22],[.12,-.10,.27]],
 kick:{mason:[[.24,0,-.10],[.20,.04,.14]],bulalo:[[.22,0,.10],[-.14,.04,.18]]},
 power:{mason:[[-.10,.10,-.22],[.22,-.06,.24]],bulalo:[[-.26,0,.10],[.30,0,-.08]]}};
let Stagev=null,Stageq=null;const FREEZE=[0,.11,.15,.26,.85];
// after the ultimate: 10 seconds of aura (as long as the power-ups in the big fighting games), punches and kicks hit harder.
// The clock stops during hit freezes and during the ultimate itself.
const BOOST={time:10,power:1.3,freeze:1.7,moves:['punch','kick']};

class Fighter{
 constructor(gltf,who){this.who=who;this.group=gltf.scene;this.b={};this.rest={};this.moves=MOVES[who];this.boost=0;this.aura={value:new THREE.Vector3()};this.group.traverse(o=>{if(o.isMesh&&o.material.userData.au)o.material.userData.au.value=this.aura.value});
  this.group.traverse(o=>{if(o.isBone||(!o.isMesh&&o.name&&o!==this.group)){this.b[o.name]=o;this.rest[o.name]=o.position.clone()}
   if(o.isSkinnedMesh){o.frustumCulled=false;o.castShadow=!/glass|sweat/.test(o.name);o.receiveShadow=true;if(o.material.transparent){o.material.depthWrite=false;o.renderOrder=/glass/.test(o.name)?3:2}}});
  {let y=0,o=this.b.footL;while(o&&o!==this.group){y+=o.position.y;o=o.parent}this.footY=y}
  this.t=0;this.freeze=0;this.queue=[];this.cur=this.solve(this.moves.guard);this.from=this.cur;this.to=this.cur;this.k=1;this.dur=.2;this.hold=0;this.step=null;this.fx=()=>{};this.apply(this.cur)}
 // turn a readable pose into bone rotations
 solve(p){const q={};for(const n of['hips','spine','chest','neck','head','legL','legR','shinL','shinR','footL','footR'])q[n]=E(p[n]);
  for(const[n,s]of[['L',1],['R',-1]]){const a0=p['a'+n],inv=p.w?q.hips.clone().multiply(q.spine).multiply(q.chest).invert():null,r3=v=>v&&(inv?V(v).applyQuaternion(inv).toArray():v),a={u:r3(a0.u),f:r3(a0.f),h:r3(a0.h),p:r3(a0.p),k:a0.k},X=new THREE.Vector3(s,0,0),mn=(from,v)=>Q().setFromUnitVectors(from.clone().normalize(),v.clone().normalize());
   const clav=E([0,0,s*.35*Math.max(-.4,V(a.u).normalize().y)]),u=V(a.u),f=V(a.f),h=V(a.h||a.f);
   // the elbow is a hinge: turn the upper arm so the forearm folds the way a real one does
   const qm=mn(X,u),uu=u.clone().normalize(),ff=f.clone().normalize(),e0=new THREE.Vector3(0,0,1).applyQuaternion(qm),eh=ff.clone().addScaledVector(uu,-ff.dot(uu)),bend=eh.length(),bw=Math.min(1,Math.max(0,(bend-.12)/.3)),ang=bend>1e-3?Math.atan2(e0.clone().cross(eh).dot(uu),e0.dot(eh))*bw:0;
   const qu=Q().setFromAxisAngle(uu,ang).multiply(qm),qf=mn(u,f).multiply(qu);let qh=mn(f,h).multiply(qf);
   // twist the hand so the palm (-Y at rest) faces a.p
   const d=h.clone().normalize(),want=V(a.p);want.addScaledVector(d,-want.dot(d)).normalize();const have=new THREE.Vector3(0,-1,0).applyQuaternion(qh);
   const tw=Math.atan2(have.clone().cross(want).dot(d),have.dot(want));qh=Q().setFromAxisAngle(d,tw).multiply(qh);
   // human limits: forearm twist 80 degrees each way, wrist 65 up or down and 33 sideways
   const R=qf.clone().invert().multiply(qh),tl=Math.hypot(R.x,R.w)||1;let ta0=2*Math.atan2(R.x/tl,R.w/tl);if(ta0>Math.PI)ta0-=2*Math.PI;if(ta0<-Math.PI)ta0+=2*Math.PI;const T0=Q().setFromAxisAngle(new THREE.Vector3(1,0,0),ta0),hd=X.clone().applyQuaternion(T0.clone().invert().multiply(R)),lim=(v,m)=>Math.max(-m,Math.min(m,v));
   const hy=lim(hd.y,.906),hz=lim(hd.z,.545),hx=Math.sqrt(Math.max(.05,1-hy*hy-hz*hz))*s;T0.setFromAxisAngle(new THREE.Vector3(1,0,0),lim(ta0,1.4));qh=qf.clone().multiply(T0).multiply(mn(X,new THREE.Vector3(hx,hy,hz)));const qf2=qf;
   q['clav'+n]=clav;q['arm'+n]=clav.clone().invert().multiply(qu);q['fore'+n]=qu.clone().invert().multiply(qf2);q['hand'+n]=qf2.clone().invert().multiply(qh);
   for(let i=0;i<4;i++){const c=a.k[i],sp=(1.5-i)*.09*Math.max(0,1-c*2.5);q[`f${i}${n}a`]=E([0,-s*sp,-s*c*1.5]);q[`f${i}${n}b`]=E([0,0,-s*c*1.7]);q[`f${i}${n}c`]=E([0,0,-s*c*1.0])}
   // thumb: aim both joints between a relaxed line and one folded across the fingers (negative = stuck out)
   const t=a.k[4],aim=(o,f,w)=>{const A=new THREE.Vector3(o[0]*s,o[1],o[2]).normalize(),Bv=new THREE.Vector3(f[0]*s,f[1],f[2]).normalize(),tg=t>=0?Bv:new THREE.Vector3(w[0]*s,w[1],w[2]).normalize();return Q().slerp(mn(A,tg),Math.min(1,Math.abs(t)))};
   const ta=aim([.087,-.015,.08],[.45,-.86,.24],[.12,-.05,1]),tb=aim([.06,-.005,.067],[.3,-.12,-.95],[.0,.12,1]);
   q['th'+n+'a']=ta;q['th'+n+'b']=ta.clone().invert().multiply(tb)}
  const F=FACE[p.face];return{q,mx:F.m[0],my:F.m[1],j:F.j,lid:F.lid,by:F.by,bt:F.bt,at:V(p.at),hs:p.hand,air:p.air,raw:p.raw||0,liL:p.liL||0,fkL:p.fkL||0,fkR:p.fkR||0,liR:p.liR||0,rp:p.rp?V(p.rp):new THREE.Vector3(),ft:p.ft||null,fw:p.ft?1:0}}
 mix(a,b,k,chain){const q={},t=k;k=chain?t*t:k;for(const n in b.q)q[n]=a.q[n].clone().slerp(b.q[n],chain?Math.pow(t,/^fore/.test(n)?3:/^(arm|hand|shin)/.test(n)?2.2:/^chest/.test(n)?1.4:/^spine/.test(n)?1.1:/^hips/.test(n)?.8:1.4):k);const o={q,at:a.at.clone().lerp(b.at,k),rp:a.rp.clone().lerp(b.rp,k)};for(const n of['mx','my','j','lid','by','bt','hs','air','raw','liL','liR','fkL','fkR'])o[n]=a[n]+(b[n]-a[n])*k;const A=a.ft||b.ft,B=b.ft||a.ft;o.ft=A&&A.map((v,i)=>v+(B[i]-v)*k);o.fw=(a.fw||0)+((b.fw||0)-(a.fw||0))*k;return o}
 // follow the target pose with a little lag: the body leads, arms and head trail behind, strikes stay sharp
 ease(c){const s=this.shown,dt=this.dt;this.dt=0;if(!s||!dt||this.rig||this.clip||this.step&&this.step.hit)return this.shown=this.mix(c,c,0);const st=this.step,v=st?(st.hit?70:32):/^(hurt|lowhurt|fold|lift|fly|slam|situp)/.test(this.base)?40:this.base==='down'?16:this.base==='rise'?13:this.soft>0?9:20,k=x=>1-Math.exp(-dt*x);
  for(const n in c.q)s.q[n].slerp(c.q[n],k(v*(st?1:/^(arm|fore|hand)/.test(n)?.72:/^(head|neck)/.test(n)?.6:1)));const u=k(v);s.at.lerp(c.at,u);s.rp.lerp(c.rp,u);for(const n of['mx','my','j','lid','by','bt','hs','air','raw','liL','liR','fkL','fkR'])s[n]+=(c[n]-s[n])*u;if(c.ft)s.ft=s.ft&&s.fw>.02?s.ft.map((v,i)=>v+(c.ft[i]-v)*u):c.ft.slice();s.fw=(s.fw||0)+((c.fw||0)-(s.fw||0))*u;return s}
 apply(c,sh=0){this.dtA=this.freeze>0?0:this.dt||0;c=this.ease(c);const left=(1-this.k)*this.dur,big=this.step&&this.step.hit&&left>.002&&left<.036?LIMB[this.who][this.move]:'';const b=this.b,r=this.rest,t=this.t;for(const n in c.q)if(b[n])b[n].quaternion.copy(c.q[n]);
  const br=Math.sin(t*3.1)*.5+.5;if(this.step===null&&this.rig){b.chest.quaternion.multiply(E([-.035*br,0,0]))}
  if(sh)b.head.quaternion.multiply(E([Math.sin(t*70)*.03,Math.sin(t*57)*.03,0]));
  const blink=this.step===null&&(t%3.4)<.12?0:1;
  b.mouth.scale.set(c.mx,c.my*(sh?1+.12*Math.sin(t*60):1),.8+.2*Math.min(1,c.my));b.mouth.position.y=r.mouth.y-c.j*.30;b.mouth.position.z=r.mouth.z+.0045+c.j*.066+(c.mx<.6?.016:0);b.jaw.position.y=r.jaw.y-c.j*.55;b.jaw.position.z=r.jaw.z+c.j*.08;
  for(const[n,s]of[['L',1],['R',-1]]){b['lid'+n].rotation.set(blink?-c.lid*1.1+.42:.95,0,s*c.bt*.45);b['brow'+n].position.y=r['brow'+n].y+c.by*.385-Math.max(0,c.bt)*.0066;b['brow'+n].position.z=r['brow'+n].z+Math.max(0,c.bt)*.0055;b['brow'+n].rotation.set(0,-s*c.bt*.10,s*c.bt*.30);b['hand'+n].scale.setScalar(.84*(n==='L'?c.hs:1)*(big==='hand'+n?1.4:1));b['foot'+n].scale.setScalar(big==='foot'+n?1.4:1)}
  b.root.position.set(c.at.x,0,c.at.z);this.group.updateMatrixWorld(true);
  this.dtL=this.dtA||0;this.plant(c);if(!this.rig&&window.MemeCollide&&!window.__nocol)MemeCollide.self(this);this.helpers()}
 // spread arm twist over the twist bones and bend the half-way elbow and knee bones
 helpers(){const b=this.b,I=Q(),split=q=>{const l=Math.hypot(q.x,q.w);const T=l>1e-5?new THREE.Quaternion(q.x/l,0,0,q.w/l):Q();if(T.w<0)T.set(-T.x,0,0,-T.w);return[q.clone().multiply(T.clone().invert()),T]},
   half=(o,q,pre)=>{const a=2*Math.acos(Math.min(1,Math.abs(q.w))),v=1+.10*Math.min(1,a/2.4);o.quaternion.copy(I).slerp(q,.5);if(pre)o.quaternion.premultiply(pre);return v};
  for(const n of['L','R']){const[sa,ta]=split(b['arm'+n].quaternion),[sf,tf]=split(b['fore'+n].quaternion),h=tf.clone().multiply(b['hand'+n].quaternion),[,th]=split(h);
   b['arm'+n].quaternion.copy(sa);b['armt'+n].quaternion.copy(ta);const v=half(b['elb'+n],sf,ta);b['elb'+n].scale.set(1,v,v);b['fore'+n].quaternion.copy(ta).multiply(sf);b['hand'+n].quaternion.copy(h);b['foret'+n].quaternion.copy(th);
   const w=half(b['kne'+n],b['shin'+n].quaternion);b['kne'+n].scale.set(w,1,w)}
  this.group.updateMatrixWorld(true)}
 // keep both shoes flat on the floor by bending the knees; blends out for the flying kick
 // idle: weight rocks between the feet, hips lead, shoulders and fists arrive late. Mason sways slow and heavy, Bulalord bounces.
 idle(L){const M=this.who==='mason',t=this.t*Math.PI*2,k=this.idleK,loose=this.base==='easy'?1.25:1,B=k*loose,f=M?.62:.92;
  // one loose cycle: weight drops into one leg, then the other. Hips go first; belly, chest, shoulders, fists and head each follow a little later.
  const a=t*f+.55*Math.sin(t*.13),s=(d,m=1)=>Math.sin(a*m-d),drop=Math.pow(.5-.5*Math.cos(a*2-.3),M?1.3:.8),br=Math.sin(t*(M?.27:.36)),wander=Math.sin(t*.11+1)+.6*Math.sin(t*.173);
  L.dip+=B*((M?.065:.080)*drop);L.sx+=B*(M?.055:.040)*s(0);L.sz+=B*((M?.075:.10)*s(.3)+.02*wander);
  const add=(n,x,y,z)=>{const v=L.r[n];v[0]+=x*B;v[1]+=y*B;v[2]+=z*B};
  if(M){add('hips',.05*drop,.09*s(.1),-.07*s(0));add('spine',.05*s(.5,2),.05*s(.5),.055*s(.35));add('chest',.03*s(.9,2)-.04*br,.10*s(.8),.055*s(.7));add('head',.04*s(1.5,2)+.02*br,-.13*s(.9)+.03*wander,-.03*s(1));
   add('armL',.10*s(1.3,2)-.03*br,.07*s(1.3),.09*s(1.2)+.035*br);add('armR',.08*s(1.7,2)-.03*br,.06*s(1.6),-.08*s(1.5)-.035*br)}
  else{add('hips',.06*drop,.11*s(.1),.08*s(0));add('spine',.06*s(.5,2),.06*s(.5),-.07*s(.35));add('chest',.045*s(.9,2)-.04*br,.12*s(.8),-.06*s(.7)+.02*wander);add('head',.05*s(1.4,2),-.15*s(.9),.07*s(1.1)+.02*wander);
   add('armL',.13*s(1.3,2)-.03*br,.08*s(1.3),.10*s(1.2)+.04*br);add('armR',.14*s(1.7,2)-.03*br,.08*s(1.6),-.12*s(1.5)-.04*br)}}
  // the head joins every attack: it tucks and leads the wind-up, tips off to one side as the strike goes out, then rolls back late.
 // While waiting it slips left and right now and then. Values are nod, turn, tilt for a right-handed swing; Bulalord's side is mirrored.
 heads(L,dt){
  // eyes stay on the other fighter: when a lunge would turn the face to the floor, the neck lifts it back up
  {const at=this.step&&this.step.hit!==undefined||this.step&&LIMB[this.who][this.move]||this.step&&this.move==='launch';let e=0;if(at&&this.move!=='ultimate'){const y=(Stagev||(Stagev=new THREE.Vector3())).set(0,0,1).applyQuaternion(this.b.head.getWorldQuaternion(Stageq||(Stageq=new THREE.Quaternion()))).y;e=y<-.24?-(y+.24)*9:-(this.gz||0)*1.5}else e=-(this.gz||0)*9;this.gz=Math.max(0,Math.min(.62,(this.gz||0)+e*Math.min(.04,dt)*1.6));if(this.gz>.004){L.r.head[0]-=this.gz*.62;L.r.neck[0]-=this.gz*.38}}
const M=this.who==='mason',m=HEADS[this.move]?this.move:'',st=this.step,h=this.hx||(this.hx=[0,0,0]),mir=M?1:-1;let T=[0,0,0],v=11,body=0;
  if(st&&!this.clip&&HEADS[m]){const H=HEADS[m][this.who]||HEADS[m],i=Math.min(H.length-1,this.moves[m].seq.indexOf(st)<0?(st.hit?1:0):this.moves[m].seq.indexOf(st));T=H[i];v=st.hit?48:24;body=.35}
  else if(st&&m==='taunt'){const u=this.t*Math.PI*2;T=[.10*Math.sin(u*1.7),.05*Math.sin(u*.85),.12*Math.sin(u*.85)];v=16}
  else if(!st&&/^(block|lowblock)$/.test(this.base)){T=[.20,0,.10];v=26}
  else if(!st&&(this.base==='guard'||this.base==='walk'||!this.base)){const p=this.t*(M?.62:.95)+(M?.3:0),n=Math.floor(p),u=p-n,w=Math.abs(Math.sin(n*12.9898+(M?1:7))*43758.5453)%1;if(w<.62&&u<(M?.42:.36)){const s=w<.31?1:-1;T=[.13,.05*s,(M?.20:.27)*s];v=15;body=.55}}
  const k=1-Math.exp(-dt*v);for(let i=0;i<3;i++)h[i]+=(T[i]*(i?mir:1)-h[i])*k;this.hb=(this.hb||0)+(body-(this.hb||0))*k;
  for(let i=0;i<3;i++){L.r.neck[i]+=h[i]*.45;L.r.head[i]+=h[i]*.65;L.r.chest[i]+=h[i]*this.hb*.5;L.r.spine[i]+=h[i]*this.hb*.4}}
 // a hit shakes the body like a chain: struck part first, the rest a few hundredths later, then it swings past and settles
 whip(kind,p=1,side=1){const q=this.kicks||(this.kicks=[]);const k=(n,d,x,y=0,z=0)=>q.push({n,d,v:[x*p,y*p*side,z*p*side]});
  if(kind==='high'){k('head',0,-5.5,-3,4.5);k('neck',.0,-3,-1.6,2);k('chest',.025,-3.8,-1.6,2);k('spine',.05,-3.4,-.8);k('hips',.075,-1.5,-2);k('armL',.05,2.5,2,2.4);k('armR',.06,2.5,-2,-2.4)}
  else if(kind==='mid'){k('spine',0,7,1);k('chest',.02,7,2);k('hips',.03,4,0);k('neck',.06,5);k('head',.07,9,2,2);k('armL',.05,-3,-2,-2);k('armR',.06,-3,2,2)}
  else if(kind==='slam'){k('chest',0,-4);k('spine',.01,3);k('neck',.02,-1.5,.8);k('head',.04,-3,2);k('armL',.03,-2.5,-1.5,1.5);k('armR',.04,-2.5,1.5,-1.5)}
  else if(kind==='push'){k('hips',0,-1,3);k('spine',.02,2,3);k('chest',.04,3,4);k('head',.07,3,-2);k('armL',.03,0,2,-2);k('armR',.03,0,-2,2)}
  else if(kind==='stop'){k('hips',0,-3);k('spine',.03,-3);k('chest',.05,-3);k('head',.08,5);k('armL',.04,0,-3,-4);k('armR',.04,0,3,4)}
  else{k('chest',0,-3,0);k('spine',.02,-3);k('head',.03,-4);k('hips',.04,-1);k('armL',.0,0,2,3);k('armR',.0,0,-2,-3)}}
 springs(L,dt){const W={hips:[15,.40],spine:[13.5,.34],chest:[12.5,.31],neck:[12.5,.32],head:[11.5,.29],armL:[9.5,.25],armR:[9.5,.25]},s=this.sp||(this.sp={});if(dt>0&&this.kicks){for(const q of this.kicks)if((q.d-=dt)<=0){const o=s[q.n]||(s[q.n]={x:[0,0,0],v:[0,0,0]});for(let i=0;i<3;i++)o.v[i]+=q.v[i]}this.kicks=this.kicks.filter(q=>q.d>0)}
  for(const n in s){const[w,z]=W[n],o=s[n],m=/arm/.test(n)?.8:.62;for(let i=0;i<3;i++){let h=dt;while(h>1e-5){const e=Math.min(h,1/120);o.v[i]+=(-w*w*o.x[i]-2*z*w*o.v[i])*e;o.x[i]=Math.max(-m,Math.min(m,o.x[i]+o.v[i]*e));h-=e}L.r[n][i]+=o.x[i]}}}
 // where each foot is in a step: on the ground it moves back exactly as fast as the body moves forward, so it never slides
 stepAt(u,run){const D=run?.42:.62,cyc=run?RUNLEN:WALKLEN,S=cyc*D;u=((u%1)+1)%1;if(u<D){const o=S/2-S*u/D;return[o,0,Math.max(0,-o-S*.16)*(run?.8:.55)]}const v=(u-D)/(1-D),e=v*v*(3-2*v);return[-S/2+S*e,(run?.28:.13)*Math.sin(Math.PI*Math.pow(v,.8)),(run?.62:.30)*Math.max(0,1-v*1.5)-(v>.7?(v-.7)*.35:0)]}
 // keep both shoes on the floor by bending the knees; blends out for the flying kick
 plant(c){const b=this.b,g=this.group,W=new THREE.Vector3(),gi=g.matrixWorld.clone().invert(),gq=Q(),L=this.rest.shinL.length(),A=this.footY,F2=L*2,air=Math.min(1,c.air*1.4),J={},dt=this.dtL,snap=this.rig||this.clip;g.getWorldQuaternion(gq);gq.invert();let y=9;
  const LY=new THREE.Euler(),going=!this.step&&(this.base==='walk'||this.base==='run'),run=this.base==='run',gy=g.rotation.y,sg=Math.sign(gy)||1,fx=Math.cos(gy)*sg,fz=Math.sin(gy)*sg;
  if(going)this.gr=run?1:0;const kd=(v,to,r)=>v+(to-v)*(1-Math.exp(-dt*r));this.gw=snap?0:kd(this.gw||0,going?1:0,going?16:13);this.idleK=snap?0:kd(this.idleK||0,!this.step&&(this.base==='guard'||this.base==='easy'||!this.base)?1:0,7);this.toe=0;
  const gs={L:this.stepAt(this.gp||0,this.gr),R:this.stepAt((this.gp||0)+.5,this.gr)};
  for(const n of['L','R']){const h=b['leg'+n].getWorldPosition(new THREE.Vector3()).applyMatrix4(gi),a=b['foot'+n].getWorldPosition(new THREE.Vector3()).applyMatrix4(gi);let lift=Math.max(0,h.z-a.z-.28)*.35;const tg=new THREE.Vector3(a.x,A+lift+c['li'+n],a.z);let base=0;const fw=c.ft?c.fw*(1-this.gw)*(1-air):0,fi=n==='L'?0:2;if(fw){tg.x+=(c.ft[fi]-tg.x)*fw;tg.z+=(c.ft[fi+1]-tg.z)*fw;lift*=1-fw;tg.y=A+lift+c['li'+n]}
   if(this.gw>.001){const q=gs[n],w=this.gw,s1=n==='L'?1:-1,wx=q[0]*fx+s1*.09*fz,wz=q[0]*fz-s1*.09*fx*0;tg.x+=(wx-tg.x)*w;tg.z+=(wz-tg.z)*w;base=q[1]*w;lift+=(Math.max(0,q[2])-lift)*w;tg.y=A+lift+base+c['li'+n]*(1-w)}
   // small recovery steps while a hit pushes the body back
   if(snap&&this.stag<.34){const u=(this.stag-(n===(this.who==='mason'?'R':'L')?0:.15))/.17;if(u>0&&u<1)tg.y+=.11*Math.sin(Math.PI*u)}
   // a shoe on the road stays exactly where it was put down; when the body has moved too far from it, it lifts and takes a real step
   const K=this.lock||(this.lock={}),free=snap||air>.15||c.raw>.15||this.gw>.5||c['li'+n]>.04||c['fk'+n]>.05||/^(block|lowblock)$/.test(this.base)&&!this.step;
   if(free)K[n]=null;else{const w=tg.clone().applyMatrix4(g.matrixWorld);let q=K[n];if(!q)q=K[n]={x:w.x,z:w.z,u:1};const ot=K[n==='L'?'R':'L'],far0=Math.hypot(w.x-q.x,w.z-q.z);if(far0>1.3){q.x=w.x;q.z=w.z;q.u=1}const far=far0>1.3?0:far0,hitS=this.step&&this.step.hit,hurt=this.stag<.5&&!this.step;
    if(q.u>=1&&far>(hitS?.16:hurt?.24:this.step?.20:.10)&&(!ot||ot.u>=1||far>.9)){q.u=0;q.fx=q.x;q.fz=q.z;const ds=/^dash/.test(this.base)&&!this.step;q.T=hitS?.055:hurt?.075:ds?.10:this.step?.08:.15;q.h=Math.min(.11,.035+far*.16)}
    const ls=hurt?.24:.42;if(q.u>=1&&far>ls){const e=(far-ls)/far;q.x+=(w.x-q.x)*e;q.z+=(w.z-q.z)*e}   // thrown hard: the shoe scrapes along at the end of the leg
    if(q.u<1){q.u=Math.min(1,q.u+dt/q.T);const e=q.u*q.u*(3-2*q.u);q.x=q.fx+(w.x-q.fx)*e;q.z=q.fz+(w.z-q.fz)*e;base+=q.h*Math.sin(Math.PI*q.u);tg.y+=q.h*Math.sin(Math.PI*q.u);if(q.u>=1)this.thud(hitS?.5:.3)}
    const f2=Math.hypot(w.x-q.x,w.z-q.z),l2=hurt?.24:.55;if(q.u<1&&f2>l2){const e=(f2-l2)/f2,dx=(w.x-q.x)*e,dz=(w.z-q.z)*e;q.x+=dx;q.z+=dz;q.fx+=dx;q.fz+=dz}
    const v=new THREE.Vector3(q.x,w.y,q.z).applyMatrix4(gi);tg.x=v.x;tg.z=v.z}
   const flat=Math.hypot(tg.x-h.x,tg.z-h.z),drop=Math.min(h.y-a.y,F2*.983)*(1-fw)+(fw?F2*c.ft[4]*fw:0);const reach=Math.min(F2*.983,Math.hypot(flat*(1-this.gw),drop)*(1-(this.gr?this.gw:0))+(this.gr?this.gw:0)*F2*.965);y=Math.min(y,tg.y-base+Math.sqrt(Math.max(.05,reach*reach-flat*flat))-h.y+c['fk'+n]*9);J[n]={h,tg,lift,base}}
  if(this.gw>.001&&this.gr)y+=this.gw*.035*Math.abs(Math.sin((this.gp||0)*Math.PI*2+.5));
  const lay=this.lay||(this.lay={r:{}});lay.dip=lay.sx=lay.sz=0;for(const n of['hips','spine','chest','neck','head','armL','armR'])lay.r[n]=[0,0,0];if(!snap){if(this.idleK>.01)this.idle(lay);this.heads(lay,dt);this.springs(lay,dt);const g0=this.sag||(this.sag={y:0,v:0}),w0=this.who==='mason'?15:19;for(let h=dt;h>1e-5;h-=1/120){const e=Math.min(h,1/120);g0.v+=(-w0*w0*g0.y-1.1*w0*g0.v)*e;g0.y=Math.max(-.03,Math.min(.34,g0.y+g0.v*e))}lay.dip+=g0.y;lay.r.spine[0]+=g0.y*.7;lay.r.head[0]+=g0.y*.5;
   if(this.gw>.01){const p=(this.gp||0)*Math.PI*2,k=this.gw*(this.gr?1.5:1),u=Math.cos(p);lay.r.hips[1]-=.16*k*u;lay.r.hips[2]+=.065*k*Math.sin(p);lay.r.spine[1]+=.11*k*Math.cos(p-.2);lay.r.spine[2]-=.05*k*Math.sin(p-.2);lay.r.chest[1]+=.17*k*Math.cos(p-.45);lay.r.chest[2]-=.045*k*Math.sin(p-.4);lay.r.head[1]-=.14*k*Math.cos(p-.5);lay.r.head[2]+=.035*k*Math.sin(p-.6);lay.r.chest[0]+=.035*k*Math.sin(p*2-.4);lay.r.head[0]+=.03*k*Math.sin(p*2-1);for(const[n,g]of[['armL',1],['armR',-1]]){lay.r[n][0]+=.07*k*Math.sin(p*2-.9);lay.r[n][2]+=.05*k*g*Math.sin(p-.7)}}
   for(const n in lay.r){const v=lay.r[n];if(v[0]||v[1]||v[2])b[n].quaternion.multiply(E(v))}
   if(this.toe)for(const n of['L','R']){J[n].lift+=this.toe;J[n].tg.y+=this.toe}}
  b.root.position.y=((y-lay.dip)*(1-air)+air*(c.air*.35+.15))*(1-c.raw)+c.rp.y*c.raw;b.root.position.x+=c.rp.x*c.raw+lay.sx;b.root.position.z+=c.rp.z*c.raw+lay.sz;g.updateMatrixWorld(true);const hy=LY.setFromQuaternion(gq.clone().multiply(b.hips.getWorldQuaternion(Q())),'YXZ').y;for(const n of['L','R'])if(!c.raw)b['leg'+n].getWorldPosition(J[n].h).applyMatrix4(gi);
  // gravity: if a planted shoe is out of the leg's reach, the hips sink until it touches the road
  if(air<.1&&c.raw<.05){let sink=0;for(const n of['L','R']){const o=J[n];if(o.base>.012||c['li'+n]>.04||c['fk'+n]>.05)continue;const fl=Math.min(F2*.9,Math.hypot(o.tg.x-o.h.x,o.tg.z-o.h.z));sink=Math.max(sink,o.h.y-o.tg.y-Math.sqrt((F2*.985)**2-fl*fl))}
   if(sink>0){b.root.position.y-=Math.min(.13,sink);for(const n of['L','R'])J[n].h.y-=Math.min(.13,sink)}g.updateMatrixWorld(true)}
  if(c.raw>.02){const lying=/^(slam|down|situp|roll)/.test(this.base)&&!this.step,fall=/^(fly|drop)$/.test(this.base);
   if(c.raw>.5){const lo=this.low(/^roll/.test(this.base)?'all':'body')-g.position.y,by=lying?lo*c.raw:g.position.y+lo<0?g.position.y+lo:0;if(by){b.root.position.y-=by;g.updateMatrixWorld(true)}
    }
   // flat on the road: the back settles down to it, then hands, heels and head rest on top of it
   if(/^(slam|down)$/.test(this.base)&&!this.step){const d=this.low('back')-this.low('seat');if(Math.abs(d)>.01){b.spine.quaternion.multiply(E([Math.max(-.30,Math.min(.30,-d/.42))*c.raw,0,0]));g.updateMatrixWorld(true)}const y=this.low('body')-g.position.y;if(y){b.root.position.y-=y*c.raw;g.updateMatrixWorld(true)}}
   if(lying||this.base==='kneel'||g.position.y<.3)for(const[n,k]of[['neck','head'],['armL','handL'],['armR','handR'],['legL','footL'],['legR','footR']])this.rest0(n,k,n==='neck'?1:.7);
   this.gap=lying?0:fall?Math.max(0,this.low('body')-g.position.y):0}else this.gap=0;if(air>.98||c.raw>.98)return;
  for(const[n,s]of[['L',1],['R',-1]]){const o=J[n],h=o.h.clone();if(c.raw)h.y+=b.root.position.y;let ex=0;for(let pass=0;pass<4;pass++){const d=o.tg.clone().add(new THREE.Vector3(0,Math.sin(ex)*.30,0)).sub(h),l=Math.min(d.length(),F2*.995);d.normalize();
   const yaw=(hy+LY.setFromQuaternion(c.q['leg'+n],'XYZ').y)*(1-this.gw)+this.gw*(Math.atan2(fx,fz)+s*.06),fwd=new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw)),side=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw)),pole=fwd.clone().addScaledVector(d,-fwd.dot(d)).normalize(),ca=l/2/L,sa=Math.sqrt(Math.max(0,1-ca*ca));
   const up=d.clone().multiplyScalar(ca).addScaledVector(pole,sa),lo=d.clone().multiplyScalar(ca).addScaledVector(pole,-sa),
   mk=dir=>{const Y=dir.clone().negate(),X=side.clone().addScaledVector(Y,-side.dot(Y)).normalize(),Z=new THREE.Vector3().crossVectors(X,Y);return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X,Y,Z))};
   const qh=gq.clone().multiply(b.hips.getWorldQuaternion(Q())),qu=mk(up),ql=mk(lo),lean=Math.asin(Math.max(-1,Math.min(1,-lo.dot(fwd))));if(pass<3){ex=Math.max(ex*.5,Math.min(1,lean-.50-o.lift*2.2));ex=Math.max(0,ex);continue}   // deep crouch: the heel comes up, like a real ankle
   const qf=E([o.lift*2.2+ex,yaw,0]);const k=(1-air)*(1-c.raw)*(1-c['fk'+n]);
   b['leg'+n].quaternion.slerp(qh.invert().multiply(qu),k);b['shin'+n].quaternion.slerp(qu.clone().invert().multiply(ql),k);b['foot'+n].quaternion.slerp(ql.clone().invert().multiply(qf),k)}}
  g.updateMatrixWorld(true);
  // last word: the lowest shoe sole rests exactly on the road, except in jumps, flying kicks and the short flight of a run
  if(c.raw>.02&&this.base==='kneel')for(const n of['L','R'])this.rest0('leg'+n,'foot'+n);
  if(!snap&&air<.1&&c.raw<.05&&!(this.gw>.3&&this.gr)){let lo=9;for(const n of['L','R'])for(const z of[-.13,.05,.20,.30])lo=Math.min(lo,b['foot'+n].localToWorld(new THREE.Vector3(0,-A,z)).y);lo-=g.position.y+.010;if(Math.abs(lo)>.003){b.root.position.y-=Math.max(-.1,Math.min(.25,lo));g.updateMatrixWorld(true)}}}
 // change stance; cut stops whatever move is playing
 // the real skin surface: a few hundred points, skinned by hand, to know when and where the body touches the road
 skin(){if(this.pts)return this.pts;const P=this.pts={};this.group.traverse(m=>{if(!m.isSkinnedMesh||/glass|sweat/.test(m.name))return;const g=m.geometry.attributes,p=g.position,a=g.skinIndex,w=g.skinWeight,B=m.skeleton.bones,I=m.skeleton.boneInverses,L=[];
   for(let i=0;i<p.count;i++){const id=[a.getX(i),a.getY(i),a.getZ(i),a.getW(i)],ww=[w.getX(i),w.getY(i),w.getZ(i),w.getW(i)],sum=ww[0]+ww[1]+ww[2]+ww[3]||1,k=ww.indexOf(Math.max(...ww)),n=B[id[k]].name;L.push([n,p.getX(i),p.getY(i),p.getZ(i),id,ww.map(x=>x/sum)])}
   for(const[key,re,want]of[['body',/^(hips|spine|chest)/,260],['all',/./,420],['seat',/^hips/,110],['back',/^chest/,130],['head',/^(head|jaw|hair)/,90],['footL',/^foot\w*L/,60],['footR',/^foot\w*R/,60],['handL',/^(hand|fore|wrist|twist|[tfimrp]\w*\d)\w*L\d*$/,90],['handR',/^(hand|fore|wrist|twist|[tfimrp]\w*\d)\w*R\d*$/,90]]){const q=L.filter(e=>re.test(e[0])),st=Math.max(1,Math.floor(q.length/want));for(let i=0;i<q.length;i+=st){const e=q[i],v=new THREE.Vector3(e[1],e[2],e[3]).applyMatrix4(m.bindMatrix);(P[key]||(P[key]=[])).push(e[4].map((b,j)=>[B[b],v.clone().applyMatrix4(I[b]),e[5][j]]).filter(x=>x[2]>.02))}}});return P}
 low(key,at){let lo=99,m=null;for(const v of this.skin()[key]||[]){let y=0;for(const[b,p,w]of v){const e=b.matrixWorld.elements;y+=w*(e[1]*p.x+e[5]*p.y+e[9]*p.z+e[13])}if(y<lo){lo=y;m=v}}
  if(at&&m){at.set(0,0,0);for(const[b,p,w]of m)at.addScaledVector(p.clone().applyMatrix4(b.matrixWorld),w)}return lo}
 // swing a limb up from its joint until its lowest skin rests on the road instead of inside it
 rest0(bone,key,max=.7,floor=.004){const b=this.b[bone],T=new THREE.Vector3(),P=new THREE.Vector3(),q=Q(),pq=Q();for(let i=0,used=0;i<4&&used<max;i++){const y=this.low(key,T);if(y>=floor||y>90)return;b.getWorldPosition(P);T.sub(P);const h=Math.hypot(T.x,T.z)||.01,a=Math.min(max-used,(floor-y)/Math.max(.12,h));used+=a;q.setFromAxisAngle(new THREE.Vector3(-T.z/h,0,T.x/h),a);b.parent.getWorldQuaternion(pq);b.quaternion.premultiply(pq.clone().invert().multiply(q).multiply(pq));this.group.updateMatrixWorld(true)}}
 setBase(key,dur=.12,cut){if(cut){this.queue=[];this.step=null;this.clip=null;this.freeze=0}if(this.base===key&&!cut)return;this.base=key;if(this.step||this.clip)return;this.from=this.cur;this.to=this.solve(STANCE[this.who][key]);this.k=0;this.dur=dur;this.hold=0}
 strong(){return this.boost>0&&BOOST.moves.includes(KIND[this.move]||this.move)&&!!(this.step||this.clip)}
 // how hard the current move hits: 1 normally, 1.3 while powered up
 get power(){return this.strong()?BOOST.power:1}
 play(name){const m=this.moves[name];if(!m)return;const cl=this.clips&&this.clips[name];if(cl){this.queue=[];this.move=name;this.freeze=0;this.clip={c:cl,t:0,hit:false};this.step={clip:1};this.from=this.cur;this.k=0;return}this.clip=null;this.queue=(this.airb&&m.air||m.seq).slice();if(this.quick){const q=this.queue[0];this.queue[0]=Object.assign({},q,{s:Math.max(.075,q.s*.72),h:0})}this.quick=false;this.move=name;this.freeze=0;this.next()}
 // Mixamo clips: freeze on the strike like the hand-made moves
 runClip(dt){const o=this.clip,c=o.c;o.t+=dt;if(!o.hit&&o.t>=c.hit){o.hit=true;o.t=c.hit;this.landed=true;this.freeze=FREEZE[2]*(this.strong()?BOOST.freeze:1);this.fx('freeze',this,{z:2,hit:1})}
  const to=c.at(o.t,Math.abs(o.t-c.hit)<.25?'shout':'angry');this.k=Math.min(1,this.k+dt/.15);this.cur=this.k<1?this.mix(this.from,to,this.k):to;if(o.t>=c.len){this.clip=null;this.queue=[];this.next()}this.apply(this.cur)}
 next(){this.from=this.cur;const s=this.queue.shift();this.k=0;if(s){this.step=s;this.to=this.solve(s.p);this.dur=s.s;this.hold=s.h||0;this.landed=false}else{if(this.step)this.fx('end',this);this.step=null;this.to=this.solve(this.rig?RIGPOSE:STANCE[this.who][this.base||'guard']);this.dur=this.base?.16:.28;this.hold=0}}
 pose(name,i){const m=this.moves[name];this.step=m?m.seq[i]:null;this.cur=this.solve(m?m.seq[i].p:this.moves.guard);this.to=this.cur;this.k=1;this.t=.5;this.apply(this.cur)}
 // steps: eight poses in a loop, driven by the distance walked so the feet don't slide
 // walking and running: d = distance covered since the last frame (negative walks backwards)
 // v = how hard the body drops onto its feet
 thud(v){if(!this.sag)this.sag={y:0,v:0};this.sag.v+=v*(this.who==='mason'?1.15:1);if(v>1.5)this.whip('stop',Math.min(.8,v*.2),1)}
 travel(kind,d){if(this.step||this.clip)return;const run=kind==='run',W=this.cyc||(this.cyc={walk:WALK[this.who].walk.map(p=>this.solve(p)),run:WALK[this.who].run.map(p=>this.solve(p)),stroll:WALK[this.who].walk.map((p,i)=>{const s=i?-1:1,arm=(x,k)=>({u:[.20*x,-1,.30*k],f:[.06*x,-1,.42+.25*k],p:[-x,0,-.1],k:FIST});return this.solve({...p,face:'rage',hips:[.07,(p.hips||[0,0])[1]*.35,0],spine:[.05,0,0],chest:[.08,-.12*s,0],head:[-.16,.05,0],aL:arm(1,-s),aR:arm(-1,s)})})});if(!(this.base==='walk'||this.base==='run'))this.gp=.08;this.base=run?'run':'walk';const g1=this.gp||0;this.gp=(g1+d/(run?RUNLEN:WALKLEN))%1;if(Math.floor(g1*2+4)!==Math.floor(this.gp*2+4)){this.thud(run?1.15:.62);this.fx('step',this,{run})}this.cur=this.to=this.mix(W[kind][0],W[kind][1],.5-.5*Math.cos(this.gp*Math.PI*2));this.k=1}
 // struck: the hit pose is already there when the freeze starts, then the body whips through and recovers slowly
 struck(key,kind,p){if(key==='fly'){p*=.6;if(!/^(fly|lift|drop|slam)$/.test(this.base))key='lift'}const low=this.base==='crouch'||this.base==='lowblock';this.flip=!this.flip;if(key==='hurt'&&low)key='lowhurt';else if(key==='hurt'&&this.flip)key='hurt2';this.setBase(key,.05,true);this.base=key;this.cur=this.to;this.k=1;if(this.shown)this.shown=this.mix(this.shown,this.to,kind==='block'?.8:.72);this.stag=0;this.soft=0;this.whip(kind,p,(this.flip?1:-1)*(this.who==='mason'?1:-1))}
 update(dt){this.t+=dt;this.dt=dt;if(!(this.freeze>0)){this.stag=(this.stag===undefined?9:this.stag)+dt;this.soft=Math.max(0,(this.soft||0)-dt)}if(this.boost>0&&!(this.freeze>0)&&!(this.step&&this.move==='ultimate'))this.boost=Math.max(0,this.boost-dt);if(this.freeze>0){this.freeze-=dt;this.apply(this.cur,this.step&&this.step.shake);return}if(this.clip){this.runClip(dt);return}
  if(!this.step&&!this.rig&&this.k>=1&&(!this.base||this.base==='guard')&&this.clips&&this.clips.guard){this.cur=this.clips.guard.at(this.t%this.clips.guard.len,'angry');this.apply(this.cur);return}
  if(this.k<1){this.k=Math.min(1,this.k+dt/this.dur);const e=this.step&&this.step.hit?this.k*this.k:1-Math.pow(1-this.k,3);this.cur=this.mix(this.from,this.to,this.step&&this.step.hit?this.k:e,this.step&&this.step.hit&&!this.step.quiet)}
  else if(this.step){if(!this.landed){this.landed=true;if(this.step.z){this.freeze=FREEZE[this.step.z]*(this.strong()?BOOST.freeze:1);if(this.step.z<3&&this.cur.air<.1)this.thud(this.who==='mason'?1.7:1.2);if(this.step.z<3)this.whip('push',.45,this.who==='mason'?1:-1);if(this.move==='ultimate'&&!this.step.quiet)this.boost=BOOST.time;this.fx('freeze',this,this.step)}}else if((this.hold-=dt)<=0)this.next()}
  this.apply(this.cur,this.step&&this.step.shake)}
}
// ---------- Mixamo: turns an FBX downloaded from mixamo.com into a clip for these skeletons
const MIX={hips:'Hips',spine:'Spine',chest:'Spine2',neck:'Neck',head:'Head'};
for(const[n,S]of[['L','Left'],['R','Right']]){Object.assign(MIX,{['clav'+n]:S+'Shoulder',['arm'+n]:S+'Arm',['fore'+n]:S+'ForeArm',['hand'+n]:S+'Hand',['leg'+n]:S+'UpLeg',['shin'+n]:S+'Leg',['foot'+n]:S+'Foot',['th'+n+'a']:S+'HandThumb1',['th'+n+'b']:S+'HandThumb2'});
 ['Index','Middle','Ring','Pinky'].forEach((f,i)=>['a','b','c'].forEach((c,j)=>MIX[`f${i}${n}${c}`]=S+'Hand'+f+(j+1)))}
function mixamo(buf,fighter){const o=new THREE.FBXLoader().parse(buf,''),an=o.animations.slice().sort((a,b)=>b.duration-a.duration)[0];if(!an||!an.tracks.length)throw Error('no animation');
 const src={};let sk=null;o.traverse(x=>{const m=/^mixamorig\d*:?(.+)$/.exec(x.name);if(m&&!src[m[1]])src[m[1]]=x;if(x.isSkinnedMesh&&!sk)sk=x.skeleton});if(!src.Hips||!src.LeftArm)throw Error('not a Mixamo skeleton');
 const wq=x=>x.getWorldQuaternion(Q()),wp=x=>x.getWorldPosition(new THREE.Vector3());if(sk)sk.pose();o.updateMatrixWorld(true);
 // measured against the T-pose, so differing bone axes and body sizes do not matter
 const flat=wp(src.LeftHand).sub(wp(src.LeftArm)).normalize();if(flat.x<.9)throw Error('no T-pose');
 const names=Object.keys(MIX).filter(n=>fighter.b[n]&&src[MIX[n]]),bind={},p0=wp(src.Hips),foot=Math.min(wp(src.LeftFoot).y,wp(src.RightFoot).y);for(const n of names)bind[n]=wq(src[MIX[n]]).invert();
 const par={};for(const n of names){let q=fighter.b[n].parent;while(q&&!names.includes(q.name))q=q.parent;par[n]=q?q.name:null}
 let hy=0;for(let q=fighter.b.hips;q&&q!==fighter.group;q=q.parent)hy+=fighter.rest[q.name]?fighter.rest[q.name].y:0;const sc=(hy-fighter.footY)/(p0.y-foot);
 const mx=new THREE.AnimationMixer(o),ac=mx.clipAction(an);ac.setLoop(THREE.LoopOnce);ac.clampWhenFinished=true;ac.play();const fps=30,N=Math.max(2,Math.round(an.duration*fps)+1),q={},pos=[];for(const n of names)q[n]=[];let best=-1,hit=0;
 for(let i=0;i<N;i++){mx.setTime(Math.min(an.duration-1e-4,i/fps));o.updateMatrixWorld(true);const w={};for(const n of names)w[n]=wq(src[MIX[n]]).multiply(bind[n]);for(const n of names)q[n].push(par[n]?w[par[n]].clone().invert().multiply(w[n]):w[n].clone());
  const h=wp(src.Hips);pos.push(h.clone().sub(p0).multiplyScalar(sc));for(const e of['LeftHand','RightHand','LeftFoot','RightFoot']){const v=wp(src[e]).sub(h),r=(v.z+Math.max(0,v.y)*.15*/Foot/.test(e))/(/Foot/.test(e)?p0.y*.95:p0.y*.75);if(r>best){best=r;hit=i/fps}}}
 // stay on the spot: take out the steady drift, keep the lunges
 const d=pos[N-1].clone().sub(pos[0]),s0=pos[0].clone();pos.forEach((p,i)=>{const k=i/(N-1);p.x-=s0.x+d.x*k;p.z-=s0.z+d.z*k});
 return{len:(N-1)/fps,hit,bones:names.length,at(t,face){const x=Math.min(N-1.001,Math.max(0,t*fps)),i=Math.floor(x),k=x-i,F=FACE[face||'angry'],r={};for(const n of names)r[n]=q[n][i].clone().slerp(q[n][i+1],k);
  return{q:r,mx:F.m[0],my:F.m[1],j:F.j,lid:F.lid,by:F.by,bt:F.bt,at:new THREE.Vector3(),hs:1,air:0,raw:1,rp:pos[i].clone().lerp(pos[i+1],k)}}}}
// weight paint: every bone gets a colour, and skin shared by two joints blends between them
const WP={value:0};
// procedural surface detail (pores, cloth grain, hair strands) read from the unposed position, so it sticks to the body
const DETAIL={skin:['fbm(vRP*110.)*.0007+fbm(vRP*24.)*.0011','.10','diffuseColor.rgb*vec3(.75,.20,.10)*pow(1.-nv,2.6)*.32'],
 cloth:['fbm(vRP*170.)*.0016+fbm(vRP*vec3(9.,26.,9.))*.005','.16','diffuseColor.rgb*pow(1.-nv,3.)*.6'],
 hair:['fbm(vec3(vRP.x*150.,vRP.y*40.,vRP.z*22.))*.0036','.30','vec3(0.)'],leather:['fbm(vRP*60.)*.0015','.08','vec3(0.)']};
function detail(m){const d=DETAIL[m.name]||['0.','0.','vec3(0.)'];m.envMapIntensity=m.name==='skin'?.55:m.name==='cloth'?.35:m.name==='hair'?.5:1;
 m.userData.au={value:new THREE.Vector3()};m.onBeforeCompile=s=>{s.uniforms.uWP=WP;s.uniforms.uAu=m.userData.au;s.vertexShader='varying vec3 vRP,vWC;\nvec3 pal(float i){float h=fract(i*.61803+.08);return pow(clamp(abs(fract(h+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.),vec3(1.4));}\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRP=position;vWC=pal(skinIndex.x)*skinWeight.x+pal(skinIndex.y)*skinWeight.y+pal(skinIndex.z)*skinWeight.z+pal(skinIndex.w)*skinWeight.w;');
  s.fragmentShader=`uniform float uWP;uniform vec3 uAu;varying vec3 vRP,vWC;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
${matchMedia('(pointer:coarse)').matches?'float fbm(vec3 p){return mix(.5,vn(p*1.25),.8);}':'float fbm(vec3 p){return vn(p)*.65+vn(p*2.1+7.)*.35;}'}
`+s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 {float hh=${d[0]};vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1)*faceDirection;vec3 g=sign(dt)*(dFdx(hh)*r1+dFdy(hh)*r2);normal=normalize(abs(dt)*normal-g);
 diffuseColor.rgb*=1.+(fbm(vRP*38.)-.5)*2.*${d[1]};float nv=abs(dot(normal,normalize(vViewPosition)));totalEmissiveRadiance+=${d[2]}*(1.-uWP)+uAu*(pow(1.-nv,2.4)*1.5+.035);diffuseColor.rgb=mix(diffuseColor.rgb,vWC*.8+.05,uWP);}`)};
 m.customProgramCacheKey=()=>m.name}
// soft surroundings for reflections
function env(R){const s=new THREE.Scene(),add=(c,i,x,y,z,w,h)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)};
 s.background=new THREE.Color('#59616a');add('#dff0ff',3.2,.01,8,1,12,9);add('#ffffff',5,-6,4,5,3,5);add('#ffe2c0',2.2,7,2,4,4,6);add('#7a5a44',.7,.01,-6,0,16,16);const g=new THREE.PMREMGenerator(R),t=g.fromScene(s,.04).texture;g.dispose();return t}
window.MemeRig={BOOST,KIND,STANCE,Fighter,MOVES,env,mixamo,paint:v=>{WP.value=v?1:0},load:(buf,who)=>new Promise((ok,no)=>new THREE.GLTFLoader().parse(buf,'',g=>{g.scene.traverse(o=>{if(o.isMesh){o.material.vertexColors=true;detail(o.material)}});ok(new Fighter(g,who))},no))};
})();

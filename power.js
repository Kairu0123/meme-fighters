// The ultimate's power-up scene (aura, cracked ground, rising stones, lightning) and the skeleton view.
(function(){
const N=`float h2(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.35);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.55+vn(p*2.1+3.7)*.3+vn(p*4.3+9.1)*.15;}`;
const VS='varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
class Power{
 constructor(scene){const g=this.g=new THREE.Group();g.visible=false;scene.add(g);this.t=0;this.on=0;this.phase='';this.u={T:{value:0},A:{value:0},B:{value:0},C1:{value:new THREE.Color()},C2:{value:new THREE.Color()}};
  const sm=(fs,o)=>new THREE.ShaderMaterial(Object.assign({uniforms:this.u,vertexShader:VS,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fragmentShader:`uniform float T,A,B;uniform vec3 C1,C2;varying vec2 vU;${N}
${fs}`},o));
  // flames that hug the body; a second, thinner sheet burns in front
  const flame=(k)=>`void main(){vec2 p=vec2((vU.x-.5)*2.,vU.y);float n=fbm(vec2(p.x*3.2,p.y*3.4-T*2.6)),m=fbm(vec2(p.x*7.,p.y*6.-T*4.6)+n);float w=mix(.50,.10,smoothstep(.10,1.,p.y))+(n-.5)*.55*(.35+p.y);
   float d=abs(p.x)/max(w*(.75+.45*B),.02),e=smoothstep(1.15,.55,d)*smoothstep(1.,.45,p.y+(.5-m)*.5)*smoothstep(0.,.06,p.y);float rim=smoothstep(.25,.95,d)*e,f=mix(e*.45,rim*1.5,.65)*(.55+m);
   gl_FragColor=vec4(mix(C1,C2,clamp(rim*.9+m*.4-.2,0.,1.))*f*${k},f*A);}`;
  const q=new THREE.PlaneGeometry(4.2,5.2);this.back=new THREE.Mesh(q,sm(flame('2.4')));this.front=new THREE.Mesh(q,sm(flame('.75'),{depthTest:false}));this.back.renderOrder=-1;this.front.renderOrder=6;g.add(this.back,this.front);
  // ground glowing through cracks
  this.ground=new THREE.Mesh(new THREE.CircleGeometry(4.6,64),sm(`void main(){vec2 p=(vU-.5)*9.2;float r=length(p);vec2 q=p*1.5+fbm(p*1.3)*.8,i=floor(q),f=fract(q);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y)),o=vec2(h2(i+g),h2(i+g+7.7));float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}
   float R=.6+A*2.1+B*1.6,k=smoothstep(R,R*.45,r),c=smoothstep(.075,.0,b-a)*k,h=smoothstep(.3,.0,b-a)*k*.28,gl=exp(-r*1.3)*.55;float v=(c*2.2+h)*(.7+.3*sin(T*9.-r*3.))+gl;vec3 rock=vec3(.05,.03,.035)*smoothstep(4.6,1.6,r);
   gl_FragColor=vec4(mix(C1,C2,c)*v*A+rock*A,1.);float al=max(smoothstep(4.6,2.2,r)*.9,0.);gl_FragColor=vec4(gl_FragColor.rgb,al*A);}`,{blending:THREE.NormalBlending}));this.ground.rotation.x=-Math.PI/2;this.ground.position.y=.012;this.ground.renderOrder=-2;g.add(this.ground);
  this.rings=[0,1,2].map(i=>{const m=new THREE.Mesh(new THREE.RingGeometry(.86,1,72),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:2}));m.rotation.x=-Math.PI/2;m.position.y=.03;g.add(m);return m});
  // stones lifted off the floor, and streaks of energy drawn into the body
  const rnd=(i,k)=>{const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x)};this.rnd=rnd;
  this.rocks=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(.052,0),new THREE.MeshStandardMaterial({color:'#2e2523',roughness:.95,flatShading:true}),54);this.streaks=new THREE.InstancedMesh(new THREE.PlaneGeometry(.011,.6),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:2}),70);
  for(const m of[this.rocks,this.streaks]){m.frustumCulled=false;g.add(m)}
  this.bolts=[0,1,2,3].map(()=>{const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.BufferAttribute(new Float32Array(3*2*9),3));const ix=[];for(let i=0;i<8;i++)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);ge.setIndex(ix);const m=new THREE.Mesh(ge,new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:2}));m.frustumCulled=false;m.renderOrder=5;g.add(m);return m});
  this.light=new THREE.PointLight('#fff',0,9,1.6);this.light.position.set(0,.5,1.2);scene.add(this.light);this.d=new THREE.Object3D()}
 start(f){const c=f.who==='mason'?['#2a7cff','#cfeaff']:['#ff3a0c','#ffd98a'];this.f=f;this.u.C1.value.set(c[0]);this.u.C2.value.set(c[1]);for(const m of[...this.rings,this.streaks,...this.bolts])m.material.color.set(c[1]);this.light.color.set(c[0]);this.t=0;this.pt=0;this.phase='';this.on=1;this.g.visible=true}
 stop(){this.on=0;this.g.visible=false;this.light.intensity=0}
 update(dt,phase,C,still){if(!this.on)return;if(phase!==this.phase){this.phase=phase;this.pt=0}this.t+=dt;this.pt+=dt;const u=this.u,t=this.t,pt=this.pt,ch=phase==='charge',bu=phase==='burst',sl=phase==='slurp',bf=phase==='boost',G=this.g,f=this.f,d=this.d,rnd=this.rnd;
  u.T.value=t;const A=bf?this.level:ch?Math.min(1,pt/1.2):bu?1:.55,B=bu?Math.exp(-pt*1.1):ch?0:.1,e=1-Math.exp(-dt*12);u.A.value+=(A-u.A.value)*(t<.05?1:e);u.B.value+=(B-u.B.value)*(bu&&pt<.05?1:e);
  if(bf){const h=f.b.hips.getWorldPosition(new THREE.Vector3());this.lift=Math.max(0,h.y-(this.hy=this.hy||h.y));G.position.set(h.x,this.lift,h.z)}else G.position.set(f.group.position.x,0,f.group.position.z);this.ground.visible=this.rocks.visible=!bf;const yaw=Math.atan2(C.position.x-G.position.x,C.position.z-G.position.z);for(const[m,z]of[[this.back,-.45],[this.front,.62]]){m.rotation.y=yaw;const s=bf?.80:(.62+.38*u.A.value)*(1+.28*u.B.value);m.scale.set(s*(bf?.92:1),s,1);m.position.set(Math.sin(yaw)*z,2.6*s-(bf?.02:.08),Math.cos(yaw)*z)}this.front.visible=!sl;
  this.light.position.set(G.position.x,.5,G.position.z+1.2);this.light.intensity=bf?0:(2.2+Math.sin(t*37)*.5+Math.sin(t*23)*.4)*u.A.value+u.B.value*7;
  this.rings.forEach((m,i)=>{m.position.y=.03-(bf?this.lift:0);const k=bu?(pt-i*.13)/.75:ch?((pt*.9+i/3)%1):bf&&i<2?((t*.7+i/2)%1):-1;m.visible=k>0&&k<1;if(!m.visible)return;const s=bu?.4+k*6.5:bf?.45+k*.9:2.6*(1-k)+.35;m.scale.set(s,s,1);m.material.opacity=(bu?(1-k)*.95:Math.sin(k*Math.PI)*.35*A)});
  for(let i=0;i<54;i++){const a=rnd(i,1)*6.283,r=.75+rnd(i,2)*1.9,dl=rnd(i,3)*1.1,sp=.5+rnd(i,4)*.9,up=Math.max(0,(ch?pt:1.6)-dl)*sp*1.15,o=bu?pt*(5+rnd(i,5)*5)*(1-Math.min(.6,pt*.4)):sl?9:0;d.position.set(Math.sin(a)*(r+o),.03+up+(bu?o*.25:0)+Math.sin(t*5+i)*.03,Math.cos(a)*(r+o));d.rotation.set(t*sp*2+i,t*sp+i*2,0);{const l=Math.sin(a)*Math.sin(yaw)+Math.cos(a)*Math.cos(yaw);d.scale.setScalar((.35+rnd(i,6)*1.25)*(sl?0:d.position.y<.6?1:Math.min(1,Math.max(0,(.5-l)*3))))}d.updateMatrix();this.rocks.setMatrixAt(i,d.matrix)}this.rocks.instanceMatrix.needsUpdate=true;
  const clear=(x,z,y)=>{const l=Math.hypot(x,z)||1,c=(x*Math.sin(yaw)+z*Math.cos(yaw))/l;return y<.7?1:Math.min(1,Math.max(0,(.45-c)*4))};const tgt=new THREE.Vector3(0,1.75,0);if(sl){f.b.mouth.getWorldPosition(tgt);G.worldToLocal(tgt)}const cp=G.worldToLocal(C.position.clone());
  for(let i=0;i<70;i++){const k=(t*(.9+rnd(i,3)*.8)+rnd(i,4))%1,a=rnd(i,1)*6.283,R=(sl?1.5:2.7)*(1-k)+(sl?0:.35),y=sl?tgt.y-(1-k)*(1.1-rnd(i,2)*1.9):bu?k*5:bf?k*3.6:.15+rnd(i,2)*3.3*(1-k)+1.6*k;
   if(bu||bf){const q=bf?.5+rnd(i,5)*.6:.6+rnd(i,5)*1.6;d.position.set(Math.sin(a)*q,y,Math.cos(a)*q);d.rotation.set(0,yaw,0)}else{const p=new THREE.Vector3(tgt.x+Math.sin(a)*R,y,tgt.z+Math.cos(a)*R*(sl?.35:1)+(sl?.25*(1-k):0)),dir=new THREE.Vector3(tgt.x-p.x,(sl?tgt.y:1.7)-p.y,tgt.z-p.z).normalize(),z=cp.clone().sub(p).normalize(),x=new THREE.Vector3().crossVectors(dir,z).normalize();d.position.copy(p);d.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,dir,new THREE.Vector3().crossVectors(x,dir)))}
   const s=(bf&&i%3?0:1)*Math.sin(k*Math.PI)*(sl?(k>.72?0:1):clear(d.position.x,d.position.z,d.position.y));d.scale.set(s*(bu?1.3:1),s*(bu?2.2:.8),1);d.updateMatrix();this.streaks.setMatrixAt(i,d.matrix)}this.streaks.instanceMatrix.needsUpdate=true;this.streaks.material.opacity=sl?.55:.75*u.A.value;
  // lightning re-strikes several times a second
  const beat=Math.floor(t*11);this.bolts.forEach((m,i)=>{m.visible=!still&&!sl&&(bu||pt>.45)&&rnd(beat+i*17,8)>(bu?.25:bf?.9:.6);if(!m.visible||m.beat===beat)return;m.beat=beat;const p=m.geometry.attributes.position,a=rnd(beat,i+20)*6.283,r0=.35+rnd(beat,i+30)*.4,r1=1.1+rnd(beat,i+40)*1.2,y0=.8+rnd(beat,i+50)*2.4,y1=.02,rx=Math.cos(yaw),rz=-Math.sin(yaw);
   for(let j=0;j<9;j++){const k=j/8,w=.013*(1-k*.6),r=r0+(r1-r0)*k,jx=j&&j<8?(rnd(beat*9+j,i+60)-.5)*.42:0,jy=j&&j<8?(rnd(beat*9+j,i+70)-.5)*.3:0,x=Math.sin(a)*r+rx*jx,y=Math.max(.02,y0+(y1-y0)*k+jy),z=Math.cos(a)*r+rz*jx;p.setXYZ(j*2,x-rx*w,y-w,z-rz*w);p.setXYZ(j*2+1,x+rx*w,y+w,z+rz*w)}p.needsUpdate=true})}
}
// burst of aura where a powered-up punch or kick lands
class Hit{
 // small, quick impact like the ones in 3D fighting games: a fist-sized flash of light, hair-thin sparks and a puff of dust
 constructor(scene){this.u={K:{value:1},S:{value:0},B:{value:new THREE.Color()}};
  this.m=new THREE.Mesh(new THREE.PlaneGeometry(2.6,2.6),new THREE.ShaderMaterial({uniforms:this.u,vertexShader:VS,transparent:true,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending,fragmentShader:`uniform float K,S;uniform vec3 B;varying vec2 vU;
float hs(float n){return fract(sin(n*91.7+S*7.3)*43758.5);}
void main(){vec2 p=(vU-.5)*2.;float r=length(p),a=atan(p.y,p.x)+S,f=1.-K,core=exp(-r*r*(38.+60.*K))*f*1.1,glow=exp(-r*r*9.)*f*f*.32,ray=0.;
for(int i=0;i<2;i++){float n=i==0?11.:17.,q=a/6.2832*n+float(i)*.37,id=floor(q),w=abs(fract(q)-.5)*r*6.2832/n,L=.25+.65*hs(id+float(i)*40.);ray+=smoothstep(.012,.002,w)*smoothstep(L,L*.35,r)*smoothstep(K*.7,K*.7+.12,r)*step(.35,hs(id+9.));}
float al=core+glow+ray*f*.6;if(al<.01)discard;gl_FragColor=vec4(mix(B,vec3(1.),clamp(core*1.2,0.,1.)),min(1.,al));}`}));this.m.renderOrder=8;this.m.visible=false;scene.add(this.m);
  this.p=[];const g=new THREE.PlaneGeometry(1,1);this.s=new THREE.InstancedMesh(g,new THREE.MeshBasicMaterial({transparent:true,opacity:.85,depthWrite:false,toneMapped:false}),60);this.s.renderOrder=9;this.s.frustumCulled=false;this.s.count=0;scene.add(this.s);
  // soft round dust
  this.d=[];for(let i=0;i<14;i++){const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:{A:{value:0},C:{value:new THREE.Color('#cbb79c')}},vertexShader:VS,transparent:true,depthWrite:false,fragmentShader:'uniform float A;uniform vec3 C;varying vec2 vU;void main(){float r=length(vU-.5)*2.;gl_FragColor=vec4(C,A*smoothstep(1.,.0,r));}'}));m.visible=false;m.renderOrder=7;scene.add(m);this.d.push({m,t:9,l:1})}}
 at(pos,size,tint,dir=0,n=6,life=.16){this.m.position.copy(pos);this.m.scale.setScalar(size);this.u.B.value.set(tint);this.u.S.value=Math.random()*6;this.k=0;this.life=life;this.m.visible=true;this.throw(pos,n,dir,size*1.5,tint)}
 throw(pos,n,dir,size,col,up=1){for(let i=0;i<n&&this.p.length<60;i++){const a=Math.random()*6.28,v=(2+Math.random()*5)*size;this.p.push({x:pos.x,y:pos.y,z:pos.z+.05,vx:Math.cos(a)*v*.7+dir*v*.9,vy:Math.sin(a)*v*.7*up+up*.8,t:0,l:.12+Math.random()*.16,w:.010+Math.random()*.010,c:new THREE.Color(Math.random()<.5?'#ffffff':col)})}}
 puff(x,n=4,dir=0,z=0){for(const o of this.d){if(o.t<o.l||n<=0)continue;n--;o.t=0;o.l=.45+Math.random()*.25;o.m.position.set(x+(Math.random()-.5)*.35,.07,z+.15+Math.random()*.2);o.vx=dir*.6+(Math.random()-.5)*1.1;o.s=.22+Math.random()*.18;o.m.visible=true}}
 update(dt,C){if(this.m.visible){this.k+=dt/this.life;this.u.K.value=Math.min(.999,this.k);this.m.quaternion.copy(C.quaternion);if(this.k>=1)this.m.visible=false}
  for(const o of this.d){if(!o.m.visible)continue;o.t+=dt;const k=o.t/o.l;if(k>=1){o.m.visible=false;continue}o.m.position.x+=o.vx*dt*(1-k);o.m.position.y+=.28*dt;o.m.scale.setScalar(o.s*(1+1.6*k));o.m.material.uniforms.A.value=.34*(1-k);o.m.quaternion.copy(C.quaternion)}
  const M=new THREE.Matrix4(),q=new THREE.Quaternion(),Z=new THREE.Vector3(0,0,1);this.p=this.p.filter(p=>(p.t+=dt)<p.l);this.p.forEach((p,i)=>{p.vy-=9*dt;p.x+=p.vx*dt;p.y=Math.max(.02,p.y+p.vy*dt);const f=1-p.t/p.l,l=Math.hypot(p.vx,p.vy);q.setFromAxisAngle(Z,Math.atan2(p.vy,p.vx));this.s.setMatrixAt(i,M.compose(new THREE.Vector3(p.x,p.y,p.z),q,new THREE.Vector3(Math.min(.24,l*.035)*f+.01,p.w*f,1)));this.s.setColorAt(i,p.c)});this.s.count=this.p.length;this.s.instanceMatrix.needsUpdate=true;if(this.s.instanceColor)this.s.instanceColor.needsUpdate=true}
}
// where shoes and bodies meet the road: a tight dark pool under each shoe, dust at the shoe, broken asphalt after a heavy slam
class Ground{
 constructor(S,hit){this.hit=hit;const g=new THREE.PlaneGeometry(1,1);g.rotateX(-Math.PI/2);
  const blob=()=>{const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:{A:{value:0}},vertexShader:VS,transparent:true,depthWrite:false,fragmentShader:'uniform float A;varying vec2 vU;void main(){float r=length(vU-.5)*2.;gl_FragColor=vec4(.05,.03,.045,A*pow(smoothstep(1.,.0,r),1.3));}'}));m.renderOrder=2;S.add(m);return m};
  this.b={};for(const w of['mason','bulalo'])this.b[w]=[blob(),blob(),blob()];
  this.c=[];for(let i=0;i<3;i++){const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:{A:{value:0},K:{value:0},S:{value:0}},vertexShader:VS,transparent:true,depthWrite:false,fragmentShader:`uniform float A,K,S;varying vec2 vU;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1))+S)*43758.5);}
void main(){vec2 p=(vU-.5)*2.;float r=length(p);if(r>K)discard;vec2 q=p*3.6,i=floor(q),f=fract(q);float d1=9.,d2=9.,id=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 o=vec2(float(x),float(y));float n=h(i+o);vec2 c=o+vec2(n,h(i+o+7.7))-f;float d=length(c);if(d<d1){d2=d1;d1=d;id=n;}else if(d<d2)d2=d;}
float line=smoothstep(.13-.09*r,.02,d2-d1)*smoothstep(1.,.45,r+.35*id),pit=smoothstep(.42,.0,r)*(.35+.4*id);gl_FragColor=vec4(vec3(.09,.075,.08),A*clamp(line*.85+pit,0.,.9));}`}));m.visible=false;m.renderOrder=1;S.add(m);this.c.push({m,t:9})}this.v=new THREE.Vector3()}
 crack(x,size,n){const o=this.c.sort((a,b)=>b.t-a.t)[0];o.t=0;o.m.visible=true;o.m.position.set(x,.012,.05);o.m.scale.set(size,1,size*.62);o.m.material.uniforms.S.value=Math.random()*50;this.hit.throw(new THREE.Vector3(x,.08,.2),n,0,.75,'#5d5355',1.6)}
 feet(f){return['footL','footR'].map(n=>f.b[n].getWorldPosition(new THREE.Vector3()))}
 update(dt,F){for(const w in F){const f=F[w],B=this.b[w],P=this.feet(f),on=f.group.visible;P.forEach((p,i)=>{const h=Math.max(0,p.y-f.footY),k=Math.max(0,1-h/.42),m=B[i],s=Math.sign(Math.sin(f.group.rotation.y))||1;m.visible=on&&k>.02;m.position.set(p.x+s*.07,.014,p.z+.02);m.scale.set(.62+.35*(1-k),1,.34+.2*(1-k));m.material.uniforms.A.value=.86*k*k});
   // the body's own soft pool gets smaller and lighter as it leaves the road
   const c=f.b.hips.getWorldPosition(this.v),m=B[2],k=Math.max(.25,1-Math.max(0,c.y-.9)/2.2);m.visible=on;m.position.set((P[0].x+P[1].x+c.x)/3,.010,c.z-.05);m.scale.set((Math.abs(P[0].x-P[1].x)+1.05)*(.6+.4*k),1,.85*k+.1);m.material.uniforms.A.value=.42*k}
  for(const o of this.c)if(o.m.visible){o.t+=dt;const u=o.m.material.uniforms;u.K.value=Math.min(1,.45+o.t*9);u.A.value=Math.min(1,Math.max(0,(4.2-o.t)/1.2));if(o.t>4.2)o.m.visible=false}}
}
// the streak behind a punching hand or kicking foot
class Trail{
 constructor(scene,n=12){this.n=n;this.h=[];const g=this.geo=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*6),3));g.setAttribute('al',new THREE.BufferAttribute(new Float32Array(n*2),1));const ix=[];for(let i=0;i<n-1;i++)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);g.setIndex(ix);this.u={C:{value:new THREE.Color('#fff3c0')}};
  this.m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:this.u,side:THREE.DoubleSide,transparent:true,depthWrite:false,vertexShader:'attribute float al;varying float a;void main(){a=al;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 C;varying float a;void main(){gl_FragColor=vec4(C,a);}'}));this.m.frustumCulled=false;this.m.visible=false;scene.add(this.m)}
 update(dt,p,w=.14){for(const q of this.h)q.t+=dt;this.h=this.h.filter(q=>q.t<.16);if(p){const l=this.h[0];if(!l||l.p.distanceTo(p)>.03)this.h.unshift({p:p.clone(),t:0});this.h.length=Math.min(this.h.length,this.n)}const H=this.h;this.m.visible=H.length>2;if(!this.m.visible)return;const P=this.geo.attributes.position,A=this.geo.attributes.al,d=new THREE.Vector3(),u=new THREE.Vector3(),Z=new THREE.Vector3(0,0,1);
  for(let i=0;i<this.n;i++){const j=Math.min(i,H.length-1),q=H[j];d.copy(H[Math.max(0,j-1)].p).sub(H[Math.min(H.length-1,j+1)].p);u.crossVectors(d,Z).normalize().multiplyScalar(w*(1-j/H.length));P.setXYZ(i*2,q.p.x+u.x,q.p.y+u.y,q.p.z);P.setXYZ(i*2+1,q.p.x-u.x,q.p.y-u.y,q.p.z);const a=.16*(1-j/H.length)*(1-q.t/.16);A.setX(i*2,a);A.setX(i*2+1,a*.35)}P.needsUpdate=A.needsUpdate=true}
}
// bones and joints drawn through the body, with name tags on one arm and one leg
const ARM=['f1Lb','f1La','handL','foreL','armL'],TAG={armL:'Shoulder',foreL:'Elbow',handL:'Wrist',f1La:'Hand',f1Lb:'Fingers',legL:'Hip',shinL:'Knee',footL:'Ankle',chest:'Chest',neck:'Neck'};
class Bones{
 constructor(scene,box){this.box=box;this.g=new THREE.Group();this.g.visible=false;scene.add(this.g);this.jm=new THREE.MeshBasicMaterial({color:'#ffe04a',depthTest:false,transparent:true});this.bm=new THREE.MeshBasicMaterial({color:'#fff',depthTest:false,transparent:true,opacity:.75});this.jg=new THREE.SphereGeometry(1,14,10);this.bg=new THREE.ConeGeometry(1,1,4);this.bg.translate(0,.5,0);this.tags={};for(const k in TAG)if(TAG[k]){const e=document.createElement('span');e.textContent=TAG[k];e.append(document.createElement('i'));box.append(e);this.tags[k]=e}}
 show(f){this.f=f;this.g.clear();this.it=[];this.g.visible=!!f;this.box.style.display=f?'':'none';if(!f)return;for(const n in f.b){if(/^(root|brow|eye|lid|armt|elb|foret|kne|mouth)/.test(n)||!f.b[n].parent)continue;const small=/^(f\d|th|jaw)/.test(n),j=new THREE.Mesh(this.jg,this.jm);j.scale.setScalar(small?.018:.04);j.renderOrder=21;let c=null;if(f.b[n].parent.name!=='root'&&n!=='hips'){c=new THREE.Mesh(this.bg,this.bm);c.renderOrder=20}this.it.push([n,j,c,small]);this.g.add(j);if(c)this.g.add(c)}}
 update(C,w,h){const f=this.f;if(!f)return;const a=new THREE.Vector3(),b=new THREE.Vector3(),Y=new THREE.Vector3(0,1,0);for(const[n,j,c,s]of this.it){f.b[n].getWorldPosition(a);j.position.copy(a);if(c){f.b[n].parent.getWorldPosition(b);const l=a.distanceTo(b);c.position.copy(b);c.scale.set(s?.010:.028,l,s?.010:.028);if(l>1e-4)c.quaternion.setFromUnitVectors(Y,a.clone().sub(b).normalize())}}
  // arm names stack above the arm, each with a line down to its joint; the rest sit beside their joint
  const at=k=>{f.b[k].getWorldPosition(a);a.project(C);return[(a.x*.5+.5)*w,(.5-a.y*.5)*h]},put=(k,x,y,l)=>{const e=this.tags[k];e.style.transform=`translate(${x}px,${y}px)`;e.lastChild.style.cssText=l};
  let y=1e9;for(const k of ARM)y=Math.min(y,at(k)[1]);y-=44;for(const k of ARM){const[x,jy]=at(k),W=this.tags[k].offsetWidth,lx=Math.min(x-6,w-W-3);put(k,lx,y,`left:${x-lx-1}px;top:20px;width:2px;height:${Math.max(0,jy-y-20)}px`);y-=23}
  for(const k in this.tags){if(ARM.includes(k))continue;const[x,jy]=at(k),W=this.tags[k].offsetWidth,mid=k==='chest'||k==='neck',g=mid?Math.min(x-W-4,h*.17):h*.09;put(k,mid?x-g-W:x+g,jy-10,mid?`left:${W}px;top:9px;width:${g}px;height:2px`:`left:${-g}px;top:9px;width:${g}px;height:2px`)}}
}
window.MemePower={Ground,Power,Bones,Hit,Trail};
})();

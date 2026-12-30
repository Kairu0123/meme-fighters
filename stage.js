// The street. Baked in Blender as pictures on upright planes at their real depth, so everything slides past at the right speed.
// On top of it: things that smash into pieces, and a road that breaks where somebody is slammed.
(function(){
const V=THREE.Vector3,G=22,rnd=(a,b)=>a+Math.random()*(b-a);
class Stage{
 constructor(S,R,base='stage/'){this.g=new THREE.Group();S.add(this.g);this.R=R;this.p={};this.live=[];this.ready=this.load(base);this.breaks=[];this.rocks()}
 plane(url,x0,x1,y0,y1,z,o={}){return new Promise((ok,no)=>new THREE.TextureLoader().load(url,t=>{t.encoding=THREE.sRGBEncoding;t.anisotropy=Math.min(8,this.R.capabilities.getMaxAnisotropy());
   const m=new THREE.Mesh(new THREE.PlaneGeometry(x1-x0,y1-y0),new THREE.MeshBasicMaterial({map:t,transparent:!!o.a,alphaTest:o.a?.03:0,toneMapped:false,depthWrite:!o.a||!!o.w,color:o.c||'#fff'}));m.position.set((x0+x1)/2,(y0+y1)/2,z);m.renderOrder=o.r||-20;this.g.add(m);ok(m)},undefined,no))}
 async load(b){const P=[this.plane(b+'far.webp',-24,24,0,14,-11,{a:1,r:-30}),this.plane(b+'front0.webp',-22,0,0,10,-6,{a:1,w:1,r:-28}),this.plane(b+'front1.webp',0,22,0,10,-6,{a:1,w:1,r:-28}),this.plane(b+'curb.webp',-22,22,0,.2,-4.37),this.plane(b+'pole.webp',-22,22,0,11,-4.95,{a:1,r:-26}),this.plane(b+'tric.webp',-8.6,-3.6,-.3,3.5,-1.6,{a:1,r:-22}),this.plane(b+'van.webp',9.9,17.6,-.4,3.6,-1.65,{a:1,r:-22})];
  P[5].then(m=>{this.tm=m});P.push(this.plane(b+'ground.webp',-22,22,0,1,0).then(m=>{const f=(z0,z1,y)=>{const g=new THREE.PlaneGeometry(44,z1-z0);g.rotateX(-Math.PI/2);const u=g.attributes.uv,q=z=>1-(z+6)/13;for(let i=0;i<4;i++)u.setY(i,q(g.attributes.position.getZ(i)>0?z1:z0));const k=new THREE.Mesh(g,m.material);k.position.set(0,y,(z0+z1)/2);k.renderOrder=-40;this.g.add(k)};f(-4.37,7,-.004);f(-6,-4.37,.2);m.visible=false}));
  
  const[j,a]=await Promise.all([fetch(b+'props.json').then(r=>r.json()),fetch(b+'mesh.json').then(r=>r.json()).then(m=>Uint8Array.from(atob(m.b),c=>c.charCodeAt(0)).buffer)]);
  if(j.chairs){j.chairA=j.chairs.filter(e=>e[2][0]<0);j.chairB=j.chairs.filter(e=>e[2][0]>=0);delete j.chairs}
  for(const n in j){const L=j[n].map(([o,c,p,s,col,ro])=>{const q=new Int16Array(a,o,c*3),k=new Int8Array(a,o+c*6,c*3),P=new Float32Array(c*3),N=new Float32Array(c*3),C=new Float32Array(c*3);for(let i=0;i<c*3;i++){P[i]=q[i]/8000;N[i]=k[i]/127;C[i]=Math.min(1,col[i%3]*.40)}return{P,N,C,p:new V(...p),s,ro}});
   const box=new THREE.Box3();for(const e of L)box.expandByPoint(e.p);const c=box.getCenter(new V());this.p[n]={L,x:c.x,z:c.z,hw:(box.max.x-box.min.x)/2+.25,broken:false,mesh:null}}
  await Promise.all(P);this.reset()}
  mat(){return this.m||(this.m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.7,metalness:0,envMapIntensity:.75,side:THREE.DoubleSide}))}
 // many pieces, one draw: used while a thing is whole and again once its pieces have come to rest
 merge(L,T){let n=0;for(const e of L)n+=e.P.length;const P=new Float32Array(n),N=new Float32Array(n),C=new Float32Array(n),v=new V();let o=0;L.forEach((e,i)=>{const t=T&&T[i];for(let k=0;k<e.P.length;k+=3){v.fromArray(e.P,k);if(t)v.applyQuaternion(t.quaternion).add(t.position);else v.add(e.p);v.toArray(P,o+k);v.fromArray(e.N,k);if(t)v.applyQuaternion(t.quaternion);v.toArray(N,o+k)}C.set(e.C,o);o+=e.P.length});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));const m=new THREE.Mesh(g,this.mat());m.castShadow=m.receiveShadow=true;m.frustumCulled=true;return m}
 reset(){for(const n in this.p){const q=this.p[n];this.drop(q);q.broken=false;q.mesh=this.merge(q.L);this.g.add(q.mesh)}for(const b of this.breaks)this.kill(b);this.breaks=[];this.rk.forEach(r=>{r.on=false});this.rn=0;this.rocksDraw()}
 drop(q){if(q.mesh){this.g.remove(q.mesh);q.mesh.geometry.dispose();q.mesh=null}if(q.live){for(const m of q.live){this.g.remove(m);m.geometry.dispose()}q.live=null}}
 near(x,r=1.7){let b=null,d=r;for(const n in this.p){const q=this.p[n],k=Math.max(0,Math.abs(x-q.x)-q.hw);if(!q.broken&&k<d){d=k;b=q}}return b}
 smash(q,x,dir,pow=1){if(!q||q.broken)return false;q.broken=true;this.drop(q);q.live=q.L.map(e=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(e.P,3));g.setAttribute('normal',new THREE.BufferAttribute(e.N,3));g.setAttribute('color',new THREE.BufferAttribute(e.C,3));const m=new THREE.Mesh(g,this.mat());m.castShadow=true;m.position.copy(e.p);
   const dx=e.p.x-x,l=1/(.6+Math.abs(dx)),big=e.s[0]*e.s[1]*e.s[2],w=1/(1+big*14);m.v=new V((Math.sign(dx||1)*l*1.6+dir*2.1+rnd(-1.3,1.3))*pow*(.5+w*.6),rnd(1.6,4.6)*pow*(.45+w*.7)+e.p.y*.6,(rnd(-1.4,1.9))*pow*(.5+w*.5));m.w=new V(rnd(-9,9),rnd(-7,7),rnd(-9,9)).multiplyScalar(.35+w*.8);m.e=e;Object.assign(m,this.lie(e));m.t=0;this.g.add(m);return m});q.t=0;return true}
 // which way a piece is thin, from its biggest face: that is the side it ends up lying on
 lie(e){if(e.lie)return e.lie;const A=new V(),B=new V(),C=new V(),n=new V(),big=new V(),s=new V(),T=[];for(let i=0;i<e.P.length;i+=9){A.fromArray(e.P,i);B.fromArray(e.P,i+3).sub(A);C.fromArray(e.P,i+6).sub(A);n.crossVectors(B,C);T.push(n.clone());if(n.lengthSq()>big.lengthSq())big.copy(n)}for(const q of T)s.addScaledVector(q,q.dot(big)<0?-1:1);s.normalize();let lo=9,hi=-9,R=0;for(let i=0;i<e.P.length;i+=3){A.fromArray(e.P,i);const d=A.dot(s);lo=Math.min(lo,d);hi=Math.max(hi,d);R=Math.max(R,A.length())}return e.lie={ax:s,r:Math.max(.012,(hi-lo)/2),R}}
 tric(on){if(this.tm)this.tm.visible=on}
 floorAt(z){return z<-4.37?.2:0}
 rocks(){const g=new THREE.IcosahedronGeometry(1,0),p=g.attributes.position;for(let i=0;i<p.count;i++){const s=1+.35*Math.sin(p.getX(i)*9.1+p.getY(i)*5.3+p.getZ(i)*7.7);p.setXYZ(i,p.getX(i)*s,p.getY(i)*s*.62,p.getZ(i)*s)}g.computeVertexNormals();this.rm=new THREE.InstancedMesh(g,new THREE.MeshStandardMaterial({color:'#25221f',roughness:.95,flatShading:true,envMapIntensity:.6}),130);this.rm.castShadow=this.rm.receiveShadow=true;this.rm.frustumCulled=false;this.rk=Array.from({length:130},()=>({on:false,p:new V(),v:new V(),w:new V(),q:new THREE.Quaternion(),s:.05,rest:false}));this.rn=0;this.g.add(this.rm);this.o=new THREE.Object3D();this.rocksDraw()}
 rocksDraw(){const o=this.o;this.rk.forEach((r,i)=>{if(r.on){o.position.copy(r.p);o.quaternion.copy(r.q);o.scale.setScalar(r.s)}else{o.position.set(0,-9,0);o.scale.setScalar(0)}o.updateMatrix();this.rm.setMatrixAt(i,o.matrix)});this.rm.instanceMatrix.needsUpdate=true}
 // ---- the road gives way: a web of cracks, slabs heaved up around the hit, loose chunks. A second slam on the same spot goes deeper
 crackTex(k){const T=this.ct||(this.ct=[]);if(T[k])return T[k];const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');let s=k*977+13;const r=()=>(s=(s*16807)%2147483647)/2147483647;x.translate(256,256);
  const line=(a,d,L,w,n)=>{let px=Math.cos(a)*d,py=Math.sin(a)*d;while(L>0&&w>.35){const st=9+r()*15;a+=(r()-.5)*.75;const nx=px+Math.cos(a)*st,ny=py+Math.sin(a)*st;x.lineCap='round';x.strokeStyle='rgba(222,208,186,.20)';x.lineWidth=w+1.6;x.beginPath();x.moveTo(px+1.6,py+1.6);x.lineTo(nx+1.6,ny+1.6);x.stroke();x.strokeStyle='rgba(12,10,9,.93)';x.lineWidth=w;x.beginPath();x.moveTo(px,py);x.lineTo(nx,ny);x.stroke();px=nx;py=ny;L-=st;w*=.90;if(n&&r()<.33)line(a+(r()<.5?-1:1)*(.5+r()*.7),Math.hypot(px,py)>1?0:0,0,0,0),branch(px,py,a+(r()<.5?-1:1)*(.5+r()*.7),L*.6,w*.7)}},
  branch=(px,py,a,L,w)=>{while(L>0&&w>.35){const st=8+r()*12;a+=(r()-.5)*.8;const nx=px+Math.cos(a)*st,ny=py+Math.sin(a)*st;x.strokeStyle='rgba(12,10,9,.88)';x.lineWidth=w;x.beginPath();x.moveTo(px,py);x.lineTo(nx,ny);x.stroke();px=nx;py=ny;L-=st;w*=.86}};
  const g=x.createRadialGradient(0,0,0,0,0,118);g.addColorStop(0,'rgba(10,8,7,.86)');g.addColorStop(.55,'rgba(18,15,13,.55)');g.addColorStop(1,'rgba(20,17,15,0)');x.fillStyle=g;x.beginPath();for(let i=0;i<=26;i++){const a=i/26*6.283,d=84+r()*36;x.lineTo(Math.cos(a)*d,Math.sin(a)*d)}x.fill();
  const n=11+k;for(let i=0;i<n;i++)line(i/n*6.283+(r()-.5)*.4,26+r()*20,120+r()*110,5.5+r()*4,1);
  for(const d of[78,128]){let a0=r()*6;for(let i=0;i<9;i++){const a=a0+i/9*6.283;if(r()<.72){x.strokeStyle='rgba(12,10,9,.85)';x.lineWidth=2+r()*2;x.beginPath();for(let q=0;q<5;q++){const b=a+q*.13,dd=d+(r()-.5)*16;x.lineTo(Math.cos(b)*dd,Math.sin(b)*dd)}x.stroke()}}}
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return T[k]=t}
 slabs(b){const s=b.s,pos=[],N=9+Math.round(s*2),R=(i,j)=>{const h=Math.sin(b.seed+i%N*12.9+j*78.2)*43758.5;return h-Math.floor(h)};
  for(let j=0;j<2;j++)for(let i=0;i<N;i++){if(R(i,j+7)<(j?.42:.12))continue;const a0=(i+.06+R(i,j)*.12)/N*6.283,a1=(i+.94-R(i+3,j)*.12)/N*6.283,r0=(j?.92:.46)*s*(1+R(i,j+2)*.15),r1=(j?1.36:.86)*s*(1+R(i,j+4)*.22),up=(j?.08:.17)*s*(.45+R(i,j+5)*.9),q=(a,r,y)=>{const z=Math.sin(a)*r*.86;return[Math.cos(a)*r,y*Math.min(1,.28+Math.abs(z)*1.5),z]},am=(a0+a1)/2,
    A=q(a0,r0,.004),B=q(a1,r0,.004),C=q(a1,r1,up*(.7+R(i,3)*.5)),M=q(am,r1*1.07,up),D=q(a0,r1,up*(.7+R(i,6)*.5)),f=(...p)=>{for(const v of p)pos.push(...v)},dn=p=>[p[0]*1.01,0,p[2]*1.01];
    f(A,D,B, D,C,B, D,M,C);for(const[u,v]of[[D,M],[M,C],[A,D],[C,B]])f(u,dn(u),v, v,dn(u),dn(v))}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.computeVertexNormals();const m=new THREE.Mesh(g,this.sm||(this.sm=new THREE.MeshStandardMaterial({color:'#2a2724',roughness:.96,flatShading:true,side:THREE.DoubleSide,envMapIntensity:.55})));m.castShadow=m.receiveShadow=true;return m}
 kill(b){this.g.remove(b.d,b.m);b.m.geometry.dispose();b.d.geometry.dispose();b.d.material.dispose()}
 crater(x,s,z=0){s=Math.min(1.25,s*.42);let b=this.breaks.find(b=>Math.abs(b.x-x)<.95&&Math.abs(b.z-z)<.8);const n=b?b.n+1:1;if(b){x=b.x;s=Math.min(1.55,Math.max(b.s,s)+.22);this.kill(b);this.breaks.splice(this.breaks.indexOf(b),1)}else if(this.breaks.length>8)this.kill(this.breaks.shift());
  const seed=b?b.seed:rnd(0,99);b={x,z,s,n,seed,t:0};const d=b.d=new THREE.Mesh(new THREE.PlaneGeometry(s*4.6,s*4.0),new THREE.MeshBasicMaterial({map:this.crackTex(Math.floor(seed)%3),transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2}));d.rotation.set(-Math.PI/2,0,seed);d.position.set(x,.006+this.breaks.length*.0006,z);d.renderOrder=-18;b.m=this.slabs(b);b.m.position.set(x,0,z);this.g.add(d,b.m);this.breaks.push(b);
  const N=Math.round(9+s*13);for(let i=0;i<N;i++){const r=this.rk[this.rn++%this.rk.length],a=rnd(0,6.283),q=rnd(.15,.9)*s;r.on=true;r.rest=false;r.s=rnd(.025,.05)+(i<5?rnd(.03,.075)*s:0);r.p.set(x+Math.cos(a)*q,.08,z+Math.sin(a)*q*.8);r.v.set(Math.cos(a)*rnd(.7,2.8),rnd(1.8,5.2)*(.7+s*.4)*(r.s>.08?.75:1),Math.sin(a)*rnd(.5,2.1));r.w.set(rnd(-14,14),rnd(-9,9),rnd(-14,14))}return n}
 step(b,dt,rad,flat){b.v.y-=G*dt;b.p.addScaledVector(b.v,dt);const f=this.floorAt(b.p.z)+rad;const W=b.w.length();if(W>.01){Stage.q.setFromAxisAngle(Stage.a.copy(b.w).multiplyScalar(1/W),W*dt);b.q.premultiply(Stage.q)}
  if(b.p.z<-5.7&&b.v.z<0)b.v.z*=-.3;if(b.p.y<f){b.p.y=f;if(b.v.y<-1.2){b.v.y*=-.32;b.v.x*=.62;b.v.z*=.62;b.w.multiplyScalar(.5)}else{b.v.y=0;const k=Math.exp(-dt*9);b.v.x*=k;b.v.z*=k;b.w.multiplyScalar(Math.exp(-dt*(flat?12:7)));return Math.abs(b.v.x)+Math.abs(b.v.z)<.05}}return false}
 update(dt){if(!(dt>0))return;let any=false;for(const r of this.rk)if(r.on&&!r.rest){r.rest=this.step(r,dt,r.s*.5);any=true}if(any)this.rocksDraw();
  for(const b of this.breaks)if(b.t<1){b.t=Math.min(1,b.t+dt/.13);const e=1-(1-b.t)**3;b.m.scale.set(.6+.4*e,Math.max(.01,e*(1+.35*Math.sin(Math.PI*b.t))),.6+.4*e);b.d.scale.setScalar(.45+.55*e)}
  for(const n in this.p){const q=this.p[n];if(!q.live)continue;q.t+=dt;let on=0;for(const m of q.live){if(m.done)continue;const flat=m.position.y<this.floorAt(m.position.z)+m.r+.30,b={p:m.position,v:m.v,w:m.w,q:m.quaternion};
     // long flat pieces fall over on to their broad side
     if(flat&&m.R>m.r*2){const a=Stage.a.copy(m.ax).applyQuaternion(m.quaternion),up=a.y<0?-1:1;Stage.u.crossVectors(a.multiplyScalar(up),Stage.y);m.quaternion.premultiply(Stage.q.setFromAxisAngle(Stage.u.lengthSq()>1e-6?Stage.n.copy(Stage.u).normalize():Stage.y,Math.min(1,dt*9)*Math.asin(Math.min(1,Stage.u.length()))))}
     if(this.step(b,dt,m.r+.004,true)&&q.t>.9)m.done=true;else on++}
   if(!on||q.t>5){q.mesh=this.merge(q.L,q.live);const k=q.mesh;q.mesh=null;this.drop(q);q.mesh=k;this.g.add(k)}}}
}
Stage.q=new THREE.Quaternion();Stage.a=new V();Stage.u=new V();Stage.n=new V();Stage.y=new V(0,1,0);
// real-looking fire climbing both sides of the screen while somebody does their ultimate
Stage.Fire=class{constructor(S){this.k=0;this.u={t:{value:0},k:{value:0},a:{value:2}};const m=this.m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:this.u,transparent:true,depthTest:false,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
 vertexShader:'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`varying vec2 v;uniform float t,k,a;
 float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 float b(vec2 p){float s=0.,w=.5;for(int i=0;i<5;i++){s+=w*n(p);p=p*2.03+vec2(17.3,9.1);w*=.5;}return s;}
 void main(){float y=v.y*.5+.5,side=v.x<0.?0.:7.,e=(1.-abs(v.x))*a;            // distance in from the edge, in screen heights
  vec2 p=vec2(e*2.1+side,y*1.55-t*1.75);float w=b(p*1.3+vec2(0.,-t*.5));p.x+=(w-.5)*.95;float f=b(p*vec2(2.1,1.5)+vec2(side,-t*.9));
  float reach=(.60-.26*y)*(.55+.45*k)*min(1.,a*.62);float g=1.-e/reach;float base=.55*(1.-smoothstep(0.,.34,y))*(1.-smoothstep(.2,1.35,e));   // tongues lean in from the sides, lower along the bottom corners
  float d=(g*1.05+base+(f-.5)*2.1-.12)*k;d=clamp(d,0.,1.4);float x=smoothstep(.08,1.05,d);
  vec3 c=mix(vec3(.45,.03,.0),vec3(1.,.27,.02),smoothstep(.05,.42,x));c=mix(c,vec3(1.,.66,.12),smoothstep(.38,.74,x));c=mix(c,vec3(1.,.95,.68),smoothstep(.76,1.,x));
  float al=smoothstep(.03,.40,x);vec2 q=vec2(e*16.+side*3.+sin(y*9.+t*3.)*.5,y*12.-t*7.);vec2 iq=floor(q);float r=h(iq);float sp=step(.955,r)*smoothstep(.16,.0,length(fract(q)-.5+(h(iq+3.)-.5)*.5))*smoothstep(1.1,.1,e)*k;   // embers
  gl_FragColor=vec4(c*al+vec3(1.,.55,.15)*sp,al*.93);}`}));m.frustumCulled=false;m.renderOrder=999;m.visible=false;S.add(m)}
 update(dt,on,a,still){this.k+=((on?1:0)-this.k)*(1-Math.exp(-dt*(on?11:7)));this.m.visible=this.k>.02;this.u.k.value=this.k;this.u.a.value=a;if(!still)this.u.t.value+=dt}};
window.MemeStage=Stage})();

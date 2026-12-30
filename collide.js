// Solid bodies. Each fighter carries simple rounded shapes; limbs may touch but not pass through
// the other fighter, their own body, or each other.
window.MemeCollide=(function(){
const V=(x,y,z)=>new THREE.Vector3(x,y,z),SIZE={mason:{w:.40,d:.27,arm:.155},bulalo:{w:.36,d:.245,arm:.12}};
// bone, start and end in the bone's own space (or the next bone), radius at each end
function shapes(f){if(f.sh)return f.sh;const z=SIZE[f.who],box=(n,b,y,w,r)=>({n,b,a:V(-(w-r),y,0),e:V(w-r,y,0),r0:r,r1:r}),S=[box('pelvis','hips',.05,z.w*.95,z.d),box('belly','spine',.05,z.w*.9,z.d*.96),box('chest','chest',.12,z.w,z.d*.97),{n:'head',b:'head',a:V(0,.20,.01),e:V(0,.32,.01),r0:.20,r1:.20}];
 for(const[s,k]of[['L',1],['R',-1]])S.push({n:'uarm'+s,b:'arm'+s,to:'fore'+s,r0:z.arm,r1:.105},{n:'farm'+s,b:'fore'+s,to:'hand'+s,r0:.095,r1:.075},{n:'fist'+s,b:'hand'+s,a:V(.05*k,0,.02),e:V(.19*k,0,.02),r0:.095,r1:.095},{n:'thigh'+s,b:'leg'+s,to:'shin'+s,r0:.185,r1:.145},{n:'shin'+s,b:'shin'+s,to:'foot'+s,r0:.14,r1:.115},{n:'foot'+s,b:'foot'+s,a:V(0,-.08,-.09),e:V(0,-.10,.27),r0:.09,r1:.08});
 for(const c of S){c.p=V();c.q=V()}return f.sh=S}
function place(f){const S=shapes(f);for(const c of S){const m=f.b[c.b].matrixWorld;if(c.to){c.p.setFromMatrixPosition(m);c.q.setFromMatrixPosition(f.b[c.to].matrixWorld)}else{c.p.copy(c.a).applyMatrix4(m);c.q.copy(c.e).applyMatrix4(m)}}return S}
// closest points of two segments; returns overlap depth and fills N (from b to a) and the two positions along them
const u=V(),v=V(),w=V(),N=V(),A=V(),B=V();let ts=0,tt=0;
function hit(a,b,dx=0){u.subVectors(a.q,a.p);v.subVectors(b.q,b.p);w.subVectors(a.p,b.p);w.x+=dx;const uu=u.dot(u)+1e-9,vv=v.dot(v)+1e-9,uv=u.dot(v),uw=u.dot(w),vw=v.dot(w),D=uu*vv-uv*uv;let s=D>1e-8?Math.min(1,Math.max(0,(uv*vw-vv*uw)/D)):0,t=(uv*s+vw)/vv;if(t<0){t=0;s=Math.min(1,Math.max(0,-uw/uu))}else if(t>1){t=1;s=Math.min(1,Math.max(0,(uv-uw)/uu))}
 A.copy(a.p).addScaledVector(u,s);B.copy(b.p).addScaledVector(v,t);N.subVectors(A,B);N.x+=dx;const l=N.length();ts=s;tt=t;const r=a.r0+(a.r1-a.r0)*s+b.r0+(b.r1-b.r0)*t;if(l>1e-6)N.multiplyScalar(1/l);else N.set(0,0,1);return r-l}
// how far to slide a sideways (along the street) so that nothing overlaps b
// a striking limb turns solid when it lands, so the push happens at the hit and not before it
const live=f=>{const s=f.step;if(!(s&&s.hit&&!f.landed))return shapes(f);const r=(MemeRig.KIND[f.move]||f.move)==='kick'?/^(thigh|shin|foot)/:/^(uarm|farm|fist)/;return shapes(f).filter(c=>!r.test(c.n))};
function gap(fa,fb,dir){const a=live(fa),b=live(fb);let dx=0;for(let k=0;k<6;k++){let best=0;for(const p of a)for(const q of b){const d=hit(p,q,dx);if(d>.004){const nx=N.x*dir,rest=Math.sqrt(Math.max(0,1-nx*nx)),l=(p.r0+(p.r1-p.r0)*ts+q.r0+(q.r1-q.r0)*tt),dist=l-d,need=Math.sqrt(Math.max(0,l*l-dist*dist*rest*rest))-dist*nx;if(need>best)best=need}}if(!best)break;dx+=dir*Math.min(best,.5)}return dx}
function worst(fa,fb){let m=0,n='';for(const p of place(fa))for(const q of place(fb)){const d=hit(p,q);if(d>m){m=d;n=p.n+'>'+q.n}}return[m,n]}
// keep a fighter's own forearms and fists out of their chest, head, thighs and the other arm
const TOR=['pelvis','belly','chest','head','thighL','thighR'],Qd=new THREE.Quaternion(),Qp=new THREE.Quaternion(),ax=V(),lever=V();
function swing(f,s,n,depth){const b=f.b['arm'+s];lever.copy(A).sub(b.getWorldPosition(w));const L=Math.max(.25,lever.length());ax.crossVectors(lever,n);if(ax.lengthSq()<1e-6)return;ax.normalize();Qd.setFromAxisAngle(ax,Math.min(.35,depth/L));b.parent.getWorldQuaternion(Qp);b.quaternion.premultiply(Qp.clone().invert().multiply(Qd).multiply(Qp));b.updateMatrixWorld(true);place(f)}
const nn=V();
function self(f,test){let m=0,name='';const S=place(f),by={};for(const c of S)by[c.n]=c;for(let k=0;k<(test?1:5);k++){let any=false;for(const s of['L','R'])for(const part of['fist'+s,'farm'+s]){
  for(const t of TOR){const d=hit(by[part],by[t]);if(part[1]==='a'&&ts<.3&&t!=='head')continue;if(d>m&&k===0){m=d;name=part+'>'+t}if(d>.004&&!test){any=true;swing(f,s,nn.copy(N),d+.003)}}
  if(s==='L')for(const t of['fistR','farmR']){const d=hit(by[part],by[t]);if(d>m&&k===0){m=d;name=part+'>'+t}if(d>.004&&!test){any=true;nn.copy(N);const at=B.clone();swing(f,'L',nn,d/2+.002);A.copy(at);swing(f,'R',nn.multiplyScalar(-1),d/2+.002)}}}if(!any)break}return[m,name]}
return{place,gap,worst,self}})();

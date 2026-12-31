export async function startRace({THREE,loader,R,D,db,uid,nick,offset,skin,template,make,makeClip,mobile,exit}){
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),P=p=>D.ref(db,'race/'+p),now=()=>Date.now()+offset();
const ui=document.createElement('div');ui.id='race';document.body.append(ui);document.body.classList.add('race');
ui.innerHTML=`<style>body.race>:not(canvas):not(#race){display:none!important}#race *{position:fixed;font-weight:900}#race button{font-size:18px;padding:14px;border-radius:40px;background:#262a5ccc}
#rh{left:10px;top:8px}#rc{left:0;right:0;top:25%;text-align:center;font-size:64px;pointer-events:none;white-space:pre-line}#rx{right:10px;top:8px}#rs{right:110px;top:8px}
#rj{left:20px;bottom:20px;width:150px;height:150px;border-radius:50%;background:#262a5c99}#rb{right:130px;bottom:20px;width:90px;height:90px}#ru{right:20px;bottom:90px;width:90px;height:90px}</style>
<div id="rh"></div><div id="rc">Загрузка трассы…</div><button id="rx">Выйти</button><button id="rs" hidden>Старт</button>${mobile?'<div id="rj"></div><button id="rb">Тормоз</button><button id="ru">Прыжок</button>':''}`;
const q=i=>ui.querySelector('#'+i),keys={},joy={x:0,y:0};let off=[],dead=false,S=null;
const key=e=>{keys[e.code]=e.type==='keydown'};addEventListener('keydown',key);addEventListener('keyup',key);
const quit=()=>{dead=true;off.forEach(f=>f());removeEventListener('keydown',key);removeEventListener('keyup',key);D.remove(P('players/'+uid)).catch(()=>{});R.setAnimationLoop(null);try{scene.traverse(o=>o.geometry?.dispose());R.renderLists.dispose()}catch{}ui.remove();document.body.classList.remove('race');exit()};
q('rx').onclick=quit;
const [track,sled]=await Promise.all([loader.loadAsync('./snowmobile-racing-map-textured.glb',e=>e.total&&(q('rc').textContent=`Загрузка трассы ${Math.round(e.loaded/e.total*100)}%`)),loader.loadAsync('./snowmobile.glb')]);if(dead)return;
const scene=new THREE.Scene();scene.background=new THREE.Color('#9fc4ee');scene.fog=new THREE.Fog('#9fc4ee',200,800);
scene.add(new THREE.HemisphereLight('#fff','#667',2.2),track.scene);track.scene.updateMatrixWorld(true);
const cam=new THREE.PerspectiveCamera(65,innerWidth/innerHeight,.5,1500);
// чанки: рельеф режется на квадраты 80 м, дальние не рисуются
const chunks=[],big=[];track.scene.traverse(o=>o.isMesh&&o.geometry.attributes.position.count>20000&&!o.isInstancedMesh&&big.push(o));
for(const o of big){const g0=o.geometry.index?o.geometry.toNonIndexed():o.geometry,p=g0.attributes.position,cells=new Map(),w=V();for(let i=0;i<p.count;i+=3){w.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);const k=Math.floor(w.x/80)+','+Math.floor(w.z/80);let l=cells.get(k);if(!l)cells.set(k,l=[]);l.push(i)}
 const holder=new THREE.Group();holder.name=o.name;o.parent.add(holder);holder.position.copy(o.position);holder.quaternion.copy(o.quaternion);holder.scale.copy(o.scale);
 for(const l of cells.values()){const g=new THREE.BufferGeometry();for(const [n,a] of Object.entries(g0.attributes)){const s=a.itemSize,arr=new a.array.constructor(l.length*3*s);l.forEach((i,j)=>arr.set(a.array.subarray(i*s,(i+3)*s),j*3*s));g.setAttribute(n,new THREE.BufferAttribute(arr,s,a.normalized))}g.computeBoundingSphere();holder.add(new THREE.Mesh(g,o.material))}
 o.removeFromParent();o.geometry.dispose()}
track.scene.updateMatrixWorld(true);track.scene.traverse(o=>{if(!o.isMesh)return;if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();chunks.push([o,o.geometry.boundingSphere.clone().applyMatrix4(o.matrixWorld)])});
const view=mobile?220:600;scene.fog.near=view*.5;scene.fog.far=view;let tick=0;
// маршрут из вершин дороги
const road=track.scene.getObjectByName('Road'),C=[],a=[];road.traverse(o=>{if(o.isMesh){const p=o.geometry.attributes.position;for(let i=0;i<p.count;i++)a.push(V().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld))}});
for(let i=0;i+5<a.length;i+=6)C.push(a.slice(i,i+6).reduce((s,v)=>s.add(v),V()).divideScalar(6));
const hard=[],ice=[],ramps=[];track.scene.children[0].traverse(o=>{const m=/^(Rock|Log|IcePillar|SnowPile|IcePatch|Ramp)(_|\d|$)/.exec(o.name);if(!m)return;const b=new THREE.Box3().setFromObject(o),c=b.getCenter(V()),s=b.getSize(V()),it={c,r:Math.max(s.x,s.z)*.4};(m[1]==='IcePatch'?ice:m[1]==='Ramp'?ramps:hard).push(it)});
const near=(l,p)=>l.find(o=>Math.hypot(p.x-o.c.x,p.z-o.c.z)<o.r+1&&Math.abs(p.y-o.c.y)<5);
const G=new Map(),key4=(x,z)=>x+','+z,corr=new Set(),floor=new Map(),walls=new Map(),add=(m,k,t)=>{let l=m.get(k);if(!l)m.set(k,l=[]);l.push(t)};
for(const c of C)for(let x=-5;x<=5;x++)for(let z=-5;z<=5;z++)corr.add(key4(Math.floor(c.x/4)+x,Math.floor(c.z/4)+z));
track.scene.traverse(o=>{if(!o.isMesh||/Flag|Banner/.test(o.name+o.parent.name))return;const p=o.geometry.attributes.position,ix=o.geometry.index,n=ix?ix.count:p.count;
 const v=[V(),V(),V()],tri=new THREE.Triangle(...v),nr=V(),count=o.isInstancedMesh?o.count:1,M=new THREE.Matrix4();
 for(let q=0;q<count;q++){M.copy(o.matrixWorld);if(o.isInstancedMesh){const I=new THREE.Matrix4();o.getMatrixAt(q,I);M.multiply(I)}
 for(let i=0;i<n;i+=3){for(let j=0;j<3;j++)v[j].fromBufferAttribute(p,ix?ix.getX(i+j):i+j).applyMatrix4(M);
  const x0=Math.floor(Math.min(v[0].x,v[1].x,v[2].x)/4),x1=Math.floor(Math.max(v[0].x,v[1].x,v[2].x)/4),z0=Math.floor(Math.min(v[0].z,v[1].z,v[2].z)/4),z1=Math.floor(Math.max(v[0].z,v[1].z,v[2].z)/4);
  let t;for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){const k=key4(x,z);if(!corr.has(k))continue;if(!t){tri.getNormal(nr);t={a:v[0].clone(),b:v[1].clone(),c:v[2].clone(),f:Math.abs(nr.y)>.55}}add(t.f?floor:walls,k,t)}}}});
const height=(x,z,top)=>{let y=-1e9;for(const {a,b,c} of floor.get(key4(Math.floor(x/4),Math.floor(z/4)))||[]){const d=(b.z-c.z)*(a.x-c.x)+(c.x-b.x)*(a.z-c.z);if(Math.abs(d)<1e-6)continue;const u=((b.z-c.z)*(x-c.x)+(c.x-b.x)*(z-c.z))/d,w=((c.z-a.z)*(x-c.x)+(a.x-c.x)*(z-c.z))/d;if(u<-.01||w<-.01||u+w>1.01)continue;const h=u*a.y+w*b.y+(1-u-w)*c.y;if(h<=top&&h>y)y=h}return y};
function collide(){let hit=false;const gx=Math.floor(pos.x/4),gz=Math.floor(pos.z/4);for(let x=gx-1;x<=gx+1;x++)for(let z=gz-1;z<=gz+1;z++)for(const t of walls.get(key4(x,z))||[]){
 if(Math.max(t.a.y,t.b.y,t.c.y)<pos.y+.6||Math.min(t.a.y,t.b.y,t.c.y)>pos.y+2)continue;
 for(const [a,b] of [[t.a,t.b],[t.b,t.c],[t.c,t.a]]){const ex=b.x-a.x,ez=b.z-a.z,k=THREE.MathUtils.clamp(((pos.x-a.x)*ex+(pos.z-a.z)*ez)/(ex*ex+ez*ez||1),0,1),dx=pos.x-a.x-ex*k,dz=pos.z-a.z-ez*k,d=Math.hypot(dx,dz);
  if(d<1.1&&d>1e-3){pos.x+=dx/d*(1.1-d);pos.z+=dz/d*(1.1-d);const into=(vel.x*dx+vel.z*dz)/d;if(into<0){vel.x-=dx/d*into*1.3;vel.z-=dz/d*into*1.3;if(into<-6)hit=true}}}}
 if(hit)vel.multiplyScalar(.45)}
const box=new THREE.Box3().setFromObject(sled.scene),size=box.getSize(V()),k=3.2/Math.max(size.x,size.z);
const mk=name=>{const g=new THREE.Group(),m=sled.scene.clone();m.scale.multiplyScalar(k);m.position.y=-box.min.y*k;if(size.x>size.z)m.rotation.y=-Math.PI/2;g.add(m);
 if(name){const cv=document.createElement('canvas');cv.width=256;cv.height=48;const x=cv.getContext('2d');x.font='bold 32px sans-serif';x.textAlign='center';x.fillStyle='#14163a';x.fillRect(0,0,256,48);x.fillStyle='#fff';x.fillText(name,128,36);const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(cv)}));s.scale.set(4,.75,1);s.position.y=3;g.add(s)}scene.add(g);g.rider=k0=>{if(g.skin===k0)return;g.skin=k0;template(k0).then(t=>{if(dead||g.skin!==k0)return;
 const pose={Spine:[.25],Head:[-.2],UpperLeg_L:[-1.35],UpperLeg_R:[-1.35],LowerLeg_L:[1.25],LowerLeg_R:[1.25],UpperArm_L:[-1.05],UpperArm_R:[-1.05]};
 const clip=makeClip(t.scene,'Sit',1,[[0,pose],[1,pose]]),o=make(t);o.mixer.stopAllAction();o.mixer.clipAction(clip).play();o.mixer.update(0);
 if(g.man)g.remove(g.man);g.man=o.m;m.updateMatrixWorld(true);const inv=g.matrixWorld.clone().invert();
 const ray=new THREE.Raycaster(g.localToWorld(V(0,6,-.35)),V(0,-1,0)),hit=ray.intersectObject(m,true)[0],seat=hit?hit.point.applyMatrix4(inv).y:size.y*k*.55;
 o.m.position.set(0,0,0);o.m.updateMatrixWorld(true);const hips=o.m.getObjectByName('Hips').getWorldPosition(V());o.m.position.set(-hips.x,seat+.12-hips.y,-.35-hips.z);g.add(o.m)})};return g};
const me=mk();me.rider(skin());const pos=V(),vel=V(),peers=new Map();let head=0,vy=0,idx=0,air=false,start=0,done=false,racing=false;
const at=i=>Math.atan2(C[i+1].x-C[i].x,C[i+1].z-C[i].z);
function grid(n){const i=8-Math.floor(n/3)*2,h=at(i),l=(n%3-1)*5;pos.copy(C[i]).add(V(Math.cos(h)*l,0,-Math.sin(h)*l));head=h;idx=i;vel.set(0,0,0);vy=0;done=false}
grid(0);q('rc').textContent='';q('rs').hidden=false;
off.push(D.onValue(P('players'),s=>{const all=s.val()||{},ids=Object.keys(all);for(const id of ids){if(id===uid)continue;let p=peers.get(id);if(!p){p={g:mk(all[id].n),to:V()};p.g.position.set(all[id].x,all[id].y,all[id].z);peers.set(id,p)}Object.assign(p,all[id]);p.g.rider(all[id].k||'santa');p.to.set(p.x,p.y,p.z);p.got=performance.now()}
 for(const [id,p] of peers)if(!all[id]){scene.remove(p.g);peers.delete(id)}if(now()<start||!start)grid(Math.max(0,[...ids,uid].filter((v,i,l)=>l.indexOf(v)===i).sort().indexOf(uid)))}));
let res;off.push(D.onValue(P('start'),s=>{start=s.val()||0;res?.();q('rc').textContent='';if(start>now()){racing=true;grid([...peers.keys(),uid].sort().indexOf(uid))}else racing=false;
 if(start)res=D.onValue(P('results'),r=>{const l=Object.values(r.val()||{}).filter(e=>e.s===start).sort((a,b)=>a.at-b.at);if(l.length&&done)q('rc').textContent='Результаты\n'+l.map((e,i)=>`${i+1}. ${e.n}  ${((e.at-start)/1000).toFixed(2)} с`).join('\n'),q('rc').style.fontSize='26px'})}));
off.push(()=>res?.());
q('rs').onclick=()=>D.set(P('start'),Math.round(now()+6000)).catch(()=>{q('rc').textContent='Гонка уже идёт'});
D.onDisconnect(P('players/'+uid)).remove();
if(mobile){const j=q('rj'),mv=e=>{const r=j.getBoundingClientRect();joy.x=Math.max(-1,Math.min(1,(e.clientX-r.x-75)/55));joy.y=Math.max(-1,Math.min(1,(e.clientY-r.y-75)/55))};
 j.onpointerdown=e=>{j.setPointerCapture(e.pointerId);mv(e)};j.onpointermove=e=>j.hasPointerCapture(e.pointerId)&&mv(e);j.onpointerup=j.onpointercancel=()=>joy.x=joy.y=0;
 for(const [id,c] of [['rb','KeyS'],['ru','Space']]){const b=q(id);b.onpointerdown=()=>keys[c]=true;b.onpointerup=b.onpointercancel=b.onpointerleave=()=>keys[c]=false}}
const clock=new THREE.Clock();let sent=0,last='';
R.setAnimationLoop(()=>{const dt=Math.min(clock.getDelta(),.033),t=now(),go=!racing||t>=start;
 const gas=go&&!done?(keys.KeyW?1:Math.max(0,-joy.y)):0,brake=go&&keys.KeyS?1:0,steer=(keys.KeyA?1:0)-(keys.KeyD?1:0)-joy.x;
 const f=V(Math.sin(head),0,Math.cos(head)),sp=vel.dot(f),onIce=near(ice,pos);
 head+=steer*dt*1.7*THREE.MathUtils.clamp(sp/10,-1,1);
 const side=vel.clone().addScaledVector(f,-sp).multiplyScalar(Math.exp(-dt*(onIce?.6:3.5)));
 let ns=sp+(gas*22-brake*(sp>0?35:12))*dt;ns*=Math.exp(-dt*(done?2:.4));ns=THREE.MathUtils.clamp(ns,-10,45);
 vel.set(Math.sin(head)*ns,0,Math.cos(head)*ns).add(side);if(!go)vel.set(0,0,0);pos.addScaledVector(vel,dt);
 // ближайшая точка трассы: только рядом с прошлой, поэтому срезать нельзя
 let best=idx,bd=1e9;for(let i=Math.max(0,idx-6);i<Math.min(C.length,idx+7);i++){const d=(C[i].x-pos.x)**2+(C[i].z-pos.z)**2;if(d<bd){bd=d;best=i}}idx=best;
 const c=C[idx],d=Math.sqrt(bd);if(d>12){const out=V(pos.x-c.x,0,pos.z-c.z).normalize();pos.addScaledVector(out,12-d);vel.multiplyScalar(.93)}
 const dir=C[Math.min(idx+1,C.length-1)].clone().sub(C[Math.max(idx-1,0)]);collide();
 const road0=c.y+dir.y*((pos.x-c.x)*dir.x+(pos.z-c.z)*dir.z)/(dir.x**2+dir.z**2||1),found=height(pos.x,pos.z,pos.y+1.6),gy=found>-1e8?found:road0;
 if(!air&&keys.Space&&go){vy=8;air=true}
 if(!air){if(gy<pos.y-.45){air=true}else{vy=THREE.MathUtils.clamp((gy-pos.y)/Math.max(dt,.001),-15,14);pos.y=gy}}
 if(air){vy-=25*dt;pos.y+=vy*dt;if(pos.y<=gy&&vy<=0){pos.y=gy;air=false;vy=0}}
 me.position.copy(pos);me.rotation.y=head;
 if(racing&&go&&!done&&idx>=C.length-4){done=true;D.set(P('results/'+uid),{n:nick(),s:start,at:D.serverTimestamp()}).catch(console.warn)}
 for(const e of peers.values()){const lead=Math.min((performance.now()-e.got)/1000,.3),to=e.to.clone().add(V(Math.sin(e.r)*e.v*lead,0,Math.cos(e.r)*e.v*lead));if(e.g.position.distanceTo(to)>20)e.g.position.copy(to);else e.g.position.lerp(to,1-Math.exp(-dt*10));e.g.rotation.y+=Math.atan2(Math.sin(e.r-e.g.rotation.y),Math.cos(e.r-e.g.rotation.y))*Math.min(1,dt*10)}
 if(performance.now()-sent>100){sent=performance.now();const m={k:skin(),n:nick(),x:+pos.x.toFixed(1),y:+pos.y.toFixed(1),z:+pos.z.toFixed(1),r:+head.toFixed(2),v:+ns.toFixed(1),i:idx},s=JSON.stringify(m);if(s!==last){last=s;D.set(P('players/'+uid),m).catch(console.warn)}}
 const place=1+[...peers.values()].filter(e=>e.i>idx).length;
 q('rh').textContent=`Место ${place}/${peers.size+1} · ${Math.round(idx/C.length*100)}% · ${Math.round(Math.abs(ns)*3.6)} км/ч`+(racing&&go&&!done?` · ${((t-start)/1000).toFixed(1)} с`:'');
 if(racing&&!done){const left=Math.ceil((start-t)/1000);q('rc').textContent=left>0?(left>3?'Приготовьтесь':left):t-start<1000?'GO!':''}
 if((tick-=dt)<=0){tick=.3;for(const [o,s] of chunks)o.visible=Math.hypot(s.center.x-pos.x,s.center.z-pos.z)<view+s.radius}
 cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();cam.position.lerp(pos.clone().add(V(-Math.sin(head)*9,4.5,-Math.cos(head)*9)),1-Math.exp(-dt*6));cam.lookAt(pos.x,pos.y+1.5,pos.z);R.render(scene,cam)});
}

export async function startRace({THREE,loader,R,D,db,uid,nick,offset,mobile,exit}){
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),P=p=>D.ref(db,'race/'+p),now=()=>Date.now()+offset();
const ui=document.createElement('div');ui.id='race';document.body.append(ui);document.body.classList.add('race');
ui.innerHTML=`<style>body.race>:not(canvas):not(#race){display:none!important}#race *{position:fixed;font-weight:900}#race button{font-size:18px;padding:14px;border-radius:40px;background:#262a5ccc}
#rh{left:10px;top:8px}#rc{left:0;right:0;top:25%;text-align:center;font-size:64px;pointer-events:none;white-space:pre-line}#rx{right:10px;top:8px}#rs{right:110px;top:8px}
#rj{left:20px;bottom:20px;width:150px;height:150px;border-radius:50%;background:#262a5c99}#rb{right:130px;bottom:20px;width:90px;height:90px}#ru{right:20px;bottom:90px;width:90px;height:90px}</style>
<div id="rh"></div><div id="rc">Загрузка трассы…</div><button id="rx">Выйти</button><button id="rs">Старт</button>${mobile?'<div id="rj"></div><button id="rb">Тормоз</button><button id="ru">Прыжок</button>':''}`;
const q=i=>ui.querySelector('#'+i),keys={},joy={x:0,y:0};let off=[],dead=false,S=null;
const key=e=>{keys[e.code]=e.type==='keydown'};addEventListener('keydown',key);addEventListener('keyup',key);
const quit=()=>{dead=true;off.forEach(f=>f());removeEventListener('keydown',key);removeEventListener('keyup',key);D.remove(P('players/'+uid)).catch(()=>{});R.setAnimationLoop(null);ui.remove();document.body.classList.remove('race');exit()};
q('rx').onclick=quit;
const [track,sled]=await Promise.all([loader.loadAsync('./snowmobile-racing-map-textured.glb'),loader.loadAsync('./snowmobile.glb')]);if(dead)return;
const scene=new THREE.Scene();scene.background=new THREE.Color('#9fc4ee');scene.fog=new THREE.Fog('#9fc4ee',200,800);
scene.add(new THREE.HemisphereLight('#fff','#667',2.2),track.scene);track.scene.updateMatrixWorld(true);
const cam=new THREE.PerspectiveCamera(65,innerWidth/innerHeight,.5,1500);
// маршрут из вершин дороги
const road=track.scene.getObjectByName('Road'),C=[],a=[];road.traverse(o=>{if(o.isMesh){const p=o.geometry.attributes.position;for(let i=0;i<p.count;i++)a.push(V().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld))}});
for(let i=0;i+5<a.length;i+=6)C.push(a.slice(i,i+6).reduce((s,v)=>s.add(v),V()).divideScalar(6));
const hard=[],ice=[],ramps=[];track.scene.children[0].traverse(o=>{const m=/^(Rock|Log|IcePillar|SnowPile|IcePatch|Ramp)(_|\d|$)/.exec(o.name);if(!m)return;const b=new THREE.Box3().setFromObject(o),c=b.getCenter(V()),s=b.getSize(V()),it={c,r:Math.max(s.x,s.z)*.4};(m[1]==='IcePatch'?ice:m[1]==='Ramp'?ramps:hard).push(it)});
const near=(l,p)=>l.find(o=>Math.hypot(p.x-o.c.x,p.z-o.c.z)<o.r+1&&Math.abs(p.y-o.c.y)<5);
const box=new THREE.Box3().setFromObject(sled.scene),size=box.getSize(V()),k=3.2/Math.max(size.x,size.z);
const mk=name=>{const g=new THREE.Group(),m=sled.scene.clone();m.scale.multiplyScalar(k);m.position.y=-box.min.y*k;if(size.x>size.z)m.rotation.y=-Math.PI/2;g.add(m);
 if(name){const cv=document.createElement('canvas');cv.width=256;cv.height=48;const x=cv.getContext('2d');x.font='bold 32px sans-serif';x.textAlign='center';x.fillStyle='#14163a';x.fillRect(0,0,256,48);x.fillStyle='#fff';x.fillText(name,128,36);const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(cv)}));s.scale.set(4,.75,1);s.position.y=3;g.add(s)}scene.add(g);return g};
const me=mk(),pos=V(),vel=V(),peers=new Map();let head=0,vy=0,idx=0,air=false,start=0,done=false,racing=false;
const at=i=>Math.atan2(C[i+1].x-C[i].x,C[i+1].z-C[i].z);
function grid(n){const i=8-Math.floor(n/3)*2,h=at(i),l=(n%3-1)*5;pos.copy(C[i]).add(V(Math.cos(h)*l,0,-Math.sin(h)*l));head=h;idx=i;vel.set(0,0,0);vy=0;done=false}
grid(0);
off.push(D.onValue(P('players'),s=>{const all=s.val()||{},ids=Object.keys(all);for(const id of ids){if(id===uid)continue;let p=peers.get(id);if(!p){p={g:mk(all[id].n),to:V()};p.g.position.set(all[id].x,all[id].y,all[id].z);peers.set(id,p)}Object.assign(p,all[id]);p.to.set(p.x,p.y,p.z);p.got=performance.now()}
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
 const o=near(hard,pos);if(o){const out=V(pos.x-o.c.x,0,pos.z-o.c.z).normalize();pos.copy(V(o.c.x,pos.y,o.c.z).addScaledVector(out,o.r+1.05));vel.multiplyScalar(.35)}
 const n=C[Math.min(idx+1,C.length-1)],p=C[Math.max(idx-1,0)],dir=n.clone().sub(p),gy=c.y+dir.y*((pos.x-c.x)*dir.x+(pos.z-c.z)*dir.z)/(dir.x**2+dir.z**2||1);
 if(!air&&((keys.Space&&go)||(near(ramps,pos)&&ns>12))){vy=keys.Space?8:ns*.35;air=true}
 if(air){vy-=25*dt;pos.y+=vy*dt;if(pos.y<=gy){pos.y=gy;air=false;vy=0}}else pos.y=gy;
 me.position.copy(pos);me.rotation.y=head;
 if(racing&&go&&!done&&idx>=C.length-4){done=true;D.set(P('results/'+uid),{n:nick(),s:start,at:D.serverTimestamp()}).catch(console.warn)}
 for(const e of peers.values()){const lead=Math.min((performance.now()-e.got)/1000,.3),to=e.to.clone().add(V(Math.sin(e.r)*e.v*lead,0,Math.cos(e.r)*e.v*lead));if(e.g.position.distanceTo(to)>20)e.g.position.copy(to);else e.g.position.lerp(to,1-Math.exp(-dt*10));e.g.rotation.y+=Math.atan2(Math.sin(e.r-e.g.rotation.y),Math.cos(e.r-e.g.rotation.y))*Math.min(1,dt*10)}
 if(performance.now()-sent>100){sent=performance.now();const m={n:nick(),x:+pos.x.toFixed(1),y:+pos.y.toFixed(1),z:+pos.z.toFixed(1),r:+head.toFixed(2),v:+ns.toFixed(1),i:idx},s=JSON.stringify(m);if(s!==last){last=s;D.set(P('players/'+uid),m).catch(console.warn)}}
 const place=1+[...peers.values()].filter(e=>e.i>idx).length;
 q('rh').textContent=`Место ${place}/${peers.size+1} · ${Math.round(idx/C.length*100)}% · ${Math.round(Math.abs(ns)*3.6)} км/ч`+(racing&&go&&!done?` · ${((t-start)/1000).toFixed(1)} с`:'');
 if(racing&&!done){const left=Math.ceil((start-t)/1000);q('rc').textContent=left>0?(left>3?'Приготовьтесь':left):t-start<1000?'GO!':''}
 cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();cam.position.lerp(pos.clone().add(V(-Math.sin(head)*9,4.5,-Math.cos(head)*9)),1-Math.exp(-dt*6));cam.lookAt(pos.x,pos.y+1.5,pos.z);R.render(scene,cam)});
}

export async function startSurvival({THREE,loader,R,D,db,uid,nick,offset,mobile,skin,template,make,exit}){
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),P=p=>D.ref(db,'surv/'+p),now=()=>Date.now()+offset();
const ui=document.createElement('div');ui.id='race';document.body.append(ui);document.body.classList.add('race');
ui.innerHTML=`<style>body.race>:not(canvas):not(#race){display:none!important}#race *{position:fixed;font-weight:900}#race button{border-radius:40px;background:#262a5ccc}</style><div id="h" style="left:10px;top:8px"></div><div id="c" style="left:0;right:0;top:22%;text-align:center;font-size:26px;white-space:pre-line;pointer-events:none">Загрузка…</div><button id="x" style="right:10px;top:8px">Выйти</button>${mobile?'<div id="j" style="left:20px;bottom:20px;width:140px;height:140px;border-radius:50%;background:#262a5c99"></div><button id="ju" style="right:30px;bottom:40px;width:100px;height:100px">Прыжок</button>':''}`;
const q=i=>ui.querySelector('#'+i),off=[],keys={},joy={x:0,y:0},cv=R.domElement;let dead=false,scene;
const listen=(el,ev,f)=>{el.addEventListener(ev,f);off.push(()=>el.removeEventListener(ev,f))};
q('x').onclick=()=>{dead=true;off.forEach(f=>f());D.remove(P('players/'+uid)).catch(()=>{});R.setAnimationLoop(null);scene?.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.userData.own){o.geometry.dispose();[].concat(o.material).forEach(m=>m.dispose())}});R.renderLists.dispose();ui.remove();document.body.classList.remove('race');exit()};
const fail=e=>q('c').textContent='Ошибка: '+String(e.message||e.reason?.message||e).slice(0,120);
const glb=await loader.loadAsync('./winter_survival_arena.glb',e=>e.total&&(q('c').textContent=`Загрузка арены ${Math.round(e.loaded/e.total*100)}%`));if(dead)return;
R.setPixelRatio(mobile?.75:Math.min(devicePixelRatio,1.5));
scene=new THREE.Scene();scene.background=new THREE.Color('#1b2458');scene.add(new THREE.HemisphereLight('#fff','#667',2.4),glb.scene);glb.scene.updateMatrixWorld(true);
glb.scene.traverse(o=>{if(o.isMesh)o.userData.own=true});
// плитки → InstancedMesh: сотни объектов рисуются несколькими вызовами
const tiles=[],groups=new Map(),list=[];glb.scene.traverse(o=>o.userData.type==='tile'&&list.push(o));
for(const o of list){const t={k:`${o.userData.layer}_${o.userData.q}_${o.userData.r}`,p:o.getWorldPosition(V()),ice:!!(o.userData.ice),parts:[],at:0};t.top=new THREE.Box3().setFromObject(o).max.y;
 o.traverse(m=>{if(!m.isMesh)return;const id=m.geometry.uuid+m.material.uuid;let g=groups.get(id);if(!g)groups.set(id,g={m,l:[]});t.parts.push([id,g.l.length,m.matrixWorld.clone()]);g.l.push(m.matrixWorld.clone())});o.visible=false;tiles.push(t)}
for(const g of groups.values()){g.i=new THREE.InstancedMesh(g.m.geometry,g.m.material,g.l.length);g.l.forEach((m,i)=>g.i.setMatrixAt(i,m));g.i.frustumCulled=false;g.i.userData.own=true;scene.add(g.i)}
const set=(t,drop)=>{for(const [id,i,m] of t.parts){const x=m.clone();if(drop<0)x.makeScale(0,0,0);else x.elements[13]-=drop;const im=groups.get(id).i;im.setMatrixAt(i,x);im.instanceMatrix.needsUpdate=true}};
const tops=Math.max(...tiles.map(t=>t.top)),low=Math.min(...tiles.map(t=>t.top)),start=tiles.filter(t=>t.top>tops-.5);
const byKey=new Map(tiles.map(t=>[t.k,t])),gone=new Set();
const snowP=new Float32Array(mobile?600:1800).map((v,i)=>i%3===1?Math.random()*20+low:(Math.random()-.5)*40),sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(snowP,3));const snow=new THREE.Points(sg,new THREE.PointsMaterial({color:'#fff',size:.12}));snow.userData.own=true;snow.frustumCulled=false;scene.add(snow);
const cam=new THREE.PerspectiveCamera(65,1,.3,200),me=new THREE.Group(),pos=V(),peers=new Map();scene.add(me);
const dress=(g,k)=>{if(g.k===k)return;g.k=k;template(k).then(t=>{if(g.k!==k)return;const o=make(t);if(g.o)g.remove(g.o.m);g.o=o;g.cur=null;g.add(o.m)})};
const play=(g,n,dt)=>{const o=g.o;if(!o)return;if(g.cur!==n&&o.acts[n]){o.acts[n].reset().fadeIn(.1).play();o.acts[g.cur]?.fadeOut(.1);g.cur=n}o.mixer.update(dt)};
let round=null,out=0,vx=0,vz=0,vy=0,ground=false,yaw=0,pitch=.6,offTiles=null,winAt=0;
const spawn=()=>{const h=[...uid].reduce((s,c)=>s+c.charCodeAt(0),0),t=start[(h*7)%start.length];pos.set(t.p.x,t.top+.1,t.p.z);vx=vz=vy=0};spawn();dress(me,skin());
off.push(D.onValue(P('round'),s=>{const r=s.val();if(r?.id===round?.id)return;round=r;winAt=0;offTiles?.();gone.clear();tiles.forEach(t=>{t.at=0;set(t,0)});spawn();if(r)offTiles=D.onChildAdded(P('tiles/'+r.id),c=>{const t=byKey.get(c.key);if(t)t.at=c.val()})},fail));off.push(()=>offTiles?.());
off.push(D.onValue(P('players'),s=>{const all=s.val()||{};for(const [id,d] of Object.entries(all)){if(id===uid)continue;let e=peers.get(id);if(!e){e={g:new THREE.Group()};e.g.position.set(d.x,d.y,d.z);scene.add(e.g);peers.set(id,e)}Object.assign(e,d);dress(e.g,d.k)}for(const [id,e] of peers)if(!all[id]){scene.remove(e.g);peers.delete(id)}},fail));
D.onDisconnect(P('players/'+uid)).remove();
listen(window,'keydown',e=>keys[e.code]=1);listen(window,'keyup',e=>keys[e.code]=0);
let last=null;listen(cv,'pointerdown',e=>last=[e.pointerId,e.clientX,e.clientY]);listen(window,'pointerup',()=>last=null);
listen(cv,'pointermove',e=>{if(last&&e.pointerId===last[0]){yaw-=(e.clientX-last[1])*.006;pitch=THREE.MathUtils.clamp(pitch+(e.clientY-last[2])*.005,.15,1.3);last=[e.pointerId,e.clientX,e.clientY]}});
if(mobile){const j=q('j'),mv=e=>{const r=j.getBoundingClientRect();joy.x=Math.max(-1,Math.min(1,(e.clientX-r.x-70)/50));joy.y=Math.max(-1,Math.min(1,(e.clientY-r.y-70)/50))};j.onpointerdown=e=>{j.setPointerCapture(e.pointerId);mv(e)};j.onpointermove=e=>j.hasPointerCapture(e.pointerId)&&mv(e);j.onpointerup=j.onpointercancel=()=>joy.x=joy.y=0;q('ju').onpointerdown=()=>keys.Space=1;q('ju').onpointerup=q('ju').onpointercancel=()=>keys.Space=0}
const clock=new THREE.Clock();let sent=0,prev='',fps=0,frames=0,sec=0;
R.setAnimationLoop(()=>{const raw=clock.getDelta(),dt=Math.min(raw,.033),t=now();frames++;sec+=raw;if(sec>=1){fps=Math.round(frames/sec);frames=sec=0}
 const live=round&&t>=round.at+5000,playing=round&&round.p?.[uid]&&out!==round.id,watch=live&&!playing;
 let x=(keys.KeyD||0)-(keys.KeyA||0)+joy.x,z=(keys.KeyW||0)-(keys.KeyS||0)-joy.y;const l=Math.hypot(x,z);if(l>1){x/=l;z/=l}
 let under=null;for(const e of tiles)if(!gone.has(e.k)&&e.top<=pos.y+.3&&(!under||e.top>under.top)&&(e.p.x-pos.x)**2+(e.p.z-pos.z)**2<1.02)under=e;
 const s=Math.sin(yaw),c=Math.cos(yaw),k=1-Math.exp(-dt*(under?.ice&&ground?1.2:10));vx+=((x*c-z*s)*5-vx)*k;vz+=((-x*s-z*c)*5-vz)*k;
 if(!watch){pos.x+=vx*dt;pos.z+=vz*dt;if(keys.Space&&ground){vy=7;ground=false}vy-=20*dt;const y=pos.y+vy*dt;if(under&&vy<=0&&y<=under.top){pos.y=under.top;vy=0;ground=true;if(live&&playing&&!under.at&&!under.sent){under.sent=round.id;D.set(P(`tiles/${round.id}/${under.k}`),D.serverTimestamp()).catch(()=>{})}}else{pos.y=y;ground=false}
  if(pos.y<low-8){if(live&&playing)out=round.id;else spawn()}}
 for(const e of tiles)if(e.at&&!gone.has(e.k)){const a=(t-e.at)/700;if(a>=1){gone.add(e.k);set(e,-1)}else set(e,Math.max(0,a)*.25)}
 if(l>.1)me.rotation.y=Math.atan2(vx,vz);me.position.copy(pos);me.visible=!watch;play(me,!ground?'Jump':l>.1?'Run':'Idle',dt);
 for(const e of peers.values()){e.g.position.lerp(V(e.x,e.y,e.z),1-Math.exp(-dt*12));e.g.rotation.y=e.r;e.g.visible=!(round&&e.o===round.id);play(e.g,e.a,dt)}
 const ids=Object.keys(round?.p||{}).filter(i=>i===uid||peers.has(i)),alive=ids.filter(i=>i===uid?out!==round.id:peers.get(i).o!==round.id),over=live&&alive.length<=(ids.length>1?1:0);
 if(!peers.size&&(!live||over))q('c').textContent='Ожидание игроков… 1/2';else if(over){q('c').textContent='Победитель: '+(alive[0]?(alive[0]===uid?nick():peers.get(alive[0]).n):'нет')}else if(round&&!live)q('c').textContent='Старт через '+Math.ceil((round.at+5000-t)/1000);else q('c').textContent=watch?'Вы наблюдаете до конца раунда':'';
 if(peers.size&&(!round||over||(live&&!ids.length)||t-round.at>180000)){winAt||=t;if(t-winAt>(round?5000:1000)&&(!round||t-round.at>15000)){winAt=t;const p={[uid]:true};for(const id of peers.keys())p[id]=true;D.set(P('round'),{id:(round?.id||0)+1,at:D.serverTimestamp(),p}).catch(()=>{})}}else winAt=0;
 q('h').textContent=`FPS ${fps} · В игре ${alive.length}/${ids.length||peers.size+1}`;
 if(performance.now()-sent>100){sent=performance.now();const m={n:nick(),k:skin(),x:+pos.x.toFixed(2),y:+pos.y.toFixed(2),z:+pos.z.toFixed(2),r:+me.rotation.y.toFixed(2),a:!ground?'Jump':l>.1?'Run':'Idle',o:out},j=JSON.stringify(m);if(j!==prev){prev=j;D.set(P('players/'+uid),m).catch(fail)}}
 for(let i=1;i<snowP.length;i+=3){snowP[i]-=dt*1.5;if(snowP[i]<low)snowP[i]=low+20}sg.attributes.position.needsUpdate=true;
 cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();cam.position.set(pos.x+Math.sin(yaw)*Math.cos(pitch)*8,pos.y+1+Math.sin(pitch)*8,pos.z+Math.cos(yaw)*Math.cos(pitch)*8);cam.lookAt(pos.x,pos.y+1,pos.z);R.render(scene,cam)});
}

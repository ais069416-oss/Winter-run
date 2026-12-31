export async function startShooter({THREE,loader,R,D,db,uid,nick,offset,mobile,skin,template,make,exit}){
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),P=p=>D.ref(db,'shoot/'+p),now=()=>Date.now()+offset();
const ui=document.createElement('div');ui.id='race';document.body.append(ui);document.body.classList.add('race');
const btn=(i,t,r,b)=>`<button id="${i}" style="right:${r}px;bottom:${b}px;width:76px;height:76px">${t}</button>`;
ui.innerHTML=`<style>body.race>:not(canvas):not(#race){display:none!important}#race *{position:fixed;font-weight:900}#race button{border-radius:40px;background:#262a5ccc;font-size:14px;padding:8px}</style>
<div id="h" style="left:10px;top:8px;white-space:pre-line"></div><div id="c" style="left:0;right:0;top:20%;text-align:center;white-space:pre-line;font-size:24px;pointer-events:none">Загрузка…</div><div style="left:50%;top:50%;translate:-50% -50%;font-size:28px;pointer-events:none">+</div><button id="x" style="right:10px;top:8px">Выйти</button>
${mobile?'<div id="j" style="left:20px;bottom:20px;width:140px;height:140px;border-radius:50%;background:#262a5c99"></div>'+btn('fire','Огонь',20,100)+btn('gr','Граната',110,20)+btn('sw','Смена',110,110)+btn('rl','Заряд',200,20):''}`;
const q=i=>ui.querySelector('#'+i),off=[],keys={},joy={x:0,y:0},cv=R.domElement;let dead=false,yaw=0,pitch=.1,firing=false,weapon=1,ammo=8,spare=24,nades=3,cool=0,reload=0,shots=0,throws=0,hpAll={},round=null,endAt=0;
const listen=(el,ev,f)=>{el.addEventListener(ev,f);off.push(()=>el.removeEventListener(ev,f))};
q('x').onclick=()=>{dead=true;off.forEach(f=>f());D.remove(P('players/'+uid)).catch(()=>{});document.exitPointerLock?.();R.setAnimationLoop(null);ui.remove();document.body.classList.remove('race');exit()};
const names=['winter_desert_v2','snow_launcher','ice_knife','snow_grenade','ice_explosion'];
const [world,gun,knife,nade,boom]=(await Promise.all(names.map(n=>loader.loadAsync('./'+n+'.glb',e=>n===names[0]&&e.total&&(q('c').textContent=`Загрузка ${Math.round(e.loaded/e.total*100)}%`))))).map(g=>g.scene);if(dead)return;
const fit=(o,s)=>{const b=new THREE.Box3().setFromObject(o),d=b.getSize(V()),g=new THREE.Group(),m=o.clone(),k=s/Math.max(d.x,d.y,d.z);m.scale.multiplyScalar(k);m.position.copy(b.getCenter(V())).multiplyScalar(-k);g.add(m);return g};
const scene=new THREE.Scene();scene.background=new THREE.Color('#bcd8f5');scene.add(new THREE.HemisphereLight('#fff','#776',2.2),world);world.updateMatrixWorld(true);
const cam=new THREE.PerspectiveCamera(65,1,.2,500),ray=new THREE.Raycaster();
const hitWorld=(from,dir,far)=>{ray.set(from,dir);ray.far=far;return ray.intersectObject(world,true)[0]};
const spawns=[];world.traverse(o=>{if(/^SPAWN_[AB]_\d/.test(o.name))spawns.push(o.getWorldPosition(V()))});
const me=new THREE.Group(),pos=V(),peers=new Map(),fx=[];scene.add(me);let vy=0,ground=true,anim='Idle';
const dress=(g,k)=>{if(g.k===k)return;g.k=k;template(k).then(t=>{if(g.k!==k)return;const o=make(t);if(g.o)g.remove(g.o.m);g.o=o;g.cur=null;g.add(o.m)})};
const hold=(g,w)=>{if(g.w===w)return;g.w=w;g.remove(g.tool);g.tool=fit(w===1?gun:knife,w===1?.9:.7);g.tool.position.set(-.45,1,.35);g.add(g.tool)};
const play=(g,n,dt)=>{const o=g.o;if(!o)return;if(g.cur!==n&&o.acts[n]){o.acts[n].reset().fadeIn(.1).play();o.acts[g.cur]?.fadeOut(.1);g.cur=n}o.mixer.update(dt)};
const spawn=()=>{pos.copy(spawns[Math.floor(Math.random()*spawns.length)]||V());yaw=Math.atan2(pos.x,pos.z);vy=0;ammo=8;spare=24;nades=3};spawn();dress(me,skin());
const items=[[0,0],[15,12],[-15,-12],[20,-15],[-20,15],[0,25]].map(([x,z],i)=>{const h=hitWorld(V(x,40,z),V(0,-1,0),80),g=fit(i%2?nade:gun,1.2);g.position.set(x,(h?h.point.y:0)+1,z);scene.add(g);return{g,at:0}});
off.push(D.onValue(P('items'),s=>{const v=s.val()||{};items.forEach((it,i)=>it.at=v[i]?.at||0)}));
const reset=()=>{if(round&&hpAll[uid]?.rd!==round.id)D.set(P('hp/'+uid),{v:100,rd:round.id}).then(spawn).catch(console.warn)};
off.push(D.onValue(P('hp'),s=>{hpAll=s.val()||{}}),D.onValue(P('round'),s=>{round=s.val();endAt=0;if(!round)D.set(P('round'),{id:1,at:D.serverTimestamp()}).catch(()=>{});else reset()}));
const hurt=(id,n)=>D.runTransaction(P('hp/'+id),c=>c===null?c:c.v>0&&c.rd===round.id?{v:Math.max(0,c.v-n),rd:c.rd,by:uid}:undefined).catch(console.warn);
const shoot=(from,dir,grenade,mine)=>{const g=fit(grenade?nade:new THREE.Mesh(new THREE.SphereGeometry(.2,8,6),new THREE.MeshBasicMaterial({color:'#fff'})),grenade?.6:.35);g.position.copy(from);scene.add(g);fx.push({g,v:dir.clone().multiplyScalar(grenade?17:38).add(V(0,grenade?6:0,0)),grenade,mine,t:grenade?1.6:1.5})};
const explode=(p,mine)=>{const g=fit(boom,2);g.position.copy(p);scene.add(g);fx.push({g,boom:true,t:.6});if(mine)for(const [id,e] of peers){const d=e.g.position.distanceTo(p);if(d<6)hurt(id,Math.round(50-d*5))}};
off.push(D.onValue(P('players'),s=>{const all=s.val()||{};for(const [id,d] of Object.entries(all)){if(id===uid)continue;let e=peers.get(id);if(!e){e={g:new THREE.Group(),s:d.s,t:d.t};e.g.position.set(d.x,d.y,d.z);scene.add(e.g);peers.set(id,e)}
 const from=V(d.x,d.y+1.4,d.z),dir=V(d.dx,d.dy,d.dz);if(d.s!==e.s&&d.w===1)shoot(from,dir);if(d.t!==e.t)shoot(from,dir,true);Object.assign(e,d);dress(e.g,d.k);hold(e.g,d.w)}
 for(const [id,e] of peers)if(!all[id]){scene.remove(e.g);peers.delete(id)}}));
D.onDisconnect(P('players/'+uid)).remove();
const alive=()=>hpAll[uid]?.v>0&&hpAll[uid].rd===round?.id;
const aim=()=>V(-Math.sin(yaw)*Math.cos(pitch),-Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
const muzzle=()=>pos.clone().add(V(0,1.4,0)),toAim=()=>cam.position.clone().addScaledVector(aim(),35).sub(muzzle()).normalize();
const attack=()=>{if(!alive()||cool>0||reload>0)return;if(weapon===1){if(!ammo)return recharge();ammo--;shots++;cool=.35;shoot(muzzle(),toAim(),false,true)}else{shots++;cool=.7;const f=aim().setY(0).normalize();for(const [id,e] of peers){const d=e.g.position.clone().sub(pos);if(d.length()<2.4&&d.setY(0).normalize().dot(f)>.4)hurt(id,35)}}};
const recharge=()=>{if(reload<=0&&ammo<8&&spare)reload=1.4},grenade=()=>{if(alive()&&nades){nades--;throws++;shoot(muzzle(),toAim(),true,true)}},swap=()=>weapon=3-weapon;
listen(window,'keydown',e=>{keys[e.code]=1;if(e.code==='KeyG'&&!e.repeat)grenade();if(e.code==='Digit1')weapon=1;if(e.code==='Digit2')weapon=2;if(e.code==='KeyR')recharge()});listen(window,'keyup',e=>keys[e.code]=0);
const look=(x,y)=>{yaw-=x*.005;pitch=THREE.MathUtils.clamp(pitch+y*.005,-.6,.9)};let last=null;
listen(cv,'pointerdown',e=>{if(e.pointerType==='mouse'){cv.requestPointerLock?.();if(!e.button)firing=true}else last=[e.pointerId,e.clientX,e.clientY]});
listen(cv,'pointermove',e=>{if(last&&e.pointerId===last[0]){look(e.clientX-last[1],e.clientY-last[2]);last=[e.pointerId,e.clientX,e.clientY]}});
listen(window,'mousemove',e=>{if(document.pointerLockElement)look(e.movementX,e.movementY)});listen(window,'pointerup',e=>{if(e.pointerType==='mouse')firing=false});
if(mobile){const j=q('j'),mv=e=>{const r=j.getBoundingClientRect();joy.x=Math.max(-1,Math.min(1,(e.clientX-r.x-70)/50));joy.y=Math.max(-1,Math.min(1,(e.clientY-r.y-70)/50))};
 j.onpointerdown=e=>{j.setPointerCapture(e.pointerId);mv(e)};j.onpointermove=e=>j.hasPointerCapture(e.pointerId)&&mv(e);j.onpointerup=j.onpointercancel=()=>joy.x=joy.y=0;
 q('fire').onpointerdown=()=>firing=true;q('fire').onpointerup=q('fire').onpointercancel=()=>firing=false;q('gr').onpointerdown=grenade;q('sw').onpointerdown=swap;q('rl').onpointerdown=recharge}
const clock=new THREE.Clock();let sent=0,prev='',knifeT=0;
R.setAnimationLoop(()=>{const dt=Math.min(clock.getDelta(),.033);cool-=dt;if(reload>0&&(reload-=dt)<=0){const n=Math.min(8-ammo,spare);ammo+=n;spare-=n}if(firing)attack();
 let x=(keys.KeyD||0)-(keys.KeyA||0)+joy.x,z=(keys.KeyW||0)-(keys.KeyS||0)-joy.y;const l=Math.hypot(x,z);if(l>1){x/=l;z/=l}
 const s=Math.sin(yaw),c=Math.cos(yaw),move=V(x*c-z*s,0,-x*s-z*c).multiplyScalar(alive()?6*dt:0),len=move.length();
 if(len>1e-4){const dir=move.clone().normalize();if(![.5,1.3].some(h=>hitWorld(pos.clone().add(V(0,h,0)),dir,len+.45)))pos.add(move)}
 if(keys.Space&&ground&&alive())vy=7;vy-=20*dt;const g=hitWorld(pos.clone().add(V(0,.6,0)),V(0,-1,0),.65+Math.max(-vy*dt,0));if(g&&vy<=0){pos.y=g.point.y;vy=0;ground=true}else{pos.y+=vy*dt;ground=false}if(pos.y<-30)spawn();
 me.position.copy(pos);me.rotation.y=yaw+Math.PI;me.visible=alive();hold(me,weapon);anim=weapon===2&&cool>.3?'Punch':len>0?'Run':'Idle';play(me,anim,dt);
 for(const [id,e] of peers){const to=V(e.x,e.y,e.z);e.g.position.lerp(to,1-Math.exp(-dt*12));e.g.rotation.y=e.r;e.g.visible=hpAll[id]?.v>0&&hpAll[id].rd===round?.id;play(e.g,e.a,dt)}
 for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.t-=dt;if(f.boom)f.g.scale.addScalar(dt*7);else{if(f.grenade)f.v.y-=18*dt;const step=f.v.clone().multiplyScalar(dt),wall=hitWorld(f.g.position,step.clone().normalize(),step.length());
   if(wall){if(f.grenade)f.v.set(0,0,0);else f.t=0}else f.g.position.add(step);
   if(!f.grenade&&f.mine)for(const [id,e] of peers)if(e.g.visible&&e.g.position.clone().add(V(0,1,0)).distanceTo(f.g.position)<.9){hurt(id,20);f.t=0;break}}
  if(f.t<=0){scene.remove(f.g);fx.splice(i,1);if(f.grenade)explode(f.g.position,f.mine)}}
 items.forEach((it,i)=>{it.g.visible=now()-it.at>20000;it.g.rotation.y+=dt;if(it.g.visible&&alive()&&it.g.position.distanceTo(muzzle())<1.8&&!it.busy){it.busy=true;D.set(P('items/'+i),{by:uid,at:D.serverTimestamp()}).then(()=>i%2?nades=Math.min(5,nades+1):spare+=16).catch(()=>{}).finally(()=>it.busy=false)}});
 if(performance.now()-sent>100){sent=performance.now();const d=toAim(),m={n:nick(),k:skin(),x:+pos.x.toFixed(2),y:+pos.y.toFixed(2),z:+pos.z.toFixed(2),r:+me.rotation.y.toFixed(2),a:anim,w:weapon,s:shots,t:throws,dx:+d.x.toFixed(2),dy:+d.y.toFixed(2),dz:+d.z.toFixed(2)},j=JSON.stringify(m);if(j!==prev){prev=j;D.set(P('players/'+uid),m).catch(console.warn)}}
 const ids=[uid,...peers.keys()],inR=ids.filter(i=>hpAll[i]?.rd===round?.id),live=inR.filter(i=>hpAll[i].v>0),kills=id=>Object.values(hpAll).filter(h=>h.rd===round?.id&&h.v<=0&&h.by===id).length,over=inR.length>1&&live.length<2;
 q('h').textContent=`Здоровье ${alive()?hpAll[uid].v:0}\n${weapon===1?`Снегомёт ${ammo}/${spare}${reload>0?' (перезарядка)':''}`:'Ледяной нож'}\nГранаты ${nades}\nУстранения ${kills(uid)}`;
 q('c').textContent=over?'Итоги раунда\n'+inR.sort((a,b)=>kills(b)-kills(a)).map(i=>`${i===uid?nick():peers.get(i).n}: ${kills(i)}${hpAll[i].v>0?' (выжил)':''}`).join('\n'):alive()?'':'Вы выбыли до конца раунда';
 if(over){endAt||=now();if(now()-endAt>8000&&now()-round.at>16000){endAt=now();D.set(P('round'),{id:round.id+1,at:D.serverTimestamp()}).catch(()=>{})}}
 const head=pos.clone().add(V(0,1.8,0)),back=aim().negate(),h=hitWorld(head,back,4);cam.position.copy(head).addScaledVector(back,h?Math.max(.5,h.distance-.3):4);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();cam.lookAt(cam.position.clone().add(aim()));R.render(scene,cam)});
}

// общая основа: загрузка, игроки, раунды, управление, выгрузка
export async function base({THREE,loader,R,D,db,uid,nick,offset,mobile,skin,template,make,exit},root,file,buttons){
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),P=p=>D.ref(db,root+'/'+p),now=()=>Date.now()+offset();
const ui=document.createElement('div');ui.id='race';document.body.append(ui);document.body.classList.add('race');
ui.innerHTML=`<style>body.race>:not(canvas):not(#race){display:none!important}#race *{position:fixed;font-weight:900}#race button{border-radius:40px;background:#262a5ccc}</style><div id="h" style="left:10px;top:8px;white-space:pre-line"></div><div id="c" style="left:0;right:0;top:22%;text-align:center;font-size:26px;white-space:pre-line;pointer-events:none;text-shadow:0 2px 6px #000">Загрузка…</div><button id="x" style="right:10px;top:8px">Выйти</button>${mobile?'<div id="j" style="left:20px;bottom:20px;width:140px;height:140px;border-radius:50%;background:#262a5c99"></div>':''}`;
const g={THREE,V,P,D,uid,nick,now,ui,keys:{},joy:{x:0,y:0},peers:new Map(),round:null,yaw:0,dead:false},q=i=>ui.querySelector('#'+i),off=[],cv=R.domElement;g.q=q;
const listen=(el,ev,f)=>{el.addEventListener(ev,f);off.push(()=>el.removeEventListener(ev,f))};
const fail=e=>q('c').textContent='Ошибка: '+String(e.message||e).slice(0,120);g.fail=fail;
q('x').onclick=()=>{g.dead=true;off.forEach(f=>f());D.remove(P('players/'+uid)).catch(()=>{});R.setAnimationLoop(null);g.world?.traverse(o=>{if(o.isMesh){o.geometry.dispose();[].concat(o.material).forEach(m=>m.dispose())}});R.renderLists.dispose();ui.remove();document.body.classList.remove('race');exit()};
g.world=(await loader.loadAsync(file,e=>e.total&&(q('c').textContent=`Загрузка ${Math.round(e.loaded/e.total*100)}%`))).scene;if(g.dead)return;
R.setPixelRatio(mobile?.7:Math.min(devicePixelRatio,1.5));
const scene=g.scene=new THREE.Scene();scene.background=new THREE.Color('#1b2458');scene.add(new THREE.HemisphereLight('#fff','#667',2.4),g.world);g.world.updateMatrixWorld(true);
const cam=new THREE.PerspectiveCamera(65,1,.3,120);
const dress=(o,k)=>{if(o.k===k)return;o.k=k;template(k).then(t=>{if(o.k!==k)return;const a=make(t);o.a=a;o.man=a.m;o.g.add(a.m)})};
const play=(o,n,dt)=>{const a=o.a;if(!a)return;if(o.cur!==n&&a.acts[n]){a.acts[n].reset().fadeIn(.1).play();a.acts[o.cur]?.fadeOut(.1);o.cur=n}a.mixer.update(dt)};
const me=g.me={g:new THREE.Group()},pos=g.pos=me.g.position;scene.add(me.g);dress(me,skin());
D.onDisconnect(P('players/'+uid)).remove();
off.push(D.onValue(P('players'),s=>{const all=s.val()||{};for(const [id,d] of Object.entries(all)){if(id===uid)continue;let e=g.peers.get(id);if(!e){e={g:new THREE.Group()};e.g.position.set(d.x,0,d.z);scene.add(e.g);g.peers.set(id,e)}e.d=d;dress(e,d.k)}for(const [id,e] of g.peers)if(!all[id]){scene.remove(e.g);g.peers.delete(id)}},fail));
off.push(D.onValue(P('round'),s=>{const r=s.val();if(r?.id===g.round?.id)return;g.round=r;g.onRound?.(r)},fail));
g.watch=(path,f)=>{const u=D.onValue(P(path),s=>f(s.val()),fail);off.push(u);return u};
listen(window,'keydown',e=>{g.keys[e.code]=1;if(!e.repeat)buttons.find(b=>b[1]===e.code)?.[2]()});listen(window,'keyup',e=>g.keys[e.code]=0);
let last=null;listen(cv,'pointerdown',e=>last=[e.pointerId,e.clientX]);listen(window,'pointerup',()=>last=null);listen(cv,'pointermove',e=>{if(last&&e.pointerId===last[0]){g.yaw-=(e.clientX-last[1])*.006;last[1]=e.clientX}});
buttons.forEach(([label,,f],i)=>{const b=document.createElement('button');b.textContent=label;b.style.cssText=`right:${20+i*100}px;bottom:30px;width:90px;height:90px`;b.onpointerdown=f;ui.append(b)});
if(mobile){const j=q('j'),mv=e=>{const r=j.getBoundingClientRect();g.joy.x=Math.max(-1,Math.min(1,(e.clientX-r.x-70)/50));g.joy.y=Math.max(-1,Math.min(1,(e.clientY-r.y-70)/50))};j.onpointerdown=e=>{j.setPointerCapture(e.pointerId);mv(e)};j.onpointermove=e=>j.hasPointerCapture(e.pointerId)&&mv(e);j.onpointerup=j.onpointercancel=()=>g.joy.x=g.joy.y=0}
// новый раунд: когда есть двое, а прошлый закончился
let since=0;g.next=(over,extra)=>{const t=now();if(!g.peers.size||(g.round&&!over))return since=0;since||=t;if(t-since>(g.round?6000:1500)&&(!g.round||t-g.round.at>15000)){since=t;const ids=[uid,...g.peers.keys()],p={};ids.forEach(i=>p[i]=true);D.set(P('round'),{id:(g.round?.id||0)+1,at:D.serverTimestamp(),p,...extra(ids)}).catch(()=>{})}};
g.run=tick=>{const clock=new THREE.Clock();let sent=0,prev='',n=0,sec=0;g.fps=0;R.setAnimationLoop(()=>{try{const raw=clock.getDelta(),dt=Math.min(raw,.033);n++;sec+=raw;if(sec>=1){g.fps=Math.round(n/sec);n=sec=0}
 let x=(g.keys.KeyD||0)-(g.keys.KeyA||0)+g.joy.x,z=(g.keys.KeyW||0)-(g.keys.KeyS||0)-g.joy.y;const l=Math.hypot(x,z);if(l>1){x/=l;z/=l}const s=Math.sin(g.yaw),c=Math.cos(g.yaw);
 const st=tick(dt,V(x*c-z*s,0,-x*s-z*c),now());if(l>.1&&st.speed){me.g.rotation.y=Math.atan2(x*c-z*s,-x*s-z*c)}const a=l>.1&&st.speed?'Run':'Idle';play(me,a,dt);
 for(const e of g.peers.values()){e.g.position.lerp(V(e.d.x,0,e.d.z),1-Math.exp(-dt*12));e.g.rotation.y=e.d.r;play(e,e.d.a,dt)}
 if(performance.now()-sent>100){sent=performance.now();const m={n:nick(),k:skin(),x:+pos.x.toFixed(2),z:+pos.z.toFixed(2),r:+me.g.rotation.y.toFixed(2),a,pr:g.prop||''},j=JSON.stringify(m);if(j!==prev){prev=j;D.set(P('players/'+uid),m).catch(fail)}}
 const h=st.high||8;cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();cam.position.set(pos.x+Math.sin(g.yaw)*h,h*.8,pos.z+Math.cos(g.yaw)*h);cam.lookAt(pos.x,1,pos.z);R.render(scene,cam)}catch(e){fail(e)}})};
return g}

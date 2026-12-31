import {base} from './common.js';
export async function startFootball(ctx){let weak,strong;const g=await base(ctx,'foot','./football_newyear.glb',[['Удар','Space',()=>strong?.()],['Пас','KeyF',()=>weak?.()]]);if(!g)return;
const {THREE,V,P,D,uid,pos}=g;g.yaw=0;
const ball=new THREE.Mesh(new THREE.IcosahedronGeometry(.4,1),new THREE.MeshLambertMaterial({color:'#fff',flatShading:true}));ball.position.y=.4;g.scene.add(ball);
const spot=new THREE.Mesh(ball.geometry,new THREE.MeshBasicMaterial({color:'#222',wireframe:true}));spot.scale.setScalar(1.02);ball.add(spot);
const ring=color=>{const m=new THREE.Mesh(new THREE.RingGeometry(.5,.75,20).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color}));m.position.y=.04;return m};
const mine=ring('#fff');g.me.g.add(mine);
const vel=V(),target=V(0,.4,0),kicks={};let score={b:0,r:0},seen={},pause=0;
const team=id=>Object.keys(g.round?.p||{}).sort().indexOf(id)%2,color=id=>team(id)?'#ff4040':'#3d8bff',host=()=>g.round?.h===uid;
g.onRound=()=>{const i=Object.keys(g.round?.p||{}).sort().indexOf(uid),t=i%2;pos.set(t?6:-6,0,(Math.floor(i/2)%5-2)*2.5);g.yaw=t?Math.PI/2:-Math.PI/2;ball.position.set(0,.4,0);vel.set(0,0,0);target.set(0,.4,0);mine.material.color.set(color(uid))};
g.watch('ball',b=>{if(b&&!host()&&b.id===g.round?.id){target.set(b.x,b.y,b.z);vel.set(b.vx,b.vy,b.vz)}});
g.watch('score',s=>score=s&&s.id===g.round?.id?s:{b:0,r:0});
g.watch('kick',k=>Object.assign(kicks,k||{}));
const kick=p=>D.set(P('kick/'+uid),{t:D.serverTimestamp(),p}).catch(g.fail);strong=()=>kick(2);weak=()=>kick(1);
let sent=0;
g.run((dt,move,t)=>{const r=g.round,end=r?r.at+185000:0,live=r&&t>=r.at+5000&&t<end;
 pos.addScaledVector(move,7*dt);pos.x=THREE.MathUtils.clamp(pos.x,-22.5,22.5);pos.z=THREE.MathUtils.clamp(pos.z,-15,15);
 for(const [id,e] of g.peers){if(!e.ring){e.ring=ring('#fff');e.g.add(e.ring)}e.ring.material.color.set(color(id))}
 if(host()&&live){const b=ball.position,all=[[uid,pos],...[...g.peers].map(([id,e])=>[id,e.g.position])];
  if(pause>0){pause-=dt;if(pause<=0){b.set(0,.4,0);vel.set(0,0,0)}}
  else for(const [id,p] of all){const dx=b.x-p.x,dz=b.z-p.z,d=Math.hypot(dx,dz)||1,k=kicks[id];
   if(k&&k.t!==seen[id]){seen[id]=k.t;if(d<1.8&&t-k.t<1500){const f=k.p===2?17:8;vel.set(dx/d*f,k.p===2?4:0,dz/d*f)}}
   if(d<.9&&b.y<1.8){b.x=p.x+dx/d*.9;b.z=p.z+dz/d*.9;const s=Math.max(5,Math.hypot(vel.x,vel.z)*.6);vel.x=dx/d*s;vel.z=dz/d*s}}
  vel.y-=18*dt;b.addScaledVector(vel,dt);if(b.y<.4){b.y=.4;vel.y=Math.abs(vel.y)>2?-vel.y*.55:0}vel.x*=Math.exp(-dt*.8);vel.z*=Math.exp(-dt*.8);
  const inGoal=Math.abs(b.z)<2.9&&b.y<2.3;
  if(Math.abs(b.z)>11.7){b.z=Math.sign(b.z)*11.7;vel.z*=-.8}
  if(Math.abs(b.x)>19.7&&!inGoal){b.x=Math.sign(b.x)*19.7;vel.x*=-.8}
  if(Math.abs(b.x)>20.4&&inGoal&&pause<=0){const s={b:score.b+(b.x>0?1:0),r:score.r+(b.x<0?1:0),id:r.id};score=s;D.set(P('score'),s).catch(g.fail);pause=2;vel.set(0,0,0)}
  if(performance.now()-sent>80){sent=performance.now();D.set(P('ball'),{id:r.id,x:+b.x.toFixed(2),y:+b.y.toFixed(2),z:+b.z.toFixed(2),vx:+vel.x.toFixed(1),vy:+vel.y.toFixed(1),vz:+vel.z.toFixed(1)}).catch(g.fail)}}
 else if(!host()){target.addScaledVector(vel,dt);target.y=Math.max(.4,target.y);vel.multiplyScalar(Math.exp(-dt*.8));ball.position.lerp(target,1-Math.exp(-dt*14))}
 ball.rotation.x+=vel.z*dt*2.5;ball.rotation.z-=vel.x*dt*2.5;
 const over=r&&(t>=end||!(r.h===uid||g.peers.has(r.h))),left=Math.max(0,Math.ceil((end-Math.max(t,r?.at+5000||0))/1000));
 g.next(over,ids=>({h:ids.sort()[0]}));
 g.q('h').textContent=`Синие ${score.b} : ${score.r} Красные\n${Math.floor(left/60)}:${String(left%60).padStart(2,'0')} · вы ${team(uid)?'красный':'синий'} · FPS ${g.fps}`;
 g.q('c').textContent=!g.peers.size?'Ожидание игроков… 1/2':r&&t<r.at+5000?'Старт через '+Math.ceil((r.at+5000-t)/1000):over?`Матч окончен ${score.b}:${score.r}\n${score.b===score.r?'Ничья':score.b>score.r?'Победили синие':'Победили красные'}`:pause>0?'ГОЛ!':'';
 return{speed:7,high:10}});}

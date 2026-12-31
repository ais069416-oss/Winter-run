import {base} from './common.js';
export async function startHide(ctx){let act;const g=await base(ctx,'hide','./winter_park_prophunt.glb',[['Действие','KeyE',()=>act?.()]]);if(!g)return;
const {THREE,V,P,D,uid,pos,me}=g;
const props=[],boxes=[];g.world.traverse(o=>{if(o.userData.isProp)props.push(o);if(/^Prop_|House|Kiosk|Fence|Tree/.test(o.name)){const b=new THREE.Box3().setFromObject(o),s=b.getSize(V());if(s.y>.5&&s.x<8&&s.z<8)boxes.push(b)}});
let found={},offF=null,cd=0;
const seeker=()=>g.round?.s===uid;
g.onRound=r=>{offF?.();found={};g.prop='';if(!r)return;const i=Object.keys(r.p).sort().indexOf(uid);pos.set(r.s===uid?0:(i%5-2)*2,0,r.s===uid?13:6);offF=g.watch('found/'+r.id,v=>found=v||{})};
// предмет — копия настоящего объекта карты
const wear=(o,name)=>{if(o.pr===name)return;o.pr=name;if(o.obj)o.g.remove(o.obj);o.obj=null;const src=name&&props.find(p=>p.name===name);if(src){const c=src.clone(),b=new THREE.Box3().setFromObject(src),m=b.getCenter(V());c.position.set(src.position.x-m.x,src.position.y-b.min.y,src.position.z-m.z);o.obj=new THREE.Group();o.obj.add(c);o.g.add(o.obj)}};
act=()=>{const r=g.round,t=g.now();if(!r||!r.p[uid]||found[uid])return;
 if(!seeker()){if(g.prop)return g.prop='';let best=null,bd=3;for(const p of props){const d=Math.hypot(p.position.x-pos.x,p.position.z-pos.z);if(d<bd){bd=d;best=p}}if(best)g.prop=best.name;return}
 if(t<r.at+23000||t<cd)return;cd=t+1500;for(const [id,e] of g.peers)if(r.p[id]&&!found[id]&&e.g.position.distanceTo(pos)<2.5){D.set(P(`found/${r.id}/${id}`),uid).catch(g.fail);break}};
g.run((dt,move,t)=>{const r=g.round,hunt=r&&t>=r.at+23000,end=r?r.at+143000:0,inR=r?.p[uid],frozen=r&&seeker()&&!hunt,speed=frozen?0:seeker()?6:4.8;
 pos.addScaledVector(move,speed*dt);pos.x=THREE.MathUtils.clamp(pos.x,-19,19);pos.z=THREE.MathUtils.clamp(pos.z,-19,19);
 for(const b of boxes){const R0=.4;if(pos.x>b.min.x-R0&&pos.x<b.max.x+R0&&pos.z>b.min.z-R0&&pos.z<b.max.z+R0){const d=[pos.x-b.min.x+R0,b.max.x+R0-pos.x,pos.z-b.min.z+R0,b.max.z+R0-pos.z],i=d.indexOf(Math.min(...d));if(i<2)pos.x+=i?d[i]:-d[i];else pos.z+=i===3?d[i]:-d[i]}}
 wear(me,g.prop||'');if(me.man)me.man.visible=!g.prop;me.g.visible=!found[uid];
 for(const [id,e] of g.peers){wear(e,e.d.pr||'');if(e.man)e.man.visible=!e.obj;e.g.visible=!found[id]&&!!r?.p[id]}
 const hiders=Object.keys(r?.p||{}).filter(i=>i!==r.s&&(i===uid||g.peers.has(i))),left=hiders.filter(i=>!found[i]),gone=r&&!(seeker()||g.peers.has(r.s)),over=r&&(t>=end||gone||(hunt&&!left.length));
 g.next(over,ids=>({s:ids[Math.floor(Math.random()*ids.length)]}));
 g.q('h').textContent=r?`${seeker()?'Вы ИЩЕТЕ':'Вы прячетесь'}\nОсталось: ${left.length}/${hiders.length} · ${Math.max(0,Math.ceil((end-t)/1000))} с · FPS ${g.fps}`:'';
 g.ui.style.background=frozen?'#000':'';g.ui.style.position='fixed';g.ui.style.inset=frozen?'0':'auto';
 g.q('c').textContent=!g.peers.size?'Ожидание игроков… 1/2':!r?'':over?(left.length?'Победили прячущиеся':'Победил ищущий'):frozen?`Все прячутся… ${Math.ceil((r.at+23000-t)/1000)}`:!inR?'Ждите следующий раунд':found[uid]?'Вас нашли!':!hunt?`Прячьтесь! ${Math.ceil((r.at+23000-t)/1000)}\nПодойдите к предмету и нажмите «Действие»`:'';
 return{speed}});}

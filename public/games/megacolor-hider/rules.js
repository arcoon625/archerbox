import {botNames} from '../../avatar/bot-names.js';
export const names=['You',...botNames(9,4)];
export const poses=['Stand','Statue','Sit','Curl','Plank','Tree'];
export const maps=[
 ['Backrooms','eed875 d6b04e b5863e fff3bc 876144 bfc485','V..HV .H.V. HH..H V.V.V H..H.','Maze of lemon walls'],
 ['Crossroads','41c76b 5e6688 ee5242 4488ed ffd04b 985d43','TX.KT B..KB ..KT. TK..B B.KXT','Lookout towers & brick forts'],
 ['Museum','fbdbac 8267c5 a8d9df e67554 eab738 395487','AAUUA P...P U.A.U ..P.. APAUP','Galleries of modern art'],
 ['Hotel','ae3059 eeb96b 733445 f9e3c8 477e87 754a39','DD.DD S.CT. C..SC .T.C. DD.SD','Velvet sofas & suites'],
 ['People','84c9fb 8966eb ff4d72 ffa635 21bfa8 f1ed66','G.GGG .G..G G.G.. .G.GG GG.G.','A plaza of giants'],
 ['Boat','ce8850 f3e8cf 238eb7 f44a3d 936242 263c77','KF.FK Q.K.Q F...F .KQK. KF.FK','Cargo on the high seas'],
 ['Candy Land','ff83bf 58dfcf b47bff ffca42 ff5361 6fc9fa','LCJCL C.L.C J...J C.L.C LJCJL','Frosting, sprinkles & sweets'],
 ['Park','72d655 32a579 99522d e84e50 ffa842 38b4da','TBT.T T..WT .TW.B B..T. TT.BT','Pines & picnic trails'],
 ['Waterpark','39c1fa ff5fa1 ffcd37 25dbb3 a476f6 ff6844','RWRWR W..IW I.R.I .I.W. RW.IR','Slides & splash pools']
].map(([name,palette,layout,tag],id)=>({name,id,colors:palette.split(' ').map(v=>'#'+v),layout:layout.replaceAll(' ',''),tag}));
const size={V:[1.3,4.1],H:[4.1,1.3],D:[4.1,1.4],S:[4,2],B:[3.6,1.8],L:[1.3,1.3],T:[2,2],R:[3.7,4.1],G:[3.2,1.9],Q:[3.9,3.5],A:[3,2],F:[2.5,2.5]};
export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function buildMap(id){
 const m=maps[id],tiles=[],blocks=[],spots=[];
 for(let i=0;i<25;i++){
  const r=Math.floor(i/5),c=i%5,x=(c-2)*6,z=(r-2)*6,k=m.layout[i];
  const floor=[0,1,2,3,5,7].includes(id)?(id===1&&(r===2||c===2)?1:id===2?(c+r)%2:0):(r+2*c)%6;
  tiles.push({x,z,floor});
  if(k==='.')continue;
  const [w,d]=size[k]||[3.2,3.2];
  let color=1+((i*3+r*4+c+id)%5);
  if(id===0)color=1+(i%2);
  if(k==='T')color=id===3?4:1;
  if(k==='K'&&id===5)color=4;
  if(k==='B'&&id===7)color=2;
  if(k==='W'&&id===7)color=5;
  const b={x,z,k,w,d,color,i,pose:({T:5,L:5,G:1,B:2,S:2,I:3,J:3,C:3,R:4})[k]||1};
  blocks.push(b);
  for(const s of [-1,1])spots.push(d>w?{x:x+s*(w/2+.62),z,b}:{x,z:z+s*(d/2+.62),b});
 }
 return {...m,tiles,blocks,spots};
}
export const boxDist=(p,b)=>Math.hypot(Math.max(0,Math.abs(p.x-b.x)-b.w/2),Math.max(0,Math.abs(p.z-b.z)-b.d/2));
export function surface(m,p){
 let best=1.68,found;
 for(const b of m.blocks){
  const gap=boxDist(p,b);
  if(gap<best){best=gap;found=b}
 }
 if(found)return found;
 const index=clamp(Math.round(p.x/6)+2,0,4)+5*clamp(Math.round(p.z/6)+2,0,4);
 return {color:m.tiles[index].floor,pose:4,k:'floor'};
}
export function move(m,p,x,z){
 for(const axis of ['x','z']){
  const amount=axis==='x'?x:z;
  if(!amount)continue;
  const old=p[axis];p[axis]=clamp(old+amount,-14.56,14.56);
  if(m.blocks.some(b=>Math.abs(p.x-b.x)<b.w/2+.36&&Math.abs(p.z-b.z)<b.d/2+.36))p[axis]=old;
 }
}
export function crosses(a,b,o,margin=0){
 let lo=0,hi=1;
 for(const key of ['x','z']){
  const half=(key==='x'?o.w:o.d)/2+margin,v=b[key]-a[key],offset=o[key]-a[key];
  if(Math.abs(v)<.00001){if(Math.abs(offset)>half)return false;continue}
  const u=(offset-half)/v,w=(offset+half)/v;
  lo=Math.max(lo,Math.min(u,w));hi=Math.min(hi,Math.max(u,w));
  if(lo>=hi)return false;
 }
 return true;
}
export const clear=(m,a,b,gap=0)=>!m.blocks.some(o=>crosses(a,b,o,gap));
// All scenery fits inside six-unit squares. Between them the lanes form a connected grid.
export function route(m,a,b){
 if(clear(m,a,b,.38))return [b];
 const corners=[];
 for(let x=-9;x<=9;x+=6)for(let z=-9;z<=9;z+=6)corners.push({x,z});
 for(let v=-14.5;v<=14.5;v+=29)for(let u of [-14.5,-9,-3,3,9,14.5]){
  corners.push({x:u,z:v});if(Math.abs(u)<14)corners.push({x:v,z:u});
 }
 let start,end,best=Infinity;
 const from=corners.filter(v=>clear(m,a,v,.365)),to=corners.filter(v=>clear(m,b,v,.365));
 for(const s of from)for(const e of to){
  const n=dist(a,s)+Math.abs(s.x-e.x)+Math.abs(s.z-e.z)+dist(e,b);
  if(n<best){best=n;start=s;end=e}
 }
 if(!start)return [b];
 return [start,{x:start.x,z:end.z},end,b];
}
function follow(m,p,dt,speed){
 while(p.path.length&&dist(p,p.path[0])<.065)p.path.shift();
 p.walk=!!p.path.length;
 if(!p.walk)return;
 const a=p.path[0],dx=a.x-p.x,dz=a.z-p.z,f=Math.min(1,dt*speed/Math.hypot(dx,dz));
 p.angle=Math.atan2(dx,dz);move(m,p,dx*f,dz*f);
}
export function disguise(m,p){
 const target=surface(m,p);
 if(p.walk)return 0;
 if(p.color!==target.color)return p.pose?.1:0;
 // A flat, open floor gives less cover than a prop, even with perfect paint.
 const best=target.k==='floor'?.68:.94;
 return p.pose===target.pose?best:p.pose?best*.79:best*.58;
}
export function pickPair(pair,i){return pair.includes(i)?pair:[pair[1],i]}
export function start(m,pair,rand=Math.random,humans=[0]){
 if(new Set(pair).size!==2||pair.length!==2||pair.some(i=>!names[i]))throw Error('Pick two seekers');
 const stock=m.spots.slice(),players=names.map((name,id)=>{
  const seek=pair.includes(id);
  const p={id,name,seek,human:humans.includes(id),tags:0,x:seek?(pair[0]===id?-2:2):id?Math.ceil(id/2)*(id%2?1:-1)*1.24:0,z:seek?-3:3,
   path:[],color:-1,pose:0,angle:seek?0:Math.PI,risk:0,found:false,walk:false,replan:0};
  if(!p.human&&!seek){
   const spot=stock.splice(Math.floor(rand()*stock.length),1)[0];
   p.dest=spot;p.path=route(m,p,spot);p.skill=rand();
  }
  return p;
 });
 return {m,players,me:players[0],seekers:players.filter(p=>p.seek),hiders:players.filter(p=>!p.seek),time:60,phase:'hide',tags:0,rand,events:[]};
}
function settle(g,p){
 const spot=surface(g.m,p);
 p.color=p.skill<.8?spot.color:(spot.color+2)%6;
 p.pose=p.skill<.42?spot.pose:p.skill<.75?3:0;
 p.angle=Math.atan2(p.dest.x-p.dest.b.x,p.dest.z-p.dest.b.z);p.walk=false;p.path=[];
}
export function release(g){
 if(g.phase!=='hide')return;
 for(const p of g.hiders)if(!p.human&&p.dest){Object.assign(p,{x:p.dest.x,z:p.dest.z});settle(g,p)}
 g.phase='seek';g.time=75;
}
export function paint(g,c,player=g.me){
 if(g.phase!=='hide'||player.seek||player.found||!Number.isInteger(c)||c<0||c>=g.m.colors.length)return;
 player.color=c;
}
function found(g,p,s){
 p.found=true;p.walk=false;s.tags++;
 g.events.push(s.name+' found '+(p.id||g.shared?p.name:'you')+'!');
 if(s===g.me)g.tags++;
 if((!g.shared&&p===g.me)||g.hiders.every(h=>h.found))g.phase='over';
}
export function tag(g,seeker=g.me){
 if(!seeker.seek||g.phase!=='seek')return false;
 const p=g.hiders.filter(h=>!h.found&&dist(h,seeker)<2.6&&clear(g.m,seeker,h)).sort((a,b)=>dist(seeker,a)-dist(seeker,b))[0];
 if(!p)return false;
 found(g,p,seeker);return true;
}
export function tick(g,dt,x,z,inputs){
 if(g.phase==='over')return;
 const {me,m}=g;
 g.time=Math.max(0,g.time-dt);
 for(const p of g.players)if(p.human&&!p.found&&(!p.seek||g.phase==='seek')){
  const v=inputs?inputs[p.id]:{x,z};
  p.walk=!!(v?.x||v?.z);
  if(p.walk){p.pose=0;p.angle=Math.atan2(v.x,v.z);move(m,p,v.x*dt*5.6,v.z*dt*5.6)}
 }
 if(g.phase==='hide'){
  for(const p of g.hiders)if(!p.human&&p.path.length){
   follow(m,p,dt,3.5);
   if(!p.path.length)settle(g,p);
  }
  if(!g.time)release(g);
  return;
 }
 for(const s of g.seekers)if(!s.human){
  s.replan-=dt;
  if(s.replan<=0||!s.path.length){
   const target=m.spots[Math.floor(g.rand()*m.spots.length)];
   s.path=route(m,s,target);s.replan=8;
  }
  follow(m,s,dt,g.seekers.some(a=>a.human)?2.85:3.45);
 }
 for(const p of g.hiders)if(!p.found){
  const cover=disguise(m,p);
  let danger=0,watcher;
  for(const s of g.seekers)if(!s.human){
   const d=dist(s,p);
   if(d>9||!clear(m,p,s))continue;
   const facing=((p.x-s.x)*Math.sin(s.angle)+(p.z-s.z)*Math.cos(s.angle))/Math.max(d,.01);
   if(d>2.6&&facing<.18)continue;
   const strength=(1-d/10)*(p.walk?2.65:1.62)*(1-cover);
   if(strength>danger){danger=strength;watcher=s}
   if(p.risk>.22&&cover<.85&&s.replan>1.2){
    s.path=route(m,s,p);s.replan=1.2;
   }
  }
  p.risk=clamp(p.risk+dt*(danger||-.45),0,1);
  if(p.risk>=1&&watcher){found(g,p,watcher);if(g.phase==='over')return}
 }
 if(!g.time)g.phase='over';
}

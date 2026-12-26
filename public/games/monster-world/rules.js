// North is negative Z. All movement and the radar use the same footprints.
export const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const angle=(a,b)=>Math.atan2(b.x-a.x,a.z-b.z);
export const forge={x:0,z:-44},door={x:0,z:-36.5},rift={x:4,z:-11};
export const blocks=[],lots=[];
function block(x,z,w,d){blocks.push({x,z,w,d})}
block(0,2.5,3.2,9);
for(const x of [-36,-15,15,36])for(const z of [-36,-15,15,36]){
 const west=x===-36;
 if(west&&Math.abs(z)===15)continue;
 const w=west?11:12,d=west?10:12;
 lots.push({x,z,w,d});block(x,z,w,d);
}
for(const s of [-1,1]){
 block(s*6,-41.5,.4,11);
 block(s*3.8,-36,4.4,.4);
}
block(0,-47,12,.4);
block(0,-45.3,3.8,1.5);
block(-4.9,-41,1.45,4);
block(4.9,-43,1.5,5.4);
export const safe=p=>Math.abs(p.x)<5.96&&p.z< -36&&p.z> -47;
const inside=(p,b,r)=>Math.abs(p.x-b.x)<b.w/2+r&&Math.abs(p.z-b.z)<b.d/2+r;
export const free=(p,r=.38,enemy=false)=>Math.abs(p.x)<48-r&&Math.abs(p.z)<48-r&&!(enemy&&inside(p,{x:0,z:-42,w:12,d:12},r))&&!blocks.some(b=>inside(p,b,r));
export function clear(a,b,r=.05){
 const n=Math.ceil(dist(a,b)/.35);
 for(let i=1;i<n;i++)if(!free({x:a.x+(b.x-a.x)*i/n,z:a.z+(b.z-a.z)*i/n},r))return false;
 return true;
}
function move(p,dx,dz,r=.38,enemy=false){
 const x=p.x+dx,z=p.z+dz;
 if(free({x,z:p.z},r,enemy))p.x=x;
 if(free({x:p.x,z},r,enemy))p.z=z;
}
export const monsters={
 zombie:{name:'Zombie',hp:45,speed:2.55,reach:1.65,damage:10,r:.43,wind:.58},
 runner:{name:'Sprinter',hp:33,speed:4.65,reach:1.5,damage:8,r:.4,wind:.42},
 brute:{name:'Hulk zombie',hp:85,speed:2.25,reach:2,damage:17,r:.6,wind:.7},
 rex:{name:'Mutant rex',hp:180,speed:3.55,reach:3.15,damage:22,r:1.05,wind:.83},
 titan:{name:'The Rift King',hp:660,speed:4.8,reach:3.8,damage:28,r:1.25,wind:1.03}
};
const pack=[
 ['zombie',2.6,-5.5],['runner',6,-10],['zombie',-6,-16],['zombie',5,-28],
 ['zombie',-12,-25],['brute',23,-25],['runner',27,-4],['zombie',15,4],
 ['zombie',-16,4],['runner',-6,18],['zombie',8,25],['brute',26,34],
 ['zombie',-26,23],['zombie',-29,-4],['rex',-39,-17],['rex',-36,14],['rex',-25,-31]
];
export const total=pack.length;
export const attributes=['damage','reach','speed'];
export function blade(g){
 const {damage,reach,speed}=g.stats,n=damage+reach+speed;
 const stage=n>=12?3:n>=7?2:n>=3?1:0;
 return {n,stage,name:['Dad’s dagger','Steel shortblade','Knight’s blade','Rift longsword'][stage],
  damage:22+damage*6+stage*4,reach:2.55+reach*.28+stage*.34,delay:.56-speed*.045-stage*.02};
}
export const points=g=>Math.max(0,g.kills.length-blade(g).n);
export function spawn(kind,x,z,id){
 const m=monsters[kind];
 return {...m,id,kind,x,z,home:{x,z},max:m.hp,yaw:Math.PI,cool:1,charge:0,flash:0,wake:0,walk:0};
}
export function start(old=null){
 const kills=old?.armed&&Array.isArray(old.kills)?[...new Set(old.kills.filter(n=>Number.isInteger(n)&&n>=0&&n<total))]:[];
 const stats={damage:0,reach:0,speed:0};
 for(const key of attributes){
  const n=old?.stats?.[key];
  if(Number.isInteger(n)&&n>=0&&n<=6&&Object.values(stats).reduce((a,b)=>a+b,0)+n<=kills.length)stats[key]=n;
 }
 const armed=old?.armed===true;
 const g={mode:'play',armed,stats,kills,run:old?.run||crypto.randomUUID(),hp:100,energy:100,time:0,
  p:armed?{x:0,z:-40,yaw:Math.PI}:{x:-2.55,z:-2.75,yaw:.077},events:[],swing:0,hit:0,cool:0,flinch:0,
  escape:armed?0:6,walking:false,sprinting:false,bob:0,regen:0,rest:false,
  foes:pack.map((args,i)=>spawn(...args,i)).filter(a=>!kills.includes(a.id))};
 if(!g.foes.length)boss(g);
 return g;
}
function boss(g){
 g.foes.push(spawn('titan',rift.x,rift.z,total));
 g.events.push({type:'boss'});
}
export const checkpoint=g=>({armed:g.armed,stats:{...g.stats},kills:[...g.kills],run:g.run});
export const nearForge=g=>g.armed&&safe(g.p)&&dist(g.p,forge)<3.4;
export function upgrade(g,key){
 if(!nearForge(g)||!attributes.includes(key)||!points(g)||g.stats[key]>=6)return false;
 g.stats[key]++;return true;
}
export function target(g){
 let best=null,range=Infinity;
 for(const a of g.foes){
  const d=dist(g.p,a);
  if(d<range){best=a;range=d}
 }
 return best;
}
// Share a one-metre navigation field among enemies. Follow the gradient
// around houses, then steer straight when there is line of sight.
const size=97,index=(x,z)=>(z+48)*size+x+48;
const terrain=new Map();
function field(g,r,to){
 const step=r>.8?1.3:.65;
 let mask=terrain.get(step);
 if(!mask){
  mask=new Uint8Array(size*size);
  for(let z=-47;z<=47;z++)for(let x=-47;x<=47;x++)mask[index(x,z)]=+free({x,z},step,true);
  terrain.set(step,mask);
 }
 const name='field'+step;
 if(g[name]&&g[name].until>g.time)return g[name].cost;
 const cost=new Int16Array(size*size).fill(32000),q=new Int32Array(size*size);
 let head=0,end=0,best=Infinity,root=0;
 for(let z=Math.round(to.z)-5;z<=Math.round(to.z)+5;z++)for(let x=Math.round(to.x)-5;x<=Math.round(to.x)+5;x++){
  const i=index(x,z),d=(x-to.x)**2+(z-to.z)**2;
  if(Math.abs(x)<=47&&mask[i]&&d<best){best=d;root=i}
 }
 cost[root]=0;q[end++]=root;
 while(head<end){
  const i=q[head++];
  for(const j of [i-1,i+1,i-size,i+size])if(mask[j]&&cost[j]>cost[i]+1){cost[j]=cost[i]+1;q[end++]=j}
 }
 // A route is derived from terrain. Keep it out of shared room checkpoints.
 Object.defineProperty(g,name,{value:{cost,until:g.time+.42},configurable:true});
 return cost;
}
function direction(g,a,to){
 if(clear(a,to,a.r*.98))return angle(a,to);
 const grid=field(g,a.r,to);
 let best=Infinity,goal=to;
 for(let z=Math.round(a.z)-2;z<=Math.round(a.z)+2;z++)for(let x=Math.round(a.x)-2;x<=Math.round(a.x)+2;x++){
  const score=grid[index(x,z)]+dist(a,{x,z})*.32;
  if(score<best&&score<31000&&Math.abs(x)<48&&clear(a,{x,z},a.r*.98)){best=score;goal={x,z}}
 }
 return angle(a,goal);
}
function strike(g){
 const w=blade(g);
 g.cool=w.delay;g.swing=1;
 const close=g.foes.filter(a=>dist(a,g.p)<=w.reach+a.r&&clear(g.p,a));
 const faces=close.filter(a=>Math.abs(wrap(angle(g.p,a)-g.p.yaw))<1.28);
 if(!faces.length&&close.length){
  close.sort((a,b)=>dist(a,g.p)-dist(b,g.p));
  g.p.yaw=angle(g.p,close[0]);faces.push(close[0]);
 }
 for(const a of faces){
  a.hp-=w.damage;a.flash=.18;g.hit=.18;
  const f=angle(g.p,a),knock=a.kind==='titan'?.09:a.kind==='rex'?.2:.42;
  move(a,Math.sin(f)*knock,-Math.cos(f)*knock,a.r,true);
  g.events.push({type:'strike',a,damage:w.damage});
  if(a.hp>0)continue;
  g.foes.splice(g.foes.indexOf(a),1);
  if(a.kind==='titan'){g.mode='win';g.events.push({type:'win'});return}
  g.kills.push(a.id);g.hp=Math.min(100,g.hp+9);
  g.events.push({type:'kill',a});
 }
 if(!g.foes.length)boss(g);
}
export function moveHero(g,dt,i={}){
 if(g.mode!=='play')return;
 g.time+=dt;g.cool-=dt;g.swing=Math.max(0,g.swing-dt/.3);g.hit-=dt;g.flinch-=dt;
 const p=g.p;
 p.yaw=wrap(p.yaw+(i.turn||0)*dt*2.6);
 const u=i.x||0,v=i.forward||0,mag=Math.hypot(u,v);
 g.walking=mag>.08;
 if(g.energy>=26)g.rest=false;
 g.sprinting=g.walking&&(i.sprint||g.escape>0)&&!g.rest;
 const rate=(g.sprinting?10:5.7)*dt/Math.max(1,mag);
 if(g.walking){
  g.bob+=rate*Math.min(1,mag)*1.9;g.escape=Math.max(0,g.escape-dt);
  move(p,(Math.cos(p.yaw)*u+Math.sin(p.yaw)*v)*rate,(Math.sin(p.yaw)*u-Math.cos(p.yaw)*v)*rate);
 }
 const inside=safe(p);
 if(g.sprinting&&!inside){
  g.energy=Math.max(0,g.energy-dt*13);g.regen=.6;if(!g.energy)g.rest=true;
 }else{
  g.regen-=dt;if(g.regen<=0||inside)g.energy=Math.min(100,g.energy+dt*(inside?48:20));
 }
 if(inside){
  g.hp=Math.min(100,g.hp+dt*28);
  if(!g.armed){g.armed=true;g.escape=0;g.events.push({type:'dagger'})}
 }
 if(i.attack&&g.armed&&!inside&&g.cool<=0)strike(g);
}
export function tick(g,dt,i={}){
 if(g.mode!=='play')return;
 moveHero(g,dt,i);
 tickMonsters(g.foes,[g],dt);
}
// Each monster picks one target. Moving more heroes never multiplies its speed.
export function tickMonsters(foes,heroes,dt){
 const outside=heroes.filter(h=>h.hp>0&&!safe(h.p));
 for(const a of foes){
  const g=outside.reduce((best,h)=>!best||dist(a,h.p)<dist(a,best.p)?h:best,null);
  const p=g?.p||a.home,inside=!g;
  const d=dist(p,a),king=a.kind==='titan',rex=a.kind==='rex';
  a.flash-=dt;a.cool-=dt;a.wake-=dt;
  if(!inside&&(king||d<(rex?21:14)||a.flash>0))a.wake=king?999:7;
  const hunt=a.wake>0&&!inside;
  if(a.charge>0){
   a.charge-=dt;
   if(!hunt)a.charge=0;
   else if(a.charge<=0){
    if(d<a.reach+.35&&clear(p,a)&&Math.abs(wrap(angle(a,p)-a.yaw))<1.48&&g.flinch<=0){
     g.hp=Math.max(0,g.hp-a.damage);g.flinch=.62;
     g.events.push({type:'hurt'});
     if(!g.hp){g.mode='dead';outside.splice(outside.indexOf(g),1)}
    }
    a.cool=king?.75:1.02;
   }
   continue;
  }
  const to=hunt?p:a.home;
  let facing=angle(a,to);
  const advance=hunt?d>a.reach*.83||!clear(p,a):dist(a,to)>.5;
  if(advance){
   if(hunt)facing=direction(g,a,to);
   const k=a.speed*dt*(hunt?1:.68);
   move(a,Math.sin(facing)*k,-Math.cos(facing)*k,a.r,true);
   a.walk+=dt*(rex||king?5:8);
  }else if(hunt&&a.cool<=0){a.charge=a.wind;a.yaw=facing;continue}
  if(hunt||advance)a.yaw+=wrap(facing-a.yaw)*Math.min(1,dt*7);
  for(const b of foes)if(a!==b){
   const sep=dist(a,b);
   if(sep<a.r+b.r&&sep>.01){
    const k=(a.r+b.r-sep)*.15/sep;
    move(a,(a.x-b.x)*k,(a.z-b.z)*k,a.r,true);
   }
  }
 }
}

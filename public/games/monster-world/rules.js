import {sites,pines,additions,species} from './districts.js';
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
 if(!sites.some(h=>h.x===x&&h.z===z))lots.push({x,z,w,d});
 block(x,z,w,d);
}
for(const s of [-1,1]){
 block(s*6,-41.5,.4,11);
 block(s*3.8,-36,4.4,.4);
}
for(const h of [...sites.filter(s=>s.type!=='tower'),...pines])block(h.x,h.z,h.w,h.d);
for(const s of [-1,1]){
 block(68*s,107,44,42);
 for(const z of [104,119])block(s*14,z,2,2);
}
block(0,-47,12,.4);
block(0,-45.3,3.8,1.5);
block(-4.9,-41,1.45,4);
block(4.9,-43,1.5,5.4);
export const safe=p=>Math.abs(p.x)<5.96&&p.z< -36&&p.z> -47;
const inside=(p,b,r)=>Math.abs(p.x-b.x)<b.w/2+r&&Math.abs(p.z-b.z)<b.d/2+r;
export const free=(p,r=.38,enemy=false)=>Math.abs(p.x)<90-r&&p.z> -48+r&&p.z<128-r&&!(enemy&&inside(p,{x:0,z:-42,w:12,d:12},r))&&!blocks.some(b=>inside(p,b,r));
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
 ...species,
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
 ['zombie',-26,23],['zombie',-29,-4],['rex',-39,-17],['rex',-36,14],['rex',-25,-31],...additions
];
export const total=pack.length,cap=12;
export const bossKind=a=>a.kind==='titan'||a.kind==='eater';
export const attributes=['damage','reach','speed'];
export function blade(g){
 const {damage,reach,speed}=g.stats,n=damage+reach+speed;
 const stage=n>=12?3:n>=7?2:n>=3?1:0;
 return {n,stage,name:['Dad’s dagger','Steel shortblade','Knight’s blade','Rift longsword'][stage],
  damage:22+damage*6+stage*4,reach:2.55+reach*.28+stage*.34,delay:.56-Math.min(speed,6)*.045-Math.max(speed-6,0)*.012-stage*.02};
}
export const points=g=>Math.max(0,g.kills.length-blade(g).n);
export function spawn(kind,x,z,id){
 const m=monsters[kind];
 return {...m,id,kind,x,z,home:{x,z},max:m.hp,yaw:Math.PI,cool:1,charge:0,flash:0,wake:0,walk:0};
}
export function start(old=null){
 const kills=old?.armed&&Array.isArray(old.kills)?[...new Set(old.kills.filter(n=>Number.isInteger(n)&&n>=0&&n<=total))]:[];
 if(kills.includes(total)&&kills.length<=total)kills.splice(kills.indexOf(total),1);
 const stats={damage:0,reach:0,speed:0};
 for(const key of attributes){
  const n=old?.stats?.[key];
  if(Number.isInteger(n)&&n>=0&&n<=cap&&Object.values(stats).reduce((a,b)=>a+b,0)+n<=kills.length)stats[key]=n;
 }
 const armed=old?.armed===true;
 const g={mode:'play',armed,stats,kills,run:old?.run||crypto.randomUUID(),hp:100,energy:100,time:0,
  p:armed?{x:0,z:-40,yaw:Math.PI}:{x:-2.55,z:-2.75,yaw:.077},events:[],effects:[],web:0,coil:0,swing:0,hit:0,cool:0,flinch:0,
  escape:armed?0:6,walking:false,sprinting:false,bob:0,regen:0,rest:false,
  foes:pack.map((args,i)=>spawn(...args,i)).filter(a=>!kills.includes(a.id))};
 if(!g.foes.length)boss(g);
 return g;
}
function boss(g){
 const last=g.kills.length>total;
 g.foes.push(spawn(last?'eater':'titan',rift.x,rift.z,last?total+1:total));
 g.events.push({type:'boss',last});
}
export const checkpoint=g=>({armed:g.armed,stats:{...g.stats},kills:[...g.kills],run:g.run});
export const nearForge=g=>g.armed&&safe(g.p)&&dist(g.p,forge)<3.4;
export function upgrade(g,key){
 if(!nearForge(g)||!attributes.includes(key)||!points(g)||g.stats[key]>=cap)return false;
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
const size=181,index=(x,z)=>(z+48)*size+x+90;
const terrain=new Map();
function field(g,r,to){
 const step=r>.8?1.3:.65;
 let mask=terrain.get(step);
 if(!mask){
  mask=new Uint8Array(size*size);
  for(let z=-47;z<=127;z++)for(let x=-89;x<=89;x++)mask[index(x,z)]=+free({x,z},step,true);
  terrain.set(step,mask);
 }
 const name='field'+step;
 if(g[name]&&g[name].until>g.time)return g[name].cost;
 const cost=new Int16Array(size*size).fill(32000),q=new Int32Array(size*size);
 let head=0,end=0,best=Infinity,root=0;
 for(let z=Math.round(to.z)-5;z<=Math.round(to.z)+5;z++)for(let x=Math.round(to.x)-5;x<=Math.round(to.x)+5;x++){
  const i=index(x,z),d=(x-to.x)**2+(z-to.z)**2;
  if(Math.abs(x)<=89&&mask[i]&&d<best){best=d;root=i}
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
  if(score<best&&score<31000&&Math.abs(x)<90&&clear(a,{x,z},a.r*.98)){best=score;goal={x,z}}
 }
 return angle(a,goal);
}
function strike(g){
 const w=blade(g);
 if(g.coil>0)g.coil--;
 g.cool=w.delay;g.swing=1;
 const close=g.foes.filter(a=>dist(a,g.p)<=w.reach+a.r&&(a.alt||0)<2.5&&clear(g.p,a));
 const faces=close.filter(a=>Math.abs(wrap(angle(g.p,a)-g.p.yaw))<1.28);
 if(!faces.length&&close.length){
  close.sort((a,b)=>dist(a,g.p)-dist(b,g.p));
  g.p.yaw=angle(g.p,close[0]);faces.push(close[0]);
 }
 for(const a of faces){
  a.hp-=w.damage;a.flash=.18;g.hit=.18;
  const f=angle(g.p,a),knock=bossKind(a)?.09:a.kind==='rex'?.2:.42;
  move(a,Math.sin(f)*knock,-Math.cos(f)*knock,a.r,true);
  g.events.push({type:'strike',a,damage:w.damage});
  if(a.hp>0)continue;
  g.foes.splice(g.foes.indexOf(a),1);
  if(a.kind==='eater'){g.foes.length=0;g.mode='win';g.events.push({type:'win'});return}
  if(a.id>total+1){g.events.push({type:'banish',a});continue}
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
 g.web=Math.max(0,(g.web||0)-dt);
 const slow=g.coil>0?0:g.web>0?.32:1;
 const rate=slow*(g.sprinting?10:5.7)*dt/Math.max(1,mag);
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
 tickMonsters(g.foes,[g],dt,g.effects);
}
// An attack has a visible warning, followed by a short impact or a lingering hazard.
function damage(h,n){
 if(h.flinch>0||h.hp<=0||safe(h.p))return false;
 h.hp=Math.max(0,h.hp-n);h.flinch=.62;
 h.events.push({type:'hurt'});
 if(!h.hp)h.mode='dead';
 return true;
}
function place(list,type,a,p,delay,duration,r,power){
 list.push({type,x:p.x,z:p.z,fromX:a.x,fromZ:a.z,age:-delay,delay,duration,r,power});
}
function hazards(list,heroes,dt){
 for(let i=list.length-1;i>=0;i--){
  const e=list[i];e.age+=dt;
  if(e.age>=e.duration){list.splice(i,1);continue}
  if(e.age<0)continue;
  for(const h of heroes)if(h.hp>0&&!safe(h.p)&&dist(e,h.p)<e.r+.24){
   if(e.type==='web')h.web=2.7;
   if(e.type==='crack')h.web=.5;
   if(e.power)damage(h,e.power);
  }
 }
}
function special(a,h,d,effects,foes,dt){
 const p=h.p,k=a.kind;
 a.special=(a.special??.7)-dt;
 if(k==='phantom'){
  a.phase=((a.phase||0)+dt)%8;
  a.hidden=a.phase<5;
 }
 if(k==='toxic'&&a.special<=0){
  place(effects,'acid',a,a,0,5,1.38,7);a.special=1.2;
 }
 if(k==='eater'){
  const wave=a.hp<1000?2:a.hp<2250?1:0;
  if(wave>(a.wave||0)){
   a.wave=wave;
   for(const s of [-1,1]){
    const x=rift.x+s*3,z=rift.z+4;
    foes.push(spawn(wave===1?'runner':'brute',x,z,total+2*wave+(s===1?1:0)));
   }
  }
 }
 if(a.special>0||d>24||!clear(a,p))return;
 if(k==='eater'){
  place(effects,'bolt',a,p,1.32,.38,2.45,23);
  place(effects,'crack',a,p,1.33,9,2.15,0);a.special=3.45;
 }
 if(k==='spider'||k==='archer'||k==='giant'){
  const [type,speed,r,power,rest]=k==='spider'?['web',11,1.6,3,4.6]:k==='giant'?['car',12,2.35,22,4.3]:['arrow',17,.84,13,2.45];
  place(effects,type,a,p,.34+d/speed,.26,r,power);a.special=rest;
 }
 if(k==='lava'&&d<12){
  const yaw=angle(a,p);
  for(let i=1;i<=6;i++){
   const v={x:a.x+Math.sin(yaw)*1.8*i,z:a.z-Math.cos(yaw)*1.8*i};
   if(!clear(a,v))break;
   place(effects,'flame',a,v,.48+i*.14,3.25,1.1+i*.09,9);
  }
  a.special=5.4;
 }
 if((k==='dragon'||k==='wolf')&&d>3&&d<20&&clear(a,p,a.r)){
  const duration=k==='dragon'?1.52:.88;
  a.leap={x:a.x,z:a.z,tx:p.x,tz:p.z,t:0,duration,height:a.alt||0};
  a.yaw=angle(a,p);a.special=k==='dragon'?6:4;
  place(effects,'impact',a,p,duration,.21,k==='dragon'?3:2,a.damage);
 }
}
function leap(a,dt){
 const jump=a.leap;
 jump.t=Math.min(1,jump.t+dt/jump.duration);
 const f=jump.t;
 move(a,jump.x+(jump.tx-jump.x)*f-a.x,jump.z+(jump.tz-jump.z)*f-a.z,a.r,true);
 a.alt=jump.height*(1-f)+Math.sin(f*Math.PI)*(a.kind==='dragon'?4:2);
 if(f>=1){delete a.leap;a.alt=0;a.cool=1.25}
}
export function tickMonsters(foes,heroes,dt,effects=[]){
 hazards(effects,heroes,dt);
 const outside=heroes.filter(h=>h.hp>0&&!safe(h.p));
 const packAlert=foes.some(a=>a.kind==='raptor'&&outside.some(h=>dist(a,h.p)<18));
 for(const a of foes){
  const g=outside.reduce((best,h)=>h.hp>0&&(!best||dist(a,h.p)<dist(a,best.p))?h:best,null);
  const p=g?.p||a.home,d=dist(p,a),king=bossKind(a)||a.id>total+1,k=a.kind;
  a.flash-=dt;a.cool-=dt;a.wake-=dt;
  if(a.leap){leap(a,dt);continue}
  if(g&&(king||d<(k==='rex'?21:k==='dragon'?28:k==='tree'||k==='crawler'?7:15)||a.flash>0||k==='raptor'&&packAlert))a.wake=king?999:7;
  const hunt=a.wake>0&&!!g;
  if(k==='tree')a.hidden=!hunt;
  if(k==='phantom'&&!hunt){a.hidden=false;a.phase=0}
  if(k==='shark')a.hidden=!hunt||d>3.5;
  if(k==='watcher'){
   a.frozen=outside.some(h=>Math.abs(wrap(angle(h.p,a)-h.p.yaw))<.94&&clear(h.p,a));
   if(a.frozen){a.charge=0;continue}
  }
  if(k==='wolf'&&!a.jumped){
   if(!hunt){a.alt=7.7;continue}
   a.leap={x:a.x,z:a.z,tx:p.x,tz:p.z,t:0,duration:1.18,height:a.alt||0};
   a.yaw=angle(a,p);a.special=5;a.jumped=true;
   place(effects,'impact',a,p,1.18,.21,2,16);continue;
  }
  if(k==='dragon'&&!hunt){
   // Circle the clearing until someone draws the dragon down.
   a.orbit=(a.orbit||0)+dt*.55;
   a.alt=8+Math.sin(2*a.orbit);
   const x=a.home.x+Math.sin(a.orbit)*5,z=a.home.z+Math.sin(2*a.orbit)*6;
   a.yaw=angle(a,{x,z});
   const speed=Math.min(1,dt*8/Math.max(.01,Math.hypot(x-a.x,z-a.z)));
   move(a,(x-a.x)*speed,(z-a.z)*speed,a.r,true);
   continue;
  }
  if(hunt)special(a,g,d,effects,foes,dt);
  if(a.leap)continue;
  if(k==='dragon'&&hunt&&d<=6)a.alt=Math.max(0,(a.alt||0)-dt*5);
  if(a.charge>0){
   a.charge-=dt;
   if(!hunt)a.charge=0;
   else if(a.charge<=0){
    if(d<a.reach+.35&&clear(p,a)&&Math.abs(wrap(angle(a,p)-a.yaw))<1.48&&damage(g,a.damage)){
     if(k==='vampire')a.hp=Math.min(a.max,a.hp+a.damage);
     if(k==='python'&&g.armed&&!g.coil)g.coil=3;
    }
    a.cool=king?.75:1.02;
   }
   continue;
  }
  const to=hunt?p:a.home;
  let facing=angle(a,to);
  const advance=hunt?d>a.reach*.83||!clear(p,a):dist(a,to)>.5;
  if(advance){
   if(hunt){
    // Reuse steering for a few steps instead of pathfinding every render frame.
    if(!a.steer||a.steer.until<g.time||a.steer.seat!==g.seat){
     a.steer={yaw:direction(g,a,to),until:g.time+.12,seat:g.seat};
    }
    facing=a.steer.yaw;
   }
   const speed=a.speed*dt*(hunt?1:.68);
   move(a,Math.sin(facing)*speed,-Math.cos(facing)*speed,a.r,true);
   a.walk+=dt*(k==='rex'||king?5:8);
  }else if(hunt&&a.cool<=0){a.charge=a.wind;a.yaw=facing;continue}
  if(hunt||advance)a.yaw+=wrap(facing-a.yaw)*Math.min(1,dt*7);
  if(!hunt&&!advance)continue;
  for(const b of foes)if(a!==b){
   const sep=dist(a,b);
   if(sep<a.r+b.r&&sep>.01){
    const push=(a.r+b.r-sep)*.15/sep;
    move(a,(a.x-b.x)*push,(a.z-b.z)*push,a.r,true);
   }
  }
 }
}

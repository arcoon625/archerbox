// Bucks are earned and spent only here. Archerbox rewards count defeated skeletons.
// Index is a permanent ID in saved collections and multiplayer rooms. Append new breeds here.
export const dogs=[
 // Breed, price, damage bonus %, speed bonus %, companion attack, cooldown, weapon, coat, markings, ears
 ['Beagle',10,4,5,6,1,'Bite',0xba682d,0xfff0d7,'floppy'],
 ['Corgi',40,9,8,10,.88,'Bite',0xef9236,0xffefd4,'point'],
 ['Dalmatian',90,15,11,14,.76,'Bite',0xf7f1df,0xffffff,'spots'],
 ['Husky',170,22,14,20,.71,'Bite',0x566381,0xf0fcff,'point'],
 ['Rottweiler',285,30,17,28,.63,'Bite',0x312c3e,0xc67a44,'fold'],
 ['Pug',425,40,20,24,.44,'Pistol',0xebb677,0x513431,'fold'],
 ['German Shepherd',615,52,23,45,.62,'Shotgun',0xcd7738,0x382a29,'point'],
 ['Doberman',870,66,26,20,.2,'SMG',0x302838,0xb36a40,'tall'],
 ['Golden Retriever',1200,82,30,38,.28,'Rifle',0xe39532,0xffdb89,'floppy'],
 ['French Bulldog',1700,100,35,20,.085,'Minigun',0x424158,0xfff1d9,'bat'],
 ['Shiba Inu',192,24,14.5,21,.68,'Bite',0xd86b24,0xffe9c4,'point'],
 ['Border Collie',216,26,15,22,.66,'Bite',0x252336,0xfaf7ee,'fold'],
 ['Samoyed',240,27,15.5,24,.65,'Bite',0xe2ecff,0xfffdf5,'point'],
 ['Saint Bernard',264,29,16,26,.64,'Bite',0xb65926,0xfff3df,'floppy']
].map(([name,basePrice,strength,speed,power,delay,weapon,coat,mark,ears],index)=>({
 name,price:basePrice*1.25,strength,speed,power,delay,weapon,coat,mark,ears,index,armed:weapon!=='Bite'
}));
export const shopDogs=[...dogs].sort((a,b)=>a.price-b.price);

export const enemies=[
 ['Rattler',60,8,1.42,10,1,0x9ffcf4],
 ['Bone Runner',48,10,2.95,13,.83,0xffbe39],
 ['Bone Slinger',80,12,1.55,17,1,0x76fc97],
 ['Iron Guard',168,18,1.32,21,1.14,0x79bdff],
 ['Crypt Crusher',265,25,1.05,30,1.34,0xff772c],
 ['Blood Howler',1350,50,2.06,200,1.85,0xff1a43]
].map(([name,hp,hit,speed,reward,size,color],kind)=>({name,hp,hit,speed,reward,size,color,kind}));
export const fresh=()=>({cash:dogs[0].price,owned:[],dog:-1,best:0,kills:0});
export function restore(data){
 const state=fresh();
 if(!data||!Array.isArray(data.owned))return state;
 // Prices are exact quarter dollars. Keep cents through purchases and reloads.
 if(Number.isSafeInteger(data.cash*4)&&typeof data.cash==='number'&&data.cash>=0)state.cash=data.cash;
 if(state.cash===10&&!data.owned.length&&!data.kills&&!data.best)state.cash=dogs[0].price;
 for(const k of ['best','kills'])if(Number.isSafeInteger(data[k])&&data[k]>=0)state[k]=data[k];
 state.owned=shopDogs.filter(d=>data.owned.includes(d.index)).map(d=>d.index);
 if(data.rooms&&typeof data.rooms==='object'){
  state.rooms=Object.fromEntries(Object.entries(data.rooms).filter(([id,row])=>/^[a-f0-9-]{36}$/.test(id)&&[row?.cash,row?.kills].every(n=>Number.isSafeInteger(n)&&n>=0)).slice(-100));
 }
 state.dog=state.owned.includes(data.dog)?data.dog:state.owned.at(-1)??-1;
 return state;
}
export function equip(state,i){
 const dog=dogs[i];
 if(!dog)return false;
 if(!state.owned.includes(i)){
  if(state.cash<dog.price)return false;
  state.cash-=dog.price;state.owned.push(i);
 }
 state.dog=i;return true;
}
export function stats(i){
 const d=dogs[i];
 return {damage:16*(1+(d?.strength||0)/100),speed:4.3*(1+(d?.speed||0)/100)};
}
export function wavePlan(wave){
 if(wave===1)return [0];
 const squad=[],boss=wave%10===0;
 if(boss)squad.push(5);
 const max=Math.min(4,wave-2);
 const count=Math.min(24,wave+1)-(boss?3:0);
 for(let i=0;i<count;i++)squad.push((max+i*(max||1))%(max+1));
 return squad;
}
export function spawn(kind,wave,x,z){
 const type=enemies[kind],boss=kind===5;
 const hp=Math.round(type.hp*(1+(wave-1)*.084+Math.max(0,wave-10)*.065));
 return {...type,hp,max:hp,x,z,angle:0,wind:0,cd:.6,hitFlash:0,step:0,attack:0,
  speed:type.speed*Math.min(2,1+.026*(wave-1)),reward:type.reward+wave-1,
  reach:boss?3.4:kind===2?8:1.12*type.size+.19};
}
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export const checkpoint=best=>Math.floor(best/5)*5+1;
const look=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
export function move(a,dx,dz){
 a.x=clamp(a.x+dx,-8,8);a.z=clamp(a.z+dz,-6.5,6.5);
}
function chase(a,b,amount){
 a.angle=look(a,b);
 move(a,Math.sin(a.angle)*amount,Math.cos(a.angle)*amount);
}
export function battle(wave){
 return {wave,hero:{x:0,z:3.5,hp:100,angle:Math.PI,cd:0,dash:0,inv:0},pet:{x:1.3,z:3.6,angle:Math.PI,cd:0},
  queue:wavePlan(wave),foes:[],shots:[],spawnIn:0,total:wavePlan(wave).length,earned:0,kills:0,clock:0};
}
// One deterministic combat step. All damage and rewards flow through this simulation.
export function step(b,save,input,dt,emit){
 const ranger={hero:b.hero,pet:b.pet,dog:save.dog,input};
 const result=stepTeam(b,[ranger],dt,(kind,n,info)=>{
  if(kind==='kill'){save.cash+=n.reward;save.kills++}
  emit(kind,n,info);
 });
 if(result==='won')save.best=Math.max(b.wave,save.best);
 return result;
}

// Both solo and co-op advance the same world once per tick, regardless of team size.
export function stepTeam(b,crew,dt,emit){
 const living=crew.filter(a=>a.hero.hp>0);
 if(!living.length)return 'lost';
 b.clock+=dt;
 b.spawnIn-=dt;
 if(b.queue.length&&b.spawnIn<=0&&b.foes.length<10){
  const i=b.total-b.queue.length,angle=i*2.4+(i===0?0:b.wave*.73);
  const enemy=spawn(b.queue.shift(),b.wave,Math.sin(angle)*7.55,-Math.cos(angle)*6.1);
  enemy.id=i;
  enemy.hp=enemy.max=Math.round(enemy.max*(b.multiplier||1));
  b.foes.push(enemy);b.spawnIn=Math.max(.42,1.02-.04*b.wave);
  emit('spawn',enemy);
 }
 function hurt(n,p){
  if(p.inv>0||p.hp<=0)return;
  p.hp=Math.max(0,p.hp-n.hit);p.inv=.52;emit('hurt',p,n.hit);
 }
 for(const ranger of living){
  const {hero:p,pet,input}=ranger,d=dogs[ranger.dog],attr=stats(ranger.dog);
  for(const key of ['cd','inv','dash'])p[key]=Math.max(0,p[key]-dt);
  pet.cd=Math.max(0,pet.cd-dt);
  const {x,z}=input;
  if(input.dash&&p.dash===0){
   p.dash=2.2;p.inv=.4;
   p.dx=x||z?x:Math.sin(p.angle);p.dz=x||z?z:Math.cos(p.angle);emit('dash',p);
  }
  const sprint=p.dash>1.96;
  move(p,(sprint?p.dx*15:x*attr.speed)*dt,(sprint?p.dz*15:z*attr.speed)*dt);
  p.running=!!(x||z||sprint);
  const nearest=a=>b.foes.reduce((prev,n)=>!prev||distance(a,n)<distance(a,prev)?n:prev,null);
  function hit(n,damage,from){
   n.hp=Math.max(0,n.hp-damage);n.hitFlash=.105;
   emit('strike',n,{from,damage},ranger);
   if(!n.hp){
    b.foes.splice(b.foes.indexOf(n),1);
    b.earned+=n.reward;b.kills++;
    emit('kill',n,null,ranger);
   }
  }
  const target=nearest(p);
  if(target)p.angle=look(p,target);
  else if(x||z)p.angle=Math.atan2(x,z);
  if(input.fire&&target&&!p.cd){
   p.cd=.255;hit(target,attr.damage,p);
  }
  if(d){
   const enemy=nearest(p),goal=d.armed||!enemy?{x:p.x+(p.x>6?-1.2:1.2),z:p.z+.4}:enemy;
   const gap=distance(pet,goal)-(goal===enemy ? .85 : 0);
   pet.running=gap>.15;
   if(pet.running)chase(pet,goal,Math.min(gap,dt*(attr.speed+3.2)));
   if(enemy&&(d.armed||distance(pet,enemy)<1.25)){
    pet.angle=look(pet,enemy);
    if(!pet.cd){pet.cd=d.delay;hit(enemy,d.power,pet)}
   }
  }
 }
 for(const n of b.foes){
  n.cd=Math.max(0,n.cd-dt);n.attack=Math.max(0,n.attack-dt);n.hitFlash=Math.max(0,n.hitFlash-dt);
  const p=living.reduce((a,r)=>distance(n,r.hero)<distance(n,a)?r.hero:a,living[0].hero);
  const dist=distance(n,p);
  if(n.wind>0){
   n.wind=Math.max(0,n.wind-dt);
   if(!n.wind){
    if(n.kind===2){
     b.bolt=(b.bolt||0)+1;
     b.shots.push({id:b.bolt,x:n.x,z:n.z,dx:Math.sin(n.angle)*6,dz:Math.cos(n.angle)*6,hit:n.hit});
     }else for(const r of living)if(distance(n,r.hero)<n.reach+.16)hurt(n,r.hero);
    n.attack=.24;n.cd=n.kind===2?1.5:.84;
    emit('swing',n);
   }
  }else if(dist>n.reach*.85){
   chase(n,p,n.speed*dt);n.step+=dt*n.speed*4.2;
   for(const m of b.foes)if(n!==m){
    const r=distance(n,m),overlap=(n.size+m.size)*.41-r;
    if(overlap>0&&r>.001)move(n,(n.x-m.x)*overlap/r*.4,(n.z-m.z)*overlap/r*.4);
   }
  }else if(!n.cd){
   n.angle=look(n,p);
   n.wind=n.kind===5 ? .82 : n.kind===4 ? .66 : .4;
   if(n.kind===5)emit('howl',n);
  }
 }
 b.shots=b.shots.filter(s=>{
  s.x+=s.dx*dt;s.z+=s.dz*dt;
  for(const {hero} of living)if(hero.hp>0&&distance(hero,s)<.63){hurt(s,hero);return false}
  return Math.abs(s.x)<9&&Math.abs(s.z)<8;
 });
 if(!living.some(a=>a.hero.hp>0))return 'lost';
 for(const {hero} of crew){
  if(hero.hp>0)continue;
  const helping=living.some(a=>a.hero.hp>0&&distance(a.hero,hero)<2);
  hero.revive=helping?(hero.revive||0)+dt:0;
  if(hero.revive>=2){hero.hp=55;hero.inv=2;hero.revive=0;emit('revive',hero)}
 }
 if(!b.queue.length&&!b.foes.length)return 'won';
 return 'fight';
}

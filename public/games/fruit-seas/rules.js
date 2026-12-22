// Fruit Seas simulation. All clocks use active play time; menus and hidden tabs pause it.
export const SAVE_KEY='archerbox-fruit-seas-v2';
export const LEGACY_SAVE_KEY='archerbox-fruit-seas-v1';
import {ISLANDS,PLACES,BUILDINGS,FRUITS,enemyRoster} from './data.js?v=outer20';
export {ISLANDS,PLACES,BUILDINGS,FRUITS};
export const WEAPONS=[
 {id:'cutlass',name:'Sailor’s Cutlass',price:0,damage:18,range:3.3,cooldown:.50,kind:'melee',description:'Your free starting blade. Quick, close-range swings.'},
 {id:'slingshot',name:'Slingshot',price:400,damage:24,range:19,cooldown:.75,kind:'gun',speed:30,description:'A carved wooden frame, leather pouch, and fast stone shots.'},
 {id:'flintlock',name:'Flintlock',price:1000,damage:42,range:24,cooldown:1.15,kind:'gun',speed:42,description:'A polished brass barrel and a powerful single shot.'},
 {id:'sniper',name:'Sniper',price:5000,damage:85,range:48,cooldown:1.8,kind:'gun',speed:65,description:'A long-range rifle with a scope and heavy damage.'}
];
export const STAT_NAMES={strength:'Strength',defense:'Defense',gun:'Gun power',fruit:'Fruit power'};
export const QUEST_REWARD={money:300,levels:1,points:3};
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const num=(v,d,a=0,b=1e7)=>Number.isFinite(v)?clamp(v,a,b):d;
export function maxHP(g){return 100+g.stats.defense*10;}
export function freshGame(id=globalThis.crypto?.randomUUID?.()||'voyage-'+Date.now()){
 return {version:2,runId:id,revision:0,level:1,money:0,points:0,completed:0,kills:0,stats:{strength:0,defense:0,gun:0,fruit:0},island:'starter',x:-72,z:49,y:0,vy:0,yaw:Math.PI,hp:100,owned:['cutlass'],weapon:'cutlass',fruits:[],fruit:null,quest:null,pendingCoins:[],time:0,attack:0,swing:0,hurt:0,regen:0,cooldowns:[0,0],freeze:0,projectiles:[],icebergs:[],events:[],enemyShots:[],areas:[],enemies:enemyRoster()};
}
export function snapshot(g){return JSON.parse(JSON.stringify({...g,events:[]}));}
export function restoreGame(raw){
 const g=freshGame();if(!raw||![1,2].includes(raw.version))return g;
 g.runId=typeof raw.runId==='string'&&/^[\w-]{1,60}$/.test(raw.runId)?raw.runId:g.runId;
 g.revision=Math.floor(num(raw.revision,0));g.completed=Math.floor(num(raw.completed,0,0,100000));g.level=1+g.completed;
 g.money=Math.floor(num(raw.money,0));g.stats=Object.fromEntries(Object.keys(g.stats).map(k=>[k,Math.floor(num(raw.stats?.[k],0,0,g.completed*3))]));
 // A corrupt save cannot spend more points than its completed quests earned.
 let budget=g.completed*3;for(const k of Object.keys(g.stats)){g.stats[k]=Math.min(g.stats[k],budget);budget-=g.stats[k];}g.points=budget;
 g.kills=Math.floor(num(raw.kills,0));g.island=Object.hasOwn(ISLANDS,raw.island)&&g.level>=ISLANDS[raw.island].level?raw.island:'starter';const island=ISLANDS[g.island];
 g.x=num(raw.x,island.spawn.x,-220,220);g.z=num(raw.z,island.spawn.z,-220,220);if(Math.hypot(g.x-island.x,g.z-island.z)>island.r+1||blocked(g.x,g.z)){g.x=island.spawn.x;g.z=island.spawn.z;}
 g.hp=num(raw.hp,maxHP(g),1,maxHP(g));g.yaw=num(raw.yaw,Math.PI,-100,100);g.owned=WEAPONS.filter(w=>w.id==='cutlass'||Array.isArray(raw.owned)&&raw.owned.includes(w.id)).map(w=>w.id);g.weapon=g.owned.includes(raw.weapon)?raw.weapon:'cutlass';g.fruits=FRUITS.filter(f=>Array.isArray(raw.fruits)&&raw.fruits.includes(f.id)).map(f=>f.id);g.fruit=g.fruits.includes(raw.fruit)?raw.fruit:null;
 g.quest=raw.quest&&Object.hasOwn(ISLANDS,raw.quest.island)?{island:raw.quest.island,count:Math.floor(num(raw.quest.count,0,0,5))}:null;
 g.pendingCoins=Array.isArray(raw.pendingCoins)?[...new Set(raw.pendingCoins.filter(v=>typeof v==='string'&&v.startsWith(g.runId+'-')&&/^\d+$/.test(v.slice(g.runId.length+1))&&+v.slice(g.runId.length+1)<=g.completed))]:[];
 g.time=num(raw.time,0,0,1e10);g.cooldowns=[0,1].map(i=>num(raw.cooldowns?.[i],0,0,i?30:10));g.freeze=num(raw.freeze,0,0,10);g.attack=num(raw.attack,0,0,2);g.hurt=num(raw.hurt,0,0,1);
 for(const e of g.enemies){const r=Array.isArray(raw.enemies)?raw.enemies.find(n=>n&&n.id===e.id):null;if(!r)continue;e.x=num(r.x,e.x,e.homeX-13,e.homeX+13);e.z=num(r.z,e.z,e.homeZ-13,e.homeZ+13);e.hp=num(r.hp,e.maxHp,0,e.maxHp);e.respawn=e.hp?0:num(r.respawn,8,0,12);e.slow=num(r.slow,0,0,6);e.frost=num(r.frost,0,0,5);e.frostTick=num(r.frostTick,1,0,1);e.frostDamage=num(r.frostDamage,10,0,1e7);e.yaw=num(r.yaw,0,-100,100);e.casts=Math.floor(num(r.casts,0));e.aimX=num(r.aimX,e.x,-220,220);e.aimZ=num(r.aimZ,e.z,-220,220);e.state=['idle','chase','windup','recover','return'].includes(r.state)?r.state:'idle';e.timer=num(r.timer,0,0,2);}
 g.projectiles=Array.isArray(raw.projectiles)?raw.projectiles.filter(p=>p&&['stone','bullet','slow','frost','fireball','sand'].includes(p.kind)&&g.enemies.some(e=>e.id===p.target)&&Number.isFinite(p.x)&&Number.isFinite(p.z)).slice(0,30).map(p=>({...p,x:num(p.x,0,-220,220),z:num(p.z,0,-220,220),vx:num(p.vx,0,-80,80),vz:num(p.vz,0,-80,80),life:num(p.life,1,0,3),damage:num(p.damage,0,0,1e7)})):[];
 g.icebergs=Array.isArray(raw.icebergs)?raw.icebergs.filter(b=>b&&g.enemies.some(e=>e.id===b.target)&&Number.isFinite(b.x)&&Number.isFinite(b.z)).slice(0,3).map(b=>({target:b.target,x:b.x,z:b.z,left:num(b.left,.9,0,1.2),duration:b.kind==='meteor'?1.2:.9,kind:b.kind==='meteor'?'meteor':'iceberg',damage:num(b.damage,b.kind==='meteor'?100:50,0,1e7)})):[];
 g.areas=Array.isArray(raw.areas)?raw.areas.filter(a=>a&&['flame','sandstorm','thunder','gravity','lightning'].includes(a.kind)&&Number.isFinite(a.x)&&Number.isFinite(a.z)).slice(0,12).map(a=>({kind:a.kind,fruit:FRUITS.find(f=>f.id===a.fruit)?.id,x:num(a.x,0,-220,220),z:num(a.z,0,-220,220),radius:num(a.radius,6,0,10),left:num(a.left,0,0,5),tick:num(a.tick,1,0,999),damage:num(a.damage,0,0,1e7)})):[];
 g.enemyShots=Array.isArray(raw.enemyShots)?raw.enemyShots.filter(p=>p&&['lead','ember','spark'].includes(p.kind)&&Number.isFinite(p.x)&&Number.isFinite(p.z)).slice(0,40).map(p=>({kind:p.kind,x:num(p.x,0,-220,220),z:num(p.z,0,-220,220),vx:num(p.vx,0,-40,40),vz:num(p.vz,0,-40,40),life:num(p.life,1,0,3),damage:num(p.damage,8,0,100)})):[];
 return g;
}
export function blocked(x,z){return BUILDINGS.some(b=>Math.abs(x-b.x)<b.w/2+.45&&Math.abs(z-b.z)<b.d/2+.45);}
export function nearestPlace(g){return PLACES.filter(p=>p.island===g.island).map(p=>({...p,distance:Math.hypot(g.x-p.x,g.z-p.z)})).filter(p=>p.distance<4.1).sort((a,b)=>a.distance-b.distance)[0]||null;}
export function target(g,range=48,enemies=g.enemies){return enemies.filter(e=>e.island===g.island&&e.hp>0&&Math.hypot(e.x-g.x,e.z-g.z)<=range).sort((a,b)=>Math.hypot(a.x-g.x,a.z-g.z)-Math.hypot(b.x-g.x,b.z-g.z))[0]||null;}
function event(g,text,kind='info',x=g.x,z=g.z){g.events.push({text,kind,x,z,...(g.eventSerial===undefined?{}:{id:++g.eventSerial})});if(g.events.length>20)g.events.shift();}
export function acceptQuest(g){if(g.quest)return false;g.quest={island:g.island,count:0};event(g,'Quest accepted · defeat 5 '+ISLANDS[g.island].plural+'!');return true;}
export function questReward(island){return {money:ISLANDS[island].questMoney,levels:1,points:3};}
export function claimQuest(g){if(!g.quest||g.quest.count<5||g.quest.island!==g.island)return false;const reward=questReward(g.quest.island);g.completed++;g.level++;g.money+=reward.money;g.points+=3;g.hp=maxHP(g);g.pendingCoins.push(g.runId+'-'+g.completed);g.quest=null;event(g,'LEVEL '+g.level+' · +$'+reward.money+' · +3 stat points','level');for(const i of Object.values(ISLANDS))if(g.level===i.level)event(g,i.name+' unlocked! Visit a ferry.','level');return true;}
export function spendStat(g,id){if(!Object.hasOwn(STAT_NAMES,id)||g.points<1)return false;g.points--;g.stats[id]++;if(id==='defense')g.hp=Math.min(maxHP(g),g.hp+10);return true;}
export function buyWeapon(g,id){const w=WEAPONS.find(w=>w.id===id);if(!w||g.island!=='town'||g.level<10||g.owned.includes(id)||g.money<w.price)return false;g.money-=w.price;g.owned.push(id);g.weapon=id;event(g,w.name+' purchased & equipped.');return true;}
export function equipWeapon(g,id){if(!g.owned.includes(id))return false;g.weapon=id;return true;}
export function buyFruit(g,id){const f=FRUITS.find(f=>f.id===id);if(!f||g.island!=='town'||g.level<10||g.fruits.includes(id)||g.money<f.price||g.level<f.level)return false;g.money-=f.price;g.fruits.push(id);event(g,f.name+' purchased. Eat it to unlock its moves.');return true;}
export function eatFruit(g,id){if(!g.fruits.includes(id))return false;g.fruit=id;event(g,FRUITS.find(f=>f.id===id).name+' eaten! Z and X use your powers.');return true;}
export function travel(g,destination){if(!Object.hasOwn(ISLANDS,destination)||g.level<ISLANDS[destination].level||g.island===destination)return false;g.island=destination;g.x=ISLANDS[destination].spawn.x;g.z=ISLANDS[destination].spawn.z;g.y=0;g.vy=0;g.hp=maxHP(g);g.projectiles=[];g.icebergs=[];g.areas=[];if(g.enemyShots)g.enemyShots=[];event(g,'Welcome to '+ISLANDS[destination].name+'!');return true;}
function damage(g,e,amount,kind='hit',crew=[g]){
 if(!e||e.hp<=0)return;
 e.hp=Math.max(0,e.hp-amount);e.hit=.25;event(g,'−'+amount,kind,e.x,e.z);
 if(e.hp)return;
 e.state='idle';e.respawn=9;e.frost=0;e.slow=0;
 for(const sailor of crew){
  if(sailor!==g&&(sailor.island!==e.island||Math.hypot(sailor.x-e.x,sailor.z-e.z)>20))continue;
  sailor.kills++;
  const bounty=ISLANDS[e.island].bounty;
  sailor.money+=bounty;
  if(sailor.quest?.island===e.island&&sailor.quest.count<5)sailor.quest.count++;
  event(sailor,e.name+' defeated · +$'+bounty+(sailor.quest?.island===e.island?' · '+sailor.quest.count+'/5':''),'kill',e.x,e.z);
 }
}
export function attack(g,enemies=g.enemies,crew=[g]){
 const w=WEAPONS.find(w=>w.id===g.weapon);
 if(g.attack>0)return false;
 const e=target(g,w.range,enemies);
 if(!e){if(g.eventSerial!==undefined)g.attack=.35;event(g,'Move closer to an enemy.');return false;}
 g.yaw=Math.atan2(e.x-g.x,e.z-g.z);g.attack=w.cooldown;g.swing=.28;
 const power=w.damage+(w.kind==='melee'?g.stats.strength*2:g.stats.gun*3);
 if(w.kind==='melee')damage(g,e,power,'hit',crew);
 else shoot(g,e,w.id==='slingshot'?'stone':'bullet',w.speed,power);
 return true;
}
function shoot(g,e,kind,speed,damage=0){const dx=e.x-g.x,dz=e.z-g.z,d=Math.hypot(dx,dz)||1;g.projectiles.push({kind,target:e.id,x:g.x,z:g.z,vx:dx/d*speed,vz:dz/d*speed,damage,life:3});g.yaw=Math.atan2(dx,dz);g.swing=.32;}
export function fruitDamage(g,base){return base>0?Math.round(base+g.stats.fruit*2):0;}
export function moveDescription(g,fruit,index){return fruit.moves[index].description.replace('{damage}',fruitDamage(g,fruit.moves[index].base));}
function area(g,kind,x,z,radius,left,damage,tick=1){g.areas.push({kind,x,z,radius,left,damage,tick});}
function areaDamage(g,x,z,radius,amount,kind,enemies,crew){for(const e of enemies)if(e.island===g.island&&e.hp>0&&Math.hypot(e.x-x,e.z-z)<=radius)damage(g,e,amount,kind,crew);}
export function usePower(g,index,enemies=g.enemies,crew=[g]){if(!g.fruit||![0,1].includes(index)||g.cooldowns[index]>0)return false;const f=FRUITS.find(f=>f.id===g.fruit);if(!f)return false;const move=f.moves[index],power=fruitDamage(g,move.base);
 if(g.fruit==='slow'&&index===1){g.freeze=10;g.cooldowns[1]=30*Math.max(.5,1-g.stats.fruit*.02);event(g,'TIME STOP · 10 seconds. Keep moving!','power');return true;}
 const e=target(g,g.fruit==='ember'&&index===1?7:32,enemies);if(!e){event(g,'No enemy in power range. Get closer.');return false;}g.cooldowns[index]=move.cooldown*Math.max(.5,1-g.stats.fruit*.02);
 if(g.fruit==='slow')shoot(g,e,'slow',22,power);
 else if(g.fruit==='glacier'){if(index===0)g.icebergs.push({target:e.id,x:e.x,z:e.z,left:.9,duration:.9,kind:'iceberg',damage:power});else shoot(g,e,'frost',30,power);}
 else if(g.fruit==='ember'){if(index===0)shoot(g,e,'fireball',24,power);else{areaDamage(g,g.x,g.z,7,power,'hit',enemies,crew);area(g,'flame',g.x,g.z,7,.65,0,999);}}
 else if(g.fruit==='sand'){if(index===0)shoot(g,e,'sand',30,power);else area(g,'sandstorm',e.x,e.z,6,5,power);}
 else if(g.fruit==='storm'){if(index===0){damage(g,e,power,'ice',crew);area(g,'lightning',e.x,e.z,1,.4,0,999);}else area(g,'thunder',e.x,e.z,6,3,power);}
 else if(g.fruit==='gravity'){if(index===0)g.icebergs.push({target:e.id,x:e.x,z:e.z,left:1.2,duration:1.2,kind:'meteor',damage:power});else area(g,'gravity',e.x,e.z,7,5,power);}
 else if(move.effect){
  const start=g.areas.length,effect=move.effect,near=enemies.filter(t=>t.island===g.island&&t.hp>0).sort((a,b)=>Math.hypot(a.x-e.x,a.z-e.z)-Math.hypot(b.x-e.x,b.z-e.z));
  const zone={vortex:['gravity',4],field:['sandstorm',5],burn:['flame',3]}[effect];
  if(zone)area(g,zone[0],e.x,e.z,7,zone[1],power);
  else {
   const radius=effect==='surge'?10:effect==='bind'?7:effect==='chain'?16:0;
   for(const t of effect==='chain'?near.slice(0,3):radius?near:[e]){
    if(Math.hypot(t.x-e.x,t.z-e.z)>radius)break;
    if(effect==='bind')t.slow=5;
    if(effect==='drain')g.hp=Math.min(maxHP(g),g.hp+Math.floor(Math.min(t.hp,power)/4));
    damage(g,t,power,'ice',crew);
    if(effect==='chain')area(g,'lightning',t.x,t.z,1,.45,0,999);
   }
   if(effect!=='chain')area(g,'lightning',e.x,e.z,radius||1,.55,0,999);
  }
  for(let j=start;j<g.areas.length;j++)g.areas[j].fruit=f.id;
 }
 event(g,move.name.toUpperCase()+(power?' · '+power+' damage'+(['field','burn','vortex'].includes(move.effect)||['Frostbite','Sandstorm','Thunderstorm','Gravity Well'].includes(move.name)?' per tick':''):''),'power');return true;
}
function safe(g){return PLACES.some(p=>p.island===g.island&&Math.hypot(g.x-p.x,g.z-p.z)<4.5);}
function move(g,dx,dz,dt){const i=ISLANDS[g.island],speed=6.7;let x=g.x+dx*speed*dt,z=g.z+dz*speed*dt;const d=Math.hypot(x-i.x,z-i.z);if(d>i.r-.6){x=i.x+(x-i.x)/d*(i.r-.6);z=i.z+(z-i.z)/d*(i.r-.6);}if(!blocked(x,g.z))g.x=x;if(!blocked(g.x,z))g.z=z;if(Math.hypot(dx,dz)>.1)g.yaw=Math.atan2(dx,dz);}
function respawnPlayer(g){
 const s=ISLANDS[g.island].spawn;
 g.x=s.x;g.z=s.z;g.y=0;g.vy=0;g.hp=maxHP(g);g.hurt=1;
 g.projectiles=[];g.icebergs=[];g.areas=[];
 if(g.enemyShots)g.enemyShots.length=0;
 if(g.enemies)for(const e of g.enemies){e.x=e.homeX;e.z=e.homeZ;e.state='idle';e.timer=0;}
 event(g,'Rescued at the dock. Your quest, money and levels are safe.','rescue');
}
function hurtPlayer(g,amount){g.hp-=amount;g.hurt=.55;g.regen=0;event(g,'−'+amount,'hurt',g.x,g.z);if(g.hp<=0)respawnPlayer(g);}
function movePlayer(g,input,dt){
 g.time+=dt;g.attack=Math.max(0,g.attack-dt);g.swing=Math.max(0,g.swing-dt);g.hurt=Math.max(0,g.hurt-dt);g.cooldowns=g.cooldowns.map(c=>Math.max(0,c-dt));
 g.freeze=Math.max(0,g.freeze-dt);
 let dx=num(input.x,0,-1,1),dz=num(input.z,0,-1,1),length=Math.hypot(dx,dz);if(length>1){dx/=length;dz/=length;}
 move(g,dx*(input.sprint?1.4:1),dz*(input.sprint?1.4:1),dt);
 if(input.jump&&g.y===0)g.vy=7;
 g.vy-=18*dt;g.y=Math.max(0,g.y+g.vy*dt);if(!g.y)g.vy=0;
}
function pathDistance(p,x,z,ox,oz){
 const vx=x-ox,vz=z-oz,t=clamp(((p.x-ox)*vx+(p.z-oz)*vz)/(vx*vx+vz*vz||1),0,1);
 return Math.hypot(ox+vx*t-p.x,oz+vz*t-p.z);
}
// Player attacks keep moving during Time Stop.
function playerEffects(g,enemies,crew,dt,worldDt){
 for(const p of g.projectiles){
  p.life-=dt;
  const e=enemies[p.target];
  if(!e||e.hp<=0){p.life=0;continue;}
  const ox=p.x,oz=p.z;p.x+=p.vx*dt;p.z+=p.vz*dt;
  if(blocked(p.x,p.z)){p.life=0;continue;}
  if(pathDistance(e,p.x,p.z,ox,oz)>=1)continue;
  if(p.kind==='slow'){damage(g,e,p.damage,'hit',crew);e.slow=6;event(g,'SLOWED · 6 seconds','power',e.x,e.z);}
  else if(p.kind==='frost'){e.frost=5;e.frostTick=1;e.frostDamage=p.damage;e.frostOwner=crew.indexOf(g);event(g,'FROSTBITE','ice',e.x,e.z);}
  else{damage(g,e,p.damage,'hit',crew);if(p.kind==='sand'&&e.hp>0)e.slow=3;}
  p.life=0;
 }
 g.projectiles=g.projectiles.filter(p=>p.life>0);
 for(const b of g.icebergs){
  b.left-=dt;if(b.left>0)continue;
  if(b.kind==='meteor')areaDamage(g,b.x,b.z,5,b.damage,'hit',enemies,crew);
  else{const e=enemies[b.target];if(e&&e.hp>0&&Math.hypot(e.x-b.x,e.z-b.z)<4.5)damage(g,e,b.damage??50,'ice',crew);}
  event(g,b.kind==='meteor'?'Meteor impact':'Ice impact','impact',b.x,b.z);
 }
 g.icebergs=g.icebergs.filter(b=>b.left>0);
 for(const a of g.areas){
  const elapsed=Math.min(a.left,dt);a.left-=elapsed;a.tick-=elapsed;
  if(a.kind==='gravity'&&worldDt)for(const e of enemies){if(e.island!==g.island||e.hp<=0)continue;const dx=a.x-e.x,dz=a.z-e.z,d=Math.hypot(dx,dz);if(d>.5&&d<a.radius){const nx=e.x+dx/d*2.6*worldDt,nz=e.z+dz/d*2.6*worldDt;if(!blocked(nx,nz)){e.x=nx;e.z=nz;}}}
  if(a.kind==='sandstorm')for(const e of enemies)if(e.island===g.island&&e.hp>0&&Math.hypot(e.x-a.x,e.z-a.z)<=a.radius)e.slow=Math.max(e.slow,.25);
  while(a.tick<=1e-8){areaDamage(g,a.x,a.z,a.radius,a.damage,a.kind==='thunder'?'ice':'hit',enemies,crew);a.tick+=1;}
 }
 g.areas=g.areas.filter(a=>a.left>1e-8);
}
function npcShots(shots,crew,worldDt){
 for(const p of shots){
  const dt=worldDt(p.island);if(!dt)continue;
  const ox=p.x,oz=p.z;p.life-=dt;p.x+=p.vx*dt;p.z+=p.vz*dt;
  if(blocked(p.x,p.z)){p.life=0;continue;}
  for(const sailor of crew){
   if((p.island&&sailor.island!==p.island)||sailor.y>=1.2||pathDistance(sailor,p.x,p.z,ox,oz)>=.65)continue;
   if(!safe(sailor)&&sailor.hurt<=0)hurtPlayer(sailor,p.damage);
   p.life=0;break;
  }
 }
}
function enemyAI(e,party,shots,dt){
 if(!party.length)return;
 const cfg=ISLANDS[e.island],ranged=cfg.range>3,factor=e.slow>0?.3:1;
 let g=party[0],distance=Infinity;
 for(const sailor of party){
  const d=Math.hypot(sailor.x-e.x,sailor.z-e.z);
  if(!sailor.protected&&d<distance){g=sailor;distance=d;}
 }
 const d=Math.hypot(g.x-e.x,g.z-e.z),home=Math.hypot(e.x-e.homeX,e.z-e.homeZ);
 if(g.protected||home>13||d>22){e.state='return';e.timer=0;}
 else if(e.state==='idle'&&d<(ranged?16:9))e.state='chase';
 if(e.state==='windup'){
  e.timer-=dt*factor;
  if(e.timer<=0){
   if(!ranged){if(d<2.5&&g.y<1.1&&g.hurt<=0)hurtPlayer(g,cfg.damage);}
   else if((e.type==='ember'||e.type==='storm')&&e.casts%2===1){
    for(const sailor of party){
     event(sailor,e.type==='ember'?'Eruption!':'Lightning!','impact',e.aimX,e.aimZ);
     if(!sailor.protected&&Math.hypot(sailor.x-e.aimX,sailor.z-e.aimZ)<2.7&&sailor.y<1.2&&sailor.hurt<=0)hurtPlayer(sailor,cfg.damage+6);
    }
   }else{
    const dx=e.aimX-e.x,dz=e.aimZ-e.z,l=Math.hypot(dx,dz)||1,speed=e.type==='marine'?15:11;
    shots.push({kind:e.type==='marine'?'lead':e.type==='ember'?'ember':'spark',island:e.island,x:e.x,z:e.z,vx:dx/l*speed,vz:dz/l*speed,life:3,damage:cfg.damage});
   }
   e.casts++;e.state='recover';e.timer=ranged?1.7:1;
  }
 }else if(e.state==='recover'){e.timer-=dt*factor;if(e.timer<=0)e.state='chase';}
 else if(e.state==='return'){
  const dx=e.homeX-e.x,dz=e.homeZ-e.z,l=Math.hypot(dx,dz);
  if(l<.3){e.state='idle';e.hp=Math.min(e.maxHp,e.hp+dt*5);}
  else{const nx=e.x+dx/l*2.5*dt,nz=e.z+dz/l*2.5*dt;if(!blocked(nx,nz)){e.x=nx;e.z=nz;}}
 }else if(e.state==='chase'){
  e.yaw=Math.atan2(g.x-e.x,g.z-e.z);
  if(d<cfg.range){e.state='windup';e.timer=ranged?1:.7;e.aimX=g.x;e.aimZ=g.z;}
  else{const speed=cfg.speed*factor*dt,nx=e.x+(g.x-e.x)/(d||1)*speed,nz=e.z+(g.z-e.z)/(d||1)*speed;if(!blocked(nx,nz)){e.x=nx;e.z=nz;}}
 }
}
function tickWorld(world,crew,inputs,dt){
 const {enemies,enemyShots}=world,solo=crew.length===1,parties={};
 const frozen={};
 for(const g of crew)frozen[g.island]=Math.max(frozen[g.island]||0,g.freeze);
 const soloFreeze=solo?frozen[crew[0].island]:null;
 const worldDt=island=>dt-Math.min(dt,(soloFreeze??frozen[island])||0);
 for(let seat=0;seat<crew.length;seat++){
  const g=crew[seat],input=inputs[seat]||{};
  movePlayer(g,input,dt);
  if(input.attack)attack(g,enemies,crew);
  playerEffects(g,enemies,crew,dt,worldDt(g.island));
  g.protected=safe(g);
  (parties[g.island]??=[]).push(g);
 }
 npcShots(enemyShots,crew,worldDt);
 world.enemyShots=enemyShots.filter(p=>p.life>0);
 for(const e of enemies){
  e.hit=Math.max(0,e.hit-dt);
  const elapsed=worldDt(e.island);if(!elapsed)continue;
  if(e.hp<=0){
   e.respawn-=elapsed;
   if(e.respawn<=0)Object.assign(e,{hp:e.maxHp,x:e.homeX,z:e.homeZ,state:'idle',timer:0,slow:0,frost:0});
   continue;
  }
  e.slow=Math.max(0,e.slow-elapsed);
  if(e.frost>0){
   const duration=Math.min(e.frost,elapsed);
   e.frost-=duration;e.frostTick-=duration;
   while(e.frostTick<=1e-8&&e.hp>0){damage(crew[e.frostOwner]??crew[0],e,e.frostDamage??10,'ice',crew);e.frostTick+=1;}
   if(!e.hp)continue;
  }
  enemyAI(e,parties[e.island]||[],world.enemyShots,elapsed);
 }
 // Nearby NPCs keep enough space between them to remain separate targets.
 for(let a=0;a<enemies.length;a++)for(let b=a+1;b<enemies.length;b++){
  const e=enemies[a],f=enemies[b];
  if(!e.hp||!f.hp||e.island!==f.island||!worldDt(e.island))continue;
  const dx=e.x-f.x,dz=e.z-f.z,d=Math.hypot(dx,dz);
  if(d>0&&d<1.1){const push=(1.1-d)*.5;e.x+=dx/d*push;e.z+=dz/d*push;f.x-=dx/d*push;f.z-=dz/d*push;}
 }
 for(const g of crew){
  g.regen+=dt;
  const atDock=safe(g);
  if((atDock||g.regen>5)&&g.hp<maxHP(g))g.hp=Math.min(maxHP(g),g.hp+dt*(atDock?12:3));
 }
}
function advance(world,crew,inputs,dt,maxDt){
 if(!Number.isFinite(dt)||dt<=0)return;
 let remaining=Math.min(dt,maxDt);
 while(remaining>1e-8){const slice=Math.min(remaining,1/60);tickWorld(world,crew,inputs,slice);remaining-=slice;}
}
export function step(g,input={},dt=0){advance(g,[g],[input],dt,60);}

export function createCrewVoyage(id){
 const crew=[0,1].map(seat=>{
  const {enemies,enemyShots,...sailor}=freshGame(id+'-'+seat);
  sailor.x+=seat===0?-1.3:1.3;sailor.eventSerial=0;
  return sailor;
 });
 return {crew,enemies:enemyRoster(),enemyShots:[],waiting:false};
}
export function advanceCrewVoyage(voyage,inputs,dt){
 if(!voyage.waiting)advance(voyage,voyage.crew,inputs,dt,.4);
}
export function crewAction(voyage,seat,action,args={}){
 const g=voyage.crew[seat];if(!g||voyage.waiting)return false;
 switch(action){
  case 'attack':return attack(g,voyage.enemies,voyage.crew);
  case 'power':return usePower(g,args.index,voyage.enemies,voyage.crew);
  case 'stat':return spendStat(g,args.id);
  case 'equip':return equipWeapon(g,args.id);
  case 'eat':return eatFruit(g,args.id);
  case 'coin':{
   const i=g.pendingCoins.indexOf(args.id);if(i<0)return false;
   g.pendingCoins.splice(i,1);return true;
  }
 }
 const place=nearestPlace(g);
 switch(action){
  case 'accept':return place?.kind==='quest'&&acceptQuest(g);
  case 'claim':return place?.kind==='quest'&&claimQuest(g);
  case 'weapon':return place?.kind==='weapons'&&buyWeapon(g,args.id);
  case 'fruit':return place?.kind==='fruits'&&buyFruit(g,args.id);
  case 'travel':return place?.kind==='boat'&&travel(g,args.id);
  default:return false;
 }
}
export function crewVoyageView(voyage,seat){
 const own=voyage.crew[seat],onIsland=voyage.crew.filter(p=>p.island===own.island);
 const actors=voyage.crew.map(({x,y,z,yaw,island,hp,level,weapon,swing,fruit,cooldowns},id)=>({id,x,y,z,yaw,island,hp,level,weapon,swing,fruit,cooldowns}));
 return {...own,actors,seat,waiting:voyage.waiting,freeze:Math.max(...onIsland.map(p=>p.freeze)),
  projectiles:onIsland.flatMap(p=>p.projectiles),icebergs:onIsland.flatMap(p=>p.icebergs),areas:onIsland.flatMap(p=>p.areas),
  enemyShots:voyage.enemyShots.filter(p=>p.island===own.island),enemies:voyage.enemies.filter(e=>e.island===own.island)};
}

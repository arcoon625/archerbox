import {abilityById} from './abilities.js?v=taglobby1';

export const FIELD={halfWidth:17,line:23,end:29};
export const NAMES=['You','Volt','Blaze','Axel','Echo','Nova','Jett','Maya','Dash','Reed','Skye','Kai','Ivy','Zane','Remy','Luna','Scout','Rory','Piper'];
const BOT_JUKE_COOLDOWN=2.8;
const SPIN_DURATION=.46;
export const TAG_COOLDOWN=.64;
const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const runners=g=>g.actors.filter(p=>!p.tagger);
const taggers=g=>g.actors.filter(p=>p.tagger);
const activeRunners=g=>runners(g).filter(p=>p.status==='running');
const hidden=(g,p)=>p.id===0&&g.effects.ghost>0;
const dodging=p=>p.juke>p.spinDuration*.37;
const shielded=(g,p)=>p.id===0&&(g.effects.phase>0||g.effects.guard>0);
const freshEffects=()=>({used:false,boost:0,ghost:0,phase:0,shield:0,guard:0});

function resetMotion(p){
 p.juke=p.jukeCooldown=p.reach=p.tagCooldown=p.stun=p.freeze=p.moving=0;
 p.jukeQueued=false;
}

function lineup(g){
 const lane=runners(g);
 lane.forEach((p,i)=>{
  const columns=Math.min(9,lane.length);
  const column=i%columns;
  p.x=(column-(columns-1)/2)*3.05;
  p.z=-g.direction*(FIELD.line+1.1+Math.floor(i/columns)*2);
  p.yaw=g.direction===1?0:Math.PI;
  p.status='waiting';
 });
 const chasers=taggers(g);
 chasers.forEach((p,i)=>{
  const columns=Math.min(9,chasers.length);
  p.x=(i%columns-(columns-1)/2)*2.65;
  p.z=-g.direction*(Math.floor(i/columns)*3+1);
  p.yaw=g.direction===1?Math.PI:0;
  p.status='tagger';
 });
 for(const p of g.actors)resetMotion(p);
}

export function createGame(lead=1,random=Math.random,abilityId=null){
 const ability=abilityById(abilityId);
 if(!Number.isInteger(lead)||!NAMES[lead])lead=1;
 const second=lead===2?1:2;
 const g={
  actors:NAMES.map((name,id)=>({
   id,name,tagger:id===lead||id===second,tags:0,crossings:0,
   speed:6.8+random()*1.1,boldness:random(),stride:0,spinDuration:id===0?ability?.spinDuration||SPIN_DURATION:SPIN_DURATION
  })),
  random,lead,ability,effects:freshEffects(),round:1,direction:1,phase:'pick',timer:.85,
  called:null,choice:null,winner:null,status:'',firstCall:true
 };
 lineup(g);
 return g;
}

export function callRunner(g,id){
 if(g.phase!=='pick'||!g.actors[id]||g.actors[id].tagger)return false;
 g.called=id;
 g.phase='choose';
 g.timer=1.25;
 g.firstCall=false;
 return true;
}

export function chooseCrossing(g,choice){
 if(g.phase!=='choose'||!['hero','chicken'].includes(choice))return false;
 g.choice=choice;
 startStage(g,choice==='hero'?'hero':'group');
 return true;
}

function startStage(g,stage){
 g.stage=stage;
 g.phase='countdown';
 g.timer=1.65;
 for(const p of taggers(g)){
  if(p.freeze>0){p.freeze=0;p.stun=0;}
 }
 for(const p of runners(g)){
  if(p.status==='waiting'&&(stage==='group'||p.id===g.called))p.status='running';
 }
 g.effects=freshEffects();
 const player=g.actors[0];
 if(player.status==='running'){
  g.effects.shield=g.ability?.shield||0;
  player.z+=g.direction*(g.ability?.headStart||0);
 }
}

function finishStage(g){
 if(g.stage==='hero'){
  const hero=g.actors[g.called];
  g.status=hero.tagger?'The hero was tagged. Everyone else runs now.'
   :hero.status==='safe'?'The hero made it. Everyone else runs now.'
   :'Time ran out. The hero runs again with the group.';
  if(hero.status==='running'){
   hero.status='waiting';
   hero.x=0;
   hero.z=-g.direction*(FIELD.line+1.1);
  }
  startStage(g,'group');
  return;
 }
 const remaining=runners(g);
 if(remaining.length<=1){
  g.phase='finished';
  g.winner=remaining[0]?.id??null;
  return;
 }
 g.phase='break';
 g.timer=2.4;
}

function tickSetup(g,dt){
 if((g.phase==='pick'&&g.lead===0)||(g.phase==='choose'&&g.called===0))return;
 g.timer=Math.max(0,g.timer-dt);
 if(g.timer>0)return;
 if(g.phase==='pick'){
  const choices=runners(g);
  const player=choices.find(p=>p.id===0);
  callRunner(g,g.firstCall&&player?player.id:choices[Math.floor(g.random()*choices.length)].id);
 }else if(g.phase==='choose'){
  chooseCrossing(g,g.random()<.34?'hero':'chicken');
 }else if(g.phase==='countdown'){
  g.phase='crossing';
  g.timer=(g.stage==='hero'?13:19)+(g.actors[0].status==='running'?(g.ability?.clock||0):0);
 }else if(g.phase==='break'){
  g.round++;
  g.direction*=-1;
  g.phase='pick';
  g.timer=.85;
  g.called=null;
  g.choice=null;
  g.status='';
  lineup(g);
 }
}

export function move(p,x,z,speed,dt){
 const length=Math.hypot(x,z);
 if(length<.01){
  p.moving=0;
  return;
 }
 const strength=Math.min(1,length);
 p.yaw=Math.atan2(x,z);
 p.moving=speed*strength;
 p.stride+=p.moving*dt;
 p.x=clamp(p.x+x/length*p.moving*dt,-FIELD.halfWidth,FIELD.halfWidth);
 p.z=clamp(p.z+z/length*p.moving*dt,-FIELD.end,FIELD.end);
}

export function juke(p){
 if(p.tagger||p.status!=='running'||p.jukeCooldown>0)return false;
 if(p.id===0&&p.juke>0){
  p.jukeQueued=true;
 }else{
  p.juke=p.spinDuration;
  p.jukeQueued=false;
  if(p.id!==0)p.jukeCooldown=BOT_JUKE_COOLDOWN;
 }
 return true;
}

export function createPracticeRunner(x,z){
 const player={id:0,x,z,yaw:0,status:'running',tagger:false,stride:0,spinDuration:SPIN_DURATION};
 resetMotion(player);
 return player;
}

export function advanceMotion(p,dt){
 for(const key of ['juke','jukeCooldown','reach','tagCooldown','stun','freeze'])p[key]=Math.max(0,p[key]-dt);
}
export function nextJuke(p,pressed){
 if(pressed||p.jukeQueued&&p.juke===0)juke(p);
}
export function runnerSpeed(p,boost=1,late=1){
 return 8.2*Math.max(boost,late,p.juke>0?1.24:1);
}

export function canUseAbility(g){
 const player=g.actors[0];
 return g.phase==='crossing'&&player.status==='running'&&!g.effects.used&&!!g.ability?.active;
}

function useAbility(g,horizontal){
 if(!canUseAbility(g))return;
 const player=g.actors[0],effect=g.ability.active;
 if(effect.freeze){
  const nearby=taggers(g).filter(p=>distance(p,player)<=effect.range)
   .sort((a,b)=>distance(a,player)-distance(b,player));
  if(!nearby.length){g.status='Get closer to a tagger to freeze them.';return;}
  const frozen=effect.range===Infinity?nearby:nearby.slice(0,1);
  for(const p of frozen){p.stun=Math.max(p.stun,effect.freeze);p.freeze=effect.freeze;p.reach=0;p.moving=0;}
 }
 if(effect.dash){
  const side=Math.sign(horizontal)||(player.x>0?-1:1);
  player.x=clamp(player.x+side*effect.dash,-FIELD.halfWidth,FIELD.halfWidth);
 }
 if(effect.boost)g.effects.boost=effect.seconds;
 if(effect.ghost)g.effects.ghost=effect.ghost;
 if(effect.phase)g.effects.phase=effect.phase;
 g.effects.used=true;
 g.status=g.ability.name+' activated!';
}

function reach(p){
 if(!p.tagger||p.tagCooldown>0||p.stun>0)return;
 p.reach=.18;
 p.tagCooldown=TAG_COOLDOWN;
}

function convert(g,p,by){
 p.tagger=true;
 p.status='tagger';
 p.reach=0;
 p.juke=0;
 p.jukeQueued=false;
 p.stun=.85;
 p.moving=0;
 if(by){
  by.tags++;
  if(by.id===0&&g.ability?.tagBoost)g.effects.boost=g.ability.tagBoostSeconds;
 }
 if(p.id===0)g.effects=freshEffects();
 if(p.id===0)g.status=by?by.name+' tagged you! Chase the runners and tap T.'
  :'Time ran out. You joined the taggers. Tap T near a runner.';
 else if(by?.id===0)g.status='You tagged '+p.name+'! They’re on your team now.';
}

function tagNearby(g,by,running){
 const reach=1.55+(by.id===0?(g.ability?.reach||0):0);
 const target=running.filter(p=>p.status==='running'&&!dodging(p)&&!hidden(g,p)&&!shielded(g,p)
  &&Math.abs(p.z)<FIELD.line&&distance(p,by)<=reach)
  .sort((a,b)=>distance(a,by)-distance(b,by))[0];
 if(!target)return;
 by.reach=0;
 if(target.id===0&&g.effects.shield>0){
  g.effects.shield--;
  g.effects.guard=.55;
  g.status='Shield blocked '+by.name+'’s tag!';
  return;
 }
 convert(g,target,by);
}

function botRunner(g,p,chasers,dt){
 let steer=0;
 let drive=1;
 for(const other of chasers){
  if(other.stun>0)continue;
  const ahead=(other.z-p.z)*g.direction,gap=distance(p,other);
  if(ahead<-1.5||gap>7)continue;
  const left=p.x<other.x-.25||(Math.abs(p.x-other.x)<=.25&&p.id%2===0);
  const side=left?-1:1;
  const room=side<0?p.x+FIELD.halfWidth:FIELD.halfWidth-p.x;
  steer+=(room<1.9?-side:side)*Math.pow(1-gap/7,1.4)*1.5;
  if(gap<2.5&&p.boldness>.27)juke(p);
  if(gap<4.3)drive=.75;
 }
 const x=clamp(steer,-1.25,1.25);
 move(p,x,drive*g.direction,p.speed*(p.juke>0?1.17:1),dt);
}

function chase(g,p,running,targets,dt){
 let chosen=null,best=Infinity;
 for(const runner of running){
  if(runner.status!=='running'||hidden(g,runner))continue;
  const cost=distance(p,runner)+(targets.get(runner.id)||0)*4.2;
  if(cost<best){chosen=runner;best=cost;}
 }
 if(!chosen){p.moving=0;return;}
 targets.set(chosen.id,(targets.get(chosen.id)||0)+1);
 const dx=chosen.x-p.x;
 const lead=distance(p,chosen)>3.2?Math.min(2.2,(FIELD.line-Math.abs(chosen.z))*.45):0;
 const dz=chosen.z-p.z+g.direction*Math.max(0,lead);
 move(p,dx,dz,p.speed*.99,dt);
 if(distance(p,chosen)<=1.5&&!dodging(chosen)&&!shielded(g,chosen)&&Math.abs(chosen.z)<FIELD.line)reach(p);
}

export function tick(g,input,dt){
 if(g.phase==='finished')return;
 if(g.phase!=='crossing'){tickSetup(g,dt);return;}
 const player=g.actors[0];
 const running=activeRunners(g),chasers=taggers(g);
 const horizontal=-(input.x||0)*g.direction,forward=-(input.z||0)*g.direction;
 for(const p of g.actors)advanceMotion(p,dt);
 for(const key of ['boost','ghost','phase','guard'])g.effects[key]=Math.max(0,g.effects[key]-dt);
 nextJuke(player,input.juke);
 if(input.ability)useAbility(g,horizontal);
 if(input.tag)reach(player);
 for(const p of running){
  if(p.id===0){
   const boost=g.effects.boost>0?g.ability.active.boost:1;
   const late=g.timer<=5?g.ability?.lateBoost||1:1;
   move(p,horizontal,forward,runnerSpeed(p,boost,late),dt);
  }
  else botRunner(g,p,chasers,dt);
  if(p.z*g.direction>=FIELD.line){
   p.status='safe';
   p.moving=0;
   p.z=g.direction*(FIELD.line+1.3);
   p.crossings++;
   if(p.id===0){
    p.juke=0;p.jukeQueued=false;
    g.effects=freshEffects();
    g.status='Safe! Wait here for the next crossing.';
   }
  }
 }
 const targets=new Map();
 for(const p of chasers){
  if(p.stun>0)continue;
  if(p.id===0)move(p,horizontal,forward,8.7*(g.effects.boost>0?g.ability.tagBoost:1),dt);
  else chase(g,p,running,targets,dt);
  if(p.reach>0)tagNearby(g,p,running);
 }
 g.timer=Math.max(0,g.timer-dt);
 if(g.timer===0&&g.stage==='group')for(const p of activeRunners(g))convert(g,p,null);
 if(g.timer===0||!activeRunners(g).length)finishStage(g);
}

export const SAFE_Z=44;
export const MAX_CITY_PLAYERS=4;
const STREET_EDGE=23;
const NAMES=['You','Mika','Rio','Jett','Tess','Koa','Wren','Indi','Sol','Bex','Vega','Nix','Zuri','Finn'];
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const range=(v,a,b)=>v>=Math.min(a,b)&&v<=Math.max(a,b);

export const DISTRICTS=[
 {name:'Signal Market',note:'Sunset alleys, market stalls, and a shortcut over the tramway.',roof:-13,sky:0xf0b48c,fog:0xc99282,street:0x41464b,trim:0xffbc65,wall:0x925f59},
 {name:'Harbor Exchange',note:'Blue-hour docks, stacked cargo, and a zipline above the old canal road.',roof:13,sky:0x557289,fog:0x4a647b,street:0x273843,trim:0x74e4f3,wall:0x426575}
];
export const TRAITS=[
 {name:'Quickstep',note:'Dash recharges faster.',dash:1.25,wall:.55,flow:1.5},
 {name:'Wall Grip',note:'Stay on a wall longer.',dash:1.85,wall:.94,flow:1.5},
 {name:'Slipstream',note:'Build speed faster while moving.',dash:1.85,wall:.55,flow:2.25}
];

export function makeDistrict(index){
 const theme=DISTRICTS[index]||DISTRICTS[0],roof=theme.roof;
 const harbor=theme===DISTRICTS[1];
 const roofSpans=harbor?[[-25,-15],[-11,10],[14,25]]:[[-25,-17],[-13,13],[17,25]];
 const zipEnd=harbor?13:10;
 const decks=[
  ...roofSpans.map(([a,b])=>({x:roof,w:7,a,b,h:3.2,kind:'roof'})),
  ...[[-25,-zipEnd+3],[zipEnd-3,25]].map(([a,b])=>({x:-roof,w:7,a,b,h:5.1,kind:'tower'}))
 ];
 const ramps=decks.filter(deck=>Math.abs(deck.a)===25||deck.b===25).map(deck=>{
  const end=deck.b===25?25:-25;
  return {x:deck.x,w:6.4,entry:end*1.48,end,h:deck.h};
 });
 const barriers=harbor?[
  {x:-5,z:21,w:4.2,d:1.5,h:.91},{x:6,z:-21,w:4.4,d:1.5,h:.91},
  {x:-5,z:3,w:2.4,d:3.1,h:1.05},{x:5,z:-3,w:2.4,d:3.1,h:1.05},
  {x:1,z:-12,w:5.5,d:3.4,h:1.48},{x:-1,z:12,w:5.5,d:3.4,h:1.48}
 ]:[
  {x:0,z:23,w:5.8,d:1.25,h:.83},{x:1,z:-23,w:7,d:1.25,h:.83},
  {x:-5,z:4,w:2.3,d:2.6,h:1.08},{x:5,z:-4,w:2.3,d:2.6,h:1.08},
  {x:3,z:12,w:4,d:2.8,h:1.52},{x:-3,z:-12,w:3.8,d:2.8,h:1.52}
 ];
 return {theme,decks,ramps,barriers,zip:{x:-roof,z:zipEnd,y:5.1}};
}

export function makeMatch({district=0,role='runner',trait=0,fast=false,players=[{name:'You',role,trait}]}={}){
 const hunters=players.flatMap((p,i)=>p.role==='hunter'?[i]:[]).slice(0,2);
 for(let i=NAMES.length-1;hunters.length<2;i--)hunters.push(i);
 const actors=NAMES.map((name,id)=>({
  id,name:players[id]?.name||name,human:id<players.length,role:hunters.includes(id)?'hunter':'runner',
  x:0,y:0,z:0,vy:0,vx:0,vz:0,dx:0,dz:-1,grounded:true,
  state:'running',flow:0,dash:0,dashTime:0,slide:0,wall:0,zip:0,
  tag:0,pulse:0,flash:0,tags:0,crossings:0,notice:'',noticeTime:0,trait:TRAITS[players[id]?.trait??id%3]||TRAITS[0]
 }));
 const game={map:makeDistrict(district),actors,dir:-1,round:1,phase:'ready',timer:2.2,
  time:0,fast,winner:null,shots:[],tags:[],safe:0};
 startRound(game);
 return game;
}

function startRound(g){
 let hunterCount=0,runnerCount=0;
 for(const p of g.actors){
  const hunter=p.role==='hunter';
  const i=hunter?hunterCount++:runnerCount++;
  Object.assign(p,{x:hunter?(i-(g.actors.filter(a=>a.role==='hunter').length-1)/2)*3.4:(i%6-2.5)*5.9,
   y:0,z:hunter?-g.dir*(2+Math.floor(i/8)*6):-g.dir*(46+Math.floor(i/6)*2),
   vy:0,vx:0,vz:0,dx:0,dz:hunter?-g.dir:g.dir,grounded:true,
   state:hunter?'hunting':'running',flow:0,dash:0,dashTime:0,slide:0,wall:0,zip:0,tag:0,pulse:0,flash:0});
 }
 g.phase='ready';g.timer=g.round===1?2.2:1.65;g.safe=0;g.shots.length=0;g.tags.length=0;
}

export function surface(map,x,z){
 for(const r of map.ramps)if(Math.abs(x-r.x)<r.w/2&&range(z,r.entry,r.end))
  return r.h*(z-r.entry)/(r.end-r.entry);
 for(const d of map.decks)if(Math.abs(x-d.x)<d.w/2&&range(z,d.a,d.b))return d.h;
 return 0;
}
function nearWall(map,p){
 for(const d of map.decks){
  const delta=p.x-d.x;
  if(range(p.z,d.a+.2,d.b-.2)&&Math.abs(Math.abs(delta)-d.w/2)<1.12&&p.y<d.h-.22)
   return {x:Math.sign(delta),h:d.h};
 }
 return null;
}
function availableZip(g,p){
 const {zip}=g.map;
 return Math.abs(p.x-zip.x)<2.9&&Math.abs(p.z+g.dir*zip.z)<2.9&&p.y>zip.y-1;
}
function notify(player,text){if(player.human){player.notice=text;player.noticeTime=2.25;}}
function convert(g,p,by){
 if(p.state!=='running')return;
 p.state='caught';p.zip=0;p.flow=0;p.flash=.52;
 g.tags.push({x:p.x,y:p.y+.65,z:p.z,t:.45,kind:'tag'});
 if(by)by.tags++;
 notify(p,'Tagged! You join the hunters on the next crossing.');
 if(by)notify(by,'Tagged '+p.name+'!');
}
function atSafeEnd(g,p){return p.z*g.dir>=SAFE_Z;}
function protectedRunner(g,p){return p.z*g.dir<=-SAFE_Z&&g.timer>(g.fast?22:27)-3.8;}

function drive(g,p,input,dt){
 const {map,dir}=g;
 for(const key of ['dash','dashTime','slide','wall','tag','pulse','flash'])p[key]=Math.max(0,p[key]-dt);
 if(input.zip&&availableZip(g,p)&&!p.zip){
  p.zip=.94;p.grounded=false;p.lastZip=p.z;p.vy=0;p.x=map.zip.x;
  notify(p,'Zipline shortcut!');
 }
 if(p.zip>0){
  const zip=map.zip;
  p.zip=Math.max(0,p.zip-dt);
  p.z=p.lastZip+(dir*zip.z-p.lastZip)*(1-p.zip/.94);
  p.y=zip.y+Math.sin((1-p.zip/.94)*Math.PI)*.85;
  p.dx=0;p.dz=dir;p.vz=dir*12;p.vx=0;p.grounded=!p.zip;
  return;
 }
 const strength=Math.min(1,Math.hypot(input.x||0,input.z||0));
 const x=strength?(input.x||0)/Math.hypot(input.x||0,input.z||0):0;
 const z=strength?(input.z||0)/Math.hypot(input.x||0,input.z||0):0;
 if(strength>.06&&!p.dashTime){p.dx=x;p.dz=z;}
 if(input.dash&&!p.dash){
  p.dash=p.trait.dash;p.dashTime=.22;
 }
 if(input.slide&&p.grounded&&strength>.25&&!p.slide)p.slide=.48;
 const wall=nearWall(map,p);
 if(input.jump){
  if(p.grounded){p.vy=8.9;p.grounded=false;}
  else if(wall&&p.wall<=0){p.wall=p.trait.wall;p.vy=5.4;}
 }
 if(p.wall&&(!wall||p.grounded))p.wall=0;
 const pace=(p.role==='hunter'?8.4:8.15)+(input.sprint?1.25:0)+p.flow*2.15;
 const speed=p.dashTime?21:p.slide?12.1:p.wall?Math.max(10.4,pace):pace*strength;
 const vx=p.dashTime||p.slide?p.dx*speed:p.wall&&wall?wall.x*-.9:x*speed;
 const vz=p.dashTime||p.slide?p.dz*speed:p.wall?(p.dz>=0?1:-1)*speed:z*speed;
 const goalX=clamp(p.x+vx*dt,-STREET_EDGE,STREET_EDGE);
 const goalZ=clamp(p.z+vz*dt,-50,50);
 const oldSurface=surface(map,p.x,p.z);
 const nextSurface=surface(map,goalX,goalZ);
 const obstacle=map.barriers.find(o=>Math.abs(goalX-o.x)<o.w/2+.27&&Math.abs(goalZ-o.z)<o.d/2+.27&&p.y<o.h-.06);
 const blocked=obstacle||nextSurface>Math.max(oldSurface+.4,p.y+.34);
 if(obstacle&&p.grounded&&strength>.34&&obstacle.h<=1.1){
  p.vy=8.1;p.grounded=false;
  if(!p.noticeTime)notify(p,'Vault!');
 }
 if(blocked){
  if(!obstacle&&Math.abs(p.x-goalX)>.002&&surface(map,p.x,goalZ)<=Math.max(oldSurface+.4,p.y+.34))p.z=goalZ;
  else if(obstacle){
   if(Math.abs(p.x-obstacle.x)>obstacle.w/2+.25)p.z=goalZ;
   if(Math.abs(p.z-obstacle.z)>obstacle.d/2+.25)p.x=goalX;
  }
 }else{p.x=goalX;p.z=goalZ;}
 p.vx=vx;p.vz=vz;
 const floor=Math.max(surface(map,p.x,p.z),...map.barriers.filter(o=>Math.abs(p.x-o.x)<o.w/2&&Math.abs(p.z-o.z)<o.d/2&&p.y>=o.h-.18).map(o=>o.h));
 if(p.grounded&&floor>=p.y-.51){p.y=floor;}
 else{
  p.grounded=false;
  p.vy=p.wall?Math.max(-.45,p.vy-8*dt):p.vy-23*dt;
  p.y+=p.vy*dt;
  if(p.y<=floor){p.y=floor;p.vy=0;p.grounded=true;p.wall=0;}
 }
 const pushing=strength>.36&&(!blocked||p.wall);
 p.flow=clamp(p.flow+(pushing?dt*p.trait.flow*.21:-dt*.61),0,1);
}

function useTag(g,p,input){
 if(input.tag&&!p.tag){
  p.tag=.8;p.flash=.22;
  g.tags.push({x:p.x,y:p.y+.12,z:p.z,t:.27,kind:'swipe'});
  for(const r of g.actors)if(r.state==='running'&&!protectedRunner(g,r)&&distance(r,p)<2.1&&Math.abs(p.y-r.y)<1.06)convert(g,r,p);
 }
 if(input.pulse&&!p.pulse){
  p.pulse=3.15;
  const dx=input.aimX??p.dx,dz=input.aimZ??p.dz;
  p.dx=dx;p.dz=dz;
  g.shots.push({owner:p.id,x:p.x+dx*.75,z:p.z+dz*.75,y:p.y+.86,dx,dz,t:.52});
 }
}

function cpuRunner(g,p,dt){
 const dir=g.dir,half=g.map.theme.roof;
 const lane=[-5,5,half,-half,-7.5,7.5][(p.id+g.round-1)%6];
 const progress=p.z*dir;
 const roofLane=Math.abs(lane)>10;
 const gap=roofLane&&lane===half&&p.y>2.4&&p.grounded&&surface(g.map,p.x,p.z+dir*1.22)<p.y-1;
 const x=clamp((lane-p.x)*(progress<-39?.35:.72),-1,1);
 const deckApproach=roofLane&&progress<-35&&Math.abs(lane-p.x)>2.8;
 return {x,z:dir*(deckApproach?.25:1),sprint:true,zip:true,jump:gap||(!roofLane&&Math.abs(p.z)<15&&p.grounded&&((g.time+p.id*.23)%1.4)<dt*1.4),
  dash:p.flow>.75&&((g.time+p.id*.31)%1.8)<dt*1.4};
}

function cpuHunter(g,p){
 const targets=g.actors.filter(a=>a.state==='running'&&!protectedRunner(g,a))
  .sort((a,b)=>distance(p,a)+Math.abs(a.y-p.y)*2-distance(p,b)-Math.abs(b.y-p.y)*2);
 const target=targets[Math.floor(p.id/2)%Math.min(2,targets.length)];
 if(!target)return {x:0,z:0};
 const high=target.y>2&&p.y<target.y-1.4;
 const lane=Math.abs(target.x)>8?Math.sign(target.x)*13:g.map.theme.roof;
 const goRamp=high&&Math.abs(p.z)<34;
 const tx=goRamp?lane:target.x,tz=goRamp?Math.sign(p.z||target.z)*36:target.z;
 const dx=tx-p.x,dz=tz-p.z,r=Math.hypot(dx,dz)||1;
 return {x:dx/r,z:dz/r,sprint:true,zip:true,jump:high||g.map.barriers.some(b=>distance(p,b)<3),tag:distance(target,p)<1.95&&Math.abs(target.y-p.y)<1,
  pulse:!goRamp&&r>3.3&&r<12&&Math.abs(target.y-p.y)<.7&&(p.id+g.round)%3===0};
}

function tickShots(g,dt){
 for(const s of g.shots){
  s.t-=dt;s.x+=s.dx*32*dt;s.z+=s.dz*32*dt;
  if(surface(g.map,s.x,s.z)>s.y||g.map.barriers.some(o=>Math.abs(s.x-o.x)<o.w/2&&Math.abs(s.z-o.z)<o.d/2&&s.y<o.h)){
   s.t=0;continue;
  }
  const hit=g.actors.find(p=>p.state==='running'&&!protectedRunner(g,p)&&distance(s,p)<.85&&Math.abs(s.y-p.y-.7)<.89);
  if(hit){convert(g,hit,g.actors[s.owner]);s.t=0;}
 }
 g.shots=g.shots.filter(s=>s.t>0);
}

function finishCrossing(g){
 const survivors=g.actors.filter(p=>p.state==='safe');
 g.safe=survivors.length;
 g.shots.length=0;
 if(survivors.length<=1){g.phase='finished';g.winner=survivors[0]?.id??null;return;}
 g.phase='break';g.timer=2.4;
}

export function tick(g,input={},dt=1/60){
 if(g.phase==='finished')return;
 g.time+=dt;g.timer-=dt;
 for(const p of g.actors)p.noticeTime=Math.max(0,p.noticeTime-dt);
 for(const tag of g.tags)tag.t-=dt;
 g.tags=g.tags.filter(tag=>tag.t>0);
 if(g.phase==='ready'){if(g.timer<=0){g.phase='crossing';g.timer=g.fast?22:27;}return;}
 if(g.phase==='break'){
  if(g.timer<=0){
   for(const p of g.actors)if(p.state==='caught')p.role='hunter';
   g.dir*=-1;g.round++;startRound(g);
  }
  return;
 }
 for(const p of g.actors){
  if(p.state!=='running'&&p.state!=='hunting'){p.flash=Math.max(0,p.flash-dt);continue;}
  const live=typeof input==='function'?input(p.id):p.id===0?input:null;
  const controls=live||(p.role==='runner'?cpuRunner(g,p,dt):cpuHunter(g,p));
  drive(g,p,controls,dt);
  if(p.role==='runner'&&atSafeEnd(g,p)){
   p.state='safe';if(live||!p.human)p.crossings++;g.safe++;
   notify(p,'Safe! Get ready to cross back.');
  }else if(p.role==='hunter')useTag(g,p,controls);
 }
 tickShots(g,dt);
 if(g.timer<=0)for(const p of g.actors)if(p.state==='running')convert(g,p,null);
 if(!g.actors.some(p=>p.state==='running'))finishCrossing(g);
}

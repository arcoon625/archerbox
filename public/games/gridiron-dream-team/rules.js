import {PLAYERS,playerById} from './players.js?v=gridiron1';

export const SAVE_KEY='archerbox-gridiron-dream-team-v1';
export const SLOTS=['QB','RB','RB','WR','WR','TE'];
export const SLOT_LABELS=['QB','RB 1','RB 2','WR 1','WR 2','TE'];
export const GRADES=[
 {name:'Core',range:'70–79'},
 {name:'Impact',range:'80–87'},
 {name:'Star',range:'88–93'},
 {name:'Elite',range:'94–99'}
];
export const grade=ovr=>ovr>=94?3:ovr>=88?2:ovr>=80?1:0;
export const PACKS=[
 {id:'starter',name:'Starter Pack',price:0,count:6},
 {id:'scout',name:'Scout Pack',price:20,count:3,odds:[69,25,5,1]},
 {id:'pro',name:'Pro Pack',price:45,count:4,odds:[34,45,17,4]},
 {id:'prime',name:'Prime Pack',price:85,count:5,odds:[12,36,38,14]}
];
export const OPPONENTS=[
 {id:'harbor',name:'Harbor Sharks',defense:72,attack:.3},
 {id:'canyon',name:'Canyon Stampede',defense:82,attack:.49},
 {id:'metro',name:'Metro Titans',defense:91,attack:.64}
];
const PLAYS=[
 {id:'run1',slot:1,kind:'run'},
 {id:'run2',slot:2,kind:'run'},
 {id:'check',slot:2,kind:'short'},
 {id:'slant',slot:3,kind:'short'},
 {id:'go',slot:4,kind:'deep'},
 {id:'seam',slot:5,kind:'seam'}
];
// Run front, blitz, deep zone. Values are weights in playbook order.
const CALL_WEIGHTS=[
 [10,10,13,25,25,17],
 [14,17,20,29,7,13],
 [23,23,16,18,6,14]
];
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
const sample=(items,rng)=>items[Math.floor(rng()*items.length)];
const whole=value=>Number.isSafeInteger(value)&&value>=0?value:0;
const blankStats=()=>({yards:0,passing:0,td:0,passTD:0,two:0,turnovers:0});
const pools=GRADES.map((_,i)=>PLAYERS.filter(p=>grade(p.ovr)===i));
const perfectPlayers=PLAYERS.filter(p=>p.ovr===99);
const packById=new Map(PACKS.map(p=>[p.id,p]));
const opponentById=new Map(OPPONENTS.map(p=>[p.id,p]));

export function freshClub(){
 return {version:1,cash:0,owned:{},roster:SLOTS.map(()=>null),opening:null,starter:false,wins:0,losses:0,ties:0,match:null};
}

function validLineup(roster,owned){
 const used=new Set();
 return SLOTS.map((position,i)=>{
  const id=roster?.[i];
  if(!owned[id]||playerById.get(id)?.position!==position||used.has(id))return null;
  used.add(id);
  return id;
 });
}

export function restoreClub(raw){
 const club=freshClub();
 if(raw?.version!==1)return club;
 for(const key of ['cash','wins','losses','ties'])club[key]=whole(raw[key]);
 for(const [id,n] of Object.entries(raw.owned??{}))if(playerById.has(id)&&whole(n))club.owned[id]=n;
 club.roster=validLineup(raw.roster,club.owned);
 club.starter=raw.starter===true;
 if(packById.has(raw.opening?.pack)&&Array.isArray(raw.opening.cards)&&raw.opening.cards.every(id=>club.owned[id])){
  club.opening=raw.opening;
 }
 const m=raw.match;
 if(m&&typeof m.id==='string'&&whole(m.revision)===m.revision&&opponentById.has(m.opponent)
    &&['drive','try','final'].includes(m.phase)&&validLineup(m.lineup,club.owned).every(Boolean)
    &&Number.isFinite(m.spot)&&Number.isFinite(m.toGo)&&Number.isFinite(m.drive)&&CALL_WEIGHTS[m.defense]&&Array.isArray(m.stats)
    &&m.stats.length===SLOTS.length&&m.stats.every(s=>s&&Object.keys(blankStats()).every(k=>(k==='yards'?Number.isSafeInteger(s[k]):whole(s[k])===s[k])))
    &&Array.isArray(m.log)&&m.log.every(e=>typeof e?.text==='string')){
  club.match=m;
 }
 return club;
}

export function openPack(club,id,rng=Math.random,{pullDay=false}={}){
 const pack=packById.get(id);
 if(!pack||club.opening||club.cash<pack.price||(id==='starter'?club.starter:!club.starter))return false;
 const cards=[],guaranteed=pullDay?sample(perfectPlayers,rng):null;
 if(id==='starter'){
  const bonusSlot=guaranteed?SLOTS.indexOf(guaranteed.position):-1;
  SLOTS.forEach((position,i)=>{
   if(i===bonusSlot){cards.push(guaranteed.id);return;}
   const pool=pools[i===3?1:0].filter(p=>p.position===position&&!cards.includes(p.id));
   cards.push(sample(pool,rng).id);
  });
  club.starter=true;
 }else{
  for(let i=0;i<pack.count-(guaranteed?1:0);i++){
   let roll=rng()*100;
   const tier=pack.odds.findIndex(chance=>(roll-=chance)<0);
   const eligible=pools[tier].filter(p=>p.id!==guaranteed?.id&&!cards.includes(p.id));
   cards.push(sample(eligible,rng).id);
  }
  if(guaranteed)cards.push(guaranteed.id);
 }
 club.cash-=pack.price;
 for(const card of cards)club.owned[card]=(club.owned[card]||0)+1;
 club.opening={pack:id,cards,...(guaranteed?{pullDay:true}:{})};
 return true;
}

export function claimPack(club){
 if(!club.opening)return false;
 club.opening=null;
 return true;
}

export function assignSlot(club,slot,id){
 if(!Number.isInteger(slot)||slot<0||slot>=SLOTS.length||!club.owned[id]||playerById.get(id)?.position!==SLOTS[slot])return false;
 const other=club.roster.indexOf(id);
 if(other===slot)return false;
 if(other>=0)club.roster[other]=club.roster[slot];
 club.roster[slot]=id;
 return true;
}

export function bestLineup(club){
 const owned=Object.keys(club.owned).map(id=>playerById.get(id)).sort((a,b)=>b.ovr-a.ovr);
 const next=SLOTS.map(position=>{
  const i=owned.findIndex(p=>p.position===position);
  return i>=0?owned.splice(i,1)[0].id:null;
 });
 if(next.some(id=>!id))return false;
 club.roster=next;
 return true;
}

export function teamOverall(roster){
 const players=roster.map(id=>playerById.get(id)).filter(Boolean);
 return players.length?Math.round(players.reduce((total,p)=>total+p.ovr,0)/players.length):0;
}

export function startMatch(club,opponent,id,rng=Math.random){
 if(club.opening||club.match&&club.match.phase!=='final'||!validLineup(club.roster,club.owned).every(Boolean)||!opponentById.has(opponent))return false;
 club.match={
  id,revision:0,opponent,lineup:club.roster.slice(),phase:'drive',drive:1,spot:25,toGo:10,down:1,
  defense:Math.floor(rng()*CALL_WEIGHTS.length),you:0,cpu:0,
  stats:SLOTS.map(blankStats),log:[{text:'First and 10 at your 25.',kind:'info'}]
 };
 return true;
}

export function payout(stats){
 const totals={yards:0,td:0,passTD:0,two:0,turnovers:0};
 for(const line of stats){
  totals.yards+=Math.max(0,Math.floor((line.yards+line.passing)/10));
  for(const key of ['td','passTD','two','turnovers'])totals[key]+=line[key];
 }
 const net=totals.yards+totals.td*6+totals.passTD*4+totals.two*2-totals.turnovers*2;
 return {...totals,net};
}

function record(m,text,kind='info'){
 m.log.unshift({text,kind});
 if(m.log.length>36)m.log.pop();
}

function newDefense(m,rng){m.defense=Math.floor(rng()*CALL_WEIGHTS.length);}

function nextPossession(club,rng){
 const m=club.match,cpu=opponentById.get(m.opponent),roll=rng();
 const score=roll<cpu.attack*.57?7:roll<cpu.attack?3:0;
 m.cpu+=score;
 record(m,cpu.name+(score===7?' score a touchdown and kick the extra point.':score===3?' kick a field goal.':' come away empty.'),'cpu');
 if(m.drive>=4){
  m.phase='final';
  const result=m.you>m.cpu?'wins':m.you<m.cpu?'losses':'ties';
  club[result]++;
  const cash=payout(m.stats).net;
  m.paid=Math.max(-club.cash,cash);
  club.cash+=m.paid;
  return;
 }
 m.drive++;
 m.phase='drive';m.spot=25;m.down=1;m.toGo=10;
 newDefense(m,rng);
}

function resolvePlay(m,play,rng){
 const target=playerById.get(m.lineup[play.slot]);
 const qb=playerById.get(m.lineup[0]);
 const pressure=opponentById.get(m.opponent).defense;
 const coverage=m.defense;
 const misc=rng(),high=rng(),yardsRoll=rng();
 if(play.kind==='run'){
  const chance=clamp(.028+(pressure-target.skill[1])*.0014+(coverage===0?.016:0),.012,.105);
  if(misc<chance)return {kind:'fumble',yards:0};
  const lane=[-3,play.slot===2?1:-1,3][coverage];
  const base=4+(target.ovr-pressure)*.13+(target.skill[0]-80)*.09+lane;
  const breakaway=high<.17+(target.skill[3]-77)*.003?6+Math.floor(yardsRoll*23):0;
  return {kind:'gain',yards:Math.max(-4,Math.round(base+(yardsRoll-.45)*10+breakaway))};
 }
 const depth=play.kind==='deep'?2:play.kind==='seam'?1:0;
 const catchSkill=target.position==='RB'?target.skill[2]:target.skill[0];
 const route=target.position==='RB'?target.skill[0]:target.skill[depth===2?3:2];
 const accuracy=qb.skill[depth];
 const powerBonus=depth===2?(qb.skill[3]-85)*.005:0;
 const ovrBonus=(qb.ovr+target.ovr-160)*.0019;
 const coveragePenalty=coverage===1?(depth===0?-.072:.126):coverage===2?(depth===2?.14:-.039):-.035;
 const interception=clamp(.051+depth*.026+(pressure-accuracy)*.0028+coveragePenalty*.19,.015,.23);
 if(misc<interception)return {kind:'interception',yards:0};
 const completion=clamp(.70-depth*.075+(accuracy-80)*.006+(catchSkill-77)*.004+(route-pressure)*.004
   +ovrBonus+powerBonus-coveragePenalty,.30,.96);
 if(high>completion)return {kind:'incomplete',yards:0};
 if(misc>.985&&depth<2)return {kind:'fumble',yards:0};
 const base=[4,8,17][depth]+(target.speed-85)*.32+(target.ovr-pressure)*.09;
 const explosive=yardsRoll>.84?Math.round((yardsRoll-.8)*78):0;
 return {kind:'gain',yards:Math.max(1,Math.round(base+yardsRoll*[9,13,25][depth]+explosive))};
}

function doPlay(club,play,rng){
 const m=club.match,playResult=resolvePlay(m,play,rng);
 const target=playerById.get(m.lineup[play.slot]);
 const qb=playerById.get(m.lineup[0]);
 const receiver=m.stats[play.slot];
 const pass=play.kind!=='run';
 const {kind}=playResult;
 if(kind==='interception'||kind==='fumble'){
  const slot=kind==='interception'?0:play.slot;
  m.stats[slot].turnovers++;
  record(m,kind==='interception'?qb.name+' throws an interception.':target.name+' loses the ball.','turnover');
  nextPossession(club,rng);
  return;
 }
 const start=m.spot;
 m.spot=clamp(m.spot+playResult.yards,1,100);
 const yards=m.spot-start;
 if(kind==='gain'){
  receiver.yards+=yards;
  if(pass)m.stats[0].passing+=yards;
 }
 if(m.spot===100){
  receiver.td++;
  if(pass)m.stats[0].passTD++;
  m.you+=6;
  record(m,target.name+' scores on a '+yards+'-yard '+(pass?'catch':'run')+'!','score');
  m.phase='try';
  newDefense(m,rng);
  return;
 }
 record(m,kind==='incomplete'?qb.name+' throws incomplete to '+target.name+'.':
  target.name+' '+(yards>0?'gains '+yards:yards<0?'loses '+Math.abs(yards):'gets stopped for no gain')+(yards?' yards.':'.'));
 m.toGo-=yards;
 if(m.toGo<=0){m.down=1;m.toGo=Math.min(10,100-m.spot);}
 else if(++m.down>4){record(m,'Turnover on downs.','turnover');nextPossession(club,rng);return;}
 newDefense(m,rng);
}

function doTry(club,action,rng){
 const m=club.match;
 if(action==='kick'){
  m.you++;
  record(m,'Extra point is good.','score');
 }else{
  const play=PLAYS.find(p=>p.id===action);
  const result=resolvePlay(m,play,rng);
  const target=playerById.get(m.lineup[play.slot]);
  if(result.kind==='gain'&&result.yards>=2){
   m.stats[play.slot].two++;
   m.you+=2;
   record(m,target.name+' converts for two.','score');
  }else{
   if(result.kind==='fumble'||result.kind==='interception')m.stats[result.kind==='interception'?0:play.slot].turnovers++;
   record(m,'Two-point try is stopped.',result.kind==='gain'?'info':'turnover');
  }
 }
 nextPossession(club,rng);
}

export function playDown(club,matchId,revision,action,rng=Math.random){
 const m=club.match;
 if(!m||m.id!==matchId||m.revision!==revision||m.phase==='final')return false;
 const play=PLAYS.find(p=>p.id===action);
 if(!play&&!(action==='kick'&&m.phase==='try'))return false;
 m.revision++;
 if(m.phase==='try')doTry(club,action,rng);
 else doPlay(club,play,rng);
 return true;
}

function cpuPlay(m,rng){
 const conversion=m.phase==='try';
 if(conversion&&m.cpu-m.you!==2&&rng()<.63)return 'kick';
 const distance=conversion?2:m.toGo;
 const lateDown=!conversion&&m.down>=3;
 const weights=PLAYS.map((play,i)=>{
  const target=playerById.get(m.lineup[play.slot]);
  const matchup=CALL_WEIGHTS[m.defense][i];
  const timing=distance<=3?(play.kind==='deep'?.12:play.kind==='run'?1.6:1)
   :lateDown&&distance>=8?(play.kind==='run'?.25:play.kind==='deep'?1.55:1):1;
  return matchup*timing*(1+(target.ovr-80)*.015);
 });
 let roll=rng()*weights.reduce((sum,weight)=>sum+weight,0);
 const selected=weights.findIndex(weight=>(roll-=weight)<0);
 return (PLAYS[selected]??PLAYS.at(-1)).id;
}

export function simulateMatch(club,matchId,revision,rng=Math.random){
 const m=club.match;
 if(!m||m.id!==matchId||m.revision!==revision||m.phase==='final')return false;
 // Each fresh drive has at most eight sets of four downs and one conversion.
 for(let snap=0;snap<140&&m.phase!=='final';snap++){
  playDown(club,m.id,m.revision,cpuPlay(m,rng),rng);
 }
 return m.phase==='final';
}

export const REGULATION_SECONDS=15*60;

export function gameClockRunning(g){
 if(g.ended||g.practiceKicks||g.overtime||g.twoPointTry==='active'||!(g.clock>0))return false;
 switch(g.phase){
  case 'live':
  case 'flight':
  case 'kick': return true;
  case 'placekick-flight': return g.placeKick?.kind==='fieldGoal';
  case 'ready':
  case 'dead': return g.clockRunsBetweenPlays===true;
  default: return false;
 }
}

export function gameClockLabel(g){
 if(g.practiceKicks)return 'PRACTICE';
 if(g.injuryTraining)return 'TRAINING';
 if(g.ended)return 'FINAL';
 if(g.overtime)return 'OT';
 const seconds=Math.max(0,Math.ceil(g.clock??REGULATION_SECONDS));
 return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
}

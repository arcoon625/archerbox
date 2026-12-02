export const DIFFICULTIES={
 beginner:{
  name:'Beginner',detail:'SLOW DEFENSE · EASY CATCHES',
  defenderSpeed:4.2,playerSpeed:9.25,cpuRunnerSpeed:4.9,teammateSpeed:7.2,reaction:1.1,pursuit:.02,coverageDepth:2.9,
  catchRadius:1.85,interceptRadius:.85,catchGrace:1.25,handoffGrace:.8,jukeDuration:.8,throwTime:2.7,
  passBlockSeconds:2.6,runBlockSeconds:1.95,blockDrive:.18,aiTackleReach:1.28
 },
 rookie:{
  name:'Rookie',detail:'MORE TIME · EASY PASSES',
  defenderSpeed:5.3,playerSpeed:8.8,cpuRunnerSpeed:5.9,teammateSpeed:7,reaction:.8,pursuit:.08,coverageDepth:2.2,
  catchRadius:1.6,interceptRadius:1.15,catchGrace:1,handoffGrace:.65,jukeDuration:.65,throwTime:2.2,
  passBlockSeconds:2.1,runBlockSeconds:1.5,blockDrive:.1,aiTackleReach:1.5
 },
 varsity:{
  name:'Varsity',detail:'QUICKER RUSH · ROOM TO PASS',
  defenderSpeed:6.3,playerSpeed:8.4,cpuRunnerSpeed:6.65,teammateSpeed:6.85,reaction:.52,pursuit:.19,coverageDepth:1.35,
  catchRadius:1.48,interceptRadius:1.49,catchGrace:.55,handoffGrace:.5,jukeDuration:.52,throwTime:1.95,
  passBlockSeconds:1.65,runBlockSeconds:1.15,blockDrive:.05,aiTackleReach:1.5
 },
 pro:{
  name:'Pro',detail:'TIGHT COVERAGE · QB RUSH',
  defenderSpeed:7.2,playerSpeed:8,cpuRunnerSpeed:7.3,teammateSpeed:6.7,reaction:.3,pursuit:.32,coverageDepth:.6,
  catchRadius:1.35,interceptRadius:1.8,catchGrace:.22,handoffGrace:.35,jukeDuration:.4,throwTime:1.7,
  passBlockSeconds:1.15,runBlockSeconds:.8,blockDrive:0,aiTackleReach:1.5
 },
 allstar:{
  name:'All-Star',detail:'ELITE CPU · TOUGH TACKLES',
  defenderSpeed:8.1,playerSpeed:7.8,cpuRunnerSpeed:8,teammateSpeed:6.5,reaction:.12,pursuit:.58,coverageDepth:.6,
  catchRadius:1.15,interceptRadius:2.25,catchGrace:.08,handoffGrace:.35,jukeDuration:.28,throwTime:1.35,
  passBlockSeconds:.8,runBlockSeconds:.55,blockDrive:-.12,aiTackleReach:1.8
 },
 legend:{
  name:'Legend',detail:'FASTEST RUSH · TINY WINDOWS',
  defenderSpeed:9,playerSpeed:7.55,cpuRunnerSpeed:8.7,teammateSpeed:6.3,reaction:.05,pursuit:.72,coverageDepth:.26,
  catchRadius:1.03,interceptRadius:2.45,catchGrace:0,handoffGrace:.24,jukeDuration:.22,throwTime:1.15,
  passBlockSeconds:.62,runBlockSeconds:.43,blockDrive:-.2,aiTackleReach:1.96
 }
};

export const isFootballDifficulty=id=>typeof id==='string'&&Object.hasOwn(DIFFICULTIES,id);
export const normalizeDifficulty=id=>isFootballDifficulty(id)?id:'pro';

export const rivals=['Pip','Scout','Clover','Ash','Flint','Rowan','Sage','Atlas','Raven','Orion'];
export const arrows=6;
// Distances are measured in target radii. Each ring is one tenth of a radius.
export function windFor(level,random=Math.random){
  return (random()<.5?-1:1)*(1+Math.floor(random()*(level+2)));
}
export function shot(x,y,wind){
  x+=wind*.05;
  const distance=Math.hypot(x,y);
  return {x,y,distance,points:Math.max(0,11-Math.max(1,Math.ceil(distance*10-1e-9)))};
}
export function botShot(level,wind,random=Math.random){
  const angle=random()*Math.PI*2;
  const error=(1.25-.109*level)*Math.sqrt(random());
  const correction=.55+.045*level;
  return shot(Math.cos(angle)*error-wind*.05*correction,Math.sin(angle)*error,wind);
}
export function outcome(rounds){
  if(rounds.length<arrows)return 0;
  if(rounds.length===arrows)return Math.sign(rounds.reduce((sum,[a,b])=>sum+a.points-b.points,0));
  const [a,b]=rounds.at(-1);
  return Math.sign(b.distance-a.distance);
}

export const stages=[
 ['Monkey bars','Jump near the yellow edge, then hold forward to swing across.'],
 ['Balance beam','Stay centered on the narrow timber.'],
 ['Tire run','Weave through the tire centers or jump over the rims.'],
 ['Climbing wall','Hold forward to climb. Follow the bright grips.',4],
 ['Trampolines','Run onto the first spring bed. Keep moving as you bounce.'],
 ['Rope swing','Jump to catch the rope. Jump again near the far end to release.'],
 ['Spinning logs','Steer against the rolling surface.'],
 ['Moving platforms','Jump from pad to pad. They carry you sideways.'],
 ['Punching walls','Dodge the red gloves or jump over them.'],
 ['Cargo net','Hold forward to scramble up the net.',4],
 ['Rolling boulders','Dodge left and right as you run uphill.',2],
 ['Zipline','Jump at the edge to grab the trolley. Release over the deck.',-2],
 ['Salmon ladder','Tap jump for each rung. Hold forward to climb over.',4],
 ['Warped wall','Build speed from the checkpoint. Jump near the top.',4],
 ['Sweeper arms','Jump over the spinning red poles.'],
 ['Disappearing tiles','Keep running before the tiles drop away.'],
 ['Wrecking balls','Wait for each ball to swing aside.'],
 ['Memory bridge','Remember the glowing panels. The path fades after you step on.'],
 ['Wall run','Jump beside either side wall and keep holding forward.'],
 ['Final tower','Climb the ladder. Hit the red buzzer at the top!',6]
];
export const floor=i=>stages.slice(0,i).reduce((h,s)=>h+(s[2]||0),0);
export const span=18,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export function height(i,d){
 const t=clamp((d-3)/12,0,1);
 if([3,9,12,19].includes(i))return clamp((d-4)/2,0,1)*(stages[i][2]||0);
 return (stages[i][2]||0)*(i===13?t*t:t);
}
export const center=(i,d,t,hard=0)=>i===7?Math.sin(t*(1+hard*.18)+Math.floor((d-3)/4)*1.5)*1.42:
 i===17?[-1,0,1,0,-1,0][Math.floor((d-3)/2)]*(hard?-1:1)*1.55:
 i===2?Math.sin((d-3)*Math.PI/1.5)*.6:0;
export function hazard(i,k,t,hard=0){
 const time=t*(1+hard*.12),d=5+k*4;
 if(i===8)return {d,x:(k===1?-1:1)*(3.7-3.8*Math.max(0,Math.sin(time*2.4+k*2))),y:.77};
 if(i===10)return {d:15-((time*4+4*k)%12),x:1.7*(k-1),y:.76};
 if(i===14)return {d,x:0,y:.52,a:time*2.6+k*1.28};
 const a=Math.sin(time*1.8+k*1.8)*.74;
 return {d,x:4*Math.sin(a),y:4.85-4*Math.cos(a)};
}
export function fresh(hard=0){
 return {i:0,d:0,x:0,y:0,v:0,ground:true,elapsed:0,falls:0,hard,tiles:{},grip:'',finish:false,flash:0,checkpoint:0,run:0,rungs:0};
}
export function retry(p){
 Object.assign(p,{d:0,x:0,y:0,v:0,ground:true,grip:'',tiles:{},rungs:0,run:0,flash:1.2,falls:p.falls+1});
}
export function step(p,input,dt){
 if(p.finish)return;
 const {i,hard}=p,t=p.elapsed+=dt,old=p.d;
 p.flash=Math.max(0,p.flash-dt);p.checkpoint=Math.max(0,p.checkpoint-dt);
 const f=clamp(input.f||0,-1,1),side=clamp(input.side||0,-1,1);
 p.run=f>.6?Math.min(1,p.run+dt*1.6):0;
 const jump=input.jump,climb=[3,9,12,19].includes(i);
 let speed=5.9;
 if(i===2&&p.ground&&old>3&&old<15&&Math.abs(p.x-center(i,old,t))>.49)speed=2.1;
 if(i===7&&p.ground&&old>=3&&old<15)p.x+=center(i,old,t,hard)-center(i,old,t-dt,hard);
 if(i===6&&p.ground&&old>=3&&old<15)p.x+=(hard?1.24:.95)*dt*(old<9?1:-1);
 if(!p.grip)p.x=clamp(p.x+side*4.9*dt,-3.5,3.5);
 if(jump&&p.ground&&!climb&&!p.grip){p.v=i===13?8.5:6.4;p.ground=false}
 if(!p.grip&&old>=2&&old<5.5&&p.y>.12&&Math.abs(p.x)<1.55&&[0,5,11].includes(i)){
  p.grip=i===0?'bars':i===5?'rope':'zip';p.swing=0;p.ground=false;p.v=0;
 }
 if(i===18&&old>=2&&old<15&&!p.ground&&Math.abs(p.x)>1.7&&p.y>0&&f>0)p.grip='wall';
 if(p.grip){
  const type=p.grip;p.swing=(p.swing||0)+dt;
  if(type==='rope'){
   p.d=8-5.5*Math.cos(p.swing*1.95);p.y=2.1-1.9*Math.sin(p.swing*1.95);
  }else{
   p.d+=dt*(type==='zip'?7.5:Math.max(0,f)*(type==='bars'?3.8:6.6));
   p.y=height(i,p.d)+(type==='bars'?.48+.16*Math.sin(p.d*4.19):.78);
  }
  p.x=type==='wall'?Math.sign(p.x)*2.45:p.x*Math.exp(-dt*7);
  if((type==='rope'||type==='zip')&&jump&&p.swing>.18||type!=='rope'&&p.d>=15){
   p.grip='';p.v=3.6;
  }else if(type==='rope'&&p.swing>2.4)return retry(p);
  return;
 }
 if(climb&&old>=4&&old<6){
  if(Math.abs(p.x)>1.55)return retry(p);
  if(i===12){if(jump)p.rungs++;p.d=4+Math.min(2,p.rungs/5*2)}
  else p.d=Math.min(6,old+Math.max(0,f)*dt*.92);
  p.x*=.95;
 }else p.d=Math.max(0,old+f*dt*speed);
 const d=p.d,gap=d>=3&&d<15;
 if(i===13&&gap&&(p.run<.6||d>12&&d<13&&p.ground))return retry(p);
 if(i===17&&gap&&!p.tiles.enter)p.tiles.enter=t;
 let solid=Math.abs(p.x)<3.1;
 if(gap){
  if([0,5,11,18].includes(i))solid=false;
  if(i===1||i===6)solid=Math.abs(p.x)<(i===1?.68:.92);
  if(i===4)solid=Math.abs(p.x)<1.45&&((d-3)%6)<2.6;
  if(i===7)solid=Math.abs(p.x-center(i,d,t,hard))<1.35&&(d-3)%4<2.9;
  if(i===15){const k=Math.floor((d-3)/2);if(p.ground)p.tiles[k]??=t;solid=solid&&!(t-p.tiles[k]>.65)}
  if(i===17)solid=Math.abs(p.x-center(i,d,t,hard))<.86;
 }
 const h=height(i,d);
 if(p.ground&&!solid)p.ground=false;
 if(!p.ground){
  const prev=p.y;p.v-=17*dt;p.y+=dt*p.v;
  if(solid&&p.y<=h&&prev>=h-.14&&p.v<=0){p.ground=true;p.v=0}
 }
 if(p.ground){p.y=h;if(i===4&&gap){p.v=8.65;p.ground=false}}
 if(p.y<h-2.3)return retry(p);
 if([8,10,14,16].includes(i))for(let k=0;k<3;k++){
  const a=hazard(i,k,t,hard),x=p.x-a.x,z=d-a.d;
  if(i===14){
   if(Math.hypot(x,z)<1.94&&Math.abs(x*Math.sin(a.a)+z*Math.cos(a.a))<.23&&p.y<.66)return retry(p);
  }else if(Math.hypot(x,z)<(i===8?.76:1)&&p.y<h+a.y+.54&&p.y+1.7>h+a.y-.6)return retry(p);
 }
 if(d>=span&&p.ground){
  if(i===19){p.d=18;if(jump&&Math.abs(p.x)<1.2)p.finish=true;return}
  Object.assign(p,{i:i+1,d:0,x:0,y:0,run:0,rungs:0,tiles:{},checkpoint:(i+1)%5===0?1.6:0});
 }
}

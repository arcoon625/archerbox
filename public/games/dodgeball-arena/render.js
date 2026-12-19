import {target} from './rules.js';
const canvas=document.querySelector('canvas'),bg=document.createElement('canvas');
bg.width=1100;bg.height=650;
let c=bg.getContext('2d');
const colors=['#2069dc','#ed4d23'],dark=['#143987','#a82816'];
function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
function dot(x,y,r,color,h=r){c.fillStyle=color;c.beginPath();c.ellipse(x,y,r,h,0,0,7);c.fill()}
function text(s,x,y,size,color='white'){
 c.textAlign='center';c.font='900 '+size+'px system-ui';c.fillStyle=color;c.fillText(s,x,y);
}
function line(x,y,a,b,width,color){
 c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
rect(0,0,1100,650,'#132849');
for(let row=0;row<3;row++){
 rect(0,10+row*25,1100,20,'#263d61');
 for(let x=10;x<1100;x+=21){
  if(x%280<28)continue;
  const y=12+row*25;
  dot(x,y+10,10,['#f7edcf','#528698',colors[+(x>550)],dark[+(x>550)]][Math.floor(Math.random()*4)]);
  dot(x,y,7,['#efb783','#ac653c','#864126'][Math.floor(Math.random()*3)]);
  dot(x,y-4,7,'#182139',4);
 }
}
rect(0,81,1100,8,'#96b0ca');
rect(30,96,1040,484,'#ffefcd');
for(let i=0;i<26;i++)for(let j=-1;j<6;j++){
 const x=j*191+(i*53)%191,y=101+i*18;
 rect(Math.max(35,x),y,Math.max(0,Math.min(1065,x+190)-Math.max(35,x)),18,'hsl(34 72% '+(65+Math.random()*10)+'%)');
}
for(let i=0;i<2;i++){
 const x=70+i*480;
 rect(x,118,480,440,colors[i]+'32');
 rect(x,118,480,12,colors[i]);rect(x,546,480,12,colors[i]);
 rect(x+(i?340:0),251,140,175,colors[i]+'66');
 c.strokeStyle='#fff9';c.lineWidth=4;c.strokeRect(x,118,480,440);
}
dot(550,338,102,'#fff9');dot(550,338,97,'#213552');dot(550,338,83,'#475779');
text('8v8',550,355,55,'#ffffffaa');
line(550,118,550,558,5,'white');
c=canvas.getContext('2d');c.lineCap='round';
function ball(x,y){
 dot(x,y,11,'#702039');dot(x,y-2,9,'#ee2442');dot(x-3,y-6,3,'#ffb08a');
}
function athlete(p,self,mark,t){
 const x=550+p.x,y=338+p.z,f=p.team?-1:1;
 c.save();c.translate(x,y);
 if(p.flash)c.globalAlpha=.67;
 dot(0,5,24,'#29173344',8);
 if(self||mark||p.guard){
  const col=p.guard?'#51ffbd':self?'#fff256':'#fffbf5';
  c.strokeStyle=col;c.lineWidth=4;c.beginPath();c.ellipse(0,3,27,11,0,0,7);c.stroke();
  if(mark)text('▼',0,-65,20,'#fff');
 }
 if(p.dash)c.rotate(f*.6);
 const skin=['#a95f38','#f4b47a','#74412a','#e69258'][p.name.charCodeAt(0)%4];
 const stride=Math.sin(t*.012+x)*4;
 for(const s of [-1,1]){
  line(s*7,-14,s*10+stride*s,0,9,'#162744');
  line(s*10+stride*s,0,s*10+stride*s+f*6,0,6,'white');
  const reach=p.guard||p.reload>1?f*25:s*19;
  line(s*11,-30,reach,-19,8,skin);
 }
 dot(0,-24,15,dark[p.team],18);dot(0,-28,14,colors[p.team],14);
 text(String(p.number),0,-22,12);
 dot(0,-46,14,'#2d2030');dot(f*2,-43,12,skin);
 dot(0,-52,13,'#30202b',7);rect(-13,-50,26,4,self?'#ffed56':colors[p.team]);
 dot(f*8,-43,2,'#181628');dot(f*1,-43,2,'#181628');
 if(!p.reload&&!p.guard)ball(f*20,-20);
 if(p.seat>=0){
  const label=self?'YOU':p.name.slice(0,11),w=label.length*9+14;
  rect(-w/2,-85,w,19,self?'#fff256':'#122444');text(label,0,-71,13,self?'#122444':'white');
 }
 c.restore();
}
export function draw(g,seat,t){
 c.drawImage(bg,0,0);
 const me=g.actors.find(p=>p.seat===seat),mark=target(g,me);
 rect(275,0,550,78,'#0d1833');
 for(const i of [0,1]){
  const x=i?711:389;rect(x-105,9,210,58,colors[i]);
  text((i?'BLAZE':'SURF')+'   '+g.score[i],x,48,29);
 }
 text(g.time?Math.ceil(g.time)+'s':'OT',550,48,30);
 for(const p of [...g.actors].sort((a,b)=>a.z-b.z))if(!p.out)athlete(p,p===me,p===mark,t);
 for(const b of g.balls){
  const x=550+b.x,y=315+b.z;
  line(x,y,x-b.vx*.062,y-b.vz*.062,9,'#fff9');ball(x,y);
 }
 text(me.out?'BACK IN '+Math.ceil(me.out):me.guard?'CATCHING!':(me.team?'BLAZE':'SURF')+'   /   '+me.kos+' KOs     •     '+(me.reload?'RELOAD '+me.reload.toFixed(1):'THROW READY')+'     •     '+(me.cool?'DEFENSE '+me.cool.toFixed(1):'CATCH / DASH READY'),550,623,23,'#fff3bd');
}

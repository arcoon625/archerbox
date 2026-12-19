const canvas=document.querySelector('canvas'),c=canvas.getContext('2d');
const backdrop=document.createElement('canvas');
let w,h,scale;
function grad(top,bottom,a,b){
 const g=c.createLinearGradient(0,top,0,bottom);g.addColorStop(0,a);g.addColorStop(1,b);return g;
}
function poly(color,...p){
 c.fillStyle=color;c.beginPath();c.moveTo(p[0],p[1]);
 for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
 c.closePath();c.fill();
}
function line(color,width,...p){
 c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(p[0],p[1]);
 for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
 c.stroke();
}
function oval(color,x,y,r,ry=r){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,r,ry,0,0,Math.PI*2);c.fill();
}
function scenery(){
 let seed=76;
 const rand=()=> (seed=seed*16807%2147483647)/2147483647;
 c.fillStyle=grad(0,h*.6,'#419cd2','#fff6ca');c.fillRect(0,0,w,h);
 const sun=c.createRadialGradient(w*.3,h*.22,0,w*.3,h*.22,h*.4);
 sun.addColorStop(0,'#fffbc5');sun.addColorStop(1,'#fff9cb00');oval(sun,w*.3,h*.22,h*.4);
 oval('#fffde1',w*.3,h*.22,h*.062);
 for(let j=0;j<12;j++){
  const x=rand()*w,y=rand()*h*.31;
  for(let i=0;i<9;i++)oval('#fffde466',x+rand()*h*.21,y,h*.08*rand()+3,h*.024*rand()+1);
 }
 for(let j=0;j<2;j++){
  for(let x=-h*.2;x<w+h*.36;x+=h*(.22+rand()*.24)){
   const y=h*(.1+rand()*.23+j*.14),r=h*.42;
   poly(j?'#518095':'#8bb3bd',x-r,h*.62,x-r*.33,y+r*.23,x,y,x+r*.22,y+r*.19,x+r*.42,y+r*.27,x+r,h*.62);
   poly(j?'#376481':'#5a8ca9',x,y,x+r*.22,y+r*.19,x+r*.42,y+r*.27,x+r,h*.62,x+r*.23,h*.62,x+r*.05,y+r*.32,x+r*.1,y+r*.31);
   if(!j){
    poly('#fffaf0',x-r*.33,y+r*.23,x,y,x+r*.1,y+r*.31,x-r*.02,y+r*.15,x-r*.16,y+r*.32,x-r*.11,y+r*.17);
    poly('#c3dfeb',x,y,x+r*.22,y+r*.19,x+r*.42,y+r*.27,x+r*.23,y+r*.25,x+r*.1,y+r*.31);
   }
  }
 }
 function pine(x,y,r,color,light){
  if(r>h*.1)line('#463d34',r*.036,x,y,x,y-r*.8);
  for(let i=0;i<8;i++){
   const b=y-r*(.65-i*.08),a=r*(.081+i*.018);
   poly(color,x,b-r*.35,x+a,b,x+a*.5,b-a*.16,x+a*.76,b+a*.22,x,b,x-a,b+a*.12,x-a*.6,b-a*.13,x-a,b);
   poly(light,x,b-r*.35,x-a,b,x-a*.48,b-a*.23,x-a*.66,b,x-a*.12,b-a*.5);
  }
 }
 for(let i=0;i<3;i++)for(let x=0;x<w;x+=2){
  const y=h*(.45+i*.061+.042*Math.sin(x/h*7+i*2));
  const col=['#487d82','#286970','#1d5755'][i];c.fillStyle=col;c.fillRect(x,y,3,h*.64-y);
  pine(x,y+3,h*(.02+rand()*.055),col,col);
 }
 c.fillStyle=grad(.6*h,.78*h,'#86dcd7','#288b9e');c.fillRect(0,.6*h,w,.2*h);
 for(let i=0;i<450;i++){
  const x=w*rand(),y=h*(.6+.18*rand());line('#e4ffea66',rand()*2,x,y,x+rand()*54,y);
 }
 c.fillStyle=grad(h*.74,h,'#bbd765','#598b39');c.fillRect(0,h*.74,w,h*.26);
 for(const side of [0,1])for(let i=0;i<13;i++){
  const x=side*w+(side?-1:1)*w*rand()*.17;
  pine(x,h*(.76+rand()*.06),h*(.23+.52*rand()),i<7?'#185452':'#123c39','#317562');
 }
 for(let i=0;i<2300;i++){
  const x=w*rand(),y=h*(.75+rand()*.26),s=(y/h-.7)*h*.067;
  poly(rand()<.5?'#38692f55':'#faff9377',x,y,x+rand()*s,y-rand()*s,x+s*.48,y);
  if(rand()<.06)oval(rand()<.6?'#ffcf55':'#fffce0',x,y,s*.25+.5);
 }
}
export function resize(){
 w=innerWidth;h=innerHeight;scale=Math.min(devicePixelRatio,2);
 canvas.width=backdrop.width=w*scale;canvas.height=backdrop.height=h*scale;
 canvas.style.width=w+'px';canvas.style.height=h+'px';
 c.scale(scale,scale);scenery();backdrop.getContext('2d').drawImage(canvas,0,0);
}
export function layout(menu,level){
 const portrait=menu&&w<=660&&h>530;
 return {x:w*(menu && !portrait ? .75 : .5),y:portrait?(h-300)*.51:h*.49,
 r:portrait?Math.min(w*.29,(h-300)*.34):Math.min(w*(menu ? .169 : .308),h*(menu ? .29 : .275-.008*(level-1)))};
}
function target(ground){
 if(ground>1.28){
  for(const side of [-1,1]){
   const x=side*.64;
   line('#432b21',.18,x,1.27,x,ground);
   line('#99603d',.12,x,1.27,x,ground);
   line('#ca8b50',.032,x-.05,1.27,x-.05,ground);
  }
  poly('#613923',-1,1.31,1,1.31,1,1.43,-1,1.43);
  poly('#d29251',-.91,1.17,.91,1.17,1,1.31,-1,1.31);
  for(const side of [-1,1])oval('#382823',side*.64,1.37,.028);
 }
 oval('#193f3255',.17,1.27,1.28,.115);
 for(const side of [-1,1]){
  line('#39251c',.16,side*.17,-.33,side*.68,1.28);
  line('#a56335',.112,side*.17,-.33,side*.68,1.28);
  line('#eead68',.023,side*.15,-.33,side*.63,1.28);
 }
 oval('#633b21',0,.04,1.067);oval('#e2ab60',0,0,1.06);
 for(let i=0;i<72;i++)oval('#945929',1.03*Math.cos(i*.08727),1.03*Math.sin(i*.08727),.008);
 for(let i=10;i;i--){
  oval(i===7||i===8?'#ddd':'#16242b',0,0,i*.1);
  oval(['#ffcb22','#ed3440','#22abe1','#222832','#fffef2'][Math.floor((i-1)/2)],0,0,i*.1-.005);
 }
 line('#653416',.009,-.023,0,.023,0);line('#653416',.009,0,-.023,0,.023);
}
function arrow(x,y,bot,size){
 c.save();c.translate(x,y);c.scale((bot?-1:1)*size,size);
 oval('#311b14',0,0,.025);line('#19252d',.021,0,0,.48,.21);line('#e0eff5',.005,0,0,.48,.21);
 poly(bot?'#ff7738':'#23eabd',.31,.135,.38,.112,.52,.18,.48,.21,.49,.26,.36,.205);
 c.restore();
}
function bow(tension){
 c.save();c.translate(w*.89,h*.66);c.scale(h*.001,h*.001);
 c.rotate(.17);const pull=175+tension*80;
 line('#f8edd0',3,-35,-642,pull,80,-23,615);
 for(const side of [-1,1]){
  c.save();c.scale(1,side);
  for(const [width,color] of [[42,'#172934'],[29,'#c27035'],[14,'#ffc16a']]){
   c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-118,164,112,345,-35,650);
   c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  for(let i=0;i<6;i++)line('#0c4745',9,-37,110+i*10,6,110+i*10);
  c.restore();
 }
 for(let i=-7;i<=7;i++)line(i%2?'#3d241e':'#784027',10,-29-Math.abs(i)*4,i*10,26-Math.abs(i)*4,i*10);
 c.restore();
}
export function draw({menu,level,wind,aim,player,bot,flight,held,time}){
 const {x,y,r}=layout(menu,level);
 c.drawImage(backdrop,0,0,w,h);
 c.save();c.translate(x,y);c.scale(r,r);
 target((h*.817-y)/r);
 const dir=Math.sign(wind),pole=-dir*1.56;
 line('#384a49',.035,pole,1.25,pole,-.67);oval('#ffd386',pole,-.67,.05);
 for(let i=0;i<6;i++){
  const dy=j=>-.62+.13*j/6*(1-Math.abs(wind)/12)+.024*Math.sin(time*.006-j)*j/6;
  poly(i%2?'#fff5db':'#ed5725',pole+i*.088*dir,dy(i),pole+(i+1)*.088*dir,dy(i+1),pole+(i+1)*.088*dir,dy(i+1)+.16-.015*i,pole+i*.088*dir,dy(i)+.175-.015*i);
 }
 if(player)arrow(player.x,player.y,false,1);
 if(bot)arrow(bot.x,bot.y,true,1);
 if(flight){
  const {hit,t,cpu}=flight;
  arrow(hit.x+(cpu?-1:1)*1.25*(1-t)**2,hit.y+1.3*(1-t)**2-.45*Math.sin(t*Math.PI),cpu,1+3*(1-t)**2);
 }
 c.restore();
 if(menu)return;
 if(aim){
  bow(held?1:0);
  const ax=x+aim.x*r,ay=y+aim.y*r;
  for(const [color,width] of [['#132c35',10],['#e9dca8',4]])line(color,width,w*.97,h*1.04,ax+33,ay+36);
  poly('#233843',ax+18,ay+18,ax+48,ay+31,ax+35,ay+35,ax+31,ay+48);
  for(const [color,width] of [['#142732',4],['white',2]]){
   c.beginPath();c.arc(ax,ay,13,0,Math.PI*2);c.lineWidth=width;c.strokeStyle=color;c.stroke();
   for(const s of [-1,1]){
    line(color,width,ax+s*8,ay,ax+s*19,ay);line(color,width,ax,ay+s*8,ax,ay+s*19);
   }
  }
  oval('#162638',ax,ay,2.5);
  if(level<=3) {oval('#0d303b',ax+wind*.05*r,ay,6);oval('#61ffb8',ax+wind*.05*r,ay,4);}
 }
}

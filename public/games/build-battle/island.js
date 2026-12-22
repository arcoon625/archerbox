export const colors=['#263657','#fff8e6','#ffcf42','#ee464b','#a8663e','#6edfff','#44bc6b','#3866e8','#9daac4','#ef8532','#a95bea','#ff81bb','#146653','#11bdaf','#74382d','#ded1ae'];
const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
let hits=[];
function face(fill,...points){
 ctx.beginPath();ctx.moveTo(points[0],points[1]);
 for(let i=2;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);
 ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle='#193c522e';ctx.lineWidth=.025;ctx.stroke();
}
function block(x,y,h,color){
 face(color,x-1,y,x,y+.49,x,y+.49+h,x-1,y+h);
 face('#19275c35',x-1,y,x,y+.49,x,y+.49+h,x-1,y+h);
 face(color,x+1,y,x,y+.49,x,y+.49+h,x+1,y+h);
 face('#18225168',x+1,y,x,y+.49,x,y+.49+h,x+1,y+h);
 face(color,x-1,y,x,y-.49,x+1,y,x,y+.49);
}
export function pick(e){
 const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
 return hits.find(h=>Math.abs(x-h.x)<h.w&&Math.abs(y-h.y)-h.height/2<.49*(h.w-Math.abs(x-h.x)))?.id;
}
export function draw(board,rotation,hover){
 const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(2,devicePixelRatio);
 if(!w||!h)return;
 canvas.width=w*d;canvas.height=h*d;ctx.scale(d,d);
 const sky=ctx.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#74c6ff');sky.addColorStop(.7,'#dff9ff');sky.addColorStop(1,'#a8defe');ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
 for(const [x,y] of [[.13,.2],[.84,.12],[.07,.67],[.9,.58]]){
  for(let i=-2;i<=2;i++){
   ctx.beginPath();ctx.ellipse(x*w+i*w*.049,h*y,w*.06,w*(.052-.012*Math.abs(i)),0,0,7);ctx.fillStyle='#ffffffa0';ctx.fill();
  }
 }
 const u=Math.min(w/25,h/20),cx=w/2,cy=h/2+u*2;
 ctx.beginPath();ctx.ellipse(cx,cy+u*6,u*8,u*1.4,0,0,7);ctx.fillStyle='#407cb333';ctx.fill();
 ctx.translate(cx,cy);ctx.scale(u,u);hits=[];
 for(let i=0;i<12;i++)for(let j=0;j<12;j++){
  let a=i,b=j;
  for(let n=0;n<rotation;n++)[a,b]=[b,11-a];
  const id=a*12+b,s=board[id],x=i-j,y=(i+j-11)*.49;
  block(x,y+.25,1,'#b6764b');
  block(x,y,.25,(i+j)%2?'#89d45c':'#a3de68');
  for(let n=0;n<s.length;n++)block(x,y-(n+1)*.77,.77,colors[parseInt(s[n],16)]);
  const top=y-s.length*.77;
  if(id===hover)face('#fff587bd',x-1,top,x,top-.49,x+1,top,x,top+.49);
  hits.push({id,x:cx+x*u,y:cy+(y+top)*u/2,w:u,height:(y-top)*u});
 }
 hits.reverse();
}

import {connectMatch} from '../../multiplayer/client.js?v=schoolteam1';
import {rooms,spot,center,room,distance,exit,guards,fresh,tick,path,bell,quiz} from './rules.js?v=team1';
import {bindJoystick} from '../bearwatch/touch-controls.js?v=forest1';
import {createCoinRun} from '../../economy/wallet.js?v=rarecoins1';
const coinRun=createCoinRun('school-trouble'),$=id=>document.getElementById(id),canvas=document.querySelector('canvas'),c=canvas.getContext('2d'),modal=document.querySelector('section');
c.scale(1.5,1.5);
const navy='#162b43',gold='#ffd344',white='#fff9e7',colors=['#118786','#3871ce','#9653ae','#d45668','#d86922','#4650aa'];
function box(x,y,w,h,color,r=0){c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
function dot(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
function label(text,x,y,size,color=white){c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.font='900 '+size+'px Arial';c.fillText(text,x,y)}
function line(x,y,X,Y,color,width=3){c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()}
function desk(x,y){
 box(x-33,y-13,66,40,'#683c31',5);box(x-33,y-17,66,36,'#e79952',5);box(x-30,y-15,60,30,'#ffc67e',4);
 box(x-12,y-10,22,23,white);for(let k=0;k<4;k++)box(x-9,y-7+k*5,15,2,'#97b3c0');
 line(x+15,y+8,x+24,y-9,'#e95836',4);box(x-18,y+21,36,15,navy,5);box(x-16,y+20,32,11,'#558eb4',4)
}
function furniture(i,x,y){
 if(i===0){desk(x,y);return}
 if(i===1){
  box(x-38,y-20,76,49,navy,6);box(x-37,y-24,74,44,'#a9cdd7',6);
  for(let j=-1;j<2;j++){const a=x+22*j;box(a-4,y-18,8,18,white);dot(a,y+3,10,white);dot(a,y+4,8,['#28c994','#f05077','#5782f6'][j+1]);dot(a-3,y+1,2,white)}
 }
 if(i===2){
  box(x-40,y-26,80,60,'#724034',4);
  for(let k=0;k<2;k++){box(x-38,y-24+k*26,76,23,'#3d2e39');for(let j=0;j<9;j++)box(x-35+j*8,y-19+k*26+(j%3),7,18-j%3,[gold,'#ec6862','#5dc696','#52aeeb'][j%4],1)}
 }
 if(i===3){
  line(x,y-31,x-22,y+29,'#763e31',6);line(x,y-31,x+22,y+29,'#763e31',6);box(x-30,y-23,60,42,'#bf793e',3);box(x-27,y-20,54,36,white);
  for(let j=0;j<5;j++)dot(x+Math.sin(j*4)*14,y+Math.cos(j*4)*9,7,colors[j])
 }
 if(i===4){
  box(x-36,y-18,72,42,'#8b4734',5);
  for(const s of [-16,16]){dot(x+s,y,16,navy);dot(x+s,y,14,'#ff8b32');line(x+s-14,y,x+s+14,y,navy,2);line(x+s,y-14,x+s,y+14,navy,2)}
  for(let j=0;j<4;j++)box(x-31+j*17,y+10,12,8,'#ce7546')
 }
 if(i===5){
  box(x-44,y-23,88,53,'#241f34',6);for(let j=0;j<11;j++)box(x-38+j*7,y-7,6,27,white);
  for(const j of [1,2,4,5,6,8,9])box(x-40+j*7,y-8,4,17,navy);label('♫',x,y-15,15,gold)
 }
}
function school(){
 box(0,0,1080,600,navy);
 for(let x=0;x<1080;x+=30)for(let y=225;y<375;y+=30)box(x,y,29,29,(x+y)%60===15?'#a3c6d7':'#bfd7e1');
 for(let i=0;i<6;i++){
  const x=center(i),y=i<3?0:370,col=colors[i];
  box(x-174,y+6,348,218,['#90d3be','#a4cde9','#deb5dd','#f6baba','#efb878','#bdb9ea'][i],4);
  for(let j=0;j<13;j++)box(x-173,y+8+j*17,346,2,'#20395816');
  box(x-174,y+(i<3?0:209),348,21,col);
  if(i===4){box(x-5,y+7,10,202,'#fff8');dot(x,y+112,65,white);dot(x,y+112,60,'#efb878')}
  for(const s of [-1,1]){
   furniture(i,x+109*s,y+71);furniture(i,x+109*s,y+156);
   const a=x+(s<0?-174:54),b=y+(i<3?207:0);
   box(a,b,120,23,navy);
   for(let j=0;j<5;j++){box(a+3+j*23,b+2,21,18,col,2);box(a+6+j*23,b+4,14,2,'#fff6');box(a+6+j*23,b+10,3,6,navy)}
   for(let j=0;j<3;j++)box(x+s*(80+j*30)-12,y+(i<3?5:213),24,11,'#c5f3ff',2)
  }
  const sign=y+(i<3?6:184);
  box(x-71,sign,142,36,navy,6);box(x-68,sign+2,136,30,col,4);label(rooms[i].toUpperCase(),x,sign+18,21);
  box(x-54,y+(i<3?222:0),108,8,col)
 }
 for(let j=0;j<19;j++)box(20+j*50,298,22,4,'#fff9');
 box(985,248,95,104,navy,5);box(994,256,80,88,p.keys.length===6?'#14995e':'#c04349',5);label('EXIT',1034,285,24);label(p.keys.length===6?'➜':p.keys.length+'/6',1034,317,23);
}
function person(x,y,guard,dir,skin,shirt='#f35836'){
 dot(x,y+10,21,'#18243947');
 for(const s of [-1,1]){
  box(x+s*9-6,y+6+Math.sin(performance.now()/95)*s*3,12,13,navy,4);
  dot(x+s*17,y,7,skin)
 }
 box(x-16,y-14,32,28,navy,7);box(x-14,y-12,28,23,guard?'#344e7b':shirt,6);
 if(guard)dot(x+7,y+3,4,gold);else box(x-8,y,16,7,'#b52f2b',2);
 dot(x,y-16,18,navy);dot(x,y-15,16,skin);
 for(const s of [-1,1])dot(x+dir*4+s*6,y-13,2.5,navy);
 if(guard){box(x-20,y-36,40,15,navy,6);box(x-20+dir*5,y-25,40,5,'#223354',3);dot(x,y-30,4,gold);box(x-7+dir*4,y-8,14,4,'#472e2e',2)}
 else{for(let j=-1;j<=1;j++)dot(x+j*10,y-28,9,'#47302a');if(!multi)label('YOU',x,y+30,15,navy)}
}
let p=fresh(),pressed=new Set(),last=performance.now(),note='',until=0,elapsed=0;
const touch=navigator.maxTouchPoints>0||matchMedia('(any-pointer: coarse)').matches;
document.body.classList.toggle('touch',touch);
let stickX=0,stickY=0;
const stick=bindJoystick($('stick'),{
 enabled:()=>modal.hidden,
 onMove(x,y){
  stickX=x;stickY=y;
  if(x||y)p.route=[];
 }
});
window.addEventListener('resize',stick.reset);
const multi=new URLSearchParams(location.search).has('room');
const shirts=['#f35836','#2870ef','#9546d8','#078252'];
let match,crew,dialog='',noticeId=0;
function controls(){
 if(!modal.hidden||p.won||p.detention)return {x:0,y:0};
 return stickX||stickY?{x:stickX,y:stickY}:{x:key('KeyD','ArrowRight')-key('KeyA','ArrowLeft'),y:key('KeyS','ArrowDown')-key('KeyW','ArrowUp')};
}
function teamMenu(){
 dialog='menu';
 match.event('stop');
 show('TEAM ESCAPE','Your team','Your friends keep playing. Shared keys stay with the team. If you lose all three hearts you rejoin after 8 seconds.',[['Resume',()=>{dialog='';resume()}],['Leave school',()=>match.leave()]]);
}
function teamQuestion(q){
 const submit=(type,args)=>{
  for(const button of $('choices').children)button.disabled=true;
  match.event(type,args);
 };
 show(q.wrong?'TRY AGAIN':'SHARED KEY '+(p.keys.length+1)+' OF 6',rooms[q.i],q.text,[
  ...q.choices.map((v,index)=>[v,()=>submit('answer',{index,id:q.id})]),
  ['Go back',()=>submit('back',{id:q.id})]
 ]);
}
function teamState(data){
 crew=data;
 const g=data.match,me=g.actors[data.seat];
 p={...me,keys:g.keys,t:g.t,freeze:g.freeze,cool:g.cool};
 elapsed=g.elapsed;
 const here=g.actors.filter(a=>!a.away);
 const outside=here.filter(a=>a.won);
 $('team').textContent=outside.length?outside.length+'/'+here.length+' out':here.length+' players';
 $('team').title=data.players.map((u,i)=>u.name+(g.actors[i].won?' ✓':'')).join(' · ');
 if(g.notice&&noticeId!==g.notice.id){noticeId=g.notice.id;tell(g.notice.text)}
 if(data.status==='finished'){
  if(dialog==='finished')return;
  dialog='finished';document.querySelector('article').id='endTeam';
  if(p.won&&data.controlling)coinRun.counter('finish',1);
  show('SCHOOL’S OUT!','Team escaped!',g.keys.length+' keys • '+Math.ceil(elapsed)+' seconds • '+g.actors.filter(a=>a.won).map(a=>data.players[a.id].name).join(', '),[['Back to lobby',()=>match.leave()]]);
  return;
 }
 if(!data.controlling){
  if(dialog!=='claim')show('FRIEND GAME','Other tab','Use Play in this tab to take control.',[]);
  dialog='claim';return;
 }
 if(dialog==='menu'&&!g.quiz)return;
 const next=!data.startAt?'wait':g.quiz?'quiz'+g.quiz.id:'play';
 if(dialog===next)return;
 dialog=next;
 if(next==='wait')show('AFTER SCHOOL','Waiting for friends','Split up to find six keys. The bell protects everyone. Meet at the exit to escape together.',[['Leave school',()=>match.leave()]]);
 else if(g.quiz)teamQuestion(g.quiz);
 else resume();
}
function teamStart(){
 coinRun.begin();
 $('team').textContent='Team';
 show('TEAM ESCAPE','Joining friends…','Opening the school.',[['Connecting',()=>{}]]);
 $('choices').firstChild.id='start';
 match=connectMatch({game:'school-trouble',input:controls,onRoom:teamState,resumeOnReload:true,
  onClosed:data=>show('TEAM ESCAPE','School closed',data.message||'Your friends left.',[['Back to lobby',()=>match.leave()]])
 });
 if(!match)show('TEAM ESCAPE','Invite expired','Ask a friend for a new invite.',[['Back to lobby',()=>parent.postMessage({type:'archerbox:lobby'},location.origin)]]);
}
function drawCrew(){
 const {actors}=crew.match;
 for(const a of [...actors.filter(a=>a.id!==crew.seat),actors[crew.seat]]){
  if(a.away||a.won)continue;
  const mine=a.id===crew.seat;
  if(a.shield||mine)dot(a.x,a.y,31,mine?'#fff8':'#ffffff55');
  person(a.x,a.y,false,0,'#e5a26c',shirts[a.id]);
  const tag=mine?'YOU':crew.players[a.id].name;
  const status=a.busy?' ?':a.detention?' '+Math.ceil(a.detention)+'s':'';
  const x=Math.min(1005,Math.max(75,a.x)),y=a.y>550?a.y-53:a.y+32;
  const width=Math.min(148,26+(tag.length+status.length)*10);
  box(x-width/2,y-12,width,24,navy,8);
  dot(x-width/2+10,y,5,shirts[a.id]);
  c.font='900 16px Arial';c.textAlign='center';c.textBaseline='middle';c.fillStyle=mine?gold:white;
  c.fillText(tag+status,x+6,y,width-22);
 }
}
function render(){
 school();
 for(let i=0;i<6;i++){
  const {x,y}=spot(i);dot(x,y,36,colors[i]);dot(x,y,30,navy);
  if(p.keys.includes(i))label('✓',x,y,34,'#6fffc3');
  else{
   const b=y+Math.sin(performance.now()/270+i)*3;
   dot(x-10,b,12,gold);dot(x-10,b,5,navy);box(x,b-4,23,8,gold,2);box(x+16,b,6,12,gold);box(x+6,b,5,8,gold)
  }
 }
 c.save();c.beginPath();c.rect(0,230,1080,140);c.clip();
 for(const g of guards(p))if(!p.freeze){
  c.fillStyle='#ec30365e';c.beginPath();c.moveTo(g.x,g.y-14);c.lineTo(g.x+117*g.dir,g.y-58);c.lineTo(g.x+117*g.dir,g.y+58);c.lineTo(g.x,g.y+14);c.fill()
 }
 c.restore();
 for(const g of guards(p)){person(g.x,g.y,true,g.dir,g.dir===1?'#ecb78b':'#995f43');if(p.freeze)label('ZZZ',g.x,g.y-48,15,navy)}
 if(p.route.length){const goal=p.route.at(-1);dot(goal.x,goal.y,10,'#ffffffaa');dot(goal.x,goal.y,5,navy)}
 if(crew)drawCrew();
 else{if(p.shield)dot(p.x,p.y,32,'#ffffff88');person(p.x,p.y,false,0,'#e5a26c')}
 $('keys').textContent=p.keys.length+'/6 keys';$('lives').textContent='❤️'.repeat(p.lives);
 $('bell').disabled=p.cool>0||p.won||!!p.detention;$('bell').textContent=p.freeze?'Frozen '+Math.ceil(p.freeze)+'s':p.cool?'Bell '+Math.ceil(p.cool)+'s':'Ring bell';
 $('hint').textContent=p.detention?'Detention · Back in '+Math.ceil(p.detention)+'s':crew&&p.won?'You’re safe! Waiting for '+crew.match.actors.filter(a=>!a.won&&!a.away).map(a=>crew.players[a.id].name).join(', '):elapsed<until?note:p.keys.length===6?'All keys collected! Run to EXIT →':touch?'Steer or tap a key. Avoid red beams!':'Tap a gold key or use WASD. Avoid the red beams!'
}
function show(tag,title,info,actions){
 stick.reset();pressed.clear();p.route=[];modal.hidden=false;$('tag').textContent=tag;$('title').innerHTML=title;$('info').textContent=info;$('choices').replaceChildren();
 for(const [text,fn] of actions){const b=document.createElement('button');b.textContent=text;b.onclick=fn;$('choices').append(b)}
}
function resume(){modal.hidden=true}
function start(){p=fresh();elapsed=until=0;coinRun.begin();resume()}
function tell(text){note=text;until=elapsed+2.6}
function end(){
 if(p.won)coinRun.counter('finish',1);
 show(p.won?'SCHOOL’S OUT!':'DETENTION',p.won?'You escaped!':'Caught again!',p.keys.length+' of 6 keys • '+Math.ceil(elapsed)+' seconds',[['Play again',start]])
}
function challenge(i){
 const q=quiz(i);
 show('KEY '+(p.keys.length+1)+' OF 6',rooms[i],q.text,q.choices.map(v=>[v,()=>{
  if(v===q.answer){p.keys.push(i);tell(rooms[i]+' key collected!');resume()}
  else show('TRY AGAIN','Oops!', 'The answer was '+q.answer+'. Try another question to unlock this key.',[['Try again',()=>challenge(i)],['Go back',()=>{p.y=i<3?178:423;resume()}]])
 }]))
}
function pause(){if(multi&&modal.hidden)return teamMenu();if(modal.hidden)show('TIME OUT','Paused','Your keys are safe.',[['Resume',resume],['Restart',start]])}
$('pause').onclick=pause;
function ring(){if(multi){if(modal.hidden&&!$('bell').disabled)match?.event('bell');return}if(modal.hidden&&bell(p))tell('Bell rang! Run while the monitors are distracted.')}
$('bell').onclick=ring;
canvas.onpointerdown=e=>{
 if(!modal.hidden||stickX||stickY||p.won||p.detention)return;
 const b=canvas.getBoundingClientRect(),to={x:(e.clientX-b.left)*1080/b.width,y:(e.clientY-b.top)*600/b.height};
 const i=room(to);
 if(i>=0&&!p.keys.includes(i))Object.assign(to,spot(i));
 if(distance(to,exit)<62){if(p.keys.length<6){tell('Find all six keys first!');return}Object.assign(to,exit)}
 if(multi)match.event('walk',to);else p.route=path(p,to)
};
onkeydown=e=>{if(!modal.hidden)return;if(e.code==='Escape')pause();if(e.code==='Space'){e.preventDefault();ring()}pressed.add(e.code)};
onkeyup=e=>pressed.delete(e.code);onblur=()=>{if(!multi)return pause();pressed.clear();stick.reset()};
const key=(a,b)=>+(pressed.has(a)||pressed.has(b));
function frame(now){
 const dt=Math.min(.035,(now-last)/1000);last=now;
 if(multi){
  if(crew&&modal.hidden){
   match.frame(now);
   const me=crew.match.actors[crew.seat];
   p.x=me.x;p.y=me.y;render()
  }
 }else if(modal.hidden){
  elapsed+=dt;
  const event=stickX||stickY?tick(p,dt,stickX,stickY):tick(p,dt,key('KeyD','ArrowRight')-key('KeyA','ArrowLeft'),key('KeyS','ArrowDown')-key('KeyW','ArrowUp'));
  const i=room(p);
  if(!p.lives||p.won)end();
  else if(event==='caught'){stick.reset();tell('Caught! You kept your keys. Try the bell!')}
  else if(i>=0&&!p.keys.includes(i)&&distance(p,spot(i))<39)challenge(i);
  render()
 }
 requestAnimationFrame(frame)
}
render();
if(multi)teamStart();
else{
show('AFTER SCHOOL  /  3 CHANCES','SCHOOL <b>TROUBLE</b>','Solve six room challenges and escape through the red exit. '+(touch?'Drag the joystick or tap a room.':'Use WASD or tap a room.')+' Ring the bell to freeze the hall monitors for 4 seconds.',[['Start escape',start],['Play with friends',()=>parent.postMessage({type:'archerbox:school-friends'},location.origin)]]);
$('choices').firstChild.id='start';
}
requestAnimationFrame(frame)

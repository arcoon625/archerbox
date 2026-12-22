import {botNames} from '../../avatar/bot-names.js'
export const GAME='build-battle',themes=['Castle','Cottage','Lighthouse','Rocket'];
export const empty=()=>Array(144).fill('');
export const valid=b=>Array.isArray(b)&&b.length===144&&b.every(s=>typeof s==='string'&&/^[0-9a-f]{0,10}$/.test(s));
export function example(theme,n){
 const b=empty(),paint=['3','7','1','a'][n];
 for(let i=0;i<144;i++){
  const x=i%12,z=Math.floor(i/12),a=Math.abs(x-5.5),d=Math.abs(z-5.5),r=Math.max(a,d);
  let s='';
  if(theme===0){
   if(r===3.5)s='888'+((x+z)%2?'8':'');
   if(d>=3.5&&a>=3.5&&r<=4.5)s='88888'+paint.repeat(2+n%2);
   if(z===9&&a<1)s='4448';
   if(r===.5)s='8888888'+paint.repeat(3);
  }else if(theme===1){
   if(a<=3.5&&d<=2.5)s=(z===8&&a<1?'4442':z===8&&a===2.5?'2552':'2222')+paint.repeat(4.5-a);
   if(x===8&&z===5)s='44444448';
   if(x===1&&z===4)s='44666';
   if(x===10&&z===9)s='66'+paint;
  }else if(theme===2){
   if(r===.5)s='11'+paint.repeat(3)+'11552';
   else if(r===1.5)s='111'+paint.repeat(2);
   else if(r===2.5)s='88';
   else s=(x+z+n)%7?'5':'7';
  }else{
   if(r===.5)s='81155111'+paint.repeat(2);
   else if(r===1.5)s='2111111'+paint;
   else if(Math.min(a,d)===.5&&r<4)s=paint.repeat(6.5-r);
   else if(r===4.5)s='8';
  }
  if(n===1&&s.length>4)s=s.slice(0,-1);
  if(n===2&&x===10&&z===2)s='444666';
  if(n===3&&x===1&&z===9)s='88822';
  b[i]=s;
 }
 return b;
}
function judge(b){
 const tiles=b.filter(Boolean).length,colors=new Set(b.join('')).size;
 return Math.min(5,1+Number(tiles>=6)+Number(tiles>=24)+Number(colors>=3)+Number(b.some(s=>s.length>=5)&&tiles>=16));
}
export function create(names,theme,now){
 return {theme,humans:names.length,names:[...names,...botNames(3,19).slice(0,4-names.length)],
 boards:Array.from({length:4},(_,i)=>i<names.length?empty():example(theme,i)),
 done:names.map(()=>false),votes:names.map(()=>[0,0,0,0]),phase:'build',deadline:now+300000};
}
export function advance(g,now){
 if(g.phase==='build'&&(now>=g.deadline||g.done.every(Boolean))){
  g.phase='vote';g.deadline=now+60000;
 }
 if(g.phase==='vote'&&(now>=g.deadline||g.votes.every((row,i)=>row.every((v,j)=>i===j||v)))){
  g.phase='finished';
  g.scores=g.boards.map((b,j)=>{
   if(!b.some(Boolean))return 0;
   let score=0;
   for(let i=0;i<4;i++)if(i!==j)score+=g.votes[i]?.[j]||judge(b);
   return score;
  });
 }
}
export function act(g,seat,type,args,now){
 advance(g,now);
 if(g.phase==='build'&&!g.done[seat]&&['save','lock'].includes(type)&&valid(args.board)){
  g.boards[seat]=args.board.slice();g.done[seat]=type==='lock'&&args.board.some(Boolean);
 }
 if(g.phase==='vote'&&type==='rate'){
  const {id,stars}=args;
  if(Number.isInteger(id)&&id>=0&&id<4&&id!==seat&&Number.isInteger(stars)&&stars>=1&&stars<=5&&!g.votes[seat][id])g.votes[seat][id]=stars;
 }
 advance(g,now);
}
export function view(g,seat){
 const {boards,votes,names,...state}=g;
 return {...state,done:g.done.slice(),names:g.phase==='finished'?names:null,boards:g.phase==='build'?null:boards,board:boards[seat],ratings:votes[seat].slice()};
}

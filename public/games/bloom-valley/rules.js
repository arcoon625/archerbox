// The order is stable because saved seeds and discoveries are indexed by crop.
export const crops=[
 ['Carrot','🥕',3,9,12,0xf67520],['Strawberry','🍓',9,24,23,0xef294d],
 ['Tomato','🍅',18,47,38,0xeb3b22],['Sunflower','🌻',30,78,52,0xffc928],
 ['Blueberry','🫐',55,145,78,0x5059d2],['Watermelon','🍉',95,245,110,0x5fbe44],
 ['Pumpkin','🎃',175,455,154,0xf78313],['Pineapple','🍍',310,830,195,0xffbf21],
 ['Dragon fruit','🌵',590,1550,240,0xef3280],['Moonbell','🪻',1100,3000,300,0x9f73ff],
 ['Star pear','⭐',2200,6200,410,0xffd439],['Prism bloom','🌈',4600,13500,600,0xff68dd]
].map(([name,icon,cost,value,seconds,color])=>({name,icon,cost,value,seconds,color}));
export const varieties=[
 {name:'Classic',mult:1},{name:'Giant',mult:2},{name:'Golden',mult:4},{name:'Aurora',mult:8}
];
const skies=[['Sunny','☀️','Normal growing conditions'],['Rain','🌧️','Seeds planted now grow 30% faster'],['Golden hour','🌤️','Better odds of golden crops'],['Starfall','🌠','Better odds of aurora crops']];
export const cycle=90000;
export function weather(now){
 const phase=Math.floor(now/cycle)%skies.length;
 const [name,icon,tip]=skies[phase];
 return {phase,name,icon,tip,left:Math.ceil((cycle-now%cycle)/1000)};
}
export const locked=[0,3,8,11];
export function fresh(now){
 const garden={gold:32,seeds:crops.map((_,i)=>[5,2,1][i]||0),beds:Array(12).fill(null),unlocked:[],basket:[],book:crops.map(()=>0),harvests:0,selected:0,orders:0};
 for(const [bed,id,progress] of [[1,3,1],[2,2,.55],[4,1,1],[6,5,1],[7,3,1],[9,0,.45]]){
  const duration=crops[id].seconds*1000;
  garden.beds[bed]={id,at:now-duration*progress,ready:now+duration*(1-progress),kind:0,watered:false};
 }
 return garden;
}
export function restore(raw,now){
 try{
  const g=JSON.parse(raw);
  if(!g)return fresh(now);
  const count=n=>Number.isSafeInteger(n)&&n>=0;
  const valid=item=>count(item.id)&&item.id<crops.length&&count(item.kind)&&item.kind<varieties.length;
  if(![g.gold,g.harvests,g.orders,g.selected].every(count)||g.selected>=crops.length)return fresh(now);
  if(![g.beds,g.seeds,g.book,g.basket,g.unlocked].every(Array.isArray))return fresh(now);
  if(g.unlocked.some(i=>!locked.includes(i))||new Set(g.unlocked).size!==g.unlocked.length)return fresh(now);
  if(g.beds.length===12&&g.beds.every(b=>b===null||valid(b)&&Number.isFinite(b.at)&&Number.isFinite(b.ready)&&b.ready>b.at)
     &&g.seeds.length===crops.length&&g.seeds.every(count)&&g.book.length===crops.length&&g.book.every(count)
     &&g.basket.every(b=>valid(b)&&count(b.qty)&&b.qty>0))return g;
 }catch{}
 return fresh(now);
}
export const isLocked=(g,i)=>locked.includes(i)&&!g.unlocked.includes(i);
export const price=g=>[100,400,1200,3600][g.unlocked.length];
export function unlock(g,i){
 if(!isLocked(g,i)||g.gold<price(g))return false;
 g.gold-=price(g);g.unlocked.push(i);return true;
}
export function companion(g,i,id){
 return [i-4,i+4,...(i%4?[i-1]:[]),...(i%4===3?[]:[i+1])].some(k=>g.beds[k]&&g.beds[k].id!==id);
}
export function buy(g,id){
 const crop=crops[id];
 if(!crop||g.gold<crop.cost||g.seeds[id]>=999)return false;
 g.gold-=crop.cost;g.seeds[id]++;g.selected=id;return true;
}
export function plant(g,i,now,random=Math.random){
 const id=g.selected;
 if(!Number.isInteger(i)||i<0||i>=12||isLocked(g,i)||g.beds[i]||!g.seeds[id])return false;
 const phase=weather(now).phase,buddy=companion(g,i,id);
 const roll=random()/(buddy?2:1);
 const kind=roll<(phase===3?.035:.005)?3:roll<(phase===2?.09:.03)?2:roll<.14?1:0;
 g.seeds[id]--;
 g.beds[i]={id,at:now,ready:now+crops[id].seconds*(phase===1?700:1000),kind,watered:false,buddy};
 return true;
}
export const progress=(b,now)=>Math.max(0,Math.min(1,(now-b.at)/(b.ready-b.at)));
export function water(g,i,now){
 const b=g.beds[i];
 if(!b||b.watered||now>=b.ready)return false;
 b.watered=true;
 const cut=Math.ceil((b.ready-now)*.4);
 b.ready-=cut;b.at-=cut;return true;
}
export function harvest(g,i,now){
 const b=g.beds[i];
 if(!b||now<b.ready)return null;
 const {id,kind}=b;
 const old=g.basket.find(c=>c.id===id&&c.kind===kind);
 if(old)old.qty++;else g.basket.push({id,kind,qty:1});
 g.beds[i]=null;g.harvests++;g.book[id]|=1<<kind;
 return {id,kind};
}
export const worth=item=>crops[item.id].value*varieties[item.kind].mult*item.qty;
export const total=g=>g.basket.reduce((s,b)=>s+worth(b),0);
export function sell(g,index=-1){
 if(index!==-1&&(!Number.isInteger(index)||!g.basket[index]))return 0;
 const sum=index===-1?total(g):worth(g.basket[index]);
 if(index===-1)g.basket=[];else g.basket.splice(index,1);
 g.gold+=sum;return sum;
}
export function order(g){
 const id=g.orders%crops.length,qty=2+Math.floor(g.orders/crops.length)%3;
 return {id,qty,have:g.basket.reduce((s,b)=>s+(b.id===id?b.qty:0),0),bonus:crops[id].value*qty};
}
export function deliver(g){
 const {id,qty,have,bonus}=order(g);
 if(have<qty)return 0;
 let gain=bonus,left=qty;
 for(let kind=0;kind<varieties.length&&left;kind++){
  const item=g.basket.find(b=>b.id===id&&b.kind===kind);
  if(!item)continue;
  const n=Math.min(left,item.qty);left-=n;item.qty-=n;gain+=worth({...item,qty:n});
 }
 g.basket=g.basket.filter(b=>b.qty);g.gold+=gain;g.orders++;return gain;
}

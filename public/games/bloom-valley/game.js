import {crops,varieties,fresh,restore,weather,isLocked,price,unlock,companion,buy,plant,water,harvest,worth,total,sell,order,deliver} from './rules.js';
import {makeGarden} from './garden.js';
import {createCoinRun} from '../../economy/wallet.js?v=rarecoins1';
const $=id=>document.getElementById(id),popup=document.querySelector('dialog'),storageKey='archerbox-bloom-valley-v1';
const coinRun=createCoinRun('bloom-valley');coinRun.begin();
let g,toastTimer,harvestCount=0;
let saved;
try{saved=localStorage.getItem(storageKey);g=restore(saved,Date.now())}catch{g=fresh(Date.now())}
const gold='<i class="coin">✦</i> ',num=n=>n.toLocaleString('en-US');
const time=s=>s<60?s+'s':Math.floor(s/60)+'m '+String(s%60).padStart(2,'0')+'s';
function notify(text){
 $('notice').textContent=text;$('notice').classList.add('active');
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('notice').classList.remove('active'),2200);
}
function save(){
 try{localStorage.setItem(storageKey,JSON.stringify(g))}catch{notify('Storage full. Progress may not save.')}
 refresh()
}
function action(text,fn,wide=false){
 const b=document.createElement('button');b.className='action'+(wide?' wide':'');b.innerHTML=text;b.onclick=fn;return b
}
function panel(title,info){
 document.querySelector('h2').textContent=title;
 const area=$('panel');area.innerHTML=info;
 if(!popup.open){popup.showModal();popup.scrollTop=0}
 return area
}
function row(area,icon,title,details,button,active=false){
 const div=document.createElement('div');div.className=active?'row activeRow':'row';
 div.innerHTML='<span>'+icon+'</span><div>'+title+'<small>'+details+'</small></div>';
 if(button)div.append(button);area.append(div)
}
function shop(){
 const area=panel('Seed shop','<div class="stats">'+gold+num(g.gold)+' garden gold <small>Buy a seed, then tap + to plant.</small></div>');
 crops.forEach((crop,id)=>{
  const button=action(gold+num(crop.cost),()=>{
   if(!buy(g,id))return;
   save();shop()
  });
  button.disabled=g.gold<crop.cost||g.seeds[id]>=999;
  button.setAttribute('aria-label','Buy '+crop.name+' for '+crop.cost+' gold');
  row(area,crop.icon,crop.name+' · '+g.seeds[id]+' owned',time(crop.seconds)+' to grow · Sells for '+num(crop.value),button,g.selected===id)
 });
 area.prepend(action('Plant selected · '+crops[g.selected].icon+' '+crops[g.selected].name,()=>popup.close(),true))
}
function seeds(){
 const area=panel('Seed bag','<p>Choose a seed, then tap an empty bed. Different crops next to each other double the chance of a special harvest.</p>');
 g.seeds.forEach((count,i)=>{
  if(count)row(area,crops[i].icon,crops[i].name+' × '+count,time(crops[i].seconds)+' · '+num(crops[i].value)+' gold',action('Choose',()=>{g.selected=i;save();popup.close()}),i===g.selected)
 });
 if(!g.seeds.some(Boolean))area.insertAdjacentHTML('beforeend','<p>No seeds left. Get more at the seed shop.</p>');
 area.append(action('Visit seed shop',shop,true))
}
function basket(){
 const area=panel('Harvest basket','');
 const o=order(g),crop=crops[o.id];
 const card=document.createElement('div');card.className='stats';
 card.innerHTML='<div>Market order #'+(g.orders+1)+'<br>'+crop.icon+' '+crop.name+' · '+Math.min(o.have,o.qty)+'/'+o.qty+'<small>Sell price + '+num(o.bonus)+' bonus gold</small></div>';
 const fill=action('Deliver',()=>{
  const gain=deliver(g);if(!gain)return;
  popup.close();notify('Order filled! +'+num(gain)+' gold');save()
 });
 fill.disabled=o.have<o.qty;card.append(fill);area.append(card);
 function sellItems(i){
  const gain=sell(g,i);if(!gain)return;
  notify('Sold for '+num(gain)+' gold!');popup.close();save()
 }
 if(!g.basket.length)area.insertAdjacentHTML('beforeend','<p>Pick a ripe crop to put it here. You can sell it for garden gold or save it for an order.</p>');
 else{
  area.append(action('Sell all · '+gold+num(total(g)),()=>sellItems(-1),true));
  g.basket.forEach((b,i)=>{
   const crop=crops[b.id],v=varieties[b.kind];
   row(area,crop.icon,v.name+' '+crop.name+' × '+b.qty,v.mult+'× value',action('Sell · '+num(worth(b)),()=>sellItems(i)))
  })
 }
}
function journal(){
 const count=g.book.reduce((n,b)=>n+varieties.filter((_,i)=>b&(1<<i)).length,0);
 const area=panel('Field journal','<div class="stats">'+count+'/48 found · '+g.harvests+' picked · '+g.orders+' orders</div><p>Collect each crop in four varieties. Giant sells for 2×, Golden for 4× and Aurora for 8×.</p>');
 g.book.forEach((b,i)=>row(area,crops[i].icon,crops[i].name,varieties.map((v,k)=>(b&(1<<k)?'✓ ':'○ ')+v.name).join(' · '),null,b===15))
}
function forecast(){
 const w=weather(Date.now());
 panel('Valley weather','<div class="stats">'+w.icon+' '+w.name+' · '+time(w.left)+' left</div><p>'+w.tip+'. Weather changes every 90 seconds. Bonuses apply when you plant.</p>'+[0,1,2,3].map(i=>{
  const s=weather(90000*i);return '<p>'+s.icon+' <b>'+s.name+'</b> — '+s.tip+'.</p>'
 }).join(''))
}
function help(){
 panel('Welcome to Bloom Valley','<p>🥕 <b>Pick</b> any ripe crop. Open the basket to sell it or fill a market order for bonus gold.</p><p>🌱 <b>Plant</b> by choosing seeds from the bag and tapping a + bed. Plant different crops side by side for twice the chance of a special variety.</p><p>💧 <b>Water</b> a growing bed once to cut the remaining time by 40%. Tap the weather icon for planting bonuses.</p><p>🔓 <b>Expand</b> by tapping a locked bed. Garden gold is separate from Archcoins. Your garden saves on this browser and keeps growing when you leave.</p>')
}
function expand(i){
 const cost=price(g);
 const area=panel('Expand the garden','<p>Clear the stones and keep this bed forever. You have '+num(g.gold)+' garden gold.</p>');
 const b=action('Unlock for '+gold+num(cost),()=>{
  if(unlock(g,i)){popup.close();notify('New bed unlocked!');save()}
 },true);
 b.disabled=g.gold<cost;area.append(b)
}
for(const [id,fn] of Object.entries({shop,seed:seeds,basket,journal,sky:forecast,help,close:()=>popup.close()}))$(id).onclick=fn;
popup.onclick=e=>{if(e.target===popup){const r=popup.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)popup.close()}};
const view=makeGarden(document.querySelector('canvas'));
const beds=g.beds.map((_,i)=>{
 const button=document.createElement('button');button.className='bed';button.onclick=()=>useBed(i);$('plots').append(button);return button
});
function pop(i,symbol){
 const {cx,cy}=view.markers[i],el=document.createElement('div');
 el.className='pop';el.style.left=cx+'px';el.style.top=cy+'px';el.textContent=symbol;document.body.append(el);setTimeout(()=>el.remove(),900)
}
function useBed(i){
 const now=Date.now(),b=g.beds[i];
 if(isLocked(g,i))return expand(i);
 if(!b){
  if(!g.seeds[g.selected])return seeds();
  if(plant(g,i,now)){
   pop(i,'🌱');notify(crops[g.selected].name+' planted'+(g.beds[i].buddy?' · Companion bonus!':'!'))
  }
 }else if(b.ready>now){
  if(water(g,i,now)){pop(i,'💧');notify('Watered! 40% less time left.')}
  else notify(crops[b.id].name+' ready in '+time(Math.ceil((b.ready-now)/1000)))
 }else{
  const picked=harvest(g,i,now);if(!picked)return;
  pop(i,crops[b.id].icon);notify((b.kind?varieties[b.kind].name+' ':'')+crops[b.id].name+' picked! +'+num(worth({...picked,qty:1}))+' basket value');
  coinRun.counter('harvest',++harvestCount)
 }
 save()
}
let lastUI=0;
function html(el,value){if(el._value!==value){el.innerHTML=value;el._value=value}}
function refresh(){
 const now=Date.now(),w=weather(now),seed=crops[g.selected],qty=g.basket.reduce((n,b)=>n+b.qty,0);
 lastUI=now;
 if(!g.seeds.some(Boolean)&&!g.beds.some(Boolean)&&!g.basket.length&&g.gold<3){
  g.seeds[0]=1;g.selected=0;notify('A free carrot seed to start again!');save();return
 }
 html($('gardenCount'),(8+g.unlocked.length)+' beds · '+g.harvests+' picked');
 html($('gold'),gold+num(g.gold));html($('sky'),w.icon+' <strong>'+w.name+'</strong> '+time(w.left));
 html($('seed'),'<span>'+seed.icon+'</span>'+seed.name+'<sup>'+g.seeds[g.selected]+'</sup>');
 html($('basket'),'<span>🧺</span>Basket<sup>'+qty+'</sup>');
 let ripe=0,thirsty=0;
 beds.forEach((button,i)=>{
  const b=g.beds[i],crop=b?crops[b.id]:null;
  let type='empty',text='+',name=g.seeds[g.selected]?'Plant '+seed.name:'Choose seed';
  if(isLocked(g,i)){type='locked';text='🔒 '+num(price(g));name='Unlock bed '+(i+1)}
  else if(b&&now>=b.ready){
   ripe++;type=b.kind?'ready rare':'ready';text=b.kind?varieties[b.kind].name+'!':'Pick';name='Pick '+crop.name
  }else if(b){
   if(!b.watered)thirsty++;
   type='growing';text=(b.watered?'✓ ':'💧 ')+time(Math.ceil((b.ready-now)/1000));name=(b.watered?'Growing ':'Water ')+crop.name
  }else if(companion(g,i,g.selected)&&g.seeds[g.selected])name+=' with companion bonus';
  if(button.className!=='bed '+type)button.className='bed '+type;
  html(button,'<b>'+text+'</b>');
  if(button.title!==name){button.title=name;button.setAttribute('aria-label',name)}
 });
 const o=order(g);
 html($('hint'),o.have>=o.qty?'Order ready! Deliver in your basket':g.harvests===0?'Tap Pick to collect your first crop':qty?'Basket worth '+num(total(g))+' gold · Tap basket to sell':ripe?ripe+' ripe · Tap Pick to harvest':thirsty?'Tap 💧 to water a growing crop':g.seeds[g.selected]?'Tap + to plant '+seed.name:'Choose another seed or visit the shop')
}
let overview=false;
$('zoom').onclick=()=>{
 overview=!overview;
 $('zoom').setAttribute('aria-pressed',String(overview));
 $('zoom').setAttribute('aria-label',overview?'Zoom into the garden':'See the whole farm');
 fit()
};
function fit(){
 view.fit(overview);
 beds.forEach((b,i)=>{
  const {cx,cy,w,h}=view.markers[i];
  Object.assign(b.style,{left:cx-w/2+'px',top:cy-h*.56+'px',width:w+'px',height:h+'px'})
 })
}
let last=0;
function frame(t){
 if(t-last>=32){
  last=t;const now=Date.now();
  if(now-lastUI>250)refresh();
  if(!popup.open)view.draw(g,now,weather(now).phase)
 }
 requestAnimationFrame(frame)
}
window.addEventListener('resize',fit);
window.addEventListener('storage',e=>{if(e.key===storageKey){g=restore(e.newValue,Date.now());popup.close();refresh()}});
window.addEventListener('pageshow',()=>{fit();refresh()});
if(!saved)save();
refresh();fit();requestAnimationFrame(frame);

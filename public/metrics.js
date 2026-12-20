import {GAMES} from './catalog.js?v=metrics1';
const $=id=>document.getElementById(id);
const gameInfo=new Map(GAMES.map(g=>[g.id,g]));
const nameFor=id=>gameInfo.get(id)?.name||id.replace(/(^|-)([a-z])/g,(_,sep,c)=>(sep?' ':'')+c.toUpperCase());
const ranges=[[1,'Last 24 hours','day'],[7,'Last 7 days','week'],[30,'Last 30 days','month'],[0,'Lifetime','players']];
const number=n=>n.toLocaleString();
const date=t=>new Date(t).toLocaleString(undefined,{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'});
function el(tag,text){
 const node=document.createElement(tag);
 if(text!=null)node.textContent=text;
 return node;
}
let days=1,offset=0,data,version=0,rosterVersion=0,timer;
async function get(params){
 const r=await fetch('/api/metrics?'+new URLSearchParams(params),{cache:'no-store'});
 if(!r.ok)throw Error('Could not load activity. Try refreshing.');
 return r.json();
}
function drawChart(){
 const {bins,trend,width,from,now}=data;
 const key=$('measure').value;
 const points=Array.from({length:bins},(_,i)=>trend.find(p=>p.bucket===i)||{players:0,sessions:0});
 const max=Math.max(...points.map(p=>p[key]),1);
 const chart=$('chart');
 chart.replaceChildren();
 let selected;
 points.forEach((point,i)=>{
  const bar=el('button'),fill=el('i'),height=point[key]*85/max;
  const description=date(from+i*width)+' – '+date(Math.min(now,from+(i+1)*width))+' · '+number(point.players)+' players · '+number(point.sessions)+' sessions';
  fill.style.height=height+'%';
  if(!point[key])fill.style.opacity='.28';
  bar.append(fill);
  if(point[key]&&(bins<=12||point[key]===max)){
   const label=el('b',number(point[key]));
   label.style.bottom=height+'%';
   bar.append(label);
  }
  bar.setAttribute('aria-label',description);
  bar.onmouseenter=bar.onfocus=bar.onclick=()=>{
   selected?.classList.remove('active');
   selected=bar;bar.classList.add('active');
   $('readout').textContent=description;
  };
  chart.append(bar);
 });
 chart.children[points.findIndex(p=>p[key]===max)]?.onclick();
 if(!selected)chart.lastChild.onclick();
 $('from').textContent=date(from);
 $('until').textContent=date(now);
}
function showGames(){
 const list=$('games');
 list.replaceChildren();
 const rows=[...data.games];
 for(const g of GAMES)if(!rows.some(r=>r.game===g.id))rows.push({game:g.id,players:0,sessions:0});
 for(const {game,players,sessions} of rows){
  const info=gameInfo.get(game),button=el('button'),name=el('span');
  if(info){
   const img=el('img');img.src='/'+info.image;img.alt='';img.loading='lazy';name.append(img);
  }
  name.append(nameFor(game));
  if(!info&&!Array.from($('filter').options).some(o=>o.value===game))$('filter').add(new Option(nameFor(game),game));
  button.className='row';
  button.dataset.game=game;
  button.append(name,el('b',number(players)),el('span',number(sessions)));
  button.onclick=()=>{
   $('filter').value=$('filter').value===game?'':game;
   $('search').value='';
   loadPeople(0);
   if(matchMedia('(max-width:800px)').matches)$('roster').scrollIntoView();
  };
  list.append(button);
 }
}
async function loadPeople(next){
 const v=++rosterVersion,game=$('filter').value;
 for(const button of $('games').children)button.setAttribute('aria-pressed',button.dataset.game===game);
 $('prev').disabled=$('next').disabled=true;
 $('page').textContent='Loading…';
 try{
  const {people,more}=await get({days,people:1,game,q:$('search').value.trim(),offset:next});
  if(v!==rosterVersion)return;
  if(!people.length&&next)return loadPeople(0);
  offset=next;
  const list=$('people');
  list.replaceChildren();
  if(!people.length)list.append(el('p','No players match this selection.'));
  for(const p of people){
   const row=el('div'),copy=el('div');
   row.className='person';
   const games=Object.entries(p.games).sort((a,b)=>b[1]-a[1]).map(([id,n])=>nameFor(id)+' × '+number(n));
   copy.append(el('b',p.name),el('small',games.join(' · ')));
   row.append(copy,el('strong',number(p.sessions)));
   list.append(row);
  }
  $('prev').disabled=!offset;$('next').disabled=!more;
  $('page').textContent=people.length?(offset+1)+'–'+(offset+people.length):'';
 }catch(e){if(v===rosterVersion){$('people').textContent=e.message;$('page').textContent='';}}
}
async function refresh(next=days){
 const v=++version;
 $('status').textContent=data?'':'Loading game sessions…';
 $('refresh').disabled=true;
 try{
  const result=await get({days:next});
  if(v!==version)return;
  if(days!==next)offset=0;
  days=next;data=result;
  const {totals,games,live,previous,now}=data;
  $('ranges').replaceChildren();
  for(const [value,label,key] of ranges){
   const button=el('button',label);
   button.append(el('b',number(totals[key])),el('span','Unique players'));
   button.setAttribute('aria-pressed',days===value);
   button.onclick=()=>refresh(value);
   $('ranges').append(button);
   if(days===value){
    $('title').textContent=label;
    const delta=totals[key]-previous?.players;
    const comparison=previous?' · '+(delta>0?'+':'')+number(delta)+' players vs. prior '+(days===1?'24 hours':days+' days'):'';
    $('summary').textContent=number(games.reduce((n,g)=>n+g.sessions,0))+' sessions across '+games.length+' games'+comparison;
   }
  }
  $('live').textContent=number(live)+' playing now';
  $('stamp').textContent='Updated '+new Date(now).toLocaleTimeString();
  $('note').textContent='Players are distinct browser profiles. A session starts when a profile opens a game after at least 30 minutes without opening that game. Repeated reloads count once. A start does not require a score. Playing now counts profiles with a visible game in the past 75 seconds. Each bar counts players separately. Times are local. Lifetime includes retained sessions'+(totals.first?' since '+date(totals.first):'')+'. Reset profiles are excluded.';
  $('dashboard').hidden=false;$('status').textContent='';
  drawChart();showGames();await loadPeople(offset);
 }catch(e){if(v===version)$('status').textContent=e.message;}
 finally{if(v===version)$('refresh').disabled=false;}
}
$('filter').add(new Option('All games',''));
for(const g of [...GAMES].sort((a,b)=>a.name.localeCompare(b.name)))$('filter').add(new Option(g.name,g.id));
$('filter').onchange=()=>loadPeople(0);
$('search').oninput=()=>{clearTimeout(timer);timer=setTimeout(()=>loadPeople(0),250)};
$('prev').onclick=()=>loadPeople(offset-25);
$('next').onclick=()=>loadPeople(offset+25);
$('measure').onchange=drawChart;
$('refresh').onclick=()=>refresh();
setInterval(()=>{if(!document.hidden&&!$('refresh').disabled&&!document.activeElement.closest('section,#ranges'))refresh()},60000);
refresh();

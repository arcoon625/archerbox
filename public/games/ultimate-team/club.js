import {wrapper,openShow} from './opening.js'
import {portraits} from './portraits.js'
import {TEAMS} from '../touchdown-rush/teams.js'
const teams=new Map(TEAMS.map(t=>[t.shortName,t]))
import {cards,tiers,value,packs,starter,applyRoster,buy,equip,recycle} from './rules.js'
import {readWallet,transactWallet} from '../../economy/wallet.js'
const colors=['#c0cde1','#5be699','#54bdff','#bf92ff','#ff77ba','#ffae47','#79ffef','#ffe06e']
const key='archerbox-ultimate-v1'
export function club(){
 let s=JSON.parse(localStorage.getItem(key)||'null'),box,page='Lineup',chosen=[],pull=[],session,last,done
 const room=new URLSearchParams(location.search).get('room')
 const save=()=>localStorage.setItem(key,JSON.stringify(s))
 if(!s){s=starter();page='Starter pack';save()}
 const lineup=()=>s.line.map(i=>s.owned[i])
 const fmt=n=>n.toLocaleString('en-US')
 function tile(k,i){
  const p=cards.get(k),t=p.tier
  const team=teams.get(p.club)
  const photo=p.hof?portraits[p.name]:'../touchdown-rush/faces/'+p.id+'.webp'
  return `<article class="playerCard ${t>=4?'foil':''}" style="--ink:${colors[t]};--club:${team?.css||'#22446b'};--trim:${team?.accentCss||colors[t]}">
  <div class="portrait ${p.hof?'legend':''}">
   <img src="${photo}" alt="${p.name}" referrerpolicy="no-referrer" decoding="async">
   <div class="grade">${p.ovr}<span>${p.position}</span></div>
   <div class="edition">${p.hof?'HOF · ':''}${tiers[t]}</div>
  </div>
  <div class="nameplate"><b>${p.name}</b><small>${p.club} · #${p.number}</small></div>
  ${page==='Bench'?`<button data-start="${i}">Start</button><button data-sell="${i}">Sell $${fmt(value[t])}</button>${t<7?`<button aria-pressed="${chosen.includes(i)}" data-pick="${i}">${chosen.includes(i)?'✓ Selected':'Trade'}</button>`:''}`:''}</article>`
 }
 function render(){
  const bench=s.owned.map((_,i)=>i).filter(i=>!s.line.includes(i)).sort((a,b)=>cards.get(s.owned[b]).tier-cards.get(s.owned[a]).tier)
  const ovr=Math.round(lineup().reduce((n,k)=>n+cards.get(k).ovr,0)/22)
  box.innerHTML=`<header><div><small>ARCHERBOX / ${ovr} OVR</small><h2>NFL Ultimate Team</h2></div><b>$${fmt(s.cash)} · ${readWallet().balance} Archcoins</b></header>
  <nav>${['Lineup','Bench','Packs'].map(x=>`<button data-page="${x}" aria-pressed="${page===x}">${x}${x==='Bench'?' '+bench.length:''}</button>`).join('')}
  ${room?'':'<button data-friend>Invite friend</button>'}<button class="go" data-play>${room?'Friend':'Match'} setup ▶</button></nav>
  <p>Earn $60 per touchdown, $180 for finishing and $120 more for winning. Practice doesn’t count.</p>
  ${page==='Packs'?`<h3>Pack store</h3><p>Each card has a 12% chance to jump one tier. Iconic and GOAT always give Hall of Famers. GOAT is the top tier.</p><section class="shop">${packs.map(([name,t,n,c,a],i)=>`<article style="--ink:${colors[t]}">${wrapper(packs[i],i,colors[t])}<small>${n} × ${tiers[t]}${t===7?'':' or better'}</small><button data-cash="${i}" ${s.cash<c?'disabled':''}>$${fmt(c)}</button><button data-arch="${i}" ${readWallet().balance<a?'disabled':''}>${fmt(a)} Archcoins</button><button data-demo="${i}">Preview</button></article>`).join('')}</section>`:
  page==='Bench'?`<h3>Bench · ${bench.length}</h3><p>Start a card to replace your lowest-rated starter at that position. Select five of one rarity to trade up.</p><button class="go" data-trade ${chosen.length===5?'':'disabled'}>Exchange ${chosen.length}/5 ${chosen.length?'→ '+tiers[cards.get(s.owned[chosen[0]]).tier+1]:''}</button><section>${bench.map(i=>tile(s.owned[i],i)).join('')||'Open packs to add players here.'}</section>`:
  page==='Reveal'?`<h3>New signings</h3><section>${pull.map(tile).join('')}</section><button data-page="Bench">Manage bench →</button>`:
  `${page==='Starter pack'?'<h3>Free starter pack · 22 players added!</h3>':''}<p>Choose your uniform and playbook in Match setup. Specialists and injury backups come from that team.</p><h3>Offense</h3><section>${lineup().slice(0,11).map(tile).join('')}</section><h3>Defense</h3><section>${lineup().slice(11).map(tile).join('')}</section>`}`
 }
 function show(){render();box.showModal();box.scrollTop=0}
 function mount(refresh){
  const link=document.createElement('link');link.rel='stylesheet';link.href='../ultimate-team/style.css?v=packs2';document.head.append(link)
  box=document.createElement('dialog');box.id='ultimate';document.body.append(box)
  const title=document.querySelector('#menu h1')
  title.innerHTML='NFL<br><em>ULTIMATE TEAM</em>'
  const open=document.createElement('button');open.className='primary';open.textContent='MY TEAM / PACKS';open.onclick=show;title.after(open)
  box.addEventListener('error',e=>{
   const img=e.target
   if(img.tagName==='IMG')img.replaceWith(document.createTextNode(img.alt.split(' ').map(n=>n[0]).join('')))
  },true)
  box.onclose=refresh
  box.onclick=async e=>{
   const b=e.target.closest('button');if(!b)return
   const d=b.dataset
   if('demo'in d){
    const i=+d.demo,scroll=box.scrollTop
    const sample=[...cards.values()].find(p=>p.tier===packs[i][1]&&(p.hof?p.name==='Jerry Rice':p.position==='QB'))
    openShow(box,i,[sample.key],tile,colors,()=>{render();box.scrollTop=scroll},true)
    return
   }
   if('skip'in d||'next'in d)return
   if('play'in d){box.close();return}
   if('friend'in d){parent.postMessage({type:'archerbox:ultimate-friends'},location.origin);return}
   if(d.page){page=d.page;chosen=[]}
   if('start'in d){equip(s,+d.start);chosen=[]}
   if('pick'in d){
    const i=+d.pick
    if(chosen.includes(i))chosen=chosen.filter(j=>j!==i)
    else if(chosen.length<5&&(!chosen.length||cards.get(s.owned[i]).tier===cards.get(s.owned[chosen[0]]).tier))chosen.push(i)
    else return alert('Select five cards of the same rarity.')
   }
   if('sell'in d){
    const p=cards.get(s.owned[d.sell])
    if(!confirm('Sell '+p.name+' for $'+value[p.tier]+'?'))return
    recycle(s,[+d.sell],false);chosen=[]
   }
   if('trade'in d){
    if(!confirm('Exchange these five cards for one higher rarity?'))return
    pull=recycle(s,chosen,true);chosen=[];page='Reveal'
   }
   if('cash'in d||'arch'in d){
    const i=+(d.arch??d.cash),[name,,,cash,price]=packs[i],arch='arch'in d
    if(!confirm('Open '+name+' for '+(arch?price+' Archcoins':'$'+cash)+'?'))return
    if(arch){
     box.inert=true
     const result=await transactWallet(w=>{
      if(w.balance<price)return {ok:false}
      w.balance-=price;w.spent+=price;return {ok:true}
     })
     box.inert=false
     if(!result.ok)return alert('Could not spend Archcoins.')
    }
    pull=buy(s,i,arch);page='Reveal'
    save()
    openShow(box,i,pull,tile,colors,()=>{render();box.scrollTop=0})
    return
   }
   save();render();if(d.page||page==='Reveal')box.scrollTop=0
  }
  show()
 }
 function begin(){if(box?.open)box.close();session=room||crypto.randomUUID();last=s.paid[session]?.td||0;done=s.paid[session]?.done||false}
 function earn(g,final=false){
  if(!session||done||g.practiceKicks||g.weatherPractice||g.injuryTraining)return
  const td=Math.max(last,g.stats.touchdowns||0)
  if(td===last&&!final)return
  const amount=(td-last)*60+(final?180+(g.scores[0]>g.scores[1]?120:0):0)
  s.cash+=amount;last=td;done=final
  if(room)s.paid[session]={td,done}
  save()
  const el=document.createElement('div');el.className='utBonus';el.textContent='+$'+amount+' · Team cash $'+fmt(s.cash);document.body.append(el);setTimeout(()=>el.remove(),3500)
 }
 return {mount,begin,earn,lineup,roster:r=>applyRoster(r,lineup())}
}

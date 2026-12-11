import {readWallet,subscribeWallet,transactWallet} from '../../economy/wallet.js?v=taglobby1';
import {ABILITIES,CHESTS} from './abilities.js?v=taglobby1';
import {buyAbility,equipAbility,equippedAbility,openedChest,openChest,ownsAbility,totalCrossings} from './locker.js?v=taglobby1';

export function initLobby(root){
 const tabs=[...root.querySelectorAll('[data-lobby-tab]')],panes=[...root.querySelectorAll('[data-lobby-pane]')];
 const shop=root.querySelector('#ability-shop'),chests=root.querySelector('#chest-list');
 const status=root.querySelector('#lobby-status'),start=root.querySelector('#start'),remove=root.querySelector('#unequip-ability');
 let wallet=readWallet(),busy=false,chestStates={};

 function render(){
  const equipped=equippedAbility(wallet),crossings=totalCrossings(wallet);
  root.querySelector('#lobby-balance').textContent=wallet.balance.toLocaleString()+' Archcoins';
  root.querySelector('#selected-ability').textContent=equipped?.name||'No ability equipped';
  root.querySelector('#selected-description').textContent=equipped
   ?(equipped.role==='tagger'?'Tagger':'Runner')+' · '+(equipped.active?'Press E':'Passive')+' · '+equipped.description
   :'Equip one ability before a match.';
  remove.hidden=!equipped;remove.disabled=busy;start.disabled=busy;
  shop.innerHTML=ABILITIES.map(ability=>{
   const owned=ownsAbility(wallet,ability.id),active=equipped?.id===ability.id;
   return `<article class="ability-card" data-tier="${ability.tier}">
    <span class="ability-icon" aria-hidden="true">${ability.icon}</span>
    <div><span class="item-tier">${ability.tier} · ${ability.role==='tagger'?'Tagger':'Runner'} · ${ability.active?'Press E':'Passive'}</span>
    <h3>${ability.name}</h3><p>${ability.description}</p></div>
    <button type="button" data-ability="${ability.id}" ${busy||active||!owned&&wallet.balance<ability.price?'disabled':''}>
     ${active?'Equipped ✓':owned?'Equip':'Buy · '+ability.price+' Archcoins'}
    </button>
   </article>`;
  }).join('');
  chestStates=Object.fromEntries(CHESTS.map(chest=>[chest.id,openedChest(wallet,chest.id)]));
  chests.innerHTML=CHESTS.map(chest=>{
   const claimed=chestStates[chest.id],ready=crossings>=chest.crossings;
   const progress=Math.min(crossings,chest.crossings);
   const hasReward=ABILITIES.some(a=>a.tier===chest.tier&&!ownsAbility(wallet,a.id));
   const contents=hasReward?'Contains a '+chest.tier.toLowerCase()+' ability you don’t own yet.':
    'Contains '+chest.coins+(chest.coins===1?' Archcoin.':' Archcoins.');
   return `<article class="chest-card" data-tier="${chest.tier}">
    <div class="chest-art" aria-hidden="true"><i></i></div>
    <div><h3>${chest.name}</h3><p>${contents}</p></div>
    ${chest.crossings?`<div class="chest-progress"><progress value="${progress}" max="${chest.crossings}"></progress><small>${progress} / ${chest.crossings} safe crossings</small></div>`:''}
    <button type="button" data-chest="${chest.id}" ${busy||claimed||!ready?'disabled':''}>
     ${claimed?'Opened ✓':ready?'Open chest':'Locked'}
    </button>
   </article>`;
  }).join('');
 }
 function show(tab='play'){
  if(!panes.some(pane=>pane.dataset.lobbyPane===tab))return;
  root.dataset.panel=tab;
  for(const pane of panes)pane.hidden=pane.dataset.lobbyPane!==tab;
  for(const control of tabs)control.setAttribute('aria-pressed',String(control.dataset.lobbyTab===tab));
  root.scrollTop=0;
 }
 async function update(mutate,success){
  if(busy)return;
  busy=true;render();
  const result=await transactWallet(mutate);
  busy=false;wallet=readWallet();render();
  status.textContent=result.ok?success(result):result.reason==='insufficient'?'You need '+result.needed+' more Archcoins.':
   result.reason==='locked'?'Finish more safe crossings to unlock that chest.':
   result.reason==='opened'?'This chest is already open.':'Couldn’t save that change. Try again.';
 }
 root.addEventListener('click',event=>{
  const control=event.target.closest('button');
  if(!control)return;
  if(control.dataset.lobbyTab){show(control.dataset.lobbyTab);return;}
  if(control.dataset.ability){
   const id=control.dataset.ability;
   void update(w=>buyAbility(w,id),()=>equippedAbility(wallet).name+' equipped.');
  }
  if(control.dataset.chest){
   const id=control.dataset.chest;
   void update(w=>openChest(w,id),result=>result.ability?'Chest unlocked '+result.ability.name+'!':
    'Chest contained '+result.coins+(result.coins===1?' Archcoin.':' Archcoins.'));
  }
 });
 remove.onclick=()=>void update(w=>equipAbility(w,null),()=>'Ability unequipped.');
 subscribeWallet(next=>{wallet=next;render();});
 show();
 return {show,equipped:()=>equippedAbility(readWallet()),get busy(){return busy;},get chestStates(){return chestStates;}};
}

import {connectMatch} from '../../multiplayer/client.js?v=gameemotes1';
import {readSavedLook} from '../../avatar/catalog.js?v=emotes1';
import {SAVE_KEY,LEGACY_SAVE_KEY,ISLANDS,PLACES,WEAPONS,FRUITS,STAT_NAMES,questReward,fruitDamage,moveDescription,freshGame,restoreGame,snapshot,maxHP,step,nearestPlace,target,acceptQuest,claimQuest,spendStat,buyWeapon,equipWeapon,buyFruit,eatFruit,travel,usePower,attack} from './rules.js?v=outer20';
import {createWorld} from './scene.js?v=outer20';
import {createCoinRun} from '../../economy/wallet.js?v=rarecoins1';
const $=id=>document.getElementById(id),coinRun=createCoinRun('fruit-seas');
const together=/^[a-f0-9-]{36}$/.test(new URLSearchParams(location.search).get('room')||'');
let g=freshGame(),net=null,savedText=null,storageOkay=true,lastEvent=0,coinCheck=0;
const settledTickets=new Set();
if(!together)try{savedText=localStorage.getItem(SAVE_KEY);g=restoreGame(JSON.parse(savedText||localStorage.getItem(LEGACY_SAVE_KEY)||'null'));}catch{storageOkay=false;}
let world;try{world=createWorld($('world'));}catch(error){$('loadFailure').hidden=false;$('intro').hidden=true;throw error;}
let active=false,yaw=0,zoom=16,keys={},touch={},heldAttack=false,last=performance.now(),saveClock=0,hudClock=0,toastTimer,trident=0,claiming=false,panelKind='',greeted=null,questReady=false;
const money=n=>'$'+Math.floor(n).toLocaleString('en-US');
const paths={cutlass:'<path d="M26 34Q20 17 42 3Q32 22 32 34Z" fill="#d7e5df"/><path d="M21 35h17M28 35v12M23 46h11" stroke="#caa761" stroke-width="3"/>',slingshot:'<path d="M29 45V25L15 8M29 25L44 8" stroke="#a98253" stroke-width="6" stroke-linecap="round"/><path d="M15 8L29 30L44 8" stroke="#edcf92" stroke-width="2"/><path d="M25 29h8" stroke="#614d37" stroke-width="5"/>',flintlock:'<path d="M9 19H48V26H23L18 43H9L14 26H9Z" fill="#a58154"/><path d="M10 18h40v7H10z" fill="#cbba8a"/><path d="M22 18v-5h6v7" stroke="#e9d4a5" stroke-width="2" fill="none"/>',sniper:'<path d="M5 25h45v5H20l-6 12H5l5-13z" fill="#8e7451"/><path d="M17 23h38v5H17zM23 12h18v7H23z" fill="#b7c4bd"/><path d="M28 18v7m8-7v7" stroke="#e4d39f" stroke-width="3"/>'};
function icon(id){return '<svg viewBox="0 0 60 52" aria-hidden="true">'+(paths[id]||'')+'</svg>';}
function toast(text){$('toast').textContent=text;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,4200);}
function sync(){if(together)return false;try{const value=localStorage.getItem(SAVE_KEY);if(value&&value!==savedText){g=restoreGame(JSON.parse(value));savedText=value;return true;}}catch{}return false;}
function save(){if(together)return false;if(sync()){toast('Your newest saved voyage has been loaded.');return false;}g.revision++;try{const value=JSON.stringify(snapshot(g));localStorage.setItem(SAVE_KEY,value);savedText=value;storageOkay=true;}catch{storageOkay=false;}$('storageWarning').hidden=storageOkay;return storageOkay;}
async function coins(){
 if(claiming||!g.pendingCoins.length||together&&(!net?.running||g.waiting))return;
 claiming=true;
 try{
  for(const ticket of [...g.pendingCoins]){
   if(!settledTickets.has(ticket)){
    const result=await coinRun.unique('quest',ticket);
    if(!result?.ok)continue;
   }
   if(together){settledTickets.add(ticket);net.event('coin',{id:ticket});}
   else{sync();g.pendingCoins=g.pendingCoins.filter(t=>t!==ticket);save();}
  }
 }finally{claiming=false;}
}
function resetInput(){keys={};touch={};heldAttack=false;}
function enter(){sync();world.refreshAvatar();active=true;$('intro').hidden=true;$('hud').hidden=false;resetInput();hud();last=performance.now();coins();$('world').focus();}
function closePanel(){if($('panel').open)$('panel').close();panelKind='';resetInput();last=performance.now();if(active)$('world').focus();}
function panel(label,html,kind){resetInput();panelKind=kind;$('panelLabel').textContent=label;$('panelBody').innerHTML=html;if(!$('panel').open)$('panel').showModal();}
function bind(selector,fn){$('panelBody').querySelectorAll(selector).forEach(b=>b.onclick=()=>fn(b));}
const actions={accept:acceptQuest,claim:claimQuest,stat:spendStat,weapon:buyWeapon,equip:equipWeapon,fruit:buyFruit,eat:eatFruit,travel};
function mutate(action,id){
 if(together){if(!g.waiting)net?.event(action,{id});return false;}
 sync();const result=actions[action](g,id);save();hud();return result;
}
function questPanel(){const q=g.quest,cfg=ISLANDS[q?.island||g.island],here=ISLANDS[g.island],other=q&&q.island!==g.island,ready=q?.count===5&&!other,captain=here.captain;
 const text=other?'Finish your current quest on '+cfg.name+', then return to that captain.':ready?'Fine work, sailor. You took on the '+cfg.plural+' and earned every dollar!':q?'You’re making progress. Defeat five '+cfg.plural+', then return to me. '+cfg.hint:'The '+cfg.plural+' are causing trouble. Defeat five and return to me. '+cfg.hint;
 panel(captain.toUpperCase()+' · LEVEL '+cfg.level+' QUEST','<h2>'+(ready?'A job well done.':q?'Keep your powers ready.':'A challenge awaits.')+'</h2><p class="npcQuote">“'+text+'”</p><div class="rewardRow"><span><b>'+money(cfg.questMoney)+'</b>QUEST MONEY</span><span><b>+1</b>LEVEL</span><span><b>+3</b>STAT POINTS</span></div><p>'+(q?'Progress: <strong>'+q.count+' / 5 '+cfg.plural+'</strong> · '+cfg.name+'.':'Each '+cfg.enemy.toLowerCase()+' also drops '+money(cfg.bounty)+'. Harder islands have stronger enemies and bigger payouts.')+'</p><div class="panelButtons">'+(!q?'<button class="goldButton" id="acceptQuest">Accept quest <span>↗</span></button>':ready?'<button class="goldButton" id="claimQuest">Collect reward <span>✦</span></button>':'')+'<button class="secondaryButton" id="backAdventure">'+(ready?'Later':'Back to the island')+'</button></div>','quest');
 if($('acceptQuest'))$('acceptQuest').onclick=()=>{mutate('accept');closePanel();toast('Defeat 5 '+here.plural+'. Return to '+captain+' for '+money(here.questMoney)+'.');};
 if($('claimQuest'))$('claimQuest').onclick=()=>{if(together){mutate('claim');closePanel();return;}const payout=questReward(g.quest.island).money;if(mutate('claim')){coins();const unlocked=Object.values(ISLANDS).find(i=>i.level===g.level);panel('QUEST COMPLETE','<h2>You’re level '+g.level+'.</h2><p>You earned '+money(payout)+' and three stat points. Spend your points in Stats to grow stronger.'+(unlocked?' <strong>'+unlocked.name+' is now unlocked! Visit a ferry.</strong>':'')+'</p><div class="panelButtons"><button id="nextQuest" class="goldButton">Take another quest <span>↗</span></button><button id="rewardStats" class="secondaryButton">Spend stat points</button><button id="backAdventure" class="secondaryButton">Explore</button></div>','reward');$('nextQuest').onclick=()=>{mutate('accept');closePanel();};$('rewardStats').onclick=statsPanel;$('backAdventure').onclick=closePanel;}};
 $('backAdventure').onclick=closePanel;
}
function statsPanel(){panel('YOUR CHARACTER · LEVEL '+g.level,'<span class="shopBalance">'+g.points+' POINT'+(g.points===1?'':'S')+' AVAILABLE</span><h2>Make your mark.</h2><p>Every completed quest gives you three points. Choose what gets stronger.</p>'+Object.entries(STAT_NAMES).map(([id,name])=>'<div class="statRow"><div><strong>'+name+'</strong><small>'+({strength:'Cutlass damage: '+(18+g.stats.strength*2)+' · +2 per point',defense:'Maximum health: '+maxHP(g)+' · +10 per point',gun:'All gun damage: +'+g.stats.gun*3+' · +3 per point',fruit:'Fruit damage: +'+g.stats.fruit*2+' per hit / tick · +2 per point. Cooldowns: −'+Math.min(50,g.stats.fruit*2)+'%'}[id])+'</small></div><b>'+g.stats[id]+'</b><button data-stat="'+id+'" aria-label="Upgrade '+name+'" '+(g.points?'':'disabled')+'>+</button></div>').join('')+'<div class="panelButtons"><button id="backAdventure" class="secondaryButton">Back to adventure</button></div>','stats');bind('[data-stat]',b=>{mutate('stat',b.dataset.stat);if(!together)statsPanel();});$('backAdventure').onclick=closePanel;}
function weaponsPanel(){panel('PORT MERIDIAN · WEAPON SHOP','<span class="shopBalance">'+money(g.money)+'</span><h2>The Brass Barrel.</h2><p>Handcrafted tools for a bigger adventure. No ammo purchases needed.</p><div class="shopList">'+WEAPONS.filter(w=>w.price).map(w=>{const owned=g.owned.includes(w.id),equipped=g.weapon===w.id;return '<article class="shopItem"><div class="itemIcon">'+icon(w.id)+'</div><div><strong>'+w.name+'</strong><small>'+w.description+'<br>'+w.damage+' BASE DAMAGE · '+w.range+'m RANGE</small></div><button data-weapon="'+w.id+'" '+(equipped||!owned&&g.money<w.price?'disabled':'')+'>'+(owned?equipped?'Equipped':'Equip':money(w.price))+'</button></article>';}).join('')+'</div><p class="chartNote" style="margin-top:16px">Gun power stat points add damage to all three ranged weapons.</p>','weapons');bind('[data-weapon]',b=>{mutate(g.owned.includes(b.dataset.weapon)?'equip':'weapon',b.dataset.weapon);if(!together)weaponsPanel();});}
function fruitCards(shop){return FRUITS.slice().sort((a,b)=>a.level-b.level).filter(f=>shop||g.fruits.includes(f.id)).map(f=>{const owned=g.fruits.includes(f.id),equipped=g.fruit===f.id,locked=g.level<f.level;return '<article class="shopItem fruitItem"><div class="fruitIcon" style="color:'+f.color+'">'+f.icon+'</div><div><strong>'+f.name+'</strong><small>'+f.label+' · LEVEL '+f.level+'<br>'+f.description+'</small></div><div class="moveText" style="grid-column:1/-1">'+f.moves.map((m,i)=>'<div><b>'+m.key+' · '+m.name+'</b> — '+moveDescription(g,f,i)+'</div>').join('')+'</div><div class="fruitActions">'+(shop?'<button data-fruit="'+f.id+'" '+(owned||locked||g.money<f.price?'disabled':'')+'>'+(owned?'Owned':locked?'Level '+f.level+' · '+money(f.price):money(f.price))+'</button>':'')+(owned?'<button data-eat="'+f.id+'" '+(equipped?'disabled':'')+'>'+(equipped?'Power equipped':'Eat fruit')+'</button>':'')+'</div></article>';}).join('');}
function fruitBind(shop){bind('[data-fruit]',b=>{mutate('fruit',b.dataset.fruit);if(!together)fruitsPanel();});bind('[data-eat]',b=>{mutate('eat',b.dataset.eat);if(!together){if(shop)fruitsPanel();else bagPanel();}});}
function fruitsPanel(){panel('PORT MERIDIAN · FRUIT SHOP','<span class="shopBalance">'+money(g.money)+'</span><h2>Find your power.</h2><p>Buy a fruit, then eat it. One fruit power at a time; owned fruits stay in your bag, so you can switch without buying again.</p><div class="shopList">'+fruitCards(true)+'</div><p class="chartNote" style="margin-top:16px">Every Fruit power point adds 2 damage to each hit or damage tick. The numbers above include your stats. Fruit points also lower cooldowns by 2% each, up to 50%.</p>','fruits');fruitBind(true);}
function bagPanel(){panel('YOUR VOYAGE · INVENTORY','<span class="shopBalance">'+money(g.money)+'</span><h2>A sailor’s essentials.</h2><p>Weapons and fruits stay with you. Eating another owned fruit changes your powers.</p><div class="bagHeading">WEAPONS</div><div class="shopList">'+WEAPONS.filter(w=>g.owned.includes(w.id)).map(w=>'<article class="shopItem"><div class="itemIcon">'+icon(w.id)+'</div><div><strong>'+w.name+'</strong><small>'+w.damage+' base damage · '+w.range+'m range</small></div><button data-equip="'+w.id+'" '+(g.weapon===w.id?'disabled':'')+'>'+(g.weapon===w.id?'Equipped':'Equip')+'</button></article>').join('')+'</div><div class="bagHeading">FRUIT POWERS</div><div class="shopList">'+(fruitCards(false)||'<p>No fruit yet. The Fruit Emporium is on Port Meridian, unlocked at level 10.</p>')+'</div>','bag');bind('[data-equip]',b=>{mutate('equip',b.dataset.equip);if(!together)bagPanel();});fruitBind(false);}
function boatPanel(){panel('THE MERIDIAN FERRY · 20 ISLANDS','<h2>Where to next?</h2><p>Travel is free. Stronger islands unlock as you level up. Your gear, money, and current quest travel with you.</p><div class="islandList">'+Object.entries(ISLANDS).sort((a,b)=>a[1].level-b[1].level).filter(([id])=>id!==g.island).map(([id,i])=>'<article class="islandRoute" style="--island:'+i.color+'"><div><span>LEVEL '+i.level+' · '+i.enemy.toUpperCase()+'</span><h3>'+i.name+'</h3><small>'+money(i.questMoney)+' PER QUEST · '+money(i.bounty)+' PER ENEMY</small></div><button class="secondaryButton" data-travel="'+id+'" '+(g.level<i.level?'disabled':'')+'>'+(g.level<i.level?'Needs level '+i.level:'Sail ↗')+'</button></article>').join('')+'</div><div class="panelButtons"><button class="secondaryButton" id="backAdventure">Stay on this island</button></div>','boat');bind('[data-travel]',b=>{if(mutate('travel',b.dataset.travel)){yaw=0;greeted=null;closePanel();}});$('backAdventure').onclick=closePanel;}
function mapPanel(){panel('THE MERIDIAN SEA · WORLD MAP','<h2>20 islands. One voyage.</h2><canvas id="chart" class="chart" width="660" height="490" aria-label="Map of all 20 islands with your location"></canvas><p class="chartNote"><strong>Gold dots:</strong> quest captains · <strong>White:</strong> ferries · <strong>Orange:</strong> weapons · <strong>Purple:</strong> fruit shop.</p><div class="islandList">'+Object.values(ISLANDS).sort((a,b)=>a.level-b.level).map(i=>'<div class="islandRoute" style="--island:'+i.color+'"><div><span>LEVEL '+i.level+' · '+(g.level<i.level?'LOCKED':'UNLOCKED')+'</span><h3>'+i.name+'</h3><small>5 '+i.plural+' → '+money(i.questMoney)+' + 1 LEVEL + 3 STATS</small></div></div>').join('')+'</div><p>Visit any dock to sail to an unlocked island. Port Meridian has the weapon and fruit shops.</p>','map');world.mini($('chart'),g);}
function helpPanel(){panel('FIELD GUIDE · HOW TO PLAY','<h2>A little courage goes far.</h2><p>Walk up to a captain and accept a quest. Defeat five of that island’s enemies, then return to collect money, one level, and three stat points. Quests pay $300 on Starter Island, $700 in Port Meridian, $1,400 at Marine Fort, $2,600 on Ember Cay, $4,500 at Storm Citadel, and up to $17,000 at Abyss Crown. Enemies respawn after nine active seconds. Fruit power points add 2 damage per hit or tick. Marines shoot flintlocks; fruit fighters use fire or lightning. Leave their colored warning circles.</p><dl class="helpGrid"><dt>W A S D / arrows</dt><dd>Move. Your movement follows your camera.</dd><dt>Drag the world</dt><dd>Turn the camera. Scroll to zoom.</dd><dt>J / click / Attack</dt><dd>Attack the nearest enemy in your weapon’s range.</dd><dt>E / Talk button</dt><dd>Talk to a captain, shop, or use a ferry.</dd><dt>1 / 2 / 3 / 4</dt><dd>Equip cutlass, slingshot, flintlock, or sniper.</dd><dt>Z / X</dt><dd>Use the two moves from your eaten fruit.</dd><dt>T / B / M</dt><dd>Open Stats, Bag, or Map.</dd><dt>Shift / Space</dt><dd>Run / jump. Watch orange enemy attack rings and dodge away.</dd><dt>Escape</dt><dd>Pause or close a menu.</dd></dl><p>Captains, shops, and docks are safe zones. Rest there to heal. If defeated, you return to the dock with all your progress. Every 24 completed quests also earns 1 Archcoin.</p>','help');}
function pausePanel(){
 if(together){
  panel('CREW VOYAGE','<h2>Take a break.</h2><p>Your crew voyage saves separately from solo play. You can return from Friends. The voyage pauses when a player leaves.</p><div class="panelButtons"><button class="goldButton" id="resumeButton">Keep adventuring ↗</button><button class="secondaryButton" id="leaveVoyage">Save and return to Archerbox</button></div>','pause');
  $('resumeButton').onclick=closePanel;$('leaveVoyage').onclick=()=>net?.leave();return;
 }
 save();panel('TAKE A BREATHER','<h2>The sea can wait.</h2><p>Your voyage is saved. Menus and background tabs pause fights, fruit powers, cooldowns, and the world.</p><div class="panelButtons"><button class="goldButton" id="resumeButton">Keep adventuring <span>↗</span></button><button class="secondaryButton" id="pauseHelp">Controls & help</button></div>','pause');$('resumeButton').onclick=closePanel;$('pauseHelp').onclick=helpPanel;}
function interact(){if(!active||$('panel').open)return;sync();const p=nearestPlace(g);if(!p){toast('Walk closer to a captain, shop, or dock.');return;}greeted=p.id;if(p.kind==='quest')questPanel();else if(p.kind==='weapons')weaponsPanel();else if(p.kind==='fruits')fruitsPanel();else boatPanel();}
function power(i){if(!active||$('panel').open)return;sync();if(!g.fruit){toast('Visit the Fruit Emporium at level 10 to find your power.');return;}if(together){if(!g.waiting&&g.cooldowns[i]<=0)net?.event('power',{index:i});return;}if(usePower(g,i)){if(g.fruit==='glacier'&&i===1)trident=1.4;save();hud();}else if(g.cooldowns[i]>0)toast('That power is ready in '+Math.ceil(g.cooldowns[i])+' seconds.');}
function equip(id){mutate('equip',id);}
function initSlots(){$('weaponSlots').innerHTML=WEAPONS.map((w,i)=>'<button class="slot" id="slot-'+w.id+'" aria-label="Equip '+w.name+'"><kbd>'+(i+1)+'</kbd><span class="icon">'+icon(w.id)+'</span><small>'+w.name.replace('Sailor’s ','')+'</small></button>').join('');WEAPONS.forEach(w=>$('slot-'+w.id).onclick=()=>equip(w.id));$('powerSlots').innerHTML=[0,1].map(i=>'<button class="slot powerSlot" id="power-'+i+'"><kbd>'+['Z','X'][i]+'</kbd><span class="icon">'+['◴','✧'][i]+'</span><small id="power-name-'+i+'"></small><span class="cooldown" id="cooldown-'+i+'" hidden></span></button>').join('');[0,1].forEach(i=>$('power-'+i).onclick=()=>power(i));}
function hud(){
 $('level').textContent=g.level;$('islandName').textContent=ISLANDS[g.island].name;$('cash').textContent=money(g.money);$('health').textContent=Math.ceil(g.hp)+' / '+maxHP(g)+' HP';$('hpFill').style.width=g.hp/maxHP(g)*100+'%';$('hpFill').style.background=g.hp<maxHP(g)*.3?'#da987a':'#91c3a1';$('statBadge').hidden=!g.points;$('statBadge').textContent=g.points;
 const q=g.quest,cfg=ISLANDS[q?.island||g.island];$('questTitle').textContent=q?(q.count>=5?'Return to the captain.':'Defeat 5 '+cfg.plural+'.'):g.completed?'Ready for another quest?':'A pirate has a quest.';$('questText').textContent=q?(q.count>=5?'Your '+money(cfg.questMoney)+' reward is waiting on '+cfg.name+'.':cfg.hint):'Walk up to '+ISLANDS[g.island].captain+' near the harbor.';$('questFill').style.width=(q?.count||0)/5*100+'%';$('questProgress').textContent=(q?.count||0)+' / 5 '+cfg.plural.toUpperCase();$('questReward').textContent='+'+money(cfg.questMoney)+' · +1 LEVEL · +3 STATS';

 const e=target(g,26),w=WEAPONS.find(w=>w.id===g.weapon);$('targetCard').hidden=!e;if(e){const d=Math.hypot(g.x-e.x,g.z-e.z);$('targetName').textContent=e.name.toUpperCase();$('targetHP').textContent=Math.ceil(e.hp)+' HP';$('targetFill').style.width=e.hp/e.maxHp*100+'%';$('targetStatus').textContent=g.freeze>0?'TIME FROZEN':e.frost>0?'FROSTBITE · '+Math.ceil(e.frost)+'s':e.slow>0?'SLOWED · '+Math.ceil(e.slow)+'s':e.state==='windup'?'DODGE! ATTACK INCOMING':d>w.range?'MOVE CLOSER · '+Math.ceil(d)+'m':'IN RANGE · '+Math.ceil(d)+'m';}
 const p=nearestPlace(g);$('interactButton').disabled=!p;$('interactText').textContent=p?p.kind==='quest'?'Talk to '+p.name:p.kind==='boat'?'Board ferry'+(g.island==='starter'&&g.level<10?' · Lv. 10 required':''):p.kind==='weapons'?'Open weapon shop':'Open fruit shop':'Find a captain, shop, or dock';$('timeStop').hidden=g.freeze<=0;$('freezeClock').textContent=g.freeze.toFixed(1);
 for(const w of WEAPONS){const b=$('slot-'+w.id);b.disabled=!g.owned.includes(w.id);b.classList.toggle('active',g.weapon===w.id);b.title=g.owned.includes(w.id)?w.name:w.name+' · '+money(w.price)+' · town shop';}
 const f=FRUITS.find(f=>f.id===g.fruit);$('powerSlots').hidden=!f;$('noFruit').hidden=!!f;if(f)for(let i=0;i<2;i++){$('power-name-'+i).textContent=f.moves[i].name;$('power-'+i).querySelector('.icon').textContent=f.id==='glacier'?['❄','♆'][i]:f.id==='slow'?['◴','◷'][i]:[f.icon,f.icon][i];$('power-'+i).querySelector('.icon').style.color=f.color;$('power-'+i).setAttribute('aria-label',f.moves[i].name);$('power-'+i).disabled=g.cooldowns[i]>0;$('cooldown-'+i).hidden=g.cooldowns[i]<=0;$('cooldown-'+i).textContent=Math.ceil(g.cooldowns[i]);$('power-'+i).title=moveDescription(g,f,i);}
 world.mini($('minimap'),g);if(together)crewHud();if(q?.count===5&&!questReady){toast('5 / 5 '+cfg.plural+'! Return to the captain for '+money(cfg.questMoney)+'.');questReady=true;}if(!q||q.count<5)questReady=false;
}
initSlots();$('destination').textContent=ISLANDS[g.island].name;$('destinationMeta').textContent='LEVEL '+g.level+' · '+(g.island==='town'?'SHOPS · FRUIT POWERS':'QUESTS · '+ISLANDS[g.island].plural.toUpperCase());$('startButton').textContent=g.completed||g.quest||g.kills?'Continue voyage ↗':'Set sail ↗';$('saveNote').textContent=g.completed||g.quest||g.kills?'SAVED VOYAGE · LEVEL '+g.level+' · '+money(g.money):'Your adventure saves in this browser.';
$('playWithFriend').hidden=together;
$('playWithFriend').onclick=()=>{
 if(window.parent===window)location.assign('../../#friends/fruit-seas');
 else window.parent.postMessage({type:'archerbox:fruit-friends'},location.origin);
};
$('startButton').onclick=enter;$('closePanel').onclick=closePanel;$('statsButton').onclick=statsPanel;$('bagButton').onclick=bagPanel;$('mapButton').onclick=mapPanel;$('helpButton').onclick=helpPanel;$('pauseButton').onclick=pausePanel;$('interactButton').onclick=interact;
$('panel').addEventListener('cancel',e=>{e.preventDefault();closePanel();});
function holdButton(el,down,up){el.addEventListener('pointerdown',e=>{e.preventDefault();el.setPointerCapture(e.pointerId);down();});for(const ev of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(ev,()=>up());}
holdButton($('attackButton'),()=>heldAttack=true,()=>heldAttack=false);holdButton($('jumpButton'),()=>touch.jump=true,()=>touch.jump=false);
for(const b of document.querySelectorAll('[data-move]'))holdButton(b,()=>touch[b.dataset.move]=true,()=>touch[b.dataset.move]=false);
addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();if(e.repeat)return;if($('panel').open){if(e.key==='Escape'){e.preventDefault();closePanel();}return;}if(!active){if(e.key==='Enter'&&!together)enter();return;}keys[e.code]=true;if(e.code==='KeyE')interact();if(e.code==='KeyT')statsPanel();if(e.code==='KeyB')bagPanel();if(e.code==='KeyM')mapPanel();if(e.code==='KeyZ')power(0);if(e.code==='KeyX')power(1);if(e.code==='Escape')pausePanel();if(/^Digit[1-4]$/.test(e.code))equip(WEAPONS[+e.code.slice(5)-1].id);});
addEventListener('keyup',e=>keys[e.code]=false);addEventListener('blur',()=>{resetInput();if(active)save();});document.addEventListener('visibilitychange',()=>{resetInput();if(document.hidden)save();last=performance.now();});addEventListener('pagehide',save);
addEventListener('storage',e=>{if(e.key===SAVE_KEY&&sync()){resetInput();if(active){if($('panel').open)closePanel();hud();toast('Loaded the newest voyage saved in your other tab.');}}});
let drag=null;$('world').addEventListener('contextmenu',e=>e.preventDefault());$('world').addEventListener('pointerdown',e=>{if(!active||$('panel').open)return;drag={x:e.clientX,y:e.clientY,moved:0,button:e.button};$('world').setPointerCapture(e.pointerId);});$('world').addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x;drag.moved+=Math.abs(dx)+Math.abs(e.clientY-drag.y);yaw-=dx*.007;drag.x=e.clientX;drag.y=e.clientY;});$('world').addEventListener('pointerup',()=>{if(drag&&drag.moved<7&&drag.button===0&&active&&!$('panel').open){if(together){if(!g.waiting)net?.event('attack');}else attack(g);}drag=null;});$('world').addEventListener('pointercancel',()=>drag=null);$('world').addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(7,Math.min(25,zoom+e.deltaY*.015));},{passive:false});
function movement(){
 if(!active||g.waiting||$('panel').open||document.hidden)return {};
 const x=(keys.KeyD||keys.ArrowRight||touch.right?1:0)-(keys.KeyA||keys.ArrowLeft||touch.left?1:0);
 const z=(keys.KeyS||keys.ArrowDown||touch.down?1:0)-(keys.KeyW||keys.ArrowUp||touch.up?1:0);
 return {x:x*Math.cos(yaw)+z*Math.sin(yaw),z:-x*Math.sin(yaw)+z*Math.cos(yaw),
  fire:!!(heldAttack||keys.KeyJ),sprint:!!(keys.ShiftLeft||keys.ShiftRight),jump:!!(keys.Space||touch.jump)};
}
function crewHud(){
 const friend=g.actors?.find(a=>a.id!==g.seat);
 $('crewHud').hidden=!friend;
 if(!friend)return;
 $('crewName').textContent=g.friendName;
 $('crewLocation').textContent=g.waiting?'VOYAGE PAUSED · WAITING FOR YOUR FRIEND':friend.island===g.island
  ?'LEVEL '+friend.level+' · '+Math.ceil(friend.hp)+' HP':'AT '+ISLANDS[friend.island].name.toUpperCase();
}
function maybeGreet(){
 const p=nearestPlace(g);
 if(p?.kind==='quest'&&p.distance<2.5&&greeted!==p.id){greeted=p.id;questPanel();}
 else if(!p)greeted=null;
}
function showEvents(events){
 for(const ev of events){
  world.burst(ev);
  if(['level','rescue','power'].includes(ev.kind)||(together&&['info','kill'].includes(ev.kind)))toast(ev.text);
 }
}
function renderCrew(data){
 if(data.status==='countdown'){$('saveNote').textContent='Both ready. Your crew is setting sail.';return;}
 if(data.status!=='playing'||!data.match)return;
 const previous=g,me=data.players.find(p=>p.you),friend=data.players.find(p=>!p.you);
 g=data.match;
 g.friendName=friend?.name||'Crewmate';
 g.friendLook=friend?.config?.look||null;
 if(!active)enter();
 $('crewStatusMount').hidden=false;
 if(previous.island!==g.island){yaw=0;greeted=null;closePanel();}
 if(g.waiting&&!previous.waiting)resetInput();
 if(g.cooldowns[1]>previous.cooldowns[1]&&g.fruit==='glacier')trident=1.4;
 const events=g.events.filter(ev=>ev.id>lastEvent);
 if(events.length){lastEvent=events.at(-1).id;showEvents(events);}
 if($('panel').open){
  if(panelKind==='stats'&&g.points!==previous.points)statsPanel();
  if(panelKind==='weapons'&&(g.money!==previous.money||g.weapon!==previous.weapon))weaponsPanel();
  if(panelKind==='fruits'&&(g.money!==previous.money||g.fruit!==previous.fruit))fruitsPanel();
  if(panelKind==='bag'&&(g.weapon!==previous.weapon||g.fruit!==previous.fruit))bagPanel();
  if(panelKind==='quest'&&g.quest?.count!==previous.quest?.count)questPanel();
 }
 for(const id of settledTickets)if(!g.pendingCoins.includes(id))settledTickets.delete(id);
 if(me?.ready&&g.pendingCoins.length&&performance.now()-coinCheck>2000){coinCheck=performance.now();void coins();}
 hud();
}
function frame(now){
 const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;
 if(!document.hidden){
  net?.frame(now);
  if(together&&g.actors){
   const pose=g.actors[g.seat];
   for(const key of ['x','y','z','yaw'])g[key]=pose[key];
  }
  if(active&&!$('panel').open){
   if(!together){
    const input=movement();
    step(g,{...input,attack:input.fire},dt);
    saveClock+=dt;hudClock+=dt;
    if(saveClock>2){saveClock=0;save();}
    if(hudClock>.1){hudClock=0;hud();}
   }
   if(!g.waiting)maybeGreet();
  }
  trident=Math.max(0,trident-dt);
  if(!together){showEvents(g.events);g.events=[];}
  world.render(g,{yaw,zoom,intro:!active,dt,powerTrident:trident>0});
 }
 requestAnimationFrame(frame);
}
if(together){
 $('saveNote').textContent='Start a new adventure with your friend. Crew progress saves separately.';
 $('introMode').textContent='TWO PLAYERS · SHARED VOYAGE';
 $('crewStatusMount').hidden=false;
 net=connectMatch({
  game:'fruit-seas',input:movement,ready:()=>({look:readSavedLook()}),startButton:'startButton',
  mount:$('crewStatusMount'),onRoom:renderCrew,onClosed:data=>{
   active=false;resetInput();closePanel();$('hud').hidden=$('intro').hidden=true;
   $('crewStatusMount').hidden=false;
   $('crewStatusMount').querySelector('[role=status]').textContent=data.message||'This voyage is closed.';
  }
 });
}
requestAnimationFrame(frame);

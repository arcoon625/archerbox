import {EMOTES} from '../avatar/emote-list.js?v=gameemotes1';
import {usernameChoice} from '../onboarding/rules.js';
import {prefs,defaults,read,storeKey,colorOptions,duration,createClock,bindings,keyLabel,assignKey} from './preferences.js';
import {exportPlayer,cancelTransfer} from './transfer.js';
const $=id=>document.getElementById(id);
const labels=['Gameplay','Sound','Appearance','Account','Privacy','Notifications','Play history','Report a bug'];
const paths=[
 'M8 6h8q4 0 5 7l1 5q-1 4-5 0l-2-2H9l-2 2q-4 4-5 0l1-5q1-7 5-7z M6 11h4m-2-2v4m7-1h.2m2-2h.2',
 'M3 9h4l5-4v14l-5-4H3z M16 9q3 3 0 6m3-9q6 6 0 12',
 'M12 3a9 9 0 1 0 0 18q3 0 2-3t3-3q5 0 4-5a9 9 0 0 0-9-7z M7 11h.4m2-4h.4m4 0h.4m3 4h.4',
 'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM4 21q0-6 8-6t8 6',
 'M12 2 4 5v6q0 7 8 11 8-4 8-11V5z M9 12l2 2 4-5',
 'M4 17h16l-2-4V9a6 6 0 1 0-12 0v4z M10 20q2 3 4 0',
 'M3 5v5h5 M3 10a9 9 0 1 1 1 7 M12 7v6l4 2',
 'M8 7Q2 15 9 20q3 2 6 0 7-5 1-13z M9 7V5q3-5 6 0v2 M3 8l3 3m-4 3h4m-3 6 4-3M21 8l-3 3m4 3h-4m3 6-4-3M12 12v8'
];
const icon=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';
const gear=icon('M10 2h4l.8 2.8 2 .9 2.6-1.1 2 3.5-2.1 2v3.8l2.1 2-2 3.5-2.6-1.1-2 .9L14 22h-4l-.8-2.8-2-.9-2.6 1.1-2-3.5 2.1-2v-3.8l-2.1-2 2-3.5 2.6 1.1 2-.9z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0');
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const group=t=>'<h3>'+t+'</h3>';
const row=(name,desc,control)=>'<div class="opt"><div><strong>'+name+'</strong>'+(desc?'<p>'+desc+'</p>':'')+'</div>'+control+'</div>';
const toggle=(key,name,desc='',o=prefs)=>row(name,desc,'<input type="checkbox" role="switch" aria-label="'+name+'" data-setting="'+key+'" '+(o[key]?'checked':'')+'>');
const range=(key,name,min=0,max=100,desc='')=>row(name,desc,'<div class="range"><input type="range" min="'+min+'" max="'+max+'" step="5" aria-label="'+name+'" data-setting="'+key+'" value="'+prefs[key]+'"><output>'+prefs[key]+'%</output></div>');
const segments=(key,name,values)=>row(name,'','<div class="segments">'+values.map(([value,title])=>'<button data-key="'+key+'" data-value="'+value+'" aria-pressed="'+(prefs[key]===value)+'">'+title+'</button>').join('')+'</div>');
const swatches=(key,colors,value)=>'<div class="swatches">'+colors.map((c,i)=>'<button style="--swatch:'+c+'" aria-label="'+(key==='profile'?['Lime','Violet','Aqua','Peach']:['Lime','Aqua','Violet','Peach','Pink'])[i]+'" aria-pressed="'+(value===c)+'" data-key="'+key+'" data-value="'+c+'"></button>').join('')+'</div>';
const heading=(i,text)=>'<h2>'+labels[i]+'</h2><p class="lead">'+text+'</p>';
export function initSettings({games,getProfile,colors,setProfile,api,restart,frame}){
 const clock=createClock(),root=document.documentElement;
 const music=new Audio();music.loop=true;music.preload='none';
 let running=null,tab=0,account=null,listen=null,edit=0;
 const dialog=$('settingsDialog');
 $('settingsNav').innerHTML=gear+'Settings';$('playSettings').innerHTML=gear;
 dialog.innerHTML='<header>'+gear+'<b id="settingsTitle">Settings</b><small role="status" id="saveStatus">✓ Auto-save on</small><button aria-label="Close settings" id="settingsClose">×</button></header><div class="settingLayout"><nav aria-label="Settings categories">'+labels.map((l,i)=>'<button data-page="'+i+'">'+icon(paths[i])+l+'</button>').join('')+'</nav><section id="settingPane"></section></div>';
 const pane=$('settingPane'),status=$('saveStatus');
 const note=(text,problem=false)=>{status.textContent=text;status.classList.toggle('problem',problem)};
 function sound(){
  const volume=prefs.mute?0:prefs.music*prefs.master/10000*.68;
  music.muted=!volume;music.volume=volume;
  if(!volume||running||document.hidden){music.pause();return}
  if(!music.src)music.src='/settings/lobby.mp3';
  if(music.paused)music.play().catch(()=>{});
 }
 function apply(){
  root.dataset.mode=prefs.mode;root.dataset.background=prefs.background;root.dataset.shape=prefs.buttons;
  root.dataset.favoriteEmote=prefs.emote;
  if(colorOptions.includes(prefs.accent))root.style.setProperty('--lime',prefs.accent);
  window.archerPreferences=prefs;sound();
 }
 function save(){
  try{localStorage.setItem(storeKey,JSON.stringify(prefs));note('✓ Saved')}
  catch{note('Storage full',true)}
  apply();
 }
 const actions={
  close:()=>dialog.close(),
  keys:()=>{prefs.keys={};save();paint()},
  reset:()=>{dialog.close();restart.open()},
  cancelMove:async()=>{await cancelTransfer();paint();note('Transfer canceled')},
  move:async()=>{
   if(!confirm('Move this player to your other device? Anyone with the file can take your account. Only save it on a device you trust.'))return;
   const expires=await exportPlayer();paint();
   $('moveNote').textContent='File ready. Open it on your other device by '+new Date(expires).toLocaleTimeString()+'.';
  },
  block:async()=>{
   const player=$('blockCode').value.trim()||$('blockSelect').value;
   if(!player)throw Error('Pick a player or enter a code.');
   if(!confirm('Block this player? They will be removed from Friends and their requests and invites canceled. Unblocking does not add them back.'))return;
   await api('settings',{action:'block',player});await loadAccount();refreshFriends();note('Blocked')
  },
  report:async()=>{
   const result=await api('settings',{action:'report',message:$('bugText').value,game:$('bugGame').value});
   $('bugText').value='';$('bugResult').textContent='Thanks! Report '+result.ticket+' was saved for the Archerbox owner.';note('✓ Report sent')
  }
 };
 function refreshFriends(){document.dispatchEvent(new Event('archerbox:profile-open'))}
 function bindingRows(){
  return Object.entries(bindings).map(([key,name])=>'<button data-bind="'+key+'">'+name+' <kbd>'+escape(keyLabel(prefs.keys[key]||key))+'</kbd></button>').join('');
 }
 function paint(){
  listen=null;
  dialog.querySelectorAll('[data-page]').forEach(b=>b.setAttribute('aria-current',String(+b.dataset.page===tab)));
  const html=[
   ()=>heading(0,'Adjust how your games look and feel.')+group('Display')+
   segments('graphics','Graphics quality',[['low','Low'],['medium','Medium'],['high','High'],['ultra','Ultra']])+
   toggle('performance','Performance mode','Use lower resolution to help games run smoothly.')+
   toggle('fps','Show FPS','Display frames per second while you play.')+
   toggle('shake','Camera shake','Allow camera movement during effects.')+group('Controls')+
   range('sensitivity','Mouse sensitivity',25,200,'For games with mouse look.')+range('stick','Joystick size',70,145,'For touch controls.')+
   '<details id="keyPanel"><summary>Customize keyboard controls</summary><p>Choose an action, then press a new key. Escape cancels. Actions use each game’s original keys.</p><div class="bindings">'+bindingRows()+'</div><button data-action="keys">Reset keys</button></details>'+
   row('Favorite emote','First in your in-game emote menu.','<select aria-label="Favorite emote" data-setting="emote">'+EMOTES.map(e=>'<option value="'+e.id+'" '+(prefs.emote===e.id?'selected':'')+'>'+e.name+'</option>').join('')+'</select>')+
   '<p>Graphics changes take full effect the next time you open a game. Individual games may limit resolution.</p>',
   ()=>heading(1,'Choose what you hear in the lobby and in games.')+
   toggle('mute','Mute all','Keep your volume choices while muted.')+group('Volume')+
   range('master','Master volume')+range('music','Lobby music',0,100,'Pauses when a game starts.')+range('effects','Sound effects',0,100,'Includes the football announcer.'),
   ()=>heading(2,'Make the lobby your own.')+group('Theme')+segments('mode','Mode',[['dark','Dark'],['light','Light']])+
   row('Accent color','',swatches('accent',colorOptions,prefs.accent))+segments('buttons','Button style',[['rounded','Rounded'],['pill','Pill'],['square','Square']])+
   group('Lobby background')+'<div class="backdrops">'+['plain','grid','aurora','sunset'].map((item,i)=>'<button data-key="background" data-value="'+item+'" aria-pressed="'+(prefs.background===item)+'"><i data-bg="'+item+'"></i>'+['Classic','Grid','Aurora','Sunset'][i]+'</button>').join('')+'</div>',
   ()=>heading(3,'Your Archerbox player and saved progress.')+
   row('Username','3–16 letters, numbers or underscores.','<input id="settingName" required pattern="[a-zA-Z0-9_]{3,16}" aria-label="Username" maxlength="16" value="'+escape(getProfile().name)+'">')+
   row('Profile color','',swatches('profile',colors,getProfile().color))+
   row('Joined','','<span id="joinedDate">'+(account?new Date(account.created).toLocaleDateString(undefined,{dateStyle:'medium'}):'Connecting…')+'</span>')+
   group('Move to another device')+'<p>Save a private file, then choose “Transfer your account” on the new browser’s username screen. Use it once within 10 minutes. Your friends, avatar, Archcoins and browser saves move with you. Finish playing before moving. The old device signs out.</p><p><b>Keep the file secret.</b> Anyone with it can take your account. Delete it after use.</p><div class="setActions"><button class="accent" data-action="move">Move player ↗</button>'+(Number(localStorage.getItem('archerbox-outgoing-move'))>Date.now()?'<button data-action="cancelMove">Cancel transfer</button>':'')+'</div><p role="status" id="moveNote"></p>'+
   group('Start over')+row('Restart all progress','Erases your username, friends and saves.','<button class="danger" data-action="reset">Restart…</button>'),
   ()=>heading(4,'Choose how other players can reach you.')+(!account?'<p>Connecting to your player…</p>':
    toggle('offline','Appear offline','Hide your online status from friends.',account.privacy)+
    toggle('requests','Allow friend requests','Includes adding you by code. Turning off cancels pending requests.',account.privacy)+
    toggle('invites','Allow game invitations','Turning off cancels pending invitations.',account.privacy)+
    toggle('chat','Friend chat','Only friends can chat. Turning off pauses sending and reading.',account.privacy)+
    group('Blocked players')+'<p>Choose a friend or a pending request, or enter a player’s friend code.</p><div class="setActions"><select aria-label="Choose player to block" id="blockSelect"><option value="">Choose player</option>'+account.players.filter(p=>!p.blocked).map(p=>'<option value="'+p.player+'">'+escape(p.name)+'</option>').join('')+'</select><input aria-label="Friend code to block" id="blockCode" placeholder="Friend code" maxlength="10"><button data-action="block" class="danger">Block</button></div>'+
    (account.players.filter(p=>p.blocked).map(p=>row(escape(p.name),'','<button data-unblock="'+p.player+'">Unblock</button>')).join('')||'<p>No players blocked.</p>')),
   ()=>heading(5,'Control alerts inside Archerbox. You can still check Friends and Events anytime.')+
    group('Friends')+toggle('friendAlerts','Friend request pop-ups')+toggle('inviteAlerts','Game invitation pop-ups')+toggle('messages','Unread message badges')+
    group('Discover')+toggle('eventAlerts','Upcoming events','Show a badge on Events within seven days.')+toggle('releases','New game announcements','Show newly added games in the lobby.'),
   ()=>{
    const history=clock.read(),played=games.filter(g=>history[g.id]?.time).sort((a,b)=>history[b.id].last-history[a.id].last);
    const total=played.reduce((n,g)=>n+history[g.id].time,0);
    return heading(6,'Time with a game open and visible, starting with this update.')+
     '<div class="setTotals"><b>'+duration(total)+'</b> total · '+played.length+(played.length===1?' game':' games')+'</div>'+
     (played.map(g=>'<div class="opt history"><img src="'+g.image+'" alt=""><div><strong>'+escape(g.name)+'</strong><p>'+new Date(history[g.id].last).toLocaleDateString()+'</p></div><b>'+duration(history[g.id].time)+'</b></div>').join('')||'<p>Open a game to start tracking playtime.</p>');
   },
   ()=>heading(7,'Tell the Archerbox owner what went wrong.')+
    '<label>Where did it happen?<select id="bugGame"><option value="lobby">Archerbox lobby</option>'+games.map(g=>'<option value="'+g.id+'" '+(running===g.id?'selected':'')+'>'+escape(g.name)+'</option>').join('')+'</select></label>'+
    '<label>What happened?<textarea id="bugText" maxlength="500" rows="6" placeholder="I pressed Play, then…"></textarea></label><p>Keep your real name, contact information and codes private. Reports are linked to your player.</p><button data-action="report" class="accent">Send report ↗</button><p id="bugResult" role="status"></p>'
  ];
  pane.innerHTML=html[tab]()+'<p hidden class="problem" role="alert" id="settingError"></p>';
 }
 async function loadAccount(){
  try{
   account=await api('settings');
   if(tab===4)paint();
   if(tab===3&&$('joinedDate'))$('joinedDate').textContent=new Date(account.created).toLocaleDateString(undefined,{dateStyle:'medium'});
  }catch{note('Could not connect',true)}
 }
 async function changeProfile(name,color){
  const choice=usernameChoice(name);
  if(choice.error){note('Check username',true);$('settingName')?.reportValidity();return}
  const rev=++edit;
  note('Saving…');
  try{
   const {profile}=await api('profile',{name:choice.name,color,update:true});
   if(rev===edit){setProfile(profile);note('✓ Saved');refreshFriends()}
  }catch(e){note('Save failed',true)}
 }
 function open(next=0){
  tab=next;paint();pane.scrollTop=0;
  if(!dialog.open){document.exitPointerLock?.();dialog.showModal();clock.set(null)}
  if([3,4].includes(tab))void loadAccount();
 }
 $('settingsNav').onclick=$('playSettings').onclick=()=>open();
 $('settingsClose').onclick=()=>dialog.close();
 dialog.onclose=()=>{if(location.hash==='#settings')history.replaceState(null,'',location.pathname+location.search);listen=null;clock.set(running);frame()?.focus()};
 dialog.onclick=async e=>{
  if(e.target===dialog){
   const r=dialog.getBoundingClientRect();
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
   return;
  }
  const b=e.target.closest('button');if(!b)return;
  const {page,action,key,value,bind,unblock}=b.dataset;
  if(page!==undefined){open(+page);return}
  if(bind){
   if(listen)pane.querySelector('.bindings').innerHTML=bindingRows();
   listen=bind;pane.querySelector('[data-bind="'+bind+'"] kbd').textContent='Press key…';return;
  }
  if(key){
   if(key==='profile'){
    for(const option of pane.querySelectorAll('[data-key="profile"]'))option.setAttribute('aria-pressed',String(option===b));
    await changeProfile($('settingName').value,value);
   }else{
    prefs[key]=value;save();
    for(const option of pane.querySelectorAll('[data-key="'+key+'"]'))option.setAttribute('aria-pressed',String(option===b));
   }
   return;
  }
  if(!action&&!unblock)return;
  b.disabled=true;
  try{
   if(unblock){await api('settings',{action:'unblock',player:unblock});await loadAccount();note('Unblocked')}
   else await actions[action]();
  }catch(e){note('Check details',true);const text=$('bugResult')||$('moveNote')||$('settingError');text.textContent=e.message;text.hidden=false}
  finally{b.disabled=false}
 };
 dialog.addEventListener('keydown',e=>{
  if(!listen||e.altKey||e.metaKey||e.ctrlKey)return;
  e.preventDefault();e.stopPropagation();
  if(e.code!=='Escape'){
   if(!/^(Key[A-Z]|Digit[0-9]|Space|ShiftLeft|Arrow(Up|Down|Left|Right))$/.test(e.code)){note('Pick a letter or number',true);return}
   prefs.keys=assignKey(prefs.keys,listen,e.code);save();
  }
  listen=null;pane.querySelector('.bindings').innerHTML=bindingRows();
 });
 dialog.oninput=async e=>{
  const el=e.target,k=el.dataset.setting;
  if(!k)return;
  const v=el.type==='checkbox'?el.checked:el.type==='range'?+el.value:el.value;
  if(k in defaults){
   prefs[k]=v;
   if(el.type==='range')el.nextElementSibling.textContent=v+'%';
   save();
   if(['friendAlerts','inviteAlerts','messages'].includes(k))document.dispatchEvent(new Event('archerbox:preferences'));
   if(k==='eventAlerts'||k==='releases')notices();
   return;
  }
  el.disabled=true;
  try{
   await api('settings',{action:'privacy',key:k,value:v});
   account.privacy[k]=v;note('✓ Saved');refreshFriends();
   if(k==='chat'&&!v)$('friendChatDialog').close();
  }catch{el.checked=!v;note('Couldn’t save',true)}
  finally{el.disabled=false}
 };
 dialog.onchange=e=>{
  if(e.target.id==='settingName')void changeProfile(e.target.value,pane.querySelector('[data-key="profile"][aria-pressed="true"]').dataset.value);
 };
 const news=$('lobbyNews');
 let events=read('archerbox-event-list',{}),seen=read('archerbox-known-games',null);
 const announced=read('archerbox-announcements',[]);
 const latest=games.filter(g=>seen?!seen.includes(g.id):g.id===games[0].id);
 function notices(){
  news.replaceChildren();
  const items=[];
  if(prefs.releases)for(const g of latest)items.push([g.id,'New game · '+g.name,'#play/'+g.id]);
  const eventNames=[];
  if(prefs.eventAlerts)for(const event of events.list||[]){
   const days=(Date.UTC(event.year,event.month-1,event.day)-Date.now())/86400000;
   if(event.active||days>=-1&&days<=7)eventNames.push((event.active?'Live now':'Coming soon')+' · '+event.name);
  }
  const nav=document.querySelector('.sidebar [data-view="events"]');
  if(nav){
   nav.querySelector('.eventCount')?.remove();
   nav.title=eventNames.join(' • ');
   if(eventNames.length){
    const badge=document.createElement('b');
    badge.className='eventCount';badge.textContent=eventNames.length;
    badge.setAttribute('aria-label',nav.title);nav.append(badge);
   }
  }
  const item=items.find(([id])=>!announced.includes(id));
  news.hidden=!item;if(!item)return;
  const link=document.createElement('a'),dismiss=document.createElement('button');
  link.textContent='✦  '+item[1]+'  ↗';link.href=item[2];
  dismiss.textContent='×';dismiss.setAttribute('aria-label','Dismiss announcement');
  const remove=()=>{announced.push(item[0]);try{localStorage.setItem('archerbox-announcements',JSON.stringify(announced.slice(-100)))}catch{}notices()};
  link.onclick=e=>{e.preventDefault();location.hash=item[2];remove()};dismiss.onclick=remove;news.append(link,dismiss);
 }
 async function loadEvents(){
  if(!prefs.eventAlerts||events.until>Date.now())return;
  try{
   const r=await fetch('/api/charts/events');if(!r.ok)return;
   events={list:(await r.json()).events,until:Date.now()+3600000};
   localStorage.setItem('archerbox-event-list',JSON.stringify(events));notices();
  }catch{}
 }
 try{localStorage.setItem('archerbox-known-games',JSON.stringify(games.map(g=>g.id)))}catch{}
 document.addEventListener('visibilitychange',sound);
 document.addEventListener('pointerdown',sound);
 dialog.addEventListener('change',e=>{if(e.target.dataset.setting==='eventAlerts')void loadEvents()});
 window.addEventListener('storage',e=>{if(e.key===storeKey){Object.assign(prefs,read(storeKey));apply();notices()}});
 apply();notices();void loadEvents();
 return {open,game(id){running=id;clock.set(id);sound()}};
}

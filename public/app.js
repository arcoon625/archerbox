import {syncDeviceScores} from './charts/device-scores.js';
import {createTracker} from './charts/client.js?v=budget1';
import {initSettings} from './settings/ui.js?v=1';
import {initGameProfile} from './avatar/game-profile.js?v=playavatar1';
import {initGameEmotes} from './avatar/game-emote-ui.js?v=settings1';
import {initEvents} from './events/app.js?v=emotes1';
import {createGamePresence} from './charts/presence.js?v=holidays1';
import {initRestart} from './reset/ui.js?v=restart1';
import {requirePlayer,initialPlayer} from './onboarding/session.js?v=reconnect1';
import {initPlayerLevels} from './progression/ui.js?v=budget1';
import {initCharts} from './charts/app.js?v=budget1';
import {createReloadNotice} from './game-errors.js?v=recovery1';
import {coinButton,initCoinUI} from './economy/ui.js?v=mega1';
import {openFantasy,closeFantasy} from './fantasy/app.js?v=football27';
import {initFriends,socialApi,syncFriendAvatar} from './friends.js?v=monsterteam1';
import {GAMES,CATEGORIES,findGames} from './catalog.js?v=monsterteam1';
import {deliverGift} from './economy/gift.js?v=4';
const acceptedPlayer=initialPlayer()??await requirePlayer();
await deliverGift(acceptedPlayer);
window.addEventListener('pageshow',event=>{if(event.persisted)void requirePlayer()});
const $=id=>document.getElementById(id),KEY='archerbox-lobby-v1',COLORS=['#c0f16b','#b9a2fb','#77d9dc','#f4ae81'];
const reloadNotice=createReloadNotice({show:()=>{$('loadError').hidden=false;},hide:()=>{$('loadError').hidden=true;}});
const validIds=new Set(GAMES.map(g=>g.id));let favorites=[],recent=[],profile={name:'Archer',color:COLORS[0]},view='discover',category='All games',detailId=null,activeGame=null,gameFaulted=false,frame=null,loadingTimer=null,profileColor=profile.color;
try{const saved=JSON.parse(localStorage.getItem(KEY)||'{}');favorites=[...new Set((Array.isArray(saved.favorites)?saved.favorites:[]).filter(id=>validIds.has(id)))];recent=[...new Set((Array.isArray(saved.recent)?saved.recent:[]).filter(id=>validIds.has(id)))].slice(0,5);if(typeof saved.profile?.name==='string'&&saved.profile.name.trim())profile.name=saved.profile.name.trim().slice(0,16);if(COLORS.includes(saved.profile?.color))profile.color=saved.profile.color}catch{}
profile={name:acceptedPlayer.name,color:COLORS.includes(acceptedPlayer.color)?acceptedPlayer.color:COLORS[0]};profileColor=profile.color;
const playerLevels=initPlayerLevels({games:GAMES,onProfile:()=>{$('profileButton').click();$('profileTab').click()}});
const verifiedDevice=document.querySelector('meta[name=verified-device]')?.content;
if(verifiedDevice){
 try{
  localStorage.setItem('archerbox-verified-device',verifiedDevice);
  const sync=syncDeviceScores(verifiedDevice,acceptedPlayer.code,{changed:()=>playerLevels.refresh()});
  const sendPending=async()=>{
   try{if(await sync())setTimeout(sendPending,60000)}catch{}
  };
  void sendPending();
 }catch{}
}
// The lobby outlives its game frame. Finish pending score writes even
// when a player returns to the arcade immediately after scoring.
let gameScores;
window.archerboxScoreTracker=(source,key)=>{
 if(source!==frame?.contentWindow||key!==acceptedPlayer.code)return null;
 return gameScores??=createTracker({batchMs:12000,onSynced:()=>playerLevels.refresh()});
};
const events=initEvents($('eventsPage')),presence=createGamePresence();
const gameEmotes=initGameEmotes({button:$('gameEmotesButton'),menu:$('gameEmoteMenu'),stack:$('gameEmoteStack'),frame:()=>frame,profile:()=>profile});
const charts=initCharts({root:$('chartsPage'),games:GAMES,onPlay:launch,onNavigate:hash=>showCharts(hash)});
function save(){try{localStorage.setItem(KEY,JSON.stringify({favorites,recent,profile}))}catch{}}
const escape=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function updateProfile(){$('profileName').textContent=profile.name;$('profileIcon').textContent=profile.name.slice(0,2).toUpperCase();document.documentElement.style.setProperty('--profile',profile.color);$('greeting').replaceChildren(document.createTextNode('Hey, '+profile.name+' '));const star=document.createElement('span');star.textContent='✦';$('greeting').append(star)}
function card(g){const favorite=favorites.includes(g.id);return `<article class="gameCard" style="--accent:${g.accent}" aria-label="${g.name}"><div class="cardArt"><button data-details="${g.id}" aria-label="Details about ${g.name}"><img src="${g.image}" alt="${escape(g.imageAlt)}" loading="lazy"><span class="cardCategory">${g.category.toUpperCase()} · ${g.format||'3D'}</span></button><button class="favorite ${favorite?'saved':''}" data-favorite="${g.id}" aria-label="${favorite?'Remove':'Add'} ${g.name} ${favorite?'from':'to'} favorites" aria-pressed="${favorite}">${favorite?'★':'☆'}</button></div><div class="cardBody"><button class="cardTitle" data-details="${g.id}" aria-label="Learn about ${g.name}">${g.name}</button><p class="cardSummary">${g.summary}</p><div class="cardFooter"><span><i></i>${g.label.toUpperCase()}</span><button class="play" data-play="${g.id}" aria-label="Play ${g.name}">▶ &nbsp; Play</button></div></div></article>`}
function render(){
 const chartView=['trending','leaderboards'].includes(view),eventView=view==='events';$('arcadeHome').hidden=chartView||eventView;$('chartsPage').hidden=!chartView;if(!chartView)charts.close();
 if(eventView)events.open();else events.close();
 document.querySelectorAll('[data-view]').forEach(b=>{const selected=b.dataset.view===view;b.classList.toggle('active',selected);selected?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current')});if(chartView||eventView)return;
 const games=findGames({category,view,favorites,recent});$('sectionTitle').textContent=view==='favorites'?'Your favorites':view==='recent'?'Recently played':'Made for your next adventure';$('resultCount').textContent=games.length+(games.length===1?' EXPERIENCE':' EXPERIENCES');$('favoriteCount').textContent=favorites.length;
 document.querySelectorAll('[data-view]').forEach(b=>{const selected=b.dataset.view===view;b.classList.toggle('active',selected);selected?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current')});
 $('filters').innerHTML=CATEGORIES.map(c=>`<button class="filter ${category===c?'active':''}" aria-pressed="${category===c}" data-category="${c}">${c}</button>`).join('');$('filters').querySelectorAll('button').forEach(b=>b.onclick=()=>{category=b.dataset.category;render()});
 $('games').innerHTML=games.map(card).join('');$('empty').hidden=games.length>0;if(!games.length){$('emptyTitle').textContent=view==='favorites'?'Save your favorites':view==='recent'?'Your next adventure starts here':'No games in this category';$('emptyText').textContent=view==='favorites'?'Tap the star on a game card to keep it here.':view==='recent'?'Play a game and it will show up here for next time.':'Choose All games to see your whole arcade.'}
 $('featured').hidden=view!=='discover'||category!=='All games';$('recentSection').hidden=view!=='discover'||category!=='All games'||recent.length===0;
 $('recentStrip').innerHTML=recent.slice(0,3).map(id=>{const g=GAMES.find(g=>g.id===id);return `<button class="recentCard" data-play="${g.id}" aria-label="Play ${g.name} again"><img src="${g.image}" alt=""><div><strong>${g.name}</strong><small>${g.category} · Jump back in</small></div><b>↗</b></button>`}).join('');
 document.querySelectorAll('[data-play]').forEach(b=>b.onclick=()=>launch(b.dataset.play));document.querySelectorAll('[data-details]').forEach(b=>b.onclick=()=>showDetails(b.dataset.details));document.querySelectorAll('[data-favorite]').forEach(b=>b.onclick=()=>toggleFavorite(b.dataset.favorite));
}
function toggleFavorite(id){if(!validIds.has(id))return;favorites=favorites.includes(id)?favorites.filter(f=>f!==id):[...favorites,id];save();render();updateDetailFavorite()}
function controlsHtml(g){return g.controls.map(([key,label])=>`<div><kbd>${escape(key)}</kbd><span>${escape(label)}</span></div>`).join('')}
function updateDetailFavorite(){if(detailId){const saved=favorites.includes(detailId);$('detailFavorite').textContent=saved?'★ Saved':'☆ Favorite';$('detailFavorite').setAttribute('aria-pressed',saved)}}
function showDetails(id){const g=GAMES.find(g=>g.id===id);if(!g)return;detailId=id;$('detailArt').src=g.image;$('detailArt').alt=g.imageAlt;$('detailCategory').textContent=g.category.toUpperCase()+' · '+(g.format||'3D')+' EXPERIENCE';$('detailTitle').textContent=g.name;$('detailDescription').textContent=g.description;$('detailFeatures').innerHTML=g.features.map(f=>'<span>'+escape(f)+'</span>').join('');$('detailControls').innerHTML=controlsHtml(g);updateDetailFavorite();$('details').showModal()}
let avatarEditor=null;
function updateAvatarPortrait(look,portrait){if(look)void syncFriendAvatar();if(portrait){try{localStorage.setItem('archerbox-avatar-portrait-v1',portrait)}catch{}}else{try{portrait=localStorage.getItem('archerbox-avatar-portrait-v1')}catch{}}if(typeof portrait==='string'&&portrait.startsWith('data:image/png;base64,')&&portrait.length<180000){const icon=document.createElement('img');icon.src=portrait;icon.alt='Your avatar';const first=$('avatarButton').firstElementChild;if(first)first.replaceWith(icon);$('profileIcon').replaceChildren(icon.cloneNode())}}
updateAvatarPortrait();

async function showAvatar({recordHistory=true,item=null}={}){events.close();charts.close();closeFantasy();closeDialogs();removeGame();$('lobby').hidden=true;$('player').hidden=true;document.body.classList.add('playing');if(recordHistory)history.pushState({},'',location.pathname+location.search+'#avatar'+(item?'?item='+encodeURIComponent(item):''));document.title='Avatar studio · Archerbox';try{avatarEditor??=await import('./avatar/editor.js?v=gameemotes1');if(location.hash.split('?')[0]!=='#avatar')return;await avatarEditor.openEditor({onSaved:updateAvatarPortrait,onBack:()=>lobby(),item})}catch(e){$('lobby').hidden=false;document.body.classList.remove('playing');console.error(e)}}
$('avatarButton').onclick=()=>showAvatar();$('avatarNav').onclick=()=>showAvatar();
const gameProfile=initGameProfile({button:$('playerAvatarButton'),dialog:$('gameAvatarDialog'),profile:()=>profile,
 active:()=>activeGame!==null,onEdit:async()=>{
  if(document.fullscreenElement)await document.exitFullscreen().catch(()=>{});
  await showAvatar();
 }});
$('gameAvatarDialog').addEventListener('close',()=>frame?.focus());
function closeDialogs(){for(const id of ['settingsDialog','gameSearchDialog','details','controlsDialog','friendAvatarDialog','friendChatDialog','removeFriendDialog','profileDialog','coinGuide'])if($(id)?.open)$(id).close()}
function removeGame({keepRoom=false}={}){settings.game(null);gameProfile.close();gameEmotes.reset();presence.set(null);gameFaulted=false;reloadNotice.reset();clearTimeout(loadingTimer);try{frame?.contentDocument?.exitPointerLock?.()}catch{}if(document.pointerLockElement)document.exitPointerLock?.();if(frame){if(gameScores){void gameScores.flush();gameScores=null}if(!keepRoom&&frame.dataset.room&&activeGame!=='fruit-seas'){socialApi('room/'+frame.dataset.room,{action:'leave'}).catch(()=>{});}if(!keepRoom&&frame.dataset.room)document.dispatchEvent(new CustomEvent('archerbox:race-left',{detail:{roomId:frame.dataset.room}}));frame.onload=null;frame.remove();frame=null}$('frameMount').replaceChildren();$('loadError').hidden=true;activeGame=null;}
function launch(id,{recordHistory=true,roomId=null}={}){events.close();charts.close();closeFantasy();
 const g=GAMES.find(g=>g.id===id);if(!g)return false;avatarEditor?.closeEditor();if(activeGame===id&&frame&&frame.dataset.room===(roomId||'')){frame.focus();return true}closeDialogs();removeGame();activeGame=id;settings.game(id);recent=[id,...recent.filter(r=>r!==id)].slice(0,5);save();$('lobby').hidden=true;$('player').hidden=false;document.body.classList.add('playing');$('playingName').textContent=g.name;$('playingCategory').textContent=g.category+' · '+(g.format||'3D');$('loadingName').textContent='Launching '+g.name+'…';$('loading').hidden=false;
 frame=document.createElement('iframe');frame.id='gameFrame';frame.title=g.name+' game';frame.allow='fullscreen; autoplay';frame.allowFullscreen=true;frame.dataset.room=roomId||'';frame.src='games/'+g.id+'/index.html'+(g.id==='riverbank-fishing'?(roomId?'?v=fishtrade1&room='+encodeURIComponent(roomId):'?v=fishtrade1'):roomId?'?room='+encodeURIComponent(roomId)+(g.id==='touchdown-rush'?'&v=runguide1':g.id==='bearwatch'?'&v=forestcoop1':g.id==='fruit-seas'?'&v=fruitcrew1':g.id==='breakaway-tag'?'&v=tagretry1':''):g.id==='touchdown-rush'?'?v=runguide1':g.id==='bearwatch'?'?v=forestcoop1':g.id==='fruit-seas'?'?v=fruitcrew1':g.id==='school-trouble'?'?v=schoolteam1':g.id==='obstacle-rush'?'?v=rush2':g.id==='jurassic-island'?'?v=rush1':g.id==='tennis-rally'?'?v=stadium1':g.id==='breakaway-tag'?'?v=tagretry1':'');frame.onload=()=>{if(!gameFaulted&&frame?.contentDocument?.readyState==='complete')presence.set(id);clearTimeout(loadingTimer);$('loading').hidden=true;frame?.focus();try{frame?.contentWindow.focus()}catch{}};$('frameMount').append(frame);gameProfile.refresh();
 loadingTimer=setTimeout(()=>{if(!$('loading').hidden){$('loading').hidden=true;$('loadError').hidden=false}},25000);
 if(recordHistory)history.pushState({game:id},'',location.pathname+location.search+'#play/'+id+(roomId?'?room='+encodeURIComponent(roomId):''));document.title=g.name+' · Archerbox';return true;
}
function lobby({recordHistory=true}={}){charts.close();view='discover';closeFantasy();avatarEditor?.closeEditor();closeDialogs();removeGame();if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});document.body.classList.remove('playing');$('player').hidden=true;$('lobby').hidden=false;document.title='Archerbox — Your Game Universe';if(recordHistory)history.pushState({},'',location.pathname+location.search);render();$('homeLogo').focus()}
function showCharts(hash='#charts',{recordHistory=true}={}){closeFantasy();avatarEditor?.closeEditor();closeDialogs();removeGame();$('lobby').hidden=false;$('player').hidden=true;document.body.classList.remove('playing');const [path,query]=hash.split('?'),options=new URLSearchParams(query||'');view=path==='#leaderboards'?'leaderboards':'trending';render();charts.open(view,{game:options.get('game'),period:options.get('period')});if(recordHistory)history.pushState({},'',location.pathname+location.search+hash);document.title=(view==='trending'?'Trending':'Leaderboards')+' · Archerbox';window.scrollTo({top:0});}
function showEvents({recordHistory=true}={}){
 closeFantasy();avatarEditor?.closeEditor();closeDialogs();removeGame();$('lobby').hidden=false;$('player').hidden=true;
 document.body.classList.remove('playing');view='events';render();
 if(recordHistory)history.pushState({},'',location.pathname+location.search+'#events');
 document.title='Events · Archerbox';window.scrollTo({top:0});
}
function openGameFriends(game){if(!$('profileDialog').open)$('profileButton').click();$('friendGame').value=game;$('friendGame').dispatchEvent(new Event('change'));$('friendsTab').click();}
function route(){if(location.hash==='#settings'){settings.open();return}if(location.hash==='#events'){showEvents({recordHistory:false});return}const friendsRoute=location.hash.match(/^#friends\/(monster-world|megacolor-hider|dogs-v-skeletons|school-trouble|obstacle-rush|jurassic-island|mini-golf|bearwatch|fruit-seas|breakaway-tag|skyline-chase|riverbank-fishing|wildlife-showdown|alpine-archery|dodgeball-arena|shark-attack|build-battle)$/);if(friendsRoute){if(activeGame||$('lobby').hidden)lobby({recordHistory:false});openGameFriends(friendsRoute[1]);return}if(location.hash==='#profile'){if(activeGame)lobby({recordHistory:false});$('profileButton').click();return}if(location.hash==='#charts'||location.hash.startsWith('#leaderboards')){showCharts(location.hash,{recordHistory:false});return}if(['trending','leaderboards','events'].includes(view)){view='discover';render();}if(location.hash==='#fantasy'){showFantasy({recordHistory:false});return}closeFantasy();if(location.hash.split('?')[0]==='#avatar'){showAvatar({recordHistory:false,item:new URLSearchParams(location.hash.split('?')[1]).get('item')});return}avatarEditor?.closeEditor();const parts=location.hash.startsWith('#play/')?location.hash.slice(6).split('?'):[],id=parts[0]||null,roomId=new URLSearchParams(parts[1]||'').get('room');if(id&&validIds.has(id))launch(id,{recordHistory:false,roomId});else if(activeGame||$('lobby').hidden)lobby({recordHistory:false})}
$('avatarButton').insertAdjacentHTML('beforebegin',coinButton());$('playerAvatarButton').insertAdjacentHTML('beforebegin',coinButton());
$('featured').insertAdjacentHTML('beforebegin','<section class="coinIntro"><div><strong>✦ Play games. Earn Archcoins. Find your next look.</strong><p>Earn rare Archcoins by reaching milestones in all '+GAMES.length+' games.</p></div><button data-coin-wallet>How to earn ↗</button></section>');
initCoinUI({onShop:()=>showAvatar()});

window.addEventListener('popstate',route);window.addEventListener('hashchange',route);
window.addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==frame?.contentWindow)return;gameEmotes.message(e.data);if(e.data?.type==='archerbox:xp-sync')playerLevels.refresh();if(e.data?.type==='archerbox:lobby')lobby();if(e.data?.type==='archerbox:monster-friends'&&activeGame==='monster-world'&&!frame.dataset.room)openGameFriends('monster-world');if(e.data?.type==='archerbox:mega-friends'&&activeGame==='megacolor-hider'&&!frame.dataset.room){openGameFriends('megacolor-hider');$('friendArena').selectedIndex=Number.isInteger(e.data.track)?e.data.track:0;}if(e.data?.type==='archerbox:dogs-friends'&&activeGame==='dogs-v-skeletons'&&!frame.dataset.room)openGameFriends('dogs-v-skeletons');if(e.data?.type==='archerbox:school-friends'&&activeGame==='school-trouble'&&!frame.dataset.room)openGameFriends('school-trouble');if(e.data?.type==='archerbox:rush-friends'&&activeGame==='obstacle-rush'&&!frame.dataset.room){openGameFriends('obstacle-rush');$('friendArena').selectedIndex=Number.isInteger(e.data.track)?e.data.track:0;}if(e.data?.type==='archerbox:park-friends'&&activeGame==='jurassic-island'&&!frame.dataset.room)openGameFriends('jurassic-island');if(e.data?.type==='archerbox:build-friends'&&activeGame==='build-battle'){openGameFriends('build-battle');$('friendArena').selectedIndex=[0,1,2,3].includes(e.data.theme)?e.data.theme:0}if(e.data?.type==='archerbox:shark-friends'&&activeGame==='shark-attack')openGameFriends('shark-attack');if(e.data?.type==='archerbox:ultimate-friends'&&activeGame==='ultimate-team')openGameFriends('ultimate-team');if(e.data?.type==='archerbox:dodge-friends'&&activeGame==='dodgeball-arena'){openGameFriends('dodgeball-arena');$('friendArena').selectedIndex=2*(Number.isInteger(e.data.mode)&&e.data.mode>=0&&e.data.mode<10?e.data.mode:0);}if(e.data?.type==='archerbox:archery-friends'&&activeGame==='alpine-archery')openGameFriends('alpine-archery');if(e.data?.type==='archerbox:wildlife-friends'&&activeGame==='wildlife-showdown'&&!frame.dataset.room)openGameFriends('wildlife-showdown');if(e.data?.type==='archerbox:river-friends'&&activeGame==='riverbank-fishing'&&!frame.dataset.room)openGameFriends('riverbank-fishing');if(e.data?.type==='archerbox:city-friends'&&activeGame==='skyline-chase'&&!frame.dataset.room)openGameFriends('skyline-chase');if(e.data?.type==='archerbox:tag-friends'&&activeGame==='breakaway-tag'&&!frame.dataset.room)openGameFriends('breakaway-tag');if(e.data?.type==='archerbox:golf-friends'&&activeGame==='mini-golf'&&!frame.dataset.room)openGameFriends('mini-golf');if(e.data?.type==='archerbox:forest-friends'&&activeGame==='bearwatch'&&!frame.dataset.room)openGameFriends('bearwatch');if(e.data?.type==='archerbox:fruit-friends'&&activeGame==='fruit-seas'&&!frame.dataset.room)openGameFriends('fruit-seas');if(e.data?.type==='archerbox:fantasy')showFantasy();if(e.data?.type==='archerbox:game-error'){gameFaulted=true;presence.set(null);clearTimeout(loadingTimer);$('loading').hidden=true;reloadNotice.fault(activeGame==='touchdown-rush');}if(e.data?.type==='archerbox:game-recovered'&&activeGame==='touchdown-rush'){gameFaulted=false;presence.set(activeGame);clearTimeout(loadingTimer);$('loading').hidden=true;reloadNotice.recovered();}});
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{if(b.dataset.view==='events'){showEvents();return}if(['trending','leaderboards'].includes(b.dataset.view)){showCharts(b.dataset.view==='trending'?'#charts':'#leaderboards');return}if(['trending','leaderboards','events'].includes(view))history.pushState({},'',location.pathname+location.search);document.title='Archerbox — Your Game Universe';view=b.dataset.view;category='All games';render()});$('homeLogo').onclick=()=>{if(['trending','leaderboards','events'].includes(view))history.pushState({},'',location.pathname+location.search);document.title='Archerbox — Your Game Universe';view='discover';category='All games';render();window.scrollTo({top:0,behavior:'smooth'})};$('resetFilters').onclick=()=>{view='discover';category='All games';render()};
$('featurePlay').onclick=()=>launch('tennis-rally');$('featureDetails').onclick=()=>showDetails('tennis-rally');$('detailPlay').onclick=()=>launch(detailId);$('detailFavorite').onclick=()=>toggleFavorite(detailId);$('closeDetails').onclick=()=>$('details').close();$('backLobby').onclick=()=>lobby();$('errorBack').onclick=()=>lobby();$('retryGame').onclick=()=>{
 const id=activeGame,roomId=['monster-world','megacolor-hider','dogs-v-skeletons','school-trouble','obstacle-rush','jurassic-island','breakaway-tag','skyline-chase','riverbank-fishing','wildlife-showdown','alpine-archery','dodgeball-arena','shark-attack','build-battle'].includes(id)?frame?.dataset.room:null;
 removeGame({keepRoom:!!roomId});
 launch(id,{recordHistory:false,roomId});
};
$('controlsButton').onclick=()=>{const g=GAMES.find(g=>g.id===activeGame);if(!g)return;$('controlsTitle').textContent=g.name+' controls';$('playingControls').innerHTML=controlsHtml(g);$('controlsDialog').showModal()};function closeControls(){$('controlsDialog').close();frame?.focus()}$('closeControls').onclick=closeControls;$('closeControlsBottom').onclick=closeControls;$('fullscreenButton').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('player').requestFullscreen()}catch{$('fullscreenButton').hidden=true}};if(!document.fullscreenEnabled)$('fullscreenButton').hidden=true;document.addEventListener('fullscreenchange',()=>$('fullscreenButton').setAttribute('aria-label',document.fullscreenElement?'Exit fullscreen':'Enter fullscreen'));
function showProfileColors(){$('profileColors').innerHTML=COLORS.map((c,i)=>`<button type="button" class="${c===profileColor?'selected':''}" style="--color:${c}" data-color="${c}" aria-label="${['Lime','Violet','Aqua','Peach'][i]} profile color" aria-pressed="${c===profileColor}">${c===profileColor?'✓':''}</button>`).join('');$('profileColors').querySelectorAll('button').forEach(b=>b.onclick=()=>{profileColor=b.dataset.color;showProfileColors()})}
$('profileButton').onclick=()=>{$('nickname').value=profile.name;profileColor=profile.color;showProfileColors();$('profileDialog').showModal();document.dispatchEvent(new Event('archerbox:profile-open'))};$('closeProfile').onclick=()=>$('profileDialog').close();$('profileForm').onsubmit=e=>{e.preventDefault();const name=$('nickname').value.trim().slice(0,16);if(!name)return;profile={name,color:profileColor};save();updateProfile();updateAvatarPortrait();document.dispatchEvent(new Event('archerbox:profile-save'));$('profileDialog').close()};
const searchDialog=$('gameSearchDialog'),searchInput=$('search'),searchResults=$('gameSearchResults');
function renderGameSearch(){
 const query=searchInput.value.trim().toLowerCase();
 let matches=[];
 if(query){
  const rank=game=>{
   const name=game.name.toLowerCase();
   return name===query?0:name.startsWith(query)?1:name.includes(query)?2:3;
  };
  matches=findGames({query}).sort((a,b)=>rank(a)-rank(b));
 }
 const shown=matches.slice(0,6);
 $('gameSearchStatus').textContent=!query?'':!matches.length?'No games found. Try a different name.':
  matches.length>shown.length?'Showing '+shown.length+' of '+matches.length+' games. Keep typing to narrow it down.':
  matches.length+(matches.length===1?' game found':' games found');
 searchResults.innerHTML=shown.map(game=>`<li><button type="button" data-search-game="${game.id}">
  <img src="${game.image}" alt=""><span><strong>${escape(game.name)}</strong><small>${escape(game.category)}</small></span>
  <span class="searchPlay" aria-hidden="true">▶</span>
 </button></li>`).join('');
}
function openGameSearch(){
 searchInput.value='';renderGameSearch();searchDialog.showModal();searchInput.focus();
}
$('gameSearchButton').onclick=$('sidebarGameSearch').onclick=openGameSearch;
$('closeGameSearch').onclick=()=>searchDialog.close();
searchInput.addEventListener('input',renderGameSearch);
$('gameSearchForm').addEventListener('submit',event=>{
 event.preventDefault();
 searchResults.querySelector('button')?.click();
});
searchResults.addEventListener('click',event=>{
 const result=event.target.closest('[data-search-game]');
 if(result)launch(result.dataset.searchGame);
});
window.addEventListener('keydown',event=>{
 if(event.metaKey&&event.shiftKey&&!event.ctrlKey&&!event.altKey&&event.code==='Digit9'&&!$('lobby').hidden){
  event.preventDefault();location.assign('/metrics');return;
 }
 if(event.key==='/'&&!$('lobby').hidden&&!event.target.matches?.('input, textarea, select, [contenteditable]')&&!document.querySelector('dialog[open]')){
  event.preventDefault();openGameSearch();
 }
});
updateProfile();updateAvatarPortrait();render();
if(document.modelContext?.registerTool){try{document.modelContext.registerTool({name:'open_archerbox_game',description:'Launch a bundled Archerbox game inside this website.',inputSchema:{type:'object',properties:{game:{type:'string',enum:GAMES.map(g=>g.name)}},required:['game'],additionalProperties:false},execute({game}){const g=GAMES.find(g=>g.name===game);if(!g)throw Error('Unknown game');launch(g.id);return{game:g.name,path:'games/'+g.id+'/index.html',insideArcherbox:true}}});document.modelContext.registerTool({name:'return_to_archerbox_lobby',description:'Leave the current game and return to the Archerbox game catalog.',inputSchema:{type:'object',properties:{},additionalProperties:false},execute(){lobby();return{location:'Archerbox lobby',games:GAMES.length}}})}catch{}}


const restart=initRestart({mount:$('profileForm'),onStart:()=>{charts.close();closeFantasy();avatarEditor?.closeEditor();removeGame()}});
const settings=initSettings({games:GAMES,getProfile:()=>profile,colors:COLORS,api:socialApi,restart,frame:()=>frame,
 setProfile:next=>{profile={name:next.name,color:next.color};save();updateProfile();updateAvatarPortrait();gameProfile.refresh()}});
initFriends({profile:()=>({name:profile.name,color:profile.color}),onProfile:next=>{playerLevels.connect(next.code);profile={name:next.name,color:COLORS.includes(next.color)?next.color:COLORS[0]};save();updateProfile();updateAvatarPortrait();gameProfile.refresh();},openRace:(roomId,game)=>launch(game||'turbo-kart-racing',{roomId})});
route();

function showFantasy({recordHistory=true}={}){events.close();charts.close();avatarEditor?.closeEditor();closeDialogs();removeGame();$('lobby').hidden=true;$('player').hidden=true;document.body.classList.add('playing');if(recordHistory)history.pushState({},'',location.pathname+location.search+'#fantasy');document.title='Fantasy Club · Archerbox';openFantasy({profile:()=>profile,onBack:()=>lobby(),onPlay:()=>launch('touchdown-rush')});}
$('fantasyNav').onclick=()=>showFantasy();

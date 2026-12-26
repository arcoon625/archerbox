import {FRIEND_GAMES,friendGame} from './multiplayer/catalog.js?v=monsterteam1';
import {CATEGORIES,itemById,readSavedLook,STORAGE_KEY} from './avatar/catalog.js?v=emotes1';
import {initFriendChat} from './friend-chat.js?v=chat1';
const $=id=>document.getElementById(id),escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cityPicks=new Set();
function updateCityPicks(){
 const size=friendGame($('friendGame').value).groupSize;
 $('cityInviteTools').hidden=!size;
 $('cityInvite').disabled=!cityPicks.size;
 for(const input of $('friendsList').querySelectorAll('[data-city-pick]')){
  input.parentElement.hidden=!size;
  input.checked=cityPicks.has(input.dataset.cityPick);
  input.disabled=!input.checked&&cityPicks.size>=size-1;
 }
 for(const button of $('friendsList').querySelectorAll('[data-invite]'))button.hidden=!!size;
}
function renderCityParties(){
 const parties=new Map();
 for(const invite of state.outgoing){
  if(!invite.party||invite.opened)continue;
  if(!parties.has(invite.party))parties.set(invite.party,[]);
  parties.get(invite.party).push(invite);
 }
 const container=$('cityParties');
 container.innerHTML=[...parties].filter(([,invites])=>invites.some(i=>i.status==='accepted'||i.status==='pending')).map(([party,invites])=>{
  const joined=invites.filter(i=>i.status==='accepted').length;
  const names=invites.map(i=>escape(i.name)+' · '+i.status).join('<br>');
  const game=friendGame(invites[0].game);
  const button=joined?`<button type="button" data-city-open="${escape(party)}">${game.id==='monster-world'?'Board the bus':game.id==='megacolor-hider'?'Open color lobby':game.id==='dogs-v-skeletons'?'Open Dog Shop':game.id==='school-trouble'?'Open school':game.id==='obstacle-rush'?'Open course':game.id==='jurassic-island'?'Open parks':game.id==='riverbank-fishing'?'Open river':'Open city lobby'} ▶</button>`:'';
  return `<article class="incomingInvite"><b>${escape(game.name)} · ${escape(game.arenas[invites[0].track])}</b><small>${names}</small><div>${button}</div></article>`;
 }).join('');
 for(const button of container.querySelectorAll('[data-city-open]'))button.onclick=()=>run(()=>socialApi('group-party',{party:button.dataset.cityOpen}));
}
function gameChoices(){const meta=friendGame($('friendGame').value);$('friendArena').innerHTML=meta.arenas.map((name,i)=>`<option value="${i}">${escape(name)}</option>`).join('');$('friendModeRow').hidden=meta.id!=='neon-clash';$('friendGameHelp').textContent=meta.detail;updateCityPicks();}
let state=null,busy=false,polling=false,profile,openRace,currentRoom=null,lastInvite=null,needsProfileSave=false,onProfile,ignoredRooms=new Set();
let chat;
const unreadLabel=count=>count+' unread '+(count===1?'message':'messages');
const badgeText=count=>count>99?'99+':String(count);
export async function socialApi(path,body){
 const response=await fetch('/api/social/'+path,{method:body===undefined?'GET':'POST',headers:body===undefined?{}:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),cache:'no-store'});
 let data;try{data=await response.json()}catch{throw new Error('Friends needs an online connection. Try again in a moment.')}
 if(response.status===401&&localStorage.getItem('archerbox-outgoing-move'))location.reload();
 if(!response.ok){const e=new Error(data.error||'Friends could not connect.');e.status=response.status;e.signIn=data.signIn;throw e}return data;
}
let avatarSync=null,lastSharedLook=null;
export function syncFriendAvatar(){
 if(avatarSync)return avatarSync;
 const publish=async()=>{
  const look=readSavedLook();
  if(!look)return;
  const fingerprint=JSON.stringify(look);
  if(fingerprint===lastSharedLook)return;
  await socialApi('avatar',{look});
  lastSharedLook=fingerprint;
 };
 // Read the saved outfit after acquiring the lock so an older tab cannot send a stale look.
 avatarSync=(navigator.locks?.request('archerbox-avatar-sharing',publish)??publish())
  .catch(()=>{}).finally(()=>{avatarSync=null;});
 return avatarSync;
}

let viewedAvatar=null;
let removingFriend=null;

function confirmFriendRemoval(friend){
 const dialog=$('removeFriendDialog');
 if(busy||dialog.open)return;
 removingFriend=friend;
 $('removeFriendDescription').textContent='Remove '+friend.name+' from your friends list? You’ll also be removed from theirs.';
 dialog.showModal();
}

async function viewFriendAvatar(friend){
 const dialog=$('friendAvatarDialog'),stage=$('friendAvatarStage'),status=$('friendAvatarStatus');
 const view={id:friend.id,preview:null};
 viewedAvatar=view;
 const isCurrent=()=>viewedAvatar===view&&dialog.open;
 $('friendAvatarTitle').textContent=friend.name+'’s avatar';
 stage.replaceChildren();
 stage.hidden=$('friendAvatarViews').hidden=$('friendAvatarOutfit').hidden=true;
 status.textContent='Loading avatar…';
 status.hidden=false;
 dialog.showModal();
 let look;
 try{({look}=await socialApi('avatar?friend='+encodeURIComponent(friend.id)));}
 catch(error){if(isCurrent())status.textContent=error.message;return;}
 if(!isCurrent())return;
 if(!look){status.textContent='This friend’s saved avatar isn’t available yet.';return;}
 const pieces=CATEGORIES.map(category=>[category.name,itemById(look[category.id])?.name]).filter(([,name])=>name);
 $('friendAvatarItems').innerHTML=pieces.map(([category,name])=>`<div><dt>${escape(category)}</dt><dd>${escape(name)}</dd></div>`).join('');
 $('friendAvatarOutfit').hidden=!pieces.length;
 try{
  const {showFriendPreview}=await import('./avatar/friend-preview.js?v=emotes1');
  if(!isCurrent())return;
  const canvas=document.createElement('canvas');
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label',friend.name+'’s saved 3D avatar');
  stage.replaceChildren(canvas);
  stage.hidden=false;
  view.preview=showFriendPreview(canvas,look);
  $('friendAvatarFront').setAttribute('aria-pressed','true');
  $('friendAvatarBack').setAttribute('aria-pressed','false');
  $('friendAvatarViews').hidden=false;
  status.hidden=true;
 }catch{
  stage.hidden=true;
  status.textContent='The 3D preview couldn’t load.';
 }
}

function message(text,error=false){$('friendStatus').textContent=text;$('friendStatus').classList.toggle('error',error);}
let relationshipKey='',stateRevision=0;
function applyState(next){
 const changed=JSON.stringify(state)!==JSON.stringify(next);state=next;stateRevision++;if(changed)render();
 if(viewedAvatar&&!state.friends.some(f=>f.id===viewedAvatar.id))$('friendAvatarDialog').close();
 if(removingFriend&&!state.friends.some(f=>f.id===removingFriend.id))$('removeFriendDialog').close();
 chat.refresh(state.friends);
 const key=JSON.stringify([state.friends.map(f=>f.id),state.friendRequests]);
 if(key!==relationshipKey){relationshipKey=key;document.dispatchEvent(new Event('archerbox:social-updated'));}
}
export async function friendAction(path,body){
 if(busy)throw Error('Please wait for your other Friends action to finish.');
 busy=true;
 try{const next=await socialApi(path,body);applyState(next);message(next.message||'Friends updated.');return next;}
 finally{busy=false;}
}
document.addEventListener('archerbox:preferences',()=>{if(state)render()});
function render(){
 if(!state)return;
 const prefs=window.archerPreferences||{};
 const unread=state.friends.reduce((sum,friend)=>sum+(friend.unread||0),0);
 for(const id of ['profileChatBadge','friendChatTabBadge']){
  const badge=$(id);
  badge.hidden=!unread||prefs.messages===false;
  badge.textContent=unread?badgeText(unread):'';
  badge.setAttribute('aria-label',unreadLabel(unread));
 }
 $('yourFriendCode').textContent=state.profile.code;$('friendCount').textContent=state.friends.length;$('friendsList').innerHTML=state.friends.length?state.friends.map(f=>`<article class="friendRow"><button type="button" class="friendIdentity" data-friend-avatar="${escape(f.id)}" aria-label="View ${escape(f.name)}’s avatar"><span class="friendAvatar" style="--friend-color:${f.color}" aria-hidden="true">${escape(f.name.slice(0,2).toUpperCase())}</span><span class="friendIdentityText"><b>${escape(f.name)}</b><small class="${f.online?'online':''}">● ${f.online?'Online':'Offline'}</small><span>View avatar ↗</span></span></button><button type="button" class="friendChatButton" data-friend-chat="${escape(f.id)}" aria-label="Chat with ${escape(f.name)}${f.unread?', '+unreadLabel(f.unread):''}">Chat${f.unread?`<span class="friendChatBadge" aria-hidden="true">${badgeText(f.unread)}</span>`:''}</button><button type="button" data-invite="${escape(f.id)}">Invite to game ↗</button><label class="cityPick" hidden><input type="checkbox" data-city-pick="${escape(f.id)}" aria-label="Invite ${escape(f.name)} to the group"> Pick</label><button type="button" class="removeFriend" data-remove="${escape(f.id)}" aria-label="Remove ${escape(f.name)} from friends">Remove friend</button></article>`).join(''):'<p class="friendsEmpty">Your friends will appear here. Share your code or enter theirs!</p>';
 const friendIds=new Set(state.friends.map(f=>f.id));
 for(const id of cityPicks)if(!friendIds.has(id))cityPicks.delete(id);
 for(const input of $('friendsList').querySelectorAll('[data-city-pick]'))input.onchange=()=>{
  if(input.checked)cityPicks.add(input.dataset.cityPick);
  else cityPicks.delete(input.dataset.cityPick);
  updateCityPicks();
 };
 updateCityPicks();
 $('friendsList').querySelectorAll('[data-friend-avatar]').forEach(button=>button.onclick=()=>{
  const friend=state.friends.find(f=>f.id===button.dataset.friendAvatar);
  if(friend)void viewFriendAvatar(friend);
 });
 $('friendsList').querySelectorAll('[data-friend-chat]').forEach(button=>button.onclick=()=>{
  const friend=state.friends.find(f=>f.id===button.dataset.friendChat);
  if(friend)chat.open(friend);
 });
 $('friendsList').querySelectorAll('[data-invite]').forEach(b=>b.onclick=()=>sendInvite(b.dataset.invite));
 $('friendsList').querySelectorAll('[data-remove]').forEach(button=>button.onclick=()=>{
  const friend=state.friends.find(f=>f.id===button.dataset.remove);
  if(friend)confirmFriendRemoval(friend);
 });
 const requests=state.friendRequests||{incoming:[],outgoing:[]};
 $('friendRequestCount').textContent=requests.incoming.length?' ('+requests.incoming.length+')':'';
 $('friendRequests').innerHTML=requests.incoming.length?'<h4>Friend requests</h4>'+requests.incoming.map(r=>`<article class="incomingInvite"><b>${escape(r.name)} wants to be friends</b><small>Accept to add each other to your friends lists.</small><div><button type="button" data-friend-accept="${escape(r.id)}">Accept</button><button type="button" data-friend-decline="${escape(r.id)}">Decline</button></div></article>`).join(''):'';
 $('sentFriendRequests').innerHTML=requests.outgoing.length?'<h4>Requests you sent</h4>'+requests.outgoing.map(r=>`<div class="sentFriendRequest"><span><b>${escape(r.name)}</b><small>Request sent · waiting for an answer</small></span><button type="button" data-friend-cancel="${escape(r.id)}">Cancel</button></div>`).join(''):'';
 for(const [attribute,path,accept] of [['data-friend-accept','friend-response',true],['data-friend-decline','friend-response',false],['data-friend-cancel','friend-cancel',false]]){
  $('friendsContent').querySelectorAll('['+attribute+']').forEach(b=>b.onclick=()=>run(()=>socialApi(path,{request:b.getAttribute(attribute),accept})));
 }
 const request=requests.incoming[0];
 $('friendRequestToast').hidden=prefs.friendAlerts===false||!request||(prefs.inviteAlerts!==false&&!!state.incoming.length);
 if(request){$('friendRequestToastText').textContent=request.name+' wants to be your friend!';$('friendRequestAccept').onclick=()=>run(()=>socialApi('friend-response',{request:request.id,accept:true}));$('friendRequestDecline').onclick=()=>run(()=>socialApi('friend-response',{request:request.id,accept:false}));}
 $('incomingInvites').innerHTML=state.incoming.map(i=>`<article class="incomingInvite"><b>${escape(i.name)} invited you!</b><small>${escape(friendGame(i.game).name)} · ${escape(friendGame(i.game).arenas[i.track])} · ${escape(friendGame(i.game).detail)}</small><div><button type="button" data-accept="${i.id}">Accept ▶</button><button type="button" data-decline="${i.id}">Decline</button></div></article>`).join('');
 $('incomingInvites').querySelectorAll('[data-accept]').forEach(b=>b.onclick=()=>respond(b.dataset.accept,true));$('incomingInvites').querySelectorAll('[data-decline]').forEach(b=>b.onclick=()=>respond(b.dataset.decline,false));
 $('outgoingInvites').innerHTML=state.outgoing.filter(i=>!i.party).slice(0,3).map(i=>`<p>${escape(i.name)} · ${i.status==='pending'?'Invite sent — waiting for an answer':i.status==='accepted'?'Accepted!':i.status==='declined'?'Declined this invite':i.status==='expired'?'Invite expired':'Invite cancelled'}</p>`).join('');
 renderCityParties();
 const voyages=$('fruitVoyages');
 voyages.innerHTML=(state.fruitVoyages||[]).map(v=>`<article class="incomingInvite"><b>Fruit Seas with ${escape(v.friend)}</b><div><button type="button" data-fruit-resume="${escape(v.id)}">Resume voyage ▶</button></div></article>`).join('');
 voyages.querySelectorAll('[data-fruit-resume]').forEach(b=>b.onclick=()=>{
  const id=b.dataset.fruitResume;ignoredRooms.delete(id);currentRoom=id;openRace(id,'fruit-seas');
 });
 const invite=state.incoming[0];
 $('inviteToast').hidden=prefs.inviteAlerts===false||(!invite&&!state.groupWaiting);
 $('toastAccept').hidden=$('toastDecline').hidden=!invite;
 if(invite){$('inviteToastText').textContent=invite.name+' invited you to '+friendGame(invite.game).name+'!';lastInvite=invite.id;}
 else if(state.groupWaiting)$('inviteToastText').textContent='Waiting for '+state.groupWaiting.name+' to open '+friendGame(state.groupWaiting.game).name+'…';
 if(state.activeRoom&&!ignoredRooms.has(state.activeRoom)&&state.activeRoom!==currentRoom){currentRoom=state.activeRoom;openRace(state.activeRoom,state.activeGame);}
}
async function run(operation,success=''){if(busy)return;busy=true;$('friendsContent').setAttribute('aria-busy','true');try{const next=await operation();if(next.profile)applyState(next);message(next.message||success)}catch(e){message(e.message,true);if(e.status===401)$('friendsSignIn').hidden=false}finally{busy=false;$('friendsContent').removeAttribute('aria-busy');}}
async function connect(){if(polling||busy)return;polling=true;const before=stateRevision;try{const next=needsProfileSave?await socialApi('profile',{...profile(),update:true}):await socialApi('state');needsProfileSave=false;if(before===stateRevision){applyState(next);onProfile?.(state.profile);$('friendsSignIn').hidden=true;if($('friendStatus').textContent==='Connecting to Friends…'||$('friendStatus').classList.contains('error'))message('');}void syncFriendAvatar();}catch(e){message(e.message,true);if(e.status===401)$('friendsSignIn').hidden=false}finally{polling=false}}
async function respond(invite,accept){await run(()=>socialApi('respond',{invite,accept}),accept?'Joining your friend…':'Invite declined.');}
async function sendInvite(friend){await run(()=>socialApi('invite',{friend,game:$('friendGame').value,track:Number($('friendArena').value),variant:$('friendMode').value}));}
export function initFriends(options){
 chat=initFriendChat(socialApi,connect);
 $('friendGame').innerHTML=FRIEND_GAMES.map(g=>`<option value="${g.id}">${g.name}</option>`).join('');$('friendGame').onchange=gameChoices;gameChoices();
 $('cityInvite').onclick=()=>run(async()=>{
  const next=await socialApi('invite',{friends:[...cityPicks],game:$('friendGame').value,track:Number($('friendArena').value)});
  cityPicks.clear();return next;
 });
 profile=options.profile;openRace=options.openRace;onProfile=options.onProfile;
 const removeDialog=$('removeFriendDialog');
 $('profileDialog').addEventListener('close',()=>{if(removeDialog.open)removeDialog.close();});
 async function finishRemoval(confirmed){
  const friend=removingFriend;
  removingFriend=null;
  removeDialog.close();
  if(!friend)return;
  if(confirmed&&state.friends.some(f=>f.id===friend.id)){
   await run(()=>socialApi('remove',{friend:friend.id}),'Removed '+friend.name+' from your friends.');
  }
  if($('profileDialog').open&&document.activeElement===document.body){
   const rowButton=$('friendsList').querySelector(`[data-remove="${CSS.escape(friend.id)}"]`);
   (rowButton||$('friendsTab')).focus({preventScroll:true});
  }
 }
 removeDialog.addEventListener('submit',event=>{
  event.preventDefault();
  void finishRemoval(event.submitter?.value==='remove');
 });
 removeDialog.addEventListener('cancel',event=>{
  event.preventDefault();
  void finishRemoval(false);
 });
 removeDialog.addEventListener('close',()=>{
  if(!removeDialog.open)removingFriend=null;
 });
 const avatarDialog=$('friendAvatarDialog');
 $('closeFriendAvatar').onclick=()=>avatarDialog.close();
 avatarDialog.addEventListener('close',()=>{
  const view=viewedAvatar;
  viewedAvatar=null;
  view?.preview?.dispose();
  $('friendAvatarStage').replaceChildren();
  if(view&&$('profileDialog').open)$('friendsList').querySelector(`[data-friend-avatar="${CSS.escape(view.id)}"]`)?.focus();
 });
 for(const [button,back] of [[$('friendAvatarFront'),false],[$('friendAvatarBack'),true]])button.onclick=()=>{
  viewedAvatar?.preview?.setBack(back);
  $('friendAvatarFront').setAttribute('aria-pressed',String(!back));
  $('friendAvatarBack').setAttribute('aria-pressed',String(back));
 };
 $('profileTab').onclick=()=>{$('profileForm').hidden=false;$('friendsContent').hidden=true;$('profileTab').setAttribute('aria-selected','true');$('friendsTab').setAttribute('aria-selected','false')};
 $('friendsTab').onclick=()=>{$('profileForm').hidden=true;$('friendsContent').hidden=false;$('profileTab').setAttribute('aria-selected','false');$('friendsTab').setAttribute('aria-selected','true');connect()};
 $('addFriendButton').onclick=async()=>{$('friendCodeBox').hidden=false;await connect();};
 $('copyFriendCode').onclick=async()=>{try{await navigator.clipboard.writeText(state?.profile.code||'');message('Code copied! Send it to your friend.')}catch{message('Your code is shown above. Select it to copy.')}};
 $('enterFriendCode').onclick=async()=>{const code=$('friendCodeInput').value.trim();await run(()=>socialApi('add',{code}));};
 $('friendCodeInput').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('enterFriendCode').click();}};
 $('toastAccept').onclick=()=>respond(lastInvite,true);$('toastDecline').onclick=()=>respond(lastInvite,false);
 $('friendRefresh').onclick=connect;
 document.addEventListener('archerbox:profile-open',connect);
 document.addEventListener('archerbox:profile-save',()=>{needsProfileSave=true;connect()});
 window.addEventListener('storage',event=>{if(event.key===STORAGE_KEY)lastSharedLook=null;});
 document.addEventListener('archerbox:race-left',e=>{if(e.detail?.roomId)ignoredRooms.add(e.detail.roomId);currentRoom=null;});
 // While playing, check just the inbox. Full refreshes are still needed
 // in Friends, while organizing a party, and periodically for new requests.
 let lastFull=Date.now();
 setInterval(async()=>{
  if(document.hidden||busy||polling)return;
  if(!state||needsProfileSave||$('profileDialog').open||$('friendChatDialog').open||
    state.groupWaiting||state.outgoing.some(i=>i.status==='pending'||(i.status==='accepted'&&i.party&&!i.opened))||
    Date.now()-lastFull>=60000){
   lastFull=Date.now();return connect();
  }
  polling=true;
  const before=stateRevision;
  try{
   const {incoming}=await socialApi('state?invites=1');
   if(!busy&&before===stateRevision&&JSON.stringify(incoming)!==JSON.stringify(state.incoming))applyState({...state,incoming});
  }catch{lastFull=0}finally{polling=false}
 },4000);connect();
}

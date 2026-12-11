import {EMOTES,createEmotePlayer,mountEmoteButtons} from './emotes.js?v=gameemotes1';
import {holidayOffer} from '../events/holidays.js?v=emotes1';
import {eventWindowLabel} from '../events/schedule.js?v=holidays1';
import {createEventClock} from '../events/pack-clock.js?v=holidays1';
import {readWallet,subscribeWallet,buyItem,priceOf,canWear} from '../economy/wallet.js?v=emotes1';
import {coinButton,bindCoinButtons,showCoinGuide} from '../economy/ui.js?v=rarecoins1';
import * as THREE from '../vendor/three.module.js';
import {CATEGORIES,ITEMS,ALL_ITEMS,DEFAULT_LOOK,SKIN_TONES,EXPRESSIONS,findItems,itemById,validateLook,readSavedLook,readOutfits,saveWardrobe,randomLook} from './catalog.js?v=emotes1';
import {buildAvatar,itemPreview,disposeAvatar} from './models.js?v=gameemotes1';
import {studioEnvironment} from './surfaces.js?v=scan2';
const $=id=>document.getElementById(id),safe=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let initialized=false,opened=false,look=readSavedLook()||{...DEFAULT_LOOK},outfits=readOutfits(),category='head',query='',scene,camera,renderer,avatar,emotePlayer,thumbRenderer,thumbScene,thumbCamera,rotation=.18,viewMode='full',drag=null,version=0,observer,onSaved=()=>{},onBack=()=>{};let wallet=readWallet(),shopFilter='all',pendingItem=null,buying=false;const eventClock=createEventClock(),thumbnails=new Map();let thumbnailQueue=[],processing=false;
export async function initEditor(callbacks={}){onSaved=callbacks.onSaved||onSaved;onBack=callbacks.onBack||onBack;if(initialized)return;initialized=true;
 $('avatarPage').innerHTML=`<header class="avatarToolbar"><button id="avatarBack" class="avatarBack" aria-label="Back to games">← <span>Back to games</span></button><div><small>ARCHERBOX / YOUR STYLE</small><h1>Avatar studio<span>✦</span></h1></div><span class="wardrobeTotal">${ALL_ITEMS.filter(item=>!priceOf(item.id)).length} FREE · ${ALL_ITEMS.filter(item=>priceOf(item.id)).length} ARCHCOIN ITEMS</span>${coinButton()}<button id="avatarSave" class="avatarSave">Save avatar <span>↗</span></button></header>
 <div class="studioLayout"><section class="avatarPreview"><div class="previewLabel"><span>YOUR AVATAR</span><strong id="avatarSaveStatus">Make it yours.</strong></div><div id="avatarStage"><canvas id="avatarCanvas" aria-label="Your 3D avatar preview" tabindex="0"></canvas><span class="stageHint">Drag to turn · scroll to zoom</span><button id="avatarViewReset" aria-label="Reset avatar camera">↺</button><div class="avatarViews" role="group" aria-label="Avatar camera view"><button data-avatar-view="full" aria-pressed="true">Full body</button><button data-avatar-view="face" aria-pressed="false">Face close-up</button><button data-avatar-view="back" aria-pressed="false">Back view</button></div><div class="poseChoices"><button id="avatarEmoteToggle" type="button" aria-controls="avatarEmotes" aria-expanded="false">Emotes</button></div></div><div class="lookSummary"><div><h2>Your look</h2><button id="avatarShuffle">✦ Surprise me</button></div><div id="wearing"></div></div><div class="bodyChoices"><label>Skin tone</label><div id="skinChoices"></div><label for="expression">Expression</label><select id="expression">${EXPRESSIONS.map(e=>`<option value="${e}">${e[0].toUpperCase()+e.slice(1)}</option>`).join('')}</select></div><p class="avatarGameHint">Wear your look and pet in <b>Fruit Seas</b>, <b>Hide and Seek</b>, and <b>Color Rush</b>.</p><div class="outfitControls"><h2>My outfits <small>UP TO 12</small></h2><div><input id="outfitName" maxlength="24" placeholder="Name this outfit" aria-label="Outfit name"><button id="outfitSave">Save outfit</button></div><div id="outfitList"></div></div></section>
 <section class="wardrobe"><section id="avatarEmotes" hidden aria-labelledby="avatarEmotesTitle"><header><h2 id="avatarEmotesTitle">Emotes <small>${EMOTES.length} FREE</small></h2><button id="stopAvatarEmote" type="button" disabled>Stop</button></header><p id="avatarEmoteStatus" role="status">Pick an emote to see your avatar do it.</p><div id="avatarEmoteButtons"></div></section><div class="wardrobeHeading"><div><small>MIX IT. MATCH IT. MAKE IT YOU.</small><h2 id="wardrobeTitle">Headwear</h2></div><span id="itemCount">50 ITEMS</span></div><nav id="avatarCategories" aria-label="Avatar categories"></nav><div class="wardrobeSearch"><span>⌕</span><input id="avatarSearch" type="search" aria-label="Search avatar items" placeholder="Search headwear"><button id="categoryClear">Remove headwear</button></div><div class="shopFilters" role="group" aria-label="Shop filters"><button data-shop-filter="all" aria-pressed="true">All items</button><button data-shop-filter="free">Free</button><button data-shop-filter="shop">Archcoin shop ✦</button><button data-shop-filter="owned">Owned</button></div><aside id="shopPreview" class="shopPreview" aria-label="Preview and buy item" hidden></aside><div id="itemGrid" aria-label="Avatar items"></div><div id="avatarEmpty" hidden><strong>No matching items.</strong><p>Try a different word or category.</p><button id="avatarClearSearch">Clear search</button></div><footer class="wardrobeFoot"><span>Earn Archcoins in any game for special styles.</span></footer><p class="avatarCredit">Playful characters · detailed clothing & accessories</p></section></div><button id="avatarPreviewJump">View avatar ↑</button><div id="avatarToast" role="status" aria-live="polite"></div><div id="avatarError" role="alert" hidden></div>`;
 try{renderer=new THREE.WebGLRenderer({canvas:$('avatarCanvas'),antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.94;scene=new THREE.Scene();scene.environment=studioEnvironment(renderer).texture;scene.environmentIntensity=.45;camera=new THREE.PerspectiveCamera(35,1,.04,50);scene.add(new THREE.HemisphereLight(0xeaf0ff,0x82705e,.45));const light=new THREE.DirectionalLight(0xfff2e5,1.8);light.position.set(-3,5,4);light.castShadow=true;light.shadow.mapSize.set(1024,1024);Object.assign(light.shadow.camera,{left:-3,right:3,top:4,bottom:-2,far:15});light.shadow.normalBias=.007;scene.add(light);const fill=new THREE.DirectionalLight(0xdde9ff,.7);fill.position.set(3,2,3);scene.add(fill);const rim=new THREE.DirectionalLight(0xfff3dc,2.5);rim.position.set(1,3,-3);scene.add(rim);const platform=new THREE.Mesh(new THREE.CylinderGeometry(1.32,1.38,.13,64),new THREE.MeshStandardMaterial({color:0xd4dac9,roughness:.8}));platform.position.y=-.08;platform.receiveShadow=true;scene.add(platform);const ground=new THREE.Mesh(new THREE.PlaneGeometry(100,100),new THREE.ShadowMaterial({opacity:.12}));ground.rotation.x=-Math.PI/2;ground.position.y=-.155;ground.receiveShadow=true;scene.add(ground);camera.position.set(.22,1.5,5.4);camera.lookAt(.22,1.2,0);
 thumbRenderer=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});thumbRenderer.setSize(192,192);thumbRenderer.setPixelRatio(1);thumbRenderer.toneMapping=THREE.ACESFilmicToneMapping;thumbRenderer.toneMappingExposure=.94;thumbScene=new THREE.Scene();thumbScene.environment=studioEnvironment(thumbRenderer).texture;thumbScene.environmentIntensity=.45;thumbScene.add(new THREE.HemisphereLight(0xeaf0ff,0x82705e,.5));const tl=new THREE.DirectionalLight(0xfff2e5,1.8);tl.position.set(-2,4,5);thumbScene.add(tl);thumbCamera=new THREE.PerspectiveCamera(35,1,.02,30);const shaderKeeper=buildAvatar({...DEFAULT_LOOK,pet:null},{pets:false});thumbScene.add(shaderKeeper);thumbRenderer.compile(thumbScene,thumbCamera);shaderKeeper.visible=false;}
 catch(e){$('avatarError').hidden=false;$('avatarError').textContent='The 3D preview could not start. You can still choose and save your items.';console.error(e);renderer?.dispose();thumbRenderer?.dispose();renderer=null;thumbRenderer=null;scene=null}
 $('avatarPreviewJump').onclick=()=>$('avatarStage').scrollIntoView({behavior:'smooth',block:'center'});$('avatarBack').onclick=()=>{commit();onBack()};$('avatarSave').onclick=()=>commit();$('avatarShuffle').onclick=()=>{pendingItem=null;renderPurchase();look=randomLook();for(const c of CATEGORIES){const eligible=ITEMS[c.id].filter(i=>canWear(wallet,i.id));if(!canWear(wallet,look[c.id]))look[c.id]=eligible[Math.floor(Math.random()*eligible.length)].id}updateLook();renderItems();toast('A brand-new combo!')};$('expression').onchange=e=>{look.expression=e.target.value;updateLook()};$('avatarSearch').oninput=e=>{query=e.target.value;renderItems()};$('avatarClearSearch').onclick=()=>{query='';$('avatarSearch').value='';renderItems()};$('categoryClear').onclick=()=>{pendingItem=null;look[category]=null;renderPurchase();updateLook();renderItems()};$('outfitSave').onclick=()=>{const name=$('outfitName').value.trim();if(!name){toast('Give your outfit a name first.');$('outfitName').focus();return}const index=outfits.findIndex(o=>o.name.toLowerCase()===name.toLowerCase());if(index<0&&outfits.length>=12){toast('Your 12 slots are full. Remove an outfit to make room.');return}const outfit={name,look:{...look}};index<0?outfits.push(outfit):outfits[index]=outfit;if(commit()){renderOutfits();$('outfitName').value='';toast('Outfit saved: '+name)}};$('avatarViewReset').onclick=()=>{rotation=.18;setCameraView('full')};$('avatarPage').querySelectorAll('[data-avatar-view]').forEach(b=>b.onclick=()=>setCameraView(b.dataset.avatarView));
 const emotePanel=$('avatarEmotes'),stage=$('avatarStage'),smallScreen=matchMedia('(max-width:520px)');
 function placeEmotePanel(){
  if(smallScreen.matches)stage.after(emotePanel);
  else $('avatarPage').querySelector('.wardrobe').prepend(emotePanel);
 }
 placeEmotePanel();
 smallScreen.addEventListener('change',placeEmotePanel);
 $('avatarEmoteToggle').onclick=()=>{
  emotePanel.hidden=!emotePanel.hidden;
  $('avatarEmoteToggle').setAttribute('aria-expanded',String(!emotePanel.hidden));
  if(!emotePanel.hidden)emotePanel.scrollIntoView({block:'nearest',behavior:'instant'});
 };
 $('stopAvatarEmote').onclick=stopEmote;
 mountEmoteButtons($('avatarEmoteButtons'),emote=>{
  if(!emotePlayer){toast('The 3D preview is needed to play an emote.');return;}
  if(viewMode!=='full')setCameraView('full');
  const bounds=stage.getBoundingClientRect();
  if(bounds.top<88||bounds.bottom>innerHeight)stage.scrollIntoView({block:'start',behavior:'instant'});
  emotePlayer.play(emote.id);
  $('avatarEmoteStatus').textContent='Playing '+emote.name;
  $('stopAvatarEmote').disabled=false;
 });
 $('avatarCanvas').addEventListener('pointerdown',e=>{drag={x:e.clientX,id:e.pointerId};$('avatarCanvas').setPointerCapture(e.pointerId)});$('avatarCanvas').addEventListener('pointermove',e=>{if(drag?.id===e.pointerId){rotation+=(e.clientX-drag.x)*.009;drag.x=e.clientX}});for(const event of ['pointerup','pointercancel'])$('avatarCanvas').addEventListener(event,()=>drag=null);$('avatarCanvas').addEventListener('wheel',e=>{e.preventDefault();if(camera)camera.position.z=Math.max(viewMode==='face'?.8:3.7,Math.min(viewMode==='face'?2.4:7.2,camera.position.z+e.deltaY*.004))},{passive:false});$('avatarCanvas').addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();rotation+=(e.key==='ArrowLeft'?-.18:.18)}});new ResizeObserver(resize).observe($('avatarStage'));window.addEventListener('resize',resize);
 $('avatarPage').querySelectorAll('[data-shop-filter]').forEach(b=>b.onclick=()=>{shopFilter=b.dataset.shopFilter;renderItems()});bindCoinButtons($('avatarPage'));
 observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){const image=entry.target;if(thumbnails.has(image.dataset.item))image.src=thumbnails.get(image.dataset.item);else thumbnailQueue.push({image,item:itemById(image.dataset.item),version});observer.unobserve(image)}processThumbnails()},{root:null,rootMargin:'160px'});renderCategories();renderItems();renderOutfits();updateLook(false);subscribeWallet(next=>{wallet=next;renderItems();renderPurchase()});requestAnimationFrame(frame);
 setInterval(()=>{
  if(!opened||!pendingItem||document.hidden)return;
  const offer=holidayOffer(pendingItem.id,eventClock.now());
  if(offer&&$('shopPreview').dataset.available!==String(offer.active))renderPurchase();
 },15000);
}
function toast(text){$('avatarToast').textContent=text;$('avatarToast').classList.add('shown');clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('avatarToast').classList.remove('shown'),2600)}
function ownedLook(candidate){const result=validateLook(candidate);for(const c of CATEGORIES)if(!canWear(wallet,result[c.id]))result[c.id]=DEFAULT_LOOK[c.id];return result}
function commit(){if(pendingItem){pendingItem=null;renderPurchase();updateLook(false)}look=ownedLook(look);outfits=outfits.map(o=>({...o,look:ownedLook(o.look)}));const okay=saveWardrobe(look,outfits);if(okay){$('avatarSaveStatus').textContent='Saved in this browser ✓';$('avatarSave').textContent='Saved ✓';toast('Your avatar is saved!');try{onSaved(look,capturePortrait())}catch(e){console.error('Avatar portrait unavailable',e);onSaved(look,null)}}else{toast('Couldn’t save. Check that browser storage is available.');$('avatarSaveStatus').textContent='Your look is not saved yet.'}return okay}
function updateLook(dirty=true){stopEmote();look=validateLook(look);if(avatar){scene.remove(avatar);disposeAvatar(avatar)}if(scene){avatar=buildAvatar(pendingItem?{...look,[pendingItem.category]:pendingItem.id}:look);scene.add(avatar);emotePlayer=createEmotePlayer(avatar)}$('expression').value=look.expression;$('skinChoices').innerHTML=SKIN_TONES.map((tone,i)=>`<button style="--tone:${tone}" aria-label="Skin tone ${i+1}" aria-pressed="${look.skin===tone}">${look.skin===tone?'✓':''}</button>`).join('');$('skinChoices').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{look.skin=SKIN_TONES[i];updateLook()});$('wearing').innerHTML=CATEGORIES.map(c=>{const item=itemById(look[c.id]);return `<button data-worn="${c.id}" aria-label="Browse ${c.name}"><span>${c.name}</span><b>${safe(item?.name||'None')}</b></button>`}).join('');$('wearing').querySelectorAll('button').forEach(b=>b.onclick=()=>chooseCategory(b.dataset.worn));if(dirty){$('avatarSaveStatus').textContent='Looking good. Save your new style.';$('avatarSave').innerHTML='Save avatar <span>↗</span>'}resize()}
function chooseCategory(id){pendingItem=null;renderPurchase();updateLook(false);if(id==='back')setCameraView('back');else if(viewMode==='back')setCameraView('full');category=id;query='';$('avatarSearch').value='';renderCategories();renderItems()}
function renderCategories(){$('avatarCategories').innerHTML=CATEGORIES.map(c=>`<button data-category="${c.id}" aria-pressed="${category===c.id}"><span>${c.icon}</span>${c.name}<small>${ITEMS[c.id].length}</small></button>`).join('');$('avatarCategories').querySelectorAll('button').forEach(b=>b.onclick=()=>chooseCategory(b.dataset.category));const c=CATEGORIES.find(c=>c.id===category);$('wardrobeTitle').textContent=c.name;$('avatarSearch').placeholder='Search '+c.name.toLowerCase();$('categoryClear').textContent='Remove '+c.name.toLowerCase()}
function renderItems(){version++;thumbnailQueue=[];observer?.disconnect();const list=findItems(category,query).filter(item=>shopFilter==='free'?!priceOf(item.id):shopFilter==='shop'?!!priceOf(item.id):shopFilter==='owned'?canWear(wallet,item.id):true);$('itemCount').textContent=list.length+' / '+ITEMS[category].length+' ITEMS';$('avatarEmpty').hidden=list.length!==0;document.querySelectorAll('[data-shop-filter]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.shopFilter===shopFilter));$('itemGrid').innerHTML=list.map(item=>{const price=priceOf(item.id),owned=canWear(wallet,item.id),worn=look[category]===item.id,holiday=holidayOffer(item.id,eventClock.now());return `<button class="avatarItem ${price?'coinItem':''}" data-item="${item.id}" aria-label="${owned?'Wear':'Preview'} ${safe(item.name)}${price&&!owned?', '+price+' Archcoins':''}" aria-pressed="${worn}"><div class="itemArt"><img data-item="${item.id}" alt="3D preview of ${safe(item.name)}" ${thumbnails.has(item.id)?`src="${thumbnails.get(item.id)}"`:''}><span class="itemCheck">✓</span></div><strong>${safe(item.name)}</strong><small>${worn?'WEARING':price?owned?'OWNED ✓':(holiday?'EVENT · ':'✦ ')+price+' ARCHCOINS':'FREE'}</small></button>`}).join('');$('itemGrid').querySelectorAll('button').forEach(b=>b.onclick=()=>chooseItem(itemById(b.dataset.item)));$('itemGrid').querySelectorAll('img').forEach(img=>{if(!img.getAttribute('src'))observer?.observe(img)})}
function chooseItem(item){
 if(canWear(wallet,item.id)){
  pendingItem=null;look[item.category]=item.id;updateLook();renderPurchase();renderItems();
 }else{
  pendingItem=item;updateLook(false);renderPurchase();
  $('shopPreview').scrollIntoView({behavior:'smooth',block:'nearest'});
  $('avatarSaveStatus').textContent='Preview only · Buy this item to keep it.';
 }
}
function renderPurchase(){
 const panel=$('shopPreview');panel.hidden=!pendingItem;if(!pendingItem)return;
 const item=pendingItem,price=priceOf(item.id),enough=wallet.balance>=price;
 const offer=holidayOffer(item.id,eventClock.now()),available=!offer||offer.active;
 panel.dataset.available=String(available);
 const description=available?(enough?'Buy once. Wear it whenever you want.':'You need '+(price-wallet.balance)+' more Archcoins. Play games to earn them.'):'Available '+eventWindowLabel(offer)+' · Pacific Time.';
 panel.innerHTML=`<div><small>${offer?'EVENT ITEM · '+safe(offer.name.toUpperCase()):'PREVIEWING · COSMETIC ITEM'}</small><h3>${safe(item.name)}</h3><p>${safe(description)}</p></div><button id="buyAvatarItem" ${!available||!enough||buying?'disabled':''}>${buying?'Buying…':available?'Buy & wear · '+price+' Archcoins':'Event price · '+price+' Archcoins'}</button><button class="previewCancel" id="cancelItemPreview" aria-label="Cancel item preview">✕</button><button class="previewCancel" id="shopEarnCoins">How to earn Archcoins ↗</button>`;
 $('cancelItemPreview').onclick=()=>{pendingItem=null;renderPurchase();updateLook(false)};
 $('shopEarnCoins').onclick=showCoinGuide;
 $('buyAvatarItem').onclick=async()=>{
  if(buying)return;
  buying=true;renderPurchase();
  if(offer)await eventClock.sync();
  const result=await buyItem(item.id,eventClock.now);
  buying=false;wallet=readWallet();
  if(result.ok){
   if(pendingItem?.id===item.id){look[item.category]=item.id;pendingItem=null;updateLook();commit()}
   toast(item.name+' is yours!');
  }else if(result.reason==='event-closed')toast('This item returns during '+offer.name+'.');
  else toast(result.reason==='insufficient'?'Not enough Archcoins yet. Play games to earn more.':'Couldn’t save your purchase.');
  renderItems();renderPurchase();
 };
}
async function processThumbnails(){if(processing||!thumbRenderer)return;processing=true;while(thumbnailQueue.length){const job=thumbnailQueue.shift();if(job.version!==version||!job.image.isConnected)continue;try{if(!thumbnails.has(job.item.id)){const model=itemPreview(job.item);thumbScene.add(model);const config={head:[2.16,2.2],face:[1.99,1.8],shirt:[1.45,2.65],bottom:[.58,2.7],shoes:[.16,1.8],pet:[.4,2.1],back:[1.3,3.8],neck:[1.45,1.4]}[job.item.category];thumbCamera.position.set(job.item.category==='shoes'?.8:.7,config[0]+.12,config[1]);thumbCamera.lookAt(0,config[0],0);if(['pet','back','neck'].includes(job.item.category)){const bounds=new THREE.Box3().setFromObject(model),center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3()),distance=Math.max(size.x,size.y,size.z)/(2*Math.tan(35*Math.PI/360))*1.18;const offset=job.item.category!=='pet'?new THREE.Vector3(distance*.18,distance*.10,distance*1.04):new THREE.Vector3(distance*.78,distance*.2,distance*.62);thumbCamera.position.copy(center).add(offset);thumbCamera.lookAt(center)}thumbRenderer.render(thumbScene,thumbCamera);thumbnails.set(job.item.id,thumbRenderer.domElement.toDataURL('image/png'));thumbScene.remove(model);disposeAvatar(model)}if(job.version===version&&job.image.isConnected)job.image.src=thumbnails.get(job.item.id)}catch(e){console.error('Avatar thumbnail:',job.item.id,e);job.image.alt=job.item.name}await new Promise(resolve=>requestAnimationFrame(resolve))}processing=false}
function renderOutfits(){$('outfitList').innerHTML=outfits.map((o,i)=>`<div><button data-load-outfit="${i}"><span>↗</span>${safe(o.name)}</button><button data-remove-outfit="${i}" aria-label="Remove outfit ${safe(o.name)}">×</button></div>`).join('')||'<p>No outfits yet. Save a favorite combo here.</p>';$('outfitList').querySelectorAll('[data-load-outfit]').forEach(b=>b.onclick=()=>{pendingItem=null;look=ownedLook(outfits[Number(b.dataset.loadOutfit)].look);renderPurchase();updateLook();renderItems();toast('Outfit loaded. Save to wear it in games.')});$('outfitList').querySelectorAll('[data-remove-outfit]').forEach(b=>b.onclick=()=>{outfits.splice(Number(b.dataset.removeOutfit),1);saveWardrobe(readSavedLook()||look,outfits);renderOutfits();toast('Outfit removed.')})}
function setCameraView(mode){viewMode=mode;rotation=mode==='back'?Math.PI+.20:.18;if(camera){camera.position.set(mode==='face'?.04:mode==='back'?0:.22,mode==='face'?2.04:1.5,mode==='face'?1.8:mode==='back'?Math.max(5.4,4.6/camera.aspect):5.4);}$('avatarPage').querySelectorAll('[data-avatar-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.avatarView===mode)));}
function resize(){if(!renderer||!opened)return;const r=$('avatarStage').getBoundingClientRect();if(r.width<1||r.height<1)return;renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;if(viewMode==='back')camera.position.z=Math.max(5.4,4.6/camera.aspect);camera.updateProjectionMatrix()}
function stopEmote(){
 emotePlayer?.stop();
 $('stopAvatarEmote').disabled=true;
 $('avatarEmoteStatus').textContent='Pick an emote to see your avatar do it.';
}
function frame(now){
 requestAnimationFrame(frame);
 if(!opened||!renderer||document.hidden)return;
 const time=now/1000;
 avatar.rotation.y=rotation;
 avatar.userData.animate(time,false);
 if(!emotePlayer.update(time)&&!$('stopAvatarEmote').disabled)stopEmote();
 camera.lookAt(viewMode==='full'?.22:0,viewMode==='face'?1.99:1.2,0);
 renderer.render(scene,camera);
}
export async function openEditor(callbacks){
 await initEditor(callbacks);
 opened=true;wallet=readWallet();pendingItem=null;$('avatarPage').hidden=false;
 const item=itemById(callbacks.item);
 if(item){
  chooseCategory(item.category);
  chooseItem(item);
 }else{
  renderItems();renderPurchase();updateLook(false);$('avatarBack').focus();
 }
 bindCoinButtons($('avatarPage'));resize();
 await eventClock.sync();
 if(opened&&pendingItem)renderPurchase();
}

export function closeEditor(){opened=false;if(initialized){stopEmote();$('avatarPage').hidden=true}}
export function saveEditor(){if(initialized)return commit();return true}

function capturePortrait(){if(!thumbRenderer)return null;const model=buildAvatar(look,{pets:false});for(const part of model.userData.rig.children)part.visible=part===model.userData.headRig;model.userData.shadow.visible=false;thumbScene.add(model);thumbCamera.position.set(.15,2.05,1.75);thumbCamera.lookAt(0,2,0);thumbRenderer.render(thumbScene,thumbCamera);const image=thumbRenderer.domElement.toDataURL('image/png');thumbScene.remove(model);disposeAvatar(model);return image}

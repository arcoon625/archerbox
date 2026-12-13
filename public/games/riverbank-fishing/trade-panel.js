import {ZONES,SPECIES} from './rules.js?v=fishtrade1';
import {reserveFish,settleFish,fishName} from './trade-save.js?v=fishtrade1';

const $=id=>document.getElementById(id);
async function requestTrade(query,body){
 const response=await fetch('/api/river-trade'+(query?'?'+query:''),{
  method:body?'POST':'GET',cache:'no-store',signal:AbortSignal.timeout(8000),
  ...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})
 });
 const data=await response.json();
 if(!response.ok)throw Error(data.error||'Trading could not connect. Try again in a moment.');
 return data;
}
function describe(fish){
 return fishName(fish)+' · '+ZONES[SPECIES[fish.species].tier].name;
}

export function createTradePanel({wallet,syncState,announce,room,canStart,onOpen}){
 const panel=$('tradePanel'),button=$('tradeButton'),form=$('tradeForm'),friend=$('tradeFriend'),fish=$('tradeFish');
 const feedback=$('tradeFeedback'),action=$('tradeAction'),cancel=$('tradeCancel');
 let trade=null,friends=[],changing=false,polling=null,renderKey='';

 function options(select,items){
  const previous=select.value;
  select.replaceChildren(...items.map(({value,label})=>new Option(label,String(value))));
  if(items.some(item=>String(item.value)===previous))select.value=previous;
 }
 function render(){
  const {fish:stock,tradeHold:hold}=wallet.state;
  const active=trade&&!['complete','closed'].includes(trade.status)?trade:null;
  const incoming=active?.role==='recipient'&&active.status==='offered';
  const review=active?.role==='sender'&&active.status==='review';
  button.hidden=!canStart()&&!hold;
  button.textContent=incoming?'Trade offer!':review?'Review trade':'Trade fish';
  button.classList.toggle('tradeAttention',!!incoming||!!review);
  if(!panel.open)return;
  const key=JSON.stringify([active,friends,stock,hold,canStart(),changing]);
  if(key===renderKey)return;
  renderKey=key;
  const starting=!active&&!hold&&canStart();
  const choosing=(starting||incoming)&&!hold;
  const confirm=review&&hold?.id===active.id;
  const chooseFish=choosing&&stock.length>0&&(!starting||friends.length>0);
  form.hidden=!chooseFish;
  $('tradeFriendField').hidden=!starting;
  friend.disabled=!starting;
  if(starting)options(friend,friends.map(({name,seat})=>({label:name,value:seat})));
  if(chooseFish)options(fish,stock.map(entry=>({label:describe(entry),value:entry.id})));
  action.hidden=!chooseFish&&!confirm;
  action.disabled=changing;
  action.textContent=confirm?'Confirm swap':incoming?'Offer my fish':'Send offer';
  cancel.hidden=!active;cancel.disabled=changing;
  cancel.textContent=incoming?'Decline':'Cancel trade';
  $('tradeFishOut').textContent=active?.offered?describe(active.offered):'';
  $('tradeFishBack').textContent=active?.returned?describe(active.returned):'Waiting for a fish';
  $('tradeOfferDetails').hidden=!active?.offered;
  $('tradeOfferLabels').textContent=active?.role==='sender'?'You offer':active?.partner+' offers';
  $('tradeAnswerLabels').textContent=active?.role==='sender'?active.partner+' offers':'You offer';
  $('tradeNote').textContent=confirm?'Check both fish before you confirm the swap.'
   :incoming?(stock.length?'Offer a fish in return. The swap happens if your friend confirms.':'Catch a fish before you can make an offer.')
   :active?.status==='offered'?'Waiting for '+active.partner+' to offer a fish.'
   :active?.status==='review'?'Waiting for '+active.partner+' to confirm the swap.'
   :active?.status==='draft'?(hold?'Sending your offer…':'This offer was interrupted. Cancel it to start again.')
   :hold?'Checking your last trade…'
   :!canStart()?'Join a friend at the river to trade.'
   :!friends.length?'Trade with an Archerbox friend who joins your river.'
   :stock.length?'Pick a friend and one fish from your base.':'Catch a fish before you can trade.';
 }

 async function changeState(change){
  const {state,result}=await wallet.update(change,{durable:true});
  syncState(state);
  return result;
 }
 const send=body=>requestTrade(null,body).then(data=>data.trade);
 async function reconcile(next){
  const hold=wallet.state.tradeHold;
  if(next&&hold?.id===next.id){
   const fish=wallet.state.fish.find(entry=>entry.id===hold.fishId);
   const prepare=hold.role==='sender'&&next.status==='draft'?'publish':hold.role==='recipient'&&next.status==='offered'?'reply':null;
   if(prepare&&fish)next=await send({action:prepare,id:next.id,fish:{species:fish.species,trophy:fish.trophy}});
   if(next&&['closed','complete'].includes(next.status)){
    const result=await changeState(state=>settleFish(state,next));
    if(result?.ok){announce(result.message,4.5);feedback.textContent=result.message;}
   }
  }
  trade=next;render();
 }

 function refresh(){
  const hold=wallet.state.tradeHold,river=canStart()?room:null;
  if(polling||changing||(!river&&!hold))return;
  const query=new URLSearchParams();
  if(river)query.set('room',river);
  if(hold)query.set('trade',hold.id);
  polling=requestTrade(query).then(async data=>{
   friends=data.friends;
   await reconcile(data.trade);
  }).catch(error=>{
   if(panel.open)feedback.textContent=error.message;
  }).finally(()=>{polling=null;});
 }

 async function transact(work){
  if(changing)return;
  changing=true;feedback.textContent='';render();
  try{await polling;await work();}
  catch(error){feedback.textContent=error.message;}
  finally{changing=false;render();}
 }
 async function lockFish(next,fishId){
  try{
   const result=await changeState(state=>reserveFish(state,next,fishId));
   if(!result.ok)throw Error(result.message);
  }catch(error){
   if(next.status==='draft'){
    trade=next;
    try{trade=await send({action:'cancel',id:next.id});}catch{}
   }
   throw error;
  }
  await reconcile(next);
 }
 form.onsubmit=event=>{event.preventDefault();action.click();};
 action.onclick=()=>{
  const displayed=trade,fishId=Number(fish.value),target=Number(friend.value);
  void transact(async()=>{
   if(trade?.id!==displayed?.id||trade?.status!==displayed?.status)throw Error('The trade changed. Check the current offer.');
   if(trade?.status==='review'&&trade.role==='sender'&&wallet.state.tradeHold?.id===trade.id){
    await reconcile(await send({action:'confirm',id:trade.id}));
   }else if(trade?.status==='offered'&&trade.role==='recipient'){
    await lockFish(trade,fishId);
   }else if(canStart()&&friends.length&&fishId){
    const next=await send({action:'start',room,seat:target});
    await lockFish(next,fishId);
   }
  });
 };
 cancel.onclick=()=>{
  const id=trade?.id;
  if(id)void transact(async()=>{await reconcile(await send({action:'cancel',id}));});
 };
 button.onclick=()=>{
  onOpen();renderKey='';feedback.textContent='';panel.showModal();render();void refresh();
 };
 $('tradeClose').onclick=()=>panel.close();
 return {get open(){return panel.open;},render,refresh};
}

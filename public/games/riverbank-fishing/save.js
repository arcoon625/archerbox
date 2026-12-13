import {SAVE_KEY,LEGACY_SAVE_KEY,collectIncome,restoreSave} from './rules.js?v=fishtrade1';

export function riverWallet({storage=globalThis.localStorage,locks=globalThis.navigator?.locks}={}){
 let snapshot=restoreSave(null);
 let memoryOnly=false;
 const read=()=>{
  try{
   const raw=storage.getItem(SAVE_KEY)??storage.getItem(LEGACY_SAVE_KEY);
   return raw?restoreSave(JSON.parse(raw)):restoreSave(snapshot);
  }catch{return restoreSave(snapshot);}
 };
 function write(state,durable){
  try{storage.setItem(SAVE_KEY,JSON.stringify(state));}
  catch(error){
   if(durable)throw Error('Your browser could not save the trade. Check that game saves are enabled.');
   memoryOnly=true;
  }
  snapshot=state;
 }
 async function update(action=()=>null,{durable=false}={}){
  if(durable&&(!locks||memoryOnly))throw Error('Trading needs browser storage. Open Archerbox in a browser with game saves enabled.');
  const change=()=>{
   const state=memoryOnly?restoreSave(snapshot):read();
   const earned=collectIncome(state,Date.now());
   const result=action(state);
   if(!durable||result?.ok)write(state,durable);
   return {state,result,earned};
  };
  return locks?locks.request(LEGACY_SAVE_KEY,change):change();
 }
 return {update,get state(){return snapshot;}};
}

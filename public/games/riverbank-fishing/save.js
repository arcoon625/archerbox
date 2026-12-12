import {SAVE_KEY,collectIncome,restoreSave} from './rules.js?v=waters1';

export function riverWallet({storage=globalThis.localStorage,locks=globalThis.navigator?.locks}={}){
 let snapshot=restoreSave(null);
 let memoryOnly=false;
 const read=()=>{
  try{
   const raw=storage.getItem(SAVE_KEY);
   return raw?restoreSave(JSON.parse(raw)):restoreSave(snapshot);
  }catch{return restoreSave(snapshot);}
 };
 function write(state){
  snapshot=state;
  try{storage.setItem(SAVE_KEY,JSON.stringify(state));}catch{memoryOnly=true;}
 }
 async function update(action=()=>null){
  const change=()=>{
   const state=memoryOnly?restoreSave(snapshot):read();
   const earned=collectIncome(state,Date.now());
   const result=action(state);
   write(state);
   return {state,result,earned};
  };
  return locks?locks.request(SAVE_KEY,change):change();
 }
 return {update,get state(){return snapshot;}};
}

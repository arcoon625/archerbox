import {SPECIES} from './rules.js?v=fishtrade1';

export function reserveFish(state,trade,fishId){
 if(state.tradeHold)return {ok:false,message:'Finish your current trade first.'};
 const fish=state.fish.find(entry=>entry.id===fishId);
 if(!fish)return {ok:false,message:'That fish is no longer in your base.'};
 state.tradeHold={id:trade.id,role:trade.role,fishId};
 return {ok:true,fish};
}

export function settleFish(state,trade){
 const hold=state.tradeHold;
 if(!hold||hold.id!==trade?.id||hold.role!==trade.role)return {ok:false};
 if(trade.status==='closed'){
  delete state.tradeHold;
  return {ok:true,message:'Trade closed. You kept your fish.'};
 }
 if(trade.status!=='complete')return {ok:false};
 const index=state.fish.findIndex(fish=>fish.id===hold.fishId);
 const received=hold.role==='sender'?trade.returned:trade.offered;
 if(index<0||!Number.isInteger(received?.species)||!SPECIES[received.species])return {ok:false};
 const fish={id:++state.serial,species:received.species,trophy:received.trophy===true};
 state.fish[index]=fish;
 delete state.tradeHold;
 return {ok:true,message:'Trade complete! '+fishName(fish)+' is in your base.'};
}

export function fishName(fish){
 return (fish.trophy?'Trophy ':'')+SPECIES[fish.species].name;
}

import {emoteById} from '../avatar/emote-list.js?v=gameemotes1';

export const PLAY_EMOTE='archerbox:play-emote';
export const FRIEND_EMOTE='archerbox:friend-emote';

export function createRoomEmoteFeed(onEmote){
 const seen=new Map();
 return data=>{
  for(const record of data.emotes||[]){
   const player=data.players?.find(p=>p.seat===record.seat);
   const definition=emoteById(record.id);
   const age=Number(data.now)-record.startedAt;
   if(!player||player.you||!definition||!Number.isFinite(age)||age<0||age>=definition.duration*1000)continue;
   if((seen.get(record.seat)??0)>=record.startedAt)continue;
   seen.set(record.seat,record.startedAt);
   onEmote({id:definition.id,age,name:player.name,color:player.color,look:player.config?.look??null});
  }
 };
}

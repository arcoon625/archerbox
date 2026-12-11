import {emoteById} from '../public/avatar/emote-list.js';

const ended=room=>room.status==='finished'||room.status==='left';
export function playRoomEmote(room,player,{id,requestId},now){
 if(ended(room)||!Number.isSafeInteger(requestId)||requestId<=0||requestId<=(player.emoteSeq??0))return;
 const emote=emoteById(id);
 if(!emote)return;
 player.emoteSeq=requestId;
 if(player.emote&&now-player.emote.startedAt<800)return;
 player.emote={id,startedAt:now};
}
export function roomEmotes(room,now){
 if(ended(room))return [];
 return room.players.flatMap(({emote},seat)=>{
  if(!emote)return [];
  const age=now-emote.startedAt,duration=emoteById(emote.id)?.duration;
  return duration&&age>=0&&age<duration*1000?[{...emote,seat}]:[];
 });
}

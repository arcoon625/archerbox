import {emoteById} from '../avatar/emote-list.js?v=gameemotes1';
import {createEmotePlayer} from '../avatar/emotes.js?v=gameemotes1';
import {PLAY_EMOTE,FRIEND_EMOTE,createRoomEmoteFeed} from './room-emotes.js?v=gameemotes1';

const recent={you:null,friend:null};
const actors=new WeakMap();
const playbackNow=()=>performance.now()/1000;
let sendMatchEmote=null;

if(typeof window!=='undefined'&&window.parent!==window){
 window.addEventListener('message',event=>{
  if(event.origin!==location.origin||event.source!==window.parent||event.data?.type!==PLAY_EMOTE)return;
  const emote=emoteById(event.data.id);
  if(!emote)return;
  recent.you={id:emote.id,start:playbackNow()};
  sendMatchEmote?.(emote.id);
 });
}

export function connectGameEmotes(send){
 sendMatchEmote=send;
 const receive=createRoomEmoteFeed(emote=>{
  recent.friend={id:emote.id,start:playbackNow()-emote.age/1000};
  if(typeof window!=='undefined'&&window.parent!==window){
   window.parent.postMessage({type:FRIEND_EMOTE,...emote},location.origin);
  }
 });
 return {receive,stop(){
  if(sendMatchEmote===send)sendMatchEmote=null;
 }};
}

export function animateGameEmote(avatar,side='you',visible=true){
 if(!avatar?.userData.elbows)return false;
 let entry=actors.get(avatar);
 const cue=recent[side],time=playbackNow();
 if(!visible||!cue||time-cue.start>=emoteById(cue.id).duration){
  entry?.player.stop();
  if(entry)entry.cue=null;
  return false;
 }
 if(!entry){entry={player:createEmotePlayer(avatar),cue:null};actors.set(avatar,entry);}
 if(entry.cue!==cue){entry.cue=cue;entry.player.play(cue.id,cue.start);}
 return entry.player.update(time);
}

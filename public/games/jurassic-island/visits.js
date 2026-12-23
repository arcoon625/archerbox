import {connectMatch} from '../../multiplayer/client.js?v=parks1';
import {park} from './park.js?v=walk1';

export function visits(g,set,toggle,note){
 const $=id=>document.getElementById(id),picker=$('parks'),walk=$('walk');
 let room,host=0,started=false,prior='',connected=false;
 const walking=()=>!$('tour').hidden;
 const owner=()=>room?.seat===host;
 const name=id=>room.players[id].name;
 const levels=id=>id===room.seat?g.levels:room.match.actors[id].levels;
 function open(id){
  host=id;picker.value=String(id);
  const data=levels(host);
  prior=JSON.stringify(data);
  set.walk(true,0,{levels:data||park.map(()=>0)},room.seat);
  set.friends(room,host);
  walk.textContent='Manage mine';
  note(!data?'Waiting for '+name(host)+'…':owner()?'Welcome to your park':name(host)+'’s park · Look around!');
 }
 function receive(data){
  if(!data.controlling||!data.match?.actors)return;
  room=data;connected=true;
  if(!started){
   started=true;
   picker.replaceChildren(...data.players.map((p,index)=>new Option(p.name,String(index))));
   if(!walking())toggle();else{picker.hidden=false;open(0)}
  }
  const actors=data.match.actors;
  for(const a of actors){
   const guests=actors.filter(v=>v.online&&v.walking&&v.host===a.id).length;
   const text=(a.id===data.seat?'My park':name(a.id)+'’s park')+' · '+(levels(a.id)?.filter(Boolean).length??'…')+'/10'+(guests?' · '+guests+' here':'');
   if(picker.options[a.id].text!==text)picker.options[a.id].text=text;
  }
  if(!walking())return;
  if(JSON.stringify(levels(host))!==prior)open(host);
  set.friends(room,host);
 }
 picker.onchange=()=>{open(Number(picker.value));picker.blur()};
 $('leavePark').onclick=()=>net.leave();
 const net=connectMatch({
  game:'jurassic-island',startButton:'invite',resumeOnReload:true,
  input:()=>({...set.position(),walking:walking(),host,levels:g.levels}),
  onRoom:receive,
  onClosed:()=>{connected=false;note('Visit ended. Return to the lobby to invite again.');if(walking())toggle();picker.hidden=true},
 });
 return {
  enter(){if(!connected)return false;picker.hidden=false;open(host);return true},
  exit(){picker.hidden=true;host=room?.seat??0},
  inspect(i){
   if(!connected||owner())return false;
   const lv=levels(host)?.[i];
   note(park[i].name+' · '+(lv?'Habitat level '+lv:'Not hatched yet')+' · '+name(host));
   return true;
  }
 };
}

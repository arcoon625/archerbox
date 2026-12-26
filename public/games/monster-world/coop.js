import {createMatchTransport} from '../../multiplayer/transport.js?v=gameemotes1';
import {avatarSlot} from '../../avatar/world-avatar.js?v=playavatar1';
import {DEFAULT_LOOK} from '../../avatar/catalog.js';
import {group,weapon,shadow,T} from './art.js';
import {elevation} from './districts.js';
import {wrap,blade,dist} from './rules.js';

function nameTag(parent,name){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=82;
 const c=canvas.getContext('2d');
 c.fillStyle='#10122bec';c.beginPath();c.roundRect(4,4,504,74,26);c.fill();
 c.fillStyle='#78ffe3';c.font='900 45px system-ui';c.textAlign='center';c.fillText(name,256,57,485);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const tag=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}));
 tag.position.y=2.82;tag.scale.set(2.1,.34,1);parent.add(tag);
}
function teammate(scene,player){
 const root=group(scene),body=group(root),slot=avatarSlot(body,{scale:.86,pets:false});
 const model=slot.setLook(player.config?.look||DEFAULT_LOOK);
 const sword=weapon(body,true).root;
 nameTag(root,player.name);shadow(root,0,0,.48,.38);
 return {root,draw(h,t,dt){
  const snap=!root.visible||Math.hypot(root.position.x-h.p.x,root.position.z-h.p.z)>4;
  root.visible=true;
  const f=snap?1:1-Math.exp(-dt*21);
  root.position.x+=(h.p.x-root.position.x)*f;root.position.z+=(h.p.z-root.position.z)*f;
  root.position.y=elevation(root.position.z);
  body.rotation.y+=wrap(Math.PI-h.p.yaw-body.rotation.y)*f;
  slot.animate(t,h.walking);
  sword.visible=h.armed;
  if(!h.armed)return;
  const swing=Math.sin(Math.PI*h.swing);
  sword.scale.setScalar(.73+blade(h).stage*.27);
  sword.position.set(-.43+.38*swing,1.05,.44+.31*swing);
  sword.rotation.set(.56+swing*1.11,0,.25-.8*swing);
  if(model)model.userData.arms[0].rotation.x=-1.14-.45*swing;
 }};
}
export function teamConnection({id,scene,input,receive,problem}){
 const key='archerbox-match-client:'+id;
 let clientId=crypto.randomUUID();
 try{clientId=sessionStorage.getItem(key)||clientId;sessionStorage.setItem(key,clientId)}catch{}
 let serial=Date.now()*1000,last=null;
 const avatars=new Map();
 const net=createMatchTransport({id,clientId,input:()=>last?.controlling?input():{},onError:problem,
  onRoom(data){
   if(data.game!=='monster-world'){net.stop();problem('Open Monster World from its own invite.');return}
   last=data;
   receive(data);
  }
 });
 return {
  event(event,args={}){
   if(last?.controlling)net.command({action:'event',event,eventSeq:++serial,args});
  },
  claim(){net.command({action:'claim'})},
  leave(){
   net.stop();
   navigator.sendBeacon('/api/social/room/'+id,new Blob([JSON.stringify({action:'leave',clientId})],{type:'application/json'}));
   if(window===parent)location.assign('../../');
   else parent.postMessage({type:'archerbox:lobby'},location.origin);
  },
  render(p,t,dt){
   for(const h of last?.match.team||[]){
    if(h.seat===last.seat)continue;
    let obj=avatars.get(h.seat);
    if(!h.online||!h.launched||!h.hp||dist(p,h.p)<.72){
     if(obj)obj.root.visible=false;
     continue;
    }
    if(!obj){
     obj=teammate(scene,last.players[h.seat]);
     avatars.set(h.seat,obj);
    }
    obj.draw(h,t,dt);
   }
  }
 };
}

import {joystickVector} from './bearwatch/touch-controls.js?v=forest1';

const clampAxis=value=>Math.max(-1,Math.min(1,value));

export function readJoystick(stick,event,{square=false}={}){
 const thumb=stick.firstElementChild;
 const rect=stick.getBoundingClientRect();
 const travel=Math.max(1,(Math.min(rect.width,rect.height)-thumb.offsetWidth)/2-4);
 const dx=event.clientX-rect.left-rect.width/2;
 const dz=event.clientY-rect.top-rect.height/2;
 const radius=travel+6;
 const input=square?{x:clampAxis(dx/radius),z:clampAxis(dz/radius)}:joystickVector(dx,dz,radius,0);
 const scale=travel/Math.max(1,Math.hypot(input.x,input.z));
 thumb.style.transform=`translate(${input.x*scale}px,${input.z*scale}px)`;
 return input;
}

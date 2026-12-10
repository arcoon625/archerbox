import {THREE,mesh,oval,surface,sides} from './pet-forms.js';

function flatShape(group,points,mat,x,y,z){
 const shape=new THREE.Shape();
 points.forEach(([px,py],i)=>i?shape.lineTo(px,py):shape.moveTo(px,py));
 shape.closePath();
 return mesh(group,new THREE.ExtrudeGeometry(shape,{depth:.012,bevelEnabled:false}),mat,[x,y,z]);
}
function star(group,mat,x,y,z,r){
 return flatShape(group,Array.from({length:10},(_,i)=>{
  const a=i*Math.PI/5,d=i%2?r*.43:r;
  return [Math.sin(a)*d,Math.cos(a)*d];
 }),mat,x,y,z);
}
function ring(group,r,t,mat,y){
 const part=mesh(group,new THREE.TorusGeometry(r,t,12,48),mat,[0,y,0]);
 part.rotation.x=Math.PI/2;
 return part;
}
export function holidayHat(item){
 const g=new THREE.Group(),cloth=surface(item.color,'cotton'),detail=surface(item.accent,'metal');
 if(item.kind==='cloverhat'){
  const band=surface('#213129','leather'),leaf=surface('#9add72','metal');
  oval(g,cloth,[0,2.125,0],[.384,.05,.325]);
  mesh(g,new THREE.CylinderGeometry(.271,.247,.31,36),cloth,[0,2.31,0]).scale.z=.87;
  mesh(g,new THREE.CylinderGeometry(.254,.25,.058,32),band,[0,2.18,0]).scale.z=.88;
  mesh(g,new THREE.BoxGeometry(.092,.068,.018),detail,[0,2.18,.23]);
  mesh(g,new THREE.BoxGeometry(.065,.039,.02),band,[0,2.18,.239]);
  for(const [i,[x,y]] of [[-.04,0],[0,.034],[.04,0],[0,-.034]].entries()){
   const petal=oval(g,leaf,[.104+x,2.314+y,.224],[.037,.026,.012]);
   petal.rotation.z=i*Math.PI/2;
  }
  mesh(g,new THREE.CylinderGeometry(.006,.008,.07,9),leaf,[.086,2.262,.231]).rotation.z=-.57;
 }else if(item.kind==='pumpkinhat'){
  for(let i=0;i<9;i++){
   const a=i*Math.PI*2/9;
   const lobe=oval(g,cloth,[Math.sin(a)*.17,2.28,Math.cos(a)*.153],[.18,.24,.158]);
   lobe.rotation.y=a;
  }
  const shadow=surface('#3f2721','polymer');
  for(const side of sides)flatShape(g,[[-.055,-.035],[0,.06],[.055,-.035]],shadow,side*.091,2.305,.302);
  flatShape(g,[[-.13,.025],[-.064,-.014],[-.04,.009],[-.016,-.019],[.046,-.006],[.06,.012],[.123,.034],[.085,-.045],[-.065,-.051]],shadow,0,2.22,.306);
  mesh(g,new THREE.CylinderGeometry(.034,.046,.114,12),surface(item.accent,'cotton'),[.014,2.553,-.02]).rotation.z=-.25;
  oval(g,surface(item.accent,'cotton'),[.096,2.528,.015],[.08,.015,.042],.24);
 }else if(item.kind==='partyhat'){
  mesh(g,new THREE.ConeGeometry(.224,.51,40,1),cloth,[0,2.46,0]);
  ring(g,.215,.014,detail,2.212);
  oval(g,surface(item.accent,'cotton'),[0,2.725,0],[.062,.063,.062]);
  for(const [i,y] of [2.29,2.38,2.47,2.55].entries()){
   const r=.22*(2.715-y)/.51;
   for(let j=0;j<6;j++){
    const a=j*Math.PI/3+i*.7;
    oval(g,surface(j%2?'#f2bd8e':item.accent,'cotton'),[Math.sin(a)*r,y,Math.cos(a)*r],[.014,.015,.014]);
   }
  }
 }else{
  ring(g,.284,.027,detail,2.166);
  for(let i=-2;i<=2;i++){
   const a=i*.47,x=Math.sin(a)*.29,z=Math.cos(a)*.26,height=.27-Math.abs(i)*.06;
   const stem=mesh(g,new THREE.CylinderGeometry(.009,.017,height,7),cloth,[x,2.17+height*.48,z]);
   stem.rotation.z=-i*.14;
   star(g,detail,x+i*.025,2.235+height,z+.014,i===0?.09:.065);
  }
 }
 return g;
}

export function santaBear(group,item){
 const fur=surface(item.color,'cotton'),cream=surface('#fff9ee','cotton');
 const red=surface(item.accent,'cotton'),dark=surface('#222a2c','polymer'),pads=surface('#aa9b90','rubber');
 oval(group,fur,[0,.33,-.11],[.225,.222,.37]);
 oval(group,fur,[0,.37,.143],[.18,.19,.216]);
 oval(group,fur,[0,.33,-.44],[.09,.071,.105]);
 const legs=[];
 for(const [i,z] of [-.291,.162].entries())for(const side of sides){
  const leg=new THREE.Group();
  leg.position.set(side*.134,.30,z);
  group.add(leg);
  oval(leg,fur,[0,-.10,0],[.09,.158,.12]);
  oval(leg,fur,[0,-.239,.043],[.088,.057,.114]);
  for(let toe=-1;toe<=1;toe++)oval(leg,pads,[toe*.027,-.243,.142],[.008,.012,.015]);
  legs.push([leg,side*(i===0?-1:1)]);
 }
 const head=new THREE.Group();head.position.set(0,.465,.294);group.add(head);
 oval(head,fur,[0,0,0],[.178,.161,.16]);
 oval(head,cream,[0,-.055,.126],[.113,.082,.111]);
 oval(head,dark,[0,-.022,.214],[.055,.035,.025]);
 for(const side of sides){
  oval(head,fur,[side*.133,.103,-.035],[.067,.067,.055]);
  oval(head,pads,[side*.141,.105,.005],[.035,.032,.02]);
  oval(head,dark,[side*.071,.033,.132],[.023,.024,.014]);
  oval(head,cream,[side*.071-.004,.04,.146],[.006,.006,.005]);
 }
 const hat=new THREE.Group();hat.position.set(.004,.137,-.007);hat.rotation.z=-.16;head.add(hat);
 oval(hat,cream,[0,0,0],[.172,.037,.147]);
 const cone=mesh(hat,new THREE.ConeGeometry(.155,.24,28),red,[.025,.116,0]);cone.rotation.z=-.23;
 oval(hat,red,[.078,.198,.012],[.075,.062,.069],-.58);
 oval(hat,cream,[.129,.185,.028],[.049,.049,.049]);
 group.userData.petAnimate=(t,moving)=>{
  for(const [leg,sign] of legs)leg.rotation.x=moving?Math.sin(t*12)*sign*.36:0;
  head.rotation.y=Math.sin(t*1.5)*.15;
 };
}

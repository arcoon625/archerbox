import * as T from '../../vendor/three.module.js';

// Rings from the tail root to the tip of the snout. The two radii and offset
// define the fish's lateral silhouette and cross section, including its head.
const forms={
 perch:{length:1,shape:[[.058,.051,-.007],[.10,.083,0],[.235,.151,.035],[.34,.181,.018],[.365,.183,.008],[.303,.16,.027],[.225,.126,.047],[.12,.089,.02],[.032,.032,.003]],eye:.57,dorsal:1.06,tail:.28},
 trout:{length:1.08,shape:[[.058,.049,0],[.097,.076,0],[.185,.118,0],[.256,.153,0],[.293,.171,.015],[.256,.161,.007],[.201,.135,.025],[.119,.085,.017],[.036,.029,.011]],eye:.61,dorsal:.64,tail:.31},
 pike:{length:1.21,shape:[[.041,.032,-.01],[.105,.071,0],[.156,.095,.017],[.183,.119,.015],[.208,.141,.009],[.205,.143,0],[.168,.105,.034],[.079,.058,.002],[.037,.042,.006]],eye:.50,dorsal:.46,tail:.25},
 koi:{length:.98,shape:[[.061,.041,0],[.11,.074,0],[.228,.136,.012],[.319,.175,0],[.332,.202,-.024],[.279,.173,0],[.197,.132,.025],[.105,.082,.008],[.04,.042,-.012]],eye:.61,dorsal:.69,tail:.31},
 sturgeon:{length:1.20,shape:[[.043,.038,-.017],[.105,.07,0],[.157,.118,.019],[.233,.171,.019],[.243,.183,.008],[.194,.166,.005],[.142,.129,-.021],[.083,.075,-.04],[.026,.035,-.046]],eye:.43,dorsal:.40,tail:.31},
 eel:{length:1.32,shape:[[.025,.022,0],[.048,.04,0],[.083,.055,0],[.105,.071,0],[.119,.085,-.006],[.119,.09,0],[.105,.092,.018],[.079,.073,.009],[.023,.037,.006]],eye:.67,dorsal:.16,tail:.11},
 catfish:{length:1.09,shape:[[.042,.043,0],[.087,.067,0],[.155,.109,.032],[.229,.168,.014],[.264,.215,.003],[.251,.214,.018],[.194,.209,.003],[.119,.143,-.023],[.047,.084,-.037]],eye:.58,dorsal:.55,tail:.26}
};
function at(form,x){
 const t=T.MathUtils.clamp((x+1)*4,0,8),a=Math.floor(t),b=Math.min(8,a+1),u=t-a;
 const profile=form.shape,p=profile[a],q=profile[b],before=profile[Math.max(0,a-1)],after=profile[Math.min(8,b+1)];
 return p.map((value,i)=>{
  const m=(q[i]-before[i])*.5,n=(after[i]-value)*.5;
  return (2*u*u*u-3*u*u+1)*value+(u*u*u-2*u*u+u)*m+(-2*u*u*u+3*u*u)*q[i]+(u*u*u-u*u)*n;
 });
}
function texture(species){
 const canvas=document.createElement('canvas');canvas.width=384;canvas.height=192;
 const ctx=canvas.getContext('2d'),color=new T.Color(species.color),dark=new T.Color(species.back);
 const belly=color.clone().lerp(new T.Color(0xeae1c6),.67);
 const gradient=ctx.createLinearGradient(0,0,0,192);
 for(const [t,shade] of [[0,color],[.25,belly],[.5,color],[.75,dark],[1,color]])gradient.addColorStop(t,shade.getStyle());
 ctx.fillStyle=gradient;ctx.fillRect(0,0,384,192);
 let seed=(species.id+7)*113;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 if(species.pattern==='bars'||species.pattern==='patches'){
  const patches=species.pattern==='patches';
  for(let i=0;i<(patches?17:12);i++){
   const x=41+random()*225,y=26+random()*162;
   ctx.fillStyle=i%3===0?belly.getStyle():dark.getStyle();
   ctx.globalAlpha=patches?.49:.25;
   ctx.beginPath();ctx.ellipse(x,y,patches?13+random()*40:5+random()*9,15+random()*27,random()*.31,0,Math.PI*2);ctx.fill();
  }
 }
 if(species.pattern==='spots'){
  ctx.globalAlpha=.42;ctx.fillStyle=dark.getStyle();
  for(let i=0;i<290;i++){
   const x=24+random()*288,y=65+random()*118,r=.7+random()*2.8;
   ctx.beginPath();ctx.ellipse(x,y,r*1.39,r,0,0,Math.PI*2);ctx.fill();
  }
 }
 if(species.pattern==='silver'||species.pattern==='ribbon'){
  for(const y of [6,90,186]){
   const line=ctx.createLinearGradient(0,y-8,0,y+8);
   line.addColorStop(0,'#fff4e400');line.addColorStop(.48,species.pattern==='silver'?'#e8edc976':'#f1b09387');line.addColorStop(1,'#fff4e400');
   ctx.fillStyle=line;ctx.globalAlpha=.85;ctx.fillRect(7,y-8,336,16);
  }
 }
 ctx.globalAlpha=1;
 const smooth=['eel','catfish'].includes(species.form);
 for(let y=0;y<192;y+=5)for(let x=8;x<310;x+=7){
  if(smooth&&random()>.15)continue;
  const px=x+(y%2)*3,py=y+(random()-.5)*1.7;
  ctx.strokeStyle=smooth?'#f4efd720':'#f7eedb32';ctx.lineWidth=.83;
  ctx.beginPath();ctx.moveTo(px-2,py-2);ctx.quadraticCurveTo(px+4,py,px-2,py+2);ctx.stroke();
  ctx.strokeStyle='#2630282b';ctx.lineWidth=.66;
  ctx.beginPath();ctx.moveTo(px-1,py-2);ctx.quadraticCurveTo(px+5,py,px-1,py+2);ctx.stroke();
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 return map;
}
function bodyGeometry(form){
 const steps=48,sides=30,positions=[],uv=[],indices=[];
 for(let ring=0;ring<=steps;ring++){
  const u=ring/steps,x=u*2-1,[ry,rz,center]=at(form,x);
  for(let side=0;side<=sides;side++){
   const v=side/sides,a=v*Math.PI*2;
   positions.push(x*form.length,center+Math.sin(a)*ry,Math.cos(a)*rz);
   uv.push(u,v);
   if(ring<steps&&side<sides){
    const i=ring*(sides+1)+side,j=i+sides+1;
    indices.push(i,j,i+1,j,j+1,i+1);
   }
  }
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
}
function shell(root,material,x,y,z,sx,sy,sz){
 const part=new T.Mesh(new T.SphereGeometry(1,12,8),material);
 part.position.set(x,y,z);part.scale.set(sx,sy,sz);root.add(part);return part;
}
function curve(root,points,material,radius=.008){
 const spline=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
 const object=new T.Mesh(new T.TubeGeometry(spline,12,radius,5,false),material);
 root.add(object);
}
function fin(root,points,baseColor){
 const positions=points.flat(),indices=[],colors=[];
 const base=new T.Color(baseColor),dark=base.clone().multiplyScalar(.65);
 for(const [i] of points.entries())colors.push(...(i===0||i%4===0?dark:base).toArray());
 for(let i=1;i<points.length-1;i++)indices.push(0,i,i+1);
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geometry.setIndex(indices);geometry.computeVertexNormals();
 const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.64,transparent:true,opacity:.85});
 const web=new T.Mesh(geometry,material);root.add(web);
 const rays=[];
 for(let i=1;i<points.length-1;i++)rays.push(...points[0],...points[i]);
 const details=new T.BufferGeometry();details.setAttribute('position',new T.Float32BufferAttribute(rays,3));
 root.add(new T.LineSegments(details,new T.LineBasicMaterial({color:base.clone().lerp(new T.Color(0xf3e6cf),.42),transparent:true,opacity:.43,depthWrite:false})));
}
export function makeFish(species,size=1){
 const root=new T.Group(),form=forms[species.form];
 root.name=species.name;root.scale.setScalar(size);
 const skin=new T.MeshStandardMaterial({map:texture(species),roughness:.32,metalness:.07});
 root.add(new T.Mesh(bodyGeometry(form),skin));
 const detail=new T.MeshStandardMaterial({color:species.back,roughness:.57});
 const iris=new T.MeshStandardMaterial({color:0xbcb48e,roughness:.31});
 const pupil=new T.MeshStandardMaterial({color:0x172126,roughness:.15});
 const glint=new T.MeshBasicMaterial({color:0xfff5e1});
 const close=species.form==='eel'?.038:.055;
 for(const side of [-1,1]){
  const eye=form.eye,[radius,height,center]=at(form,eye),eyeX=eye*form.length,z=height*.87,y=center+radius*.41;
  shell(root,iris,eyeX,y,side*z,close,close*.91,.032);
  shell(root,pupil,eyeX+.012,y+.003,side*(z+.024),close*.61,close*.69,.014);
  shell(root,glint,eyeX+.026,y+.018,side*(z+.037),.011,.011,.005);
  const gillX=eye-.22,[gy,gz,go]=at(form,gillX);
  curve(root,[[gillX*form.length,go+gy*.77,gz*.67*side],[(gillX-.083)*form.length,go+.031,(gz+.008)*side],
   [(gillX+.045)*form.length,go-gy*.66,gz*.81*side]],detail,species.form==='eel'?.0035:.006);
  const length=form.length;
  curve(root,[[length*.67,-.052,side*.079],[length*.83,-.043,side*.068],[length*.983,-.025,side*.043]],detail,.006);
  if(species.form==='catfish'||species.form==='sturgeon'){
   for(let ray=0;ray<2;ray++)curve(root,[[length*.93,-.026,side*.077],[length*(.89-ray*.09),-.054-ray*.028,side*(.16+ray*.035)],
    [length*(.70-ray*.055),-.082-ray*.038,side*(.235+ray*.06)]],detail,.005);
  }
  const pectoral=new T.Group();root.add(pectoral);pectoral.position.set(.28*length,-.066,side*.112);
  fin(pectoral,[[0,0,0],[-.11,-.012,side*.11],[-.23,-.074,side*.16],[-.22,-.126,side*.098],
   [-.16,-.165,side*.048],[-.107,-.109,0]],species.fin);
  pectoral.name=side<0?'Left fin':'Right fin';
 }
 const dorsalX=species.form==='pike'?-.58:species.form==='eel'?-.46:-.085;
 const [height,,offset]=at(form,dorsalX),dorsalY=height+offset-.012,h=form.dorsal;
 fin(root,[[dorsalX*form.length,dorsalY,0],[(dorsalX+.24)*form.length,dorsalY+.014,0],
  [(dorsalX+.15)*form.length,dorsalY+h*.15,.009],[(dorsalX+.011)*form.length,dorsalY+h*.27,0],
  [(dorsalX-.126)*form.length,dorsalY+h*.12,0],[(dorsalX-.27)*form.length,dorsalY-.04,0]],species.fin);
 if(species.form==='sturgeon'){
  for(let i=0;i<8;i++){
   const x=-.69+i*.141,[ry,rz,cy]=at(form,x);
   shell(root,detail,x*form.length,ry+cy-.009,0,.038,.029,.026);
   for(const side of [-1,1])shell(root,detail,x*form.length,cy+.06,side*rz*.91,.037,.026,.018);
  }
 }
 const tail=new T.Group();tail.position.x=-form.length*.946;root.add(tail);
 const t=form.tail,span=species.form==='eel'?.29:.44,upper=species.form==='sturgeon'?1.24:1;
 fin(tail,[[.025,0,0],[-span*.47,t*.48,.003],[-span*.89,t*.92*upper,.009],[-span,t*upper,0],
  [-span*.86,t*.63,0],[-span*.62,.008,0],[-span*.91,-t*.62,0],[-span,-t*.85,0],
  [-span*.65,-t*.57,0],[-span*.23,-t*.19,0]],species.fin);
 const fins=[root.getObjectByName('Left fin'),root.getObjectByName('Right fin')];
 function swim(time,strength=1){
  tail.rotation.y=Math.sin(time*(species.form==='eel'?8.8:6.8))*.29*strength;
  fins.forEach((fin,i)=>{fin.rotation.x=Math.sin(time*5.1+i*Math.PI)*.21*strength;});
 }
 function dispose(){
  root.removeFromParent();skin.map.dispose();
  const materials=new Set();
  root.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)materials.add(o.material);});
  materials.forEach(material=>material.dispose());
 }
 return {root,swim,dispose};
}

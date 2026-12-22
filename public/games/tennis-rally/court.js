import {tag} from '../../avatar/bot.js'
import * as T from '../../vendor/three.module.js';
import {avatarSlot,readSavedLook} from '../../avatar/world-avatar.js?v=playavatar1';
import {COURT, SURFACES} from './rules.js';
import {makeStadium} from './stadium.js?v=stadium1';

const palettes=[
  {sky:'#89c5df',fog:'#afcfdf',ground:'#628c72',sun:'#fff0d2'},
  {sky:'#edb095',fog:'#eec6ab',ground:'#9c825d',sun:'#ffe0c0'},
  {sky:'#93bbc9',fog:'#b3cbbd',ground:'#537b47',sun:'#f4f0d9'},
];
const seed=i=>{const n=Math.sin(i*51.78+17.6)*49741.117;return n-Math.floor(n);};
const vec=(x,y,z)=>new T.Vector3(x,y,z);
const hillCenters=[-31,-16,6,25,44],runoffDepth=34.4;

function texture(surface,edge=false){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=1024;
  const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height,colors=SURFACES[surface];
  ctx.fillStyle=edge?(surface===2?'#4b7146':colors.outside):colors.color;ctx.fillRect(0,0,w,h);
  if(surface===2){
    const depth=edge?runoffDepth:COURT.baseline*2,stripe=2.15;
    for(let i=Math.floor(-depth/2/stripe);i*stripe<depth/2;i++){
      const y=(i*stripe+depth/2)*h/depth;
      ctx.fillStyle=i%2?'#dfefbd16':'#152b2014';
      ctx.fillRect(0,y,w,stripe*h/depth+.05);
    }
    if(!edge){
      for(const y of [25,97,h-100,h-35]){
        for(let x=0;x<w;x+=19){
          const noise=seed(x+y),a=.026+noise*.063;
          ctx.fillStyle='rgba(187,166,112,'+a+')';ctx.beginPath();
          ctx.ellipse(x,y+noise*30,10+noise*14,3+noise*13,-.32,0,2*Math.PI);ctx.fill();
        }
      }
    }
  }
  for(let i=0;i<17800;i++){
    const light=i%4===0,x=seed(i)*w,y=seed(i+.31)*h;
    ctx.fillStyle=light?'#fff1dd13':'#182a2815';
    if(surface===2)ctx.fillRect(x,y,.5+seed(i+.6)*.65,1.4+seed(i+.8)*2.5);
    else if(surface===1)ctx.fillRect(x,y,.7+seed(i+.6)*2,.8+seed(i+.8)*2);
    else ctx.fillRect(x,y,.8+seed(i+.6)*1.4,.9+seed(i+.8)*1.3);
  }
  if(surface===1&&!edge){
    for(let i=0;i<64;i++){
      const sign=i%2?1:-1,x=100+seed(i+8)*310,y=(sign>0?h-100:0)+seed(i+.4)*100;
      ctx.strokeStyle=i%3?'#f6bf9029':'#70382825';ctx.lineWidth=.7+seed(i+.75)*1.8;ctx.beginPath();
      ctx.moveTo(x,y);ctx.quadraticCurveTo(x+8,y+sign*6,x+12+seed(i+.9)*22,y+sign*4);ctx.stroke();
    }
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}

function letters(label){
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=128;
  const ctx=canvas.getContext('2d');
  ctx.font='850 55px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fcf5e1';
  ctx.fillText(label,384,64,727);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  return map;
}

export function makeCourt(surface){
  const look=palettes[surface],court=SURFACES[surface],scene=new T.Scene();
  scene.background=new T.Color(look.sky);scene.fog=new T.Fog(look.fog,43,106);
  const materials=new Map();
  const geometries={
    box:new T.BoxGeometry(),ball:new T.SphereGeometry(1,17,11),
    tube:new T.CylinderGeometry(1,1,1,18),cone:new T.ConeGeometry(1,1,7),
  };
  function material(color){
    if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.76}));
    return materials.get(color);
  }
  function shape(parent,key,color,x,y,z,w,h,d,shade=false){
    const mesh=new T.Mesh(geometries[key],material(color));
    mesh.position.set(x,y,z);mesh.scale.set(w,h,d);
    mesh.castShadow=shade;mesh.receiveShadow=shade;
    parent.add(mesh);
    return mesh;
  }
  const box=(parent,color,x,y,z,w,h,d,s)=>shape(parent,'box',color,x,y,z,w,h,d,s);
  const sphere=(parent,color,x,y,z,w,h,d,s)=>shape(parent,'ball',color,x,y,z,w,h,d,s);
  const cylinder=(parent,color,x,y,z,r,h,s)=>shape(parent,'tube',color,x,y,z,r,h,r,s);
  function rod(parent,color,from,to,radius,shadow=false){
    const v=new T.Vector3().subVectors(to,from),c=from.clone().lerp(to,.5);
    const mesh=cylinder(parent,color,c.x,c.y,c.z,radius,v.length(),shadow);
    mesh.quaternion.setFromUnitVectors(vec(0,1,0),v.normalize());
    return mesh;
  }
  function sign(label,x,y,z,width){
    const mesh=new T.Mesh(new T.PlaneGeometry(width,width/6),new T.MeshBasicMaterial({
      map:letters(label),transparent:true,depthWrite:false,
    }));
    mesh.position.set(x,y,z);scene.add(mesh);
  }
  function lines(points,color,opacity=1){
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
    const mesh=new T.LineSegments(geometry,new T.LineBasicMaterial({color,transparent:opacity<1,opacity}));
    scene.add(mesh);
  }

  const dome=new T.HemisphereLight('#e2f1ff','#686c59',1.65);
  const sun=new T.DirectionalLight(look.sun,2.38);
  sun.position.set(-15,20,9);sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-19,right:19,top:22,bottom:-22,far:69});
  sun.shadow.mapSize.set(1536,1536);sun.shadow.normalBias=.022;sun.shadow.bias=-.00028;
  const fill=new T.DirectionalLight('#cbdfea',.30);fill.position.set(7,9,-15);
  scene.add(dome,sun,fill);

  box(scene,look.ground,0,-.36,0,133,.28,104);
  const stadium=makeStadium(surface);scene.add(stadium.root);
  const runoff=new T.Mesh(new T.PlaneGeometry(19.78,runoffDepth),new T.MeshStandardMaterial({map:texture(surface,true),roughness:.92}));
  runoff.rotation.x=-Math.PI/2;runoff.receiveShadow=true;scene.add(runoff);
  const green=new T.Mesh(new T.PlaneGeometry(COURT.doubles*2,COURT.baseline*2),
    new T.MeshStandardMaterial({map:texture(surface),roughness:.9}));
  green.position.y=.011;green.rotation.x=-Math.PI/2;green.receiveShadow=true;scene.add(green);
  const white='#f5f4e6';
  for(const x of [-COURT.doubles,-COURT.singles,COURT.singles,COURT.doubles]){
    box(scene,white,x,.021,0,.052,.012,COURT.baseline*2+.05);
  }
  for(const end of [-1,1]){
    box(scene,white,0,.021,end*COURT.baseline,COURT.doubles*2,.012,.064);
    box(scene,white,0,.021,end*COURT.service,COURT.singles*2,.012,.052);
    box(scene,white,0,.021,end*(COURT.baseline-.135),.052,.012,.29);
  }
  box(scene,white,0,.022,0,.052,.012,COURT.service*2);

  const half=5.8,netHeight=x=>COURT.net+.14*(x/half)**2;
  const net=[];
  for(let i=0;i<=112;i++){
    const x=(i/112*2-1)*half;
    net.push(x,.035,0,x,netHeight(x),0);
  }
  for(let j=1;j<12;j++)for(let i=0;i<26;i++){
    const a=(i/26*2-1)*half,b=((i+1)/26*2-1)*half;
    net.push(a,.035+(netHeight(a)-.035)*j/12,0,b,.035+(netHeight(b)-.035)*j/12,0);
  }
  lines(net,'#21363c',.8);
  for(let i=0;i<16;i++){
    const a=(i/16*2-1)*half,b=((i+1)/16*2-1)*half;
    rod(scene,'#fffae6',vec(a,netHeight(a),0),vec(b,netHeight(b),0),.031);
  }
  for(const x of [-half,half]){
    cylinder(scene,'#325568',x,.57,0,.071,1.14,true);
    cylinder(scene,'#d8ded4',x,1.13,0,.084,.07);
    cylinder(scene,'#71827d',x,.033,0,.138,.062);
  }
  rod(scene,white,vec(0,.014,0),vec(0,COURT.net,0),.014);

  sign(court.name.toUpperCase(),0,.62,-17.145,9.4);

  if(surface===0){
    box(scene,'#589bae',0,-.23,-43,112,.13,48);
    box(scene,'#849681',0,-.105,-20.1,41,.15,5.2);
    box(scene,'#729167',0,-.07,-52.2,117,.28,24);
    for(const x of hillCenters){
      sphere(scene,'#73976f',x,-.37,-53,15.5,2.6,10.2);
    }
    for(let i=0;i<34;i++){
      const x=(i-17)*2.5,z=-34-seed(i)*15;
      box(scene,i%3?'#75b4c4':'#d8ddc6',x,-.155,z,1.7+seed(i+.1)*8,.013,.036);
    }
  }else{
    const clay=surface===1;
    const clubX=-25.5,clubZ=-31;
    box(scene,clay?'#c8aa89':'#c6d2c7',clubX,1.65,clubZ,11,3.3,4.6);
    box(scene,clay?'#945139':'#386552',clubX,3.43,clubZ,11.5,.54,4.96);
    for(let i=0;i<4;i++)box(scene,clay?'#6b634c':'#59766c',clubX-3.6+i*2.4,1.62,clubZ+2.33,1.23,1.32,.092);
  }
  for(let i=0;i<25;i++){
    const x=(i-12)*2.65+(seed(i+.68)-.5)*2.0,z=(surface===0?-42:-27)-seed(i+25)*13.5,h=1.75+seed(i)*4.15;
    const base=surface===0?Math.max(.05,...hillCenters.map(center=>
      -.37+2.6*Math.sqrt(Math.max(0,1-((x-center)/15.5)**2-((z+53)/10.2)**2)))):0;
    cylinder(scene,'#68634e',x,base+h*.31,z,.07+h*.013,h*.62);
    const leaf=surface===1?['#465b4c','#596950','#68805d']:['#4b7352','#58805b','#688a5d','#7a935e'];
    if(surface===1){
      for(let level=0;level<3;level++){
        const w=h*(.21-level*.035);
        shape(scene,'cone',leaf[(i+level)%leaf.length],x,base+h*(.51+level*.18),z,w,h*.61,w*.89);
      }
    }else{
      for(let crown=0;crown<4;crown++){
        const a=crown*Math.PI/2+seed(i+.37);
        const spread=h*(.15+seed(i+crown+.11)*.11);
        sphere(scene,leaf[(i+crown)%leaf.length],x+Math.cos(a)*spread,base+h*(.69+seed(crown+i+.9)*.24),z+Math.sin(a)*spread,
          h*(.20+seed(i+crown)*.093),h*(.28+seed(i+crown+.2)*.16),h*.25);
      }
    }
  }
  const racketGeo=new T.TorusGeometry(.178,.018,8,36);
  function avatar(shirt, trim, skin, hair, player=false){
    const root=new T.Group();scene.add(root);
    const body=new T.Group();body.position.y=.96;root.add(body);
    sphere(body,shirt,0,.31,0,.304,.391,.188,true);
    sphere(body,'#e9e0d3',0,.05,0,.272,.162,.169,true);
    sphere(body,trim,0,.595,0,.147,.052,.12);
    cylinder(body,skin,0,.667,0,.078,.13,true);
    const head=new T.Group();head.position.set(0,.818,.03);body.add(head);
    sphere(head,skin,0,0,0,.149,.198,.143,true);
    sphere(head,hair,0,.078,-.012,.155,.138,.145,true);
    box(head,trim,0,.056,.135,.269,.051,.155);
    tag(root,player?null:8,2.44,2.5);avatarSlot(head,{scale:.71,y:-1.95*.71,headOnly:true}).setLook(player?readSavedLook():{cpuId:8});
    const legs=[-1,1].map(side=>{
      const group=new T.Group();group.position.set(side*.135,.95,0);root.add(group);
      sphere(group,'#e5dfd4',0,-.132,0,.123,.193,.133,true);
      rod(group,skin,vec(0,-.20,.012),vec(0,-.690,-.015),.076,true);
      cylinder(group,'#f3efdc',0,-.732,-.014,.082,.155);
      sphere(group,trim,0,-.84,.074,.102,.072,.181,true);
      return group;
    });
    const arms=[-1,1].map(side=>{
      const group=new T.Group();group.position.set(side*.269,.50,.013);body.add(group);
      sphere(group,shirt,0,-.02,0,.129,.131,.118,true);
      rod(group,skin,vec(0,-.085,0),vec(side*.075,-.25,.053),.061,true);
      rod(group,skin,vec(side*.075,-.25,.053),vec(side*.099,-.41,.14),.049,true);
      sphere(group,skin,side*.099,-.416,.14,.065,.065,.066,true);
      return group;
    });
    const grip=arms[1],racket=new T.Group();
    racket.position.set(.098,-.414,.151);racket.rotation.set(-.18,.06,-.77);grip.add(racket);
    rod(racket,'#20343e',vec(0,-.073,0),vec(0,.325,0),.031,true);
    const frame=new T.Mesh(racketGeo,material(trim));
    frame.position.y=.49;frame.scale.set(1,1.27,.87);frame.castShadow=true;racket.add(frame);
    for(let i=-3;i<=3;i++){
      const n=i*.043,k=Math.sqrt(1-(n/.171)**2);
      rod(racket,'#dae0d6',vec(n,.49-.21*k,0),vec(n,.49+.21*k,0),.0038);
      rod(racket,'#dae0d6',vec(-.164*k,.49+n*1.15,0),vec(.164*k,.49+n*1.15,0),.0038);
    }
    return {root,body,legs,arms};
  }
  const players=[avatar('#216ea2','#dbfa8c','#b78561','#332b2a',true),avatar('#cc5145','#faf4d8','#e2ac87','#4a2f22')];
  const ball=sphere(scene,'#ddef54',0,0,0,.105,.105,.105,true);
  const ballShadow=cylinder(scene,'#55744a',0,.023,0,.126,.009);
  const mark=new T.Mesh(new T.TorusGeometry(.265,.024,7,32).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:'#fce77f',opacity:.72,transparent:true}));
  scene.add(mark);
  const trail=Array.from({length:4},(_,i)=>sphere(scene,'#e7ee8f',0,0,0,.056-i*.01,.056-i*.01,.056-i*.01));

  function update(game, target, marks, opponent){
    stadium.update(game,opponent);
    for(const [i,state] of game.players.entries()){
      const model=players[i], speed=Math.hypot(state.vx,state.vz);
      model.root.position.set(state.x,.006,state.z);
      model.root.rotation.y=i===0?Math.PI:0;
      const stride=Math.sin(game.time*11+i*1.8)*Math.min(.52,speed*.086);
      model.legs[0].rotation.x=stride;model.legs[1].rotation.x=-stride;
      model.body.rotation.z=state.vx*.016*(i?1:-1);
      model.body.rotation.x=-.045-speed*.017;
      model.arms[0].rotation.x=-.24+stride*.31;
      model.arms[1].rotation.x=state.swing>0?-1.05-state.swing*2:-.48-stride*.29;
      model.arms[1].rotation.z=state.swing>0?(state.lob?.83:.98)*Math.sin(state.swing*5):.16;
    }
    const live=game.ball;
    const ready=game.phase==='serve'?game.players[game.server]:null;
    ball.visible=Boolean(live||ready);
    if(live)ball.position.set(live.x,live.y,live.z);
    else if(ready)ball.position.set(ready.x-.26,.82,ready.z+(game.server===0?-.13:.13));
    ballShadow.visible=Boolean(live);
    if(live)ballShadow.position.set(live.x,.023,live.z);
    for(const [i,item] of trail.entries()){
      const dt=(i+1)*.022;
      item.visible=Boolean(live&&live.age>dt);
      if(live)item.position.set(live.x-live.vx*dt,Math.max(.11,live.y-live.vy*dt),live.z-live.vz*dt);
    }
    const spot=live&&!live.bounces&&live.hitter===1?{x:live.targetX,z:live.targetZ}:target;
    mark.visible=Boolean(marks&&spot&&(game.phase==='serve'||live&&!live.bounces));
    if(spot)mark.position.set(spot.x,.029,spot.z);
  }

  function dispose(){
    const done=new Set();
    scene.traverse(item=>{
      if(item.isInstancedMesh)item.dispose();
      for(const asset of [item.geometry,item.material?.map,item.material,item.shadow]){
        if(asset?.dispose&&!done.has(asset)){done.add(asset);asset.dispose();}
      }
    });
  }
  return {scene,update,dispose};
}

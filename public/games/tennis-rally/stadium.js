import * as T from '../../vendor/three.module.js';
import {scoring, SURFACES} from './rules.js';

const themes=[
  {concrete:'#788d8e',nosing:'#b7c2c1',seat:'#34576e',seatAlt:'#3a6579',wall:'#143542',trim:'#358f9b',roof:'#cad9db',steel:'#42545b',glass:'#527c8b',deck:'#8faaa5'},
  {concrete:'#ad9381',nosing:'#cfb5a0',seat:'#723e36',seatAlt:'#965c49',wall:'#55332f',trim:'#c88a65',roof:'#a75d4d',steel:'#675347',glass:'#ad8f7e',deck:'#a78d79'},
  {concrete:'#849487',nosing:'#b4bdac',seat:'#234e43',seatAlt:'#3d6651',wall:'#173d35',trim:'#73996e',roof:'#d4d6ba',steel:'#4c655a',glass:'#729182',deck:'#929e8d'},
];
const skin=['#6c4332','#8d5c45','#ba825f','#e0ac89','#d49772','#a66c59'];
const hair=['#241d1b','#332d25','#64412e','#827064','#9c7548'];
const shirts=['#dbe5e5','#273b4d','#a5b4b5','#d4ad7b','#7490a7','#526d59','#a35a54','#e7dfcd','#5b626b'];
const random=i=>{const n=Math.sin(i*42.68+7.24)*49371.342;return n-Math.floor(n);};

function makeBoard(surface){
  if(typeof document==='undefined')return {map:null,update(){}};
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=332;
  const ctx=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  let previous='';
  function update(game,opponent='CPU'){
    const {left,right}=scoring(game),key=[left,right,...game.games,...game.sets,game.server,game.practice,opponent].join('/');
    if(key===previous)return;
    previous=key;
    ctx.fillStyle='#091923';ctx.fillRect(0,0,768,332);
    ctx.fillStyle=themes[surface].trim;ctx.fillRect(0,0,768,9);
    ctx.textAlign='left';ctx.font='bold 31px Arial';ctx.fillStyle='#eaf0ef';ctx.fillText(game.practice?'PRACTICE':SURFACES[surface].name.toUpperCase(),31,56,700);
    ctx.textAlign='center';ctx.font='bold 20px Arial';ctx.fillStyle='#b7c9cc';
    ['SETS','GAMES','PTS'].forEach((label,i)=>ctx.fillText(label,463+i*120,109));
    const names=['YOU',opponent.toUpperCase()];
    for(const [side,points] of [left,right].entries()){
      const y=131+side*91;
      ctx.fillStyle=side?'#19343e':'#234552';ctx.fillRect(22,y,724,80);
      ctx.fillStyle='#f0f1ea';ctx.textAlign='left';ctx.font='bold 33px Arial';ctx.fillText(names[side],65,y+51);
      if(game.server===side){ctx.fillStyle='#e9ed89';ctx.beginPath();ctx.arc(43,y+39,6,0,Math.PI*2);ctx.fill();}
      ctx.fillStyle='#eff4e9';ctx.textAlign='center';ctx.font='bold 39px monospace';
      [game.sets[side],game.games[side],points].forEach((value,i)=>ctx.fillText(String(value),463+i*120,y+53));
    }
    map.needsUpdate=true;
  }
  return {map,update};
}

export function makeStadium(surface){
  const look=themes[surface],root=new T.Group();
  root.name='Tennis stadium';
  const geometry={
    box:new T.BoxGeometry(1,1,1),
    round:new T.SphereGeometry(1,9,6),
    cylinder:new T.CylinderGeometry(1,1,1,10),
  };
  const parts={box:[],round:[],cylinder:[]},movingArms=[],transform=new T.Object3D();
  const up=new T.Vector3(0,1,0);
  function add(shape,color,x,y,z,w,h,d,yaw=0){
    transform.position.set(x,y,z);transform.rotation.set(0,yaw,0);transform.scale.set(w,h,d);transform.updateMatrix();
    const entry={color,matrix:transform.matrix.clone()};
    parts[shape].push(entry);
    return entry;
  }
  const box=(color,x,y,z,w,h,d,yaw=0)=>add('box',color,x,y,z,w,h,d,yaw);
  const ball=(color,x,y,z,w,h,d)=>add('round',color,x,y,z,w,h,d);
  const linkStart=new T.Vector3(),linkEnd=new T.Vector3(),linkDirection=new T.Vector3();
  function rail(color,from,to,radius){
    linkStart.fromArray(from);linkEnd.fromArray(to);linkDirection.subVectors(linkEnd,linkStart);
    transform.position.copy(linkStart).lerp(linkEnd,.5);
    transform.scale.set(radius,linkDirection.length(),radius);
    transform.quaternion.setFromUnitVectors(up,linkDirection.normalize());transform.updateMatrix();
    parts.cylinder.push({color,matrix:transform.matrix.clone()});
  }

  // A continuous concourse separates the court's padded barrier from the stands.
  box(look.deck,0,-.13,0,43,.22,55);
  for(const side of [-1,1]){
    for(const x of [9.65,10.8])box(look.nosing,side*x,-.013,0,.09,.02,34.5);
    for(const z of [17.5,18.28])box(look.nosing,0,-.012,side*z,20.4,.02,.08);
    for(const z of [-13.1,-7.0,7.0,13.1]){
      box(look.wall,side*9.95,.52,z,.28,1.04,5.94);
      box(look.trim,side*9.95,1.055,z,.36,.09,5.94);
      box(look.steel,side*9.95,.075,z,.38,.15,5.94);
    }
    for(const x of [-7,-2.36,2.36,7]){
      box(look.wall,x,.57,side*17.3,4.62,1.14,.28);
      box(look.trim,x,1.155,side*17.3,4.62,.09,.34);
      box(look.steel,x,.072,side*17.3,4.62,.145,.37);
    }
  }

  let fanCount=0;
  function stand({centerX,centerZ,axisX,axisZ,outerX,outerZ,sections,rows,sectionWidth,aisleWidth,roof}){
    const step=.91,rise=.46,yaw=axisX?0:Math.PI/2;
    const point=(along,y,out)=>[centerX+axisX*along+outerX*out,y,centerZ+axisZ*along+outerZ*out];
    const block=(color,along,y,out,w,h,d)=>box(color,...point(along,y,out),w,h,d,yaw);
    const bar=(a,b,r=.027)=>rail(look.steel,point(...a),point(...b),r);
    const pitch=sectionWidth+aisleWidth,length=sections*pitch-aisleWidth,back=rows*step-.31;
    block(look.concrete,0,.36,-.4,length,.73,.91);
    for(let section=0;section<sections;section++){
      const center=(section-(sections-1)/2)*pitch;
      for(let row=0;row<rows;row++){
        const t=.61+row*rise,out=row*step;
        block(look.concrete,center,t/2,out,sectionWidth,t,.91);
        block(look.nosing,center,t+.014,out-.421,sectionWidth,.036,.062);
        const columns=Math.floor(sectionWidth/.57);
        for(let column=0;column<columns;column++){
          const along=center+(column-(columns-1)/2)*.57;
          const chair=(row+section)%3?look.seat:look.seatAlt;
          block(chair,along,t+.34,out+.06,.46,.085,.42);
          block(chair,along,t+.56,out+.247,.46,.43,.091);
          if(random(fanCount+column*7.17+row*.28)<.23){fanCount++;continue;}
          const i=fanCount++,coat=shirts[i%shirts.length],face=skin[i%skin.length],pants=i%3===0?'#465868':'#313e49';
          const figureScale=.88+random(i+.19)*.16;
          const torso=point(along,t+.655*figureScale,out+.033);
          ball(coat,...torso,.189*figureScale,.263*figureScale,.150*figureScale);
          ball(face,...point(along,t+.992*figureScale,out+.018),.103,.130,.105);
          ball(hair[i%hair.length],...point(along,t+1.062*figureScale,out+.038),.107,.083,.106);
          if(i%6===0){
            ball(i%12===0?'#e7dec9':look.seat,...point(along,t+1.099*figureScale,out+.018),.111,.062,.11);
            block(i%12===0?'#e7dec9':look.seat,along,t+1.087*figureScale,out-.079,.183,.022,.145);
          }
          for(const side of [-1,1]){
            ball(pants,...point(along+side*.083,t+.338,out-.121),.073,.088,.111);
            ball(pants,...point(along+side*.081,t+.201,out-.162),.059,.154,.067);
            ball(i%4===0?'#e5e0d8':'#29343e',...point(along+side*.081,t+.068,out-.223),.068,.044,.104);
            const arm=point(along+side*.167,t+.547,out-.144);
            if(i%5===0)movingArms.push({point:arm,face,i,side});
            else ball(face,...arm,.047,.097,.049);
          }
        }
        if(section===sections-1)continue;
        const x=center+pitch/2;
        for(let tread=0;tread<2;tread++){
          const height=t-rise*(1-tread)*.5,stepOut=out-.226+tread*.453;
          block(look.concrete,x,height/2,stepOut,aisleWidth,height,.455);
          block(look.nosing,x,height+.014,stepOut-.212,aisleWidth,.028,.044);
        }
      }
      if(section<sections-1){
        const u=center+pitch/2;
        bar([u,1.31,-.43],[u,.88+rows*rise,back],.029);
        for(let row=0;row<rows;row+=2)bar([u,.61+row*rise,row*step],[u,1.34+row*rise,row*step],.027);
      }
    }
    const height=.61+(rows-1)*rise;
    block(look.concrete,0,height/2,back+.36,length,height,.72);
    for(let i=0;i<=sections*3;i++){
      const u=-length/2+i*length/(sections*3);
      bar([u,height,back+.64],[u,height+1.12,back+.64]);
    }
    for(const y of [height+.37,height+1.12])bar([-length/2,y,back+.64],[length/2,y,back+.64]);
    if(roof){
      const roofY=height+2.48;
      for(let i=0;i<=sections;i++){
        const u=-length/2+i*length/sections;
        bar([u,height,back+.66],[u,roofY,back+.66],.058);
        bar([u,roofY-.39,back+.66],[u,roofY,back-1.98],.042);
      }
      block(look.concrete,0,height+1.23,back+.76,length,2.16,.19);
      for(let bay=0;bay<sections*5;bay++){
        const bayWidth=length/(sections*5),u=-length/2+(bay+.5)*bayWidth;
        block(look.glass,u,height+1.48,back+.64,bayWidth-.07,1.18,.082);
      }
      block(look.roof,0,roofY,back-.53,length+.48,.19,3.14);
      block(look.trim,0,roofY-.06,back-2.09,length+.52,.18,.07);
      block(look.steel,0,roofY-.2,back+.96,length,.12,.14);
    }
  }

  stand({centerX:0,centerZ:-19,axisX:1,axisZ:0,outerX:0,outerZ:-1,sections:3,rows:7,sectionWidth:6.7,aisleWidth:1.06,roof:true});
  stand({centerX:0,centerZ:19.1,axisX:1,axisZ:0,outerX:0,outerZ:1,sections:3,rows:4,sectionWidth:6.7,aisleWidth:1.06,roof:false});
  for(const side of [-1,1]){
    stand({centerX:side*11.4,centerZ:0,axisX:0,axisZ:1,outerX:side,outerZ:0,sections:4,rows:5,sectionWidth:6.93,aisleWidth:1.02,roof:surface!==1});
    for(const end of [-1,1]){
      const z=end*16.8,x=side*11.15;
      box(look.concrete,x,1.08,z,1.3,2.16,2.0);
      box(look.wall,x,1,z-end*.99,.91,1.94,.08);
      box(look.trim,x,2.18,z,1.42,.13,2.06);
    }
  }

  const beforeGear=Object.fromEntries(Object.entries(parts).map(([shape,entries])=>[shape,entries.length]));
  const white='#e4e5d9',metal='#727b7c',rubber='#363d46';
  for(const side of [-1,1]){
    const x=side*8.57;
    box(white,x,.46,2.85,.65,.12,2.44);
    box(white,x+side*.28,.73,2.85,.13,.46,2.44);
    for(const z of [1.8,3.87]){
      rail(metal,[x-.24,.026,z],[x-.24,.416,z],.038);
      rail(metal,[x+.24,.026,z],[x+.24,.416,z],.038);
    }
    box(look.trim,x,.32,5.25,.51,.55,.62);
    box(white,x,.618,5.25,.56,.086,.67);
    for(const z of [5.09,5.32]){
      add('cylinder','#b8d0cd',x,.755,z,.044,.185,.044);
      add('cylinder',look.wall,x,.849,z,.037,.044,.037);
    }
    box(white,x-side*.17,.477,2.42,.235,.047,.47);
    ball(rubber,x+side*.166,.231,3.1,.15,.229,.86);

    for(const z of [-16.1,16.1]){
      const bx=side*8.83,detail=z<0?3:1,color=surface===1?'#8d4d45':'#456477';
      ball(color,bx,.88,z,.192,.28,.143);
      ball(skin[detail],bx,1.275,z-.018,.111,.131,.117);
      ball(color,bx,1.365,z-.046,.117,.063,.124);
      box(color,bx,1.358,z+.025,.185,.025,.128);
      for(const offset of [-1,1]){
        ball(rubber,bx+offset*.079,.48,z,.071,.227,.081);
        ball(skin[detail],bx+offset*.079,.254,z-.013,.057,.144,.062);
        ball(white,bx+offset*.082,.098,z-.027,.071,.058,.121);
        ball(color,bx+offset*.173,.814,z,.059,.124,.068);
        ball(skin[detail],bx+offset*.157,.699,z+.072,.046,.090,.053);
      }
    }
  }

  const chairX=-7.93;
  for(const dx of [-.36,.36]){
    rail(metal,[chairX+dx,.03,.86],[chairX+dx,1.98,.04],.038);
    rail(metal,[chairX+dx,.03,-.79],[chairX+dx,1.98,-.49],.038);
    rail(metal,[chairX+dx,1.46,.261],[chairX+dx,2.46,-.40],.03);
  }
  for(let i=0;i<6;i++)box(metal,chairX,.24+i*.275,.762-i*.115,.74,.046,.153);
  box(look.trim,chairX,1.94,-.28,.82,.12,.78);
  box(look.wall,chairX,2.19,-.625,.77,.53,.105);
  ball('#e5e6dc',chairX,2.3,-.255,.205,.285,.15);
  ball(skin[4],chairX,2.68,-.227,.116,.146,.114);
  ball(look.wall,chairX,2.77,-.214,.123,.081,.119);
  for(const dx of [-.102,.102])ball(rubber,chairX+dx,1.89,.003,.091,.101,.245);
  box(look.steel,chairX,2.125,.184,.59,.045,.30);

  const courtside=Object.fromEntries(Object.entries(parts).map(([shape,entries])=>[shape,entries.splice(beforeGear[shape])]));

  // Light banks and a working score display are part of the scene.
  for(const side of [-1,1])for(const z of [-16,16]){
    const x=side*15.9,y=8.4;
    rail(look.steel,[x,0,z],[x,y,z],.085);
    box(look.steel,x,y,z,1.41,.26,.4,side*.27);
    for(let light=0;light<4;light++)box('#e6ece5',x-.52+light*.335,y+.012,z+.217,.236,.133,.032,side*.27);
  }
  const board=makeBoard(surface);
  const boardX=0,boardY=4.64,boardZ=-17.86;
  box(look.steel,boardX,boardY,boardZ,5.87,2.55,.28);
  for(const x of [-2.35,2.35])rail(look.steel,[x,0,boardZ],[x,boardY,boardZ],.064);
  const panel=new T.Mesh(new T.PlaneGeometry(5.67,2.451),
    new T.MeshBasicMaterial({map:board.map,color:board.map?'#ffffff':'#101c25',toneMapped:false}));
  panel.position.set(boardX,boardY,boardZ+.148);panel.name='Live stadium scoreboard';root.add(panel);

  const paint=new T.MeshStandardMaterial({color:0xffffff,roughness:.86});
  for(const [label,items] of [['Stadium',parts],['Courtside',courtside]]){
    for(const [shape,entries] of Object.entries(items)){
      if(!entries.length)continue;
      const mesh=new T.InstancedMesh(geometry[shape],paint,entries.length);
      mesh.name=label+' '+shape;mesh.receiveShadow=true;mesh.castShadow=label==='Courtside';
      for(const [i,{color,matrix}] of entries.entries()){
        mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new T.Color(color));
      }
      mesh.computeBoundingSphere();root.add(mesh);
    }
  }
  const arms=new T.InstancedMesh(geometry.round,paint,movingArms.length);
  arms.name='Spectator gestures';arms.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(arms);
  movingArms.forEach(({face},i)=>arms.setColorAt(i,new T.Color(face)));
  let previousGame=null,previousPoints=-1,cheerUntil=0,lastPose=-Infinity,applauding=false;
  function armPose(time,energy){
    movingArms.forEach(({point,i,side},slot)=>{
      const wave=Math.sin(time*13+i*.91)*energy;
      transform.position.fromArray(point);
      transform.position.y+=energy*(.16+.064*wave);
      transform.rotation.set(-energy*.92,0,side*(.22+wave*.54));
      transform.scale.set(.048,.097,.048);transform.updateMatrix();arms.setMatrixAt(slot,transform.matrix);
    });
    arms.instanceMatrix.needsUpdate=true;
  }
  armPose(0,0);arms.computeBoundingSphere();
  const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)');
  function update(game,opponent){
    board.update(game,opponent);
    const points=game.pointsPlayed+game.practiceHits;
    if(previousGame!==game){previousGame=game;cheerUntil=0;lastPose=-Infinity;}
    else if(points>previousPoints)cheerUntil=game.time+1.2;
    previousPoints=points;
    const energy=reduced?.matches?0:Math.max(0,Math.min(1,(cheerUntil-game.time)*2.1));
    if(energy===0&&!applauding)return;
    if(energy&&game.time-lastPose<1/24)return;
    armPose(game.time,energy);
    lastPose=game.time;applauding=energy>0;
  }
  return {root,update};
}

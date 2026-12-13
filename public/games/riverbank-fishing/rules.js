export const LEGACY_SAVE_KEY='archerbox-riverbank-v1';
export const SAVE_KEY='archerbox-riverbank-v2';
export const CAPACITY=10;
export const ZONES=[
 {name:'Common',center:-9,start:-3,end:-14,color:'#88cfab'},
 {name:'Uncommon',center:-20,start:-14,end:-27,color:'#7cddd4'},
 {name:'Rare',center:-34,start:-27,end:-42,color:'#8dcaff'},
 {name:'Mythical',center:-49,start:-42,end:-59,color:'#c0b0ff'},
 {name:'Legendary',center:-69,start:-59,end:-80,color:'#ffd18e'},
 {name:'Ancient',center:-90,start:-80,end:-101,color:'#efb288'},
 {name:'Celestial',center:-113,start:-101,end:-125,color:'#a6c9fb'},
 {name:'Abyssal',center:-137,start:-125,end:-150,color:'#a6d9fb'}
];
export const STATIONS=[
 {id:'dock',name:'Fishing dock',x:0,z:-1.1,radius:2.35},
 {id:'rods',name:'Rod shop',x:12,z:4.8,radius:2.1},
 {id:'training',name:'Dumbbells',x:-12,z:4.8,radius:2.1},
 {id:'base',name:'Fish base',x:0,z:15,radius:2.7}
];
export const RODS=[
 {name:'Reed Rod',price:0,luck:0,color:0x9b7d58},
 {name:'River Rod',price:65,luck:.18,color:0x71915d},
 {name:'Silver Reel',price:230,luck:.34,color:0xb5dbd4},
 {name:'Moonline Rod',price:720,luck:.52,color:0x9982bc},
 {name:'Golden Current',price:1900,luck:.69,color:0xd7b45f},
 {name:'Deepwater Rod',price:2950,luck:.76,color:0x846054},
 {name:'Silverfall Rod',price:5200,luck:.84,color:0xb3cedb},
 {name:'Abyss Reel',price:8900,luck:.92,color:0x35576b}
];
export const WEIGHTS=[
 {name:'5 kg Dumbbells',price:38,gain:2,limit:23},
 {name:'15 kg Dumbbells',price:104,gain:3,limit:38},
 {name:'30 kg Dumbbells',price:260,gain:4,limit:54},
 {name:'50 kg Dumbbells',price:630,gain:5,limit:74},
 {name:'70 kg Dumbbells',price:1400,gain:6,limit:95},
 {name:'95 kg Dumbbells',price:3200,gain:7,limit:119},
 {name:'125 kg Dumbbells',price:6500,gain:8,limit:145}
];
const speciesRows=[
 ['Creek Perch',0,11,4,0x9eab67,0x3e5141,0xc3915a,'perch','bars'],
 ['Silver Dace',0,13,5,0xa8bac2,0x52667c,0xd4dfd4,'trout','silver'],
 ['Redfin Minnow',0,15,6,0xc4b28e,0x645949,0xaa5742,'trout','silver'],
 ['Copper Trout',1,30,10,0xb8885b,0x685044,0xc6a27d,'trout','spots'],
 ['Bluegill',1,34,12,0x80a192,0x455f65,0xc9a469,'perch','bars'],
 ['Reed Pike',1,43,13,0x809e59,0x3f6253,0xb3be7e,'pike','spots'],
 ['Ribbon Salmon',2,85,25,0xbe7e73,0x695e81,0xe1c9b3,'trout','ribbon'],
 ['River Sturgeon',2,98,32,0x879a9e,0x53696e,0xbfc1a9,'sturgeon','plates'],
 ['Azure Koi',2,117,39,0x81aabd,0x487d95,0xe5e7de,'koi','patches'],
 ['Moonveil Eel',3,220,70,0x9780ac,0x514d74,0xc6c7e0,'eel','ribbon'],
 ['Amethyst Gar',3,264,84,0x977d9e,0x584962,0xbb9fc8,'pike','spots'],
 ['Glassfin',3,320,102,0xace0dc,0x528e93,0xd6f1eb,'perch','silver'],
 ['Suncrest Koi',4,550,164,0xeab251,0xb46942,0xe9cf9a,'koi','patches'],
 ['Crown Sturgeon',4,690,184,0xe1b67b,0x766180,0xe8c894,'sturgeon','plates'],
 ['Prismfin',4,880,240,0xa8c5d6,0x706394,0xd5b9b6,'trout','ribbon'],
 ['Bronzeback Carp',5,1360,380,0xaa875f,0x5c5e42,0xaa855c,'koi','bars'],
 ['Fossil Sturgeon',5,1720,480,0xb0afa3,0x676255,0xbb9f79,'sturgeon','plates'],
 ['Amber Gar',5,2170,590,0xbba36c,0x695b42,0xd4b978,'pike','spots'],
 ['Silverfall Trout',6,3250,900,0xc6d5d8,0x537c90,0xb0c5c9,'trout','spots'],
 ['Starfin Perch',6,4050,1080,0x8ba6b9,0x44556e,0xb0adc6,'perch','bars'],
 ['Dawn Koi',6,5250,1270,0xe5d3be,0xc57e7e,0xc99dbc,'koi','patches'],
 ['Obsidian Catfish',7,8100,1940,0x667d7a,0x303c4d,0x849a9b,'catfish','silver'],
 ['Ghost Eel',7,9900,2300,0xa0bdba,0x435572,0xb2d0cc,'eel','ribbon'],
 ['Midnight Sturgeon',7,12400,2780,0x8e9bac,0x343f58,0xabb7b0,'sturgeon','plates']
];
export const SPECIES=speciesRows.map(([name,tier,value,income,color,back,fin,form,pattern],id)=>({id,name,tier,value,income,color,back,fin,form,pattern}));
const LIMIT_CENTS=1000000000;
const MAX_AWAY=3600000;
const msPerMinute=60000;
const integer=(n,min,max,fallback=min)=>Number.isSafeInteger(n)?Math.max(min,Math.min(max,n)):fallback;

export function freshSave(now=Date.now()){
 return {version:1,coins:1800,rod:0,weight:-1,reach:14,fish:[],catches:0,serial:0,lastIncome:now,incomeCarry:0,lastLift:0};
}
export function restoreSave(raw,now=Date.now()){
 if(raw?.version!==1)return freshSave(now);
 const weight=integer(raw.weight,-1,WEIGHTS.length-1),ids=new Set();
 const fish=(Array.isArray(raw.fish)?raw.fish:[]).filter(entry=>{
  if(!Number.isSafeInteger(entry?.id)||entry.id<1||entry.id>1000000000||!Number.isInteger(entry.species)||!SPECIES[entry.species]||ids.has(entry.id))return false;
  ids.add(entry.id);return true;
 }).slice(0,CAPACITY).map(entry=>({id:entry.id,species:entry.species,trophy:entry.trophy===true}));
 const hold=raw.tradeHold;
 const savedHold=typeof hold?.id==='string'&&/^[a-f0-9-]{36}$/.test(hold.id)&&fish.some(entry=>entry.id===hold.fishId)&&['sender','recipient'].includes(hold.role)
  ?{tradeHold:{id:hold.id,fishId:hold.fishId,role:hold.role}}:{};
 return {version:1,...savedHold,coins:integer(raw.coins,0,LIMIT_CENTS),rod:integer(raw.rod,0,RODS.length-1),weight,
  reach:integer(raw.reach,14,weight<0?14:WEIGHTS[weight].limit),fish,catches:integer(raw.catches,0,1000000),
  serial:Math.max(0,integer(raw.serial,0,1000000000),...fish.map(f=>f.id)),
  lastIncome:integer(raw.lastIncome,0,now,now),incomeCarry:integer(raw.incomeCarry,0,msPerMinute-1),
  lastLift:integer(raw.lastLift,0,now)};
}
const quality=fish=>fish.trophy?1.5:1;
export const saleValue=fish=>Math.round(SPECIES[fish.species].value*quality(fish));
export const fishIncome=fish=>Math.round(SPECIES[fish.species].income*quality(fish));
export const bankIncome=state=>state.fish.reduce((total,fish)=>total+fishIncome(fish),0);

export function collectIncome(state,now){
 const elapsed=Math.min(MAX_AWAY,Math.max(0,now-state.lastIncome));
 const units=state.incomeCarry+elapsed*bankIncome(state)*100;
 const earned=Math.floor(units/msPerMinute);
 state.coins=Math.min(LIMIT_CENTS,state.coins+earned);
 state.incomeCarry=units%msPerMinute;
 state.lastIncome=now;
 return earned;
}
const success=message=>({ok:true,message});
const reject=message=>({ok:false,message});
export function buyRod(state,index){
 const rod=RODS[index];
 if(!rod||index!==state.rod+1)return reject('Buy the next rod in order.');
 if(state.coins<rod.price*100)return reject('Save more river cash for this rod.');
 state.coins-=rod.price*100;state.rod=index;
 return success(rod.name+' equipped. Your luck went up!');
}
export function buyWeight(state,index){
 const weight=WEIGHTS[index];
 if(!weight||index!==state.weight+1)return reject('Buy the next dumbbells in order.');
 if(state.coins<weight.price*100)return reject('Save more river cash for these dumbbells.');
 state.coins-=weight.price*100;state.weight=index;
 return success(weight.name+' ready. Lift to cast farther!');
}
export function lift(state,now){
 const weight=WEIGHTS[state.weight];
 if(!weight)return reject('Buy your first dumbbells to start training.');
 if(state.reach>=weight.limit)return reject('You’ve mastered these dumbbells. Buy the next set to cast farther.');
 if(now-state.lastLift<460)return reject('Finish your lift first.');
 const old=state.reach;
 state.reach=Math.min(weight.limit,state.reach+weight.gain);state.lastLift=now;
 return success('Cast range +'+(state.reach-old)+' m!');
}
export const castDistance=(zone,z)=>Math.ceil(z-ZONES[zone].center);
export function canCast(state,index,z){
 if(!ZONES[index])return reject('Choose a river section.');
 if(state.fish.length>=CAPACITY)return reject('Your fish base is full. Sell a fish to make room.');
 const needed=castDistance(index,z)-state.reach;
 if(needed>0)return reject('Train with dumbbells to cast '+needed+' m farther.');
 return success('');
}
export function rollFish(zone,rod,random=Math.random){
 const luck=RODS[rod].luck,depthPenalty=Math.max(0,zone-4)*.10;
 const tier=zone>0&&random()>.38+luck*.83-depthPenalty?zone-1:zone;
 const pool=SPECIES.filter(fish=>fish.tier===tier);
 return {species:pool[Math.floor(random()*pool.length)].id,trophy:random()<.1+luck*.42};
}
export function landFish(state,fish){
 if(state.fish.length>=CAPACITY)return reject('Your base is full. Sell a fish before casting again.');
 const species=SPECIES[fish?.species];
 if(!species||!Number.isInteger(fish.species))return reject('The fish got away.');
 const entry={id:++state.serial,species:species.id,trophy:fish.trophy===true};
 state.fish.push(entry);state.catches++;
 return {ok:true,entry,message:(entry.trophy?'Trophy ':'')+species.name+' went into your base!'};
}
export function sellFish(state,id){
 if(state.tradeHold?.fishId===id)return reject('This fish is saved for a trade.');
 const index=state.fish.findIndex(fish=>fish.id===id);
 if(index===-1)return reject('That fish has already been sold.');
 const [fish]=state.fish.splice(index,1),amount=saleValue(fish);
 state.coins=Math.min(LIMIT_CENTS,state.coins+amount*100);
 return success('Sold '+SPECIES[fish.species].name+' for $'+amount+'!');
}

export function startCast(zone,x,rod,now,random=Math.random){
 return {zone,x,z:ZONES[zone].center,fish:rollFish(zone,rod,random),start:now,hook:now+1550+random()*2200};
}
export function castPhase(cast,now){
 if(!cast)return 'idle';
 if(now<cast.hook)return 'waiting';
 const deadline=cast.hook+Math.max(1580,2550-cast.zone*165);
 return now<deadline?'bite':'missed';
}

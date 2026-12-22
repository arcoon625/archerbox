export const ISLANDS={
 starter:{name:'Starter Island',short:'STARTER',x:-72,z:35,r:25,spawn:{x:-72,z:49},level:1,captain:'Captain Rowan',enemy:'Bandit',plural:'bandits',type:'bandit',hp:54,damage:8,range:1.8,speed:2.65,questMoney:300,bounty:20,theme:'palm',color:'#d9c38a',hint:'Swords and close-range swings. Watch the orange rings.'},
 town:{name:'Port Meridian',short:'MERIDIAN',x:0,z:0,r:27,spawn:{x:0,z:21},level:10,captain:'Captain Marlow',enemy:'Harbor Smuggler',plural:'harbor smugglers',type:'smuggler',hp:90,damage:12,range:1.8,speed:3,questMoney:700,bounty:40,theme:'town',color:'#a4c8ac',hint:'Quick smugglers guard the north harbor. Keep moving.'},
 marine:{name:'Marine Fort',short:'MARINE FORT',x:80,z:35,r:26,spawn:{x:80,z:55},level:20,captain:'Scout Isla',enemy:'Marine',plural:'marines',type:'marine',hp:180,damage:16,range:12,speed:2.7,questMoney:1400,bounty:70,theme:'fort',color:'#a8cddd',hint:'Marines aim flintlocks before shooting. Move sideways to dodge.'},
 ember:{name:'Ember Cay',short:'EMBER CAY',x:-55,z:-68,r:26,spawn:{x:-55,z:-48},level:35,captain:'Captain Ash',enemy:'Ember Raider',plural:'ember raiders',type:'ember',hp:260,damage:22,range:13,speed:3.1,questMoney:2600,bounty:110,theme:'volcano',color:'#df956c',hint:'Fruit raiders throw fireballs and mark the ground for eruptions. Leave red circles.'},
 storm:{name:'Storm Citadel',short:'STORM CITADEL',x:58,z:-72,r:27,spawn:{x:58,z:-51},level:50,captain:'Captain Skye',enemy:'Storm Adept',plural:'storm adepts',type:'storm',hp:360,damage:28,range:14,speed:3.35,questMoney:4500,bounty:160,theme:'storm',color:'#b6a5df',hint:'Storm fruit fighters fire sparks and call down lightning. Dodge purple warning circles.'}
};
// Append routes so existing enemy IDs stay stable in saved voyages.
const routes=[
 ['coral','Coral Cove',-160,0,5,'Pearl','Reef Thief','bandit',480,'#ff9288','spire'],
 ['bamboo','Bamboo Bay',-160,-80,12,'Reed','Grove Ninja','smuggler',850,'#92d574','grove'],
 ['brass','Brass Harbor',160,80,15,'Cog','Brass Gunner','marine',1050,'#edb65b','tower'],
 ['frost','Frost Fjord',160,0,25,'Sleet','Snow Corsair','marine',1800,'#aceaff','spire'],
 ['thorn','Thorn Jungle',160,-80,30,'Briar','Vine Stalker','smuggler',2200,'#73c595','grove'],
 ['sun','Sun Temple',160,-160,40,'Sol','Solar Guard','ember',3200,'#ffcf63','ruins'],
 ['mist','Mist Lagoon',80,-160,45,'Wisp','Fog Phantom','storm',3800,'#91c6e8','tower'],
 ['jade','Jade Palace',0,-160,55,'Lin','Jade Sentinel','marine',5200,'#52ebba','ruins'],
 ['ruby','Ruby Ridge',-80,-160,60,'Garnet','Ruby Knight','ember',6100,'#fc6678','spire'],
 ['moon','Moonlit Woods',-160,-160,65,'Luna','Lunar Scout','storm',7000,'#c4abff','grove'],
 ['iron','Iron Bastion',-160,150,70,'Flint','Iron Sharpshooter','marine',8100,'#97b7d8','tower'],
 ['phoenix','Phoenix Peak',-80,150,75,'Cinder','Ash Champion','ember',9300,'#ff9756','spire'],
 ['echo','Echo Ruins',0,150,80,'Lyra','Echo Monk','storm',10800,'#ed9be1','ruins'],
 ['eclipse','Eclipse Keep',80,150,90,'Dusk','Eclipse Lord','ember',13500,'#bd83ea','tower'],
 ['abyss','Abyss Crown',160,150,100,'Nox','Abyss Warden','storm',17000,'#60e6ed','crown']
];
for(const [id,name,x,z,level,captain,enemy,type,questMoney,color,landmark] of routes){
 const melee=['bandit','smuggler'].includes(type);
 ISLANDS[id]={name,short:name.split(' ')[0].toUpperCase(),x,z,r:26,spawn:{x,z:z+20},level,captain:'Captain '+captain,enemy,
  plural:id==='coral'?'reef thieves':enemy.toLowerCase()+'s',type,hp:40+level*7,damage:8+Math.ceil(level*.4),
  range:melee?1.8:type==='marine'?12:14,speed:2.8+level*.014,questMoney,bounty:10+level*3,color,landmark,
  hint:melee?'Back away when they wind up.':type==='marine'?'Strafe to dodge their shots.':'Dodge the glowing circles and counterattack.'};
}
export const PLACES=[
 {id:'captain',island:'starter',name:'Captain Rowan',kind:'quest',x:-72,z:43},
 {id:'starter-dock',island:'starter',name:'Meridian ferry',kind:'boat',x:-51,z:43},
 {id:'harbormaster',island:'town',name:'Captain Marlow',kind:'quest',x:0,z:16},
 {id:'weapons',island:'town',name:'The Brass Barrel',kind:'weapons',x:-12,z:7},
 {id:'fruits',island:'town',name:'The Fruit Emporium',kind:'fruits',x:12,z:7},
 {id:'town-dock',island:'town',name:'Meridian ferry',kind:'boat',x:0,z:23},
 ...Object.keys(ISLANDS).slice(2).flatMap(id=>{const i=ISLANDS[id];return [{id:id+'-captain',island:id,name:i.captain,kind:'quest',x:i.x,z:i.z+16},{id:id+'-dock',island:id,name:'Meridian ferry',kind:'boat',x:i.x,z:i.z+23}];})
];
export const BUILDINGS=[{x:-82,z:42,w:6,d:5},{x:-12,z:2,w:9,d:7},{x:12,z:2,w:9,d:7},{x:-16,z:-11,w:6,d:7},{x:17,z:-10,w:6,d:6},...Object.keys(ISLANDS).slice(2).flatMap(id=>{const i=ISLANDS[id];return [{x:i.x-16,z:i.z+2,w:7,d:8},{x:i.x+16,z:i.z+2,w:7,d:8}];})];
export const FRUITS=[
 {id:'slow',name:'Slow Slow Fruit',price:600,level:10,color:'#bc9bea',icon:'◴',label:'CONTROL · BEGINNER',description:'The weakest fruit. Gentle damage, slowing bubbles, and a ten-second time stop.',moves:[{name:'Slow',key:'Z',base:8,cooldown:7,description:'A bubble deals {damage} damage and slows one opponent by 70% for 6 seconds.'},{name:'Time Stop',key:'X',base:0,cooldown:30,description:'Freeze enemies, their attacks, and their timers for 10 seconds. You can still move and attack.'}]},
 {id:'glacier',name:'Glacier Fruit',price:1800,level:10,color:'#87dcec',icon:'❄',label:'ICE · POWER',description:'Summon towering ice and wield a frozen trident.',moves:[{name:'Iceberg',key:'Z',base:50,cooldown:9,description:'An iceberg falls from the sky. {damage} damage on impact (50 base).'}, {name:'Frostbite',key:'X',base:10,cooldown:12,description:'Fire ice from a trident. {damage} damage each second for 5 seconds (10 base per tick).'}]},
 {id:'ember',name:'Ember Fruit',price:2800,level:20,color:'#ffac69',icon:'♨',label:'FIRE · AREA DAMAGE',description:'Throw burning fireballs and burst into a ring of flame.',moves:[{name:'Fireball',key:'Z',base:40,cooldown:6,description:'Launch a fireball for {damage} damage.'},{name:'Flame Ring',key:'X',base:65,cooldown:11,description:'A ring around you deals {damage} damage to every enemy within 7 meters.'}]},
 {id:'sand',name:'Sand Fruit',price:4200,level:20,color:'#e8cd86',icon:'⌁',label:'DESERT · CONTROL',description:'Fire a piercing sand lance or surround your enemies in a sandstorm.',moves:[{name:'Sand Lance',key:'Z',base:35,cooldown:5,description:'A sand projectile deals {damage} damage and slows its target for 3 seconds.'},{name:'Sandstorm',key:'X',base:12,cooldown:13,description:'A 6-meter storm at your target deals {damage} damage each second for 5 seconds and slows enemies.'}]},
 {id:'storm',name:'Storm Fruit',price:6500,level:35,color:'#bba6f3',icon:'ϟ',label:'LIGHTNING · BURST',description:'Call down lightning and a powerful three-strike thunderstorm.',moves:[{name:'Lightning',key:'Z',base:70,cooldown:7,description:'A lightning bolt strikes your target for {damage} damage.'},{name:'Thunderstorm',key:'X',base:30,cooldown:14,description:'Three lightning pulses deal {damage} damage each to enemies in a 6-meter storm.'}]},
 {id:'gravity',name:'Gravity Fruit',price:9000,level:50,color:'#d89de1',icon:'✺',label:'COSMIC · PULL & METEOR',description:'Drag enemies into a gravity well, then call a meteor from the sky.',moves:[{name:'Meteor',key:'Z',base:100,cooldown:10,description:'A meteor crashes onto your target area for {damage} damage to every enemy within 5 meters.'},{name:'Gravity Well',key:'X',base:8,cooldown:14,description:'Pull enemies into a 7-meter well for 5 seconds, dealing {damage} damage each second.'}]}
];
const techniques={
 surge:'Blast a wide circle for {damage} damage.',
 bind:'Deal {damage} damage and slow nearby foes for 5 seconds.',
 drain:'Hit for {damage} damage and recover a quarter of the damage dealt.',
 vortex:'Pull foes inward for 4 seconds, dealing {damage} damage per second.',
 field:'Slow foes in a field for 5 seconds, dealing {damage} damage per second.',
 strike:'Strike one foe for {damage} damage.',
 chain:'Arc between up to three foes for {damage} damage each.',
 burn:'Scorch the ground for 3 seconds for {damage} damage per second.'
};
const harvest=[
 ['Tide','≈',10,1200,'Riptide','bind','Whirlpool','vortex'],
 ['Vine','❧',12,1600,'Briar Whip','drain','Root Trap','field'],
 ['Magnet','⊕',15,2200,'Polar Bolt','chain','Iron Spiral','vortex'],
 ['Crystal','♦',25,4800,'Shard Lance','strike','Prism Burst','surge'],
 ['Venom','☠',30,5500,'Fang Bite','drain','Toxic Marsh','field'],
 ['Sun','☀',40,7200,'Solar Ray','strike','Sunspot','burn'],
 ['Mist','≋',45,8000,'Cloud Snare','bind','Fog Pulse','surge'],
 ['Jade','◆',55,10500,'Jade Fang','drain','Stone Volley','chain'],
 ['Magma','▲',60,12500,'Lava Bomb','surge','Caldera','burn'],
 ['Moon','☾',65,14000,'Crescent Cut','strike','Lunar Tide','vortex'],
 ['Steel','⚙',70,16500,'Blade Storm','chain','Steel Cage','field'],
 ['Phoenix','♨',75,19000,'Rebirth Flame','drain','Wing Flare','surge'],
 ['Sound','♫',80,22000,'Sonic Boom','surge','Echo Wave','chain'],
 ['Shadow','◐',90,27500,'Nightfall','bind','Soul Harvest','drain'],
 ['Abyss','✹',100,34000,'Void Fang','strike','Black Ocean','vortex']
];
harvest.forEach(([name,icon,level,price,z,first,x,second],n)=>{
 const moves=[first,second].map((effect,index)=>{
  const scale={strike:1.5,bind:.85,surge:1,chain:.9,drain:1,vortex:.34,field:.29,burn:.48}[effect];
  return {effect,key:index?'X':'Z',name:index?x:z,base:Math.round((30+level*1.8)*scale*(index?1.35:1)),cooldown:index?12:6,description:techniques[effect]};
 });
 FRUITS.push({name:name+' Fruit',id:name.toLowerCase(),icon,level,price,color:routes[n][8],label:routes[n][1].toUpperCase(),description:z+' and '+x+'.',moves});
});
const originalHomes=[[-80,27],[-72,23],[-61,26],[-84,35],[-64,15],[-54,33],[-8,-13],[2,-17],[10,-14],[-9,-21],[9,-22],[0,-8]];
export function enemyRoster(){return Object.entries(ISLANDS).flatMap(([island,cfg],index)=>Array.from({length:6},(_,n)=>{const [x,z]=index<2?originalHomes[index*6+n]:[cfg.x+[-8,2,10,-10,9,0][n],cfg.z+[-10,-16,-12,-19,-20,-5][n]];return {id:index*6+n,island,name:cfg.enemy,type:cfg.type,x,z,homeX:x,homeZ:z,hp:cfg.hp,maxHp:cfg.hp,state:'idle',timer:0,respawn:0,slow:0,frost:0,frostTick:0,frostDamage:10,yaw:0,hit:0,casts:0,aimX:x,aimZ:z};}));}

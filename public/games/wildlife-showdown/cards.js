export const GAME='wildlife-showdown';
export const RARITIES=[
 ['Common','#93a899'],['Uncommon','#95d487'],['Rare','#8ebbf2'],['Super Rare','#c093ec'],['Legendary','#f4c678'],
 ['Mythical','#f299b7'],['Ancient','#e8a66d'],['Celestial','#a5e5ff'],['Abyssal','#b192ff']
].map(([name,color],id)=>({id,name,color}));

const animals=[
 ['squirrel','Gray Squirrel','Oak woodland','swift','Acorn Rush'],['raccoon','Raccoon','Wooded creek','guard','Masked Maneuver'],['fox','Red Fox','Autumn forest','swift','Foxfire Feint'],['meerkat','Meerkat','Dry scrubland','strike','Lookout Lunge'],
 ['badger','European Badger','Forest burrow','guard','Burrow Breaker'],['otter','River Otter','Rocky river','swift','River Spin'],['coyote','Coyote','Open prairie','strike','Prairie Rush'],['owl','Snowy Owl','Arctic tundra','swift','Silent Swoop'],
 ['bobcat','Bobcat','Pine woodland','swift','Brush Ambush'],['wolf','Gray Wolf','Mountain forest','strike','Pack Howl'],['cheetah','Cheetah','Savanna grassland','swift','Savanna Sprint'],['eagle','Bald Eagle','Mountain lake','strike','Highland Dive'],
 ['jaguar','Jaguar','Tropical rainforest','strike','Rainforest Pounce'],['crocodile','Saltwater Crocodile','Tidal estuary','guard','Estuary Roll'],['gorilla','Mountain Gorilla','Mist forest','guard','Summit Slam'],['komodo','Komodo Dragon','Island scrub','strike','Island Rush'],
 ['lion','African Lion','Golden savanna','strike','King’s Roar'],['tiger','Bengal Tiger','Wet jungle','swift','Stripe Ambush'],['elephant','African Elephant','Savanna watering hole','guard','Thunder Stomp'],['polar-bear','Polar Bear','Arctic coast','guard','Icebreaker'],
 ['white-tiger','White Bengal Tiger','River jungle','strike','Ivory Pounce'],['snow-leopard','Snow Leopard','Alpine cliffs','swift','Ghost of the Peaks'],['orca','Orca','Cold coastal waters','swift','Breaking Wave'],['great-white','Great White Shark','Open ocean','strike','Ocean Surge'],
 ['trex','Tyrannosaurus Rex','Cretaceous woodland','strike','Tyrant’s Roar'],['triceratops','Triceratops','Cretaceous floodplain','guard','Three-Horn Charge'],['smilodon','Smilodon','Ice Age grassland','swift','Saber Rush'],['mammoth','Woolly Mammoth','Ice Age tundra','guard','Glacier Stomp'],
 ['aurora-stag','Aurora Stag','Northern lights','guard','Aurora Shield'],['moon-wolf','Moon Wolf','Moonlit pines','swift','Lunar Dash'],['phoenix','Dawn Phoenix','Sunrise ridge','swift','First Light'],['comet-dragon','Comet Dragon','Meteor mountains','strike','Stardust Strike'],
 ['shadow-panther','Shadow Panther','Midnight jungle','swift','Nightfall Pounce'],['leviathan','Abyss Leviathan','Ocean trench','strike','Trench Surge'],['dire-bear','Void Dire Bear','Obsidian cavern','guard','Cavern Quake'],['void-squid','Void Squid','Midnight depths','guard','Abyssal Veil']
];
const styles={
 swift:{label:'Swift',hp:91,attack:19,bonus:0},
 guard:{label:'Sturdy',hp:113,attack:17,bonus:4},
 strike:{label:'Powerful',hp:99,attack:22,bonus:0}
};
const originalCards=animals.map(([id,name,habitat,style,signature],i)=>{
 const rarity=Math.floor(i/4),traits=styles[style];
 return {id,name,habitat,rarity,style,signature,trait:traits.label,
  hp:traits.hp+rarity*4+(i%4)*2,attack:traits.attack+Math.floor(rarity*1.2)+(i%3),bonus:traits.bonus,
  image:'art/'+id+'.webp'};
});
const newAnimals=[
 ['capybara','Capybara','Wetland shore',0,'guard',116,16,'Reed Splash',{bonus:12,guard:.55}],
 ['red-panda','Red Panda','Mountain bamboo',1,'swift',97,20,'Bamboo Zigzag',{bonus:12,against:'strike',extra:4}],
 ['cassowary','Cassowary','Tropical rainforest',2,'strike',106,25,'Rainforest Kick',{bonus:13,against:'signature',extra:6}],
 ['hippo','Hippopotamus','River shallows',4,'guard',137,23,'Riverbank Chomp',{bonus:15,guard:.63}],
 ['velociraptor','Velociraptor','Cretaceous dunes',6,'swift',115,27,'Sickle-Claw Leap',{bonus:12,guard:.72}],
 ['stegosaurus','Stegosaurus','Jurassic fern forest',6,'guard',143,24,'Spiked Tail Sweep',{bonus:13,against:'strike',extra:7}],
 ['ankylosaurus','Ankylosaurus','Cretaceous woodland',6,'guard',146,23,'Armor Club Crash',{bonus:12,guard:.61}],
 ['brachiosaurus','Brachiosaurus','Jurassic floodplain',6,'guard',148,22,'Canopy Stomp',{bonus:13,against:'signature',extra:8}],
 ['spinosaurus','Spinosaurus','Cretaceous river delta',6,'strike',124,29,'Sailback Surge',{bonus:17,guard:.56}],
 ['carnotaurus','Carnotaurus','Cretaceous woodland',6,'strike',124,30,'Bullhorn Blitz',{bonus:14,against:'strike',extra:8}],
 ['parasaurolophus','Parasaurolophus','Cretaceous floodplain',6,'guard',141,23,'Crest Echo',{bonus:11,against:'signature',extra:10}],
 ['pachycephalosaurus','Pachycephalosaurus','Cretaceous forest',6,'strike',125,28,'Domebreaker Dash',{bonus:14,guard:.70}]
].map(([id,name,habitat,rarity,style,hp,attack,signature,special])=>({
 id,name,habitat,rarity,style,hp,attack,signature,special,trait:styles[style].label,bonus:styles[style].bonus,
 image:'art/'+id+'.webp'
}));
export const CARDS=[...originalCards,...newAnimals];
export const CARD_BY_ID=new Map(CARDS.map(card=>[card.id,card]));
export const CARDS_BY_RARITY=RARITIES.map(rarity=>CARDS.filter(card=>card.rarity===rarity.id));

const packRows=[
 ['Field Starter',0,4,0,[58,32,10]],
 ['Forest Floor',190,3,0,[72,24,4]],['River Trail',225,3,0,[59,32,9]],['Rocky Hollow',255,3,0,[48,37,14,1]],
 ['Dusk Patrol',300,3,0,[36,42,19,3]],['Pine Ridge',335,3,0,[26,44,24,6]],['Skywatch',390,3,1,[64,29,7]],
 ['Grasslands',445,4,1,[57,32,10,1]],['Brush Hunters',490,4,1,[45,36,17,2]],['Hidden Estuary',540,4,1,[39,34,22,5]],
 ['Island Giants',605,4,1,[33,32,28,7]],['Rainforest Apex',675,4,2,[53,31,13,3]],['Golden Savanna',755,4,2,[44,33,18,5]],
 ['Frozen Frontier',850,4,2,[36,34,22,8]],['Big Cat Territory',945,4,2,[26,35,27,12]],['Ocean Titans',1080,4,3,[49,30,18,3]],
 ['Bone Bed',1200,4,3,[38,32,21,9]],['Ice Age Expedition',1320,4,4,[52,34,13,1]],['Cretaceous Valley',1460,4,4,[44,32,21,3]],
 ['Fossil Crown',1620,5,4,[35,30,29,6]],['Aurora Summit',1790,5,4,[29,28,30,12,1]],['Moonlit Peaks',1980,5,5,[48,32,17,3]],
 ['Starfall',2210,5,5,[40,29,24,7]],['Midnight Trench',2490,5,5,[32,29,25,14]],['Abyssal Crown',2800,5,6,[45,33,22]]
];
export const PACKS=packRows.map(([name,cost,count,first,odds],i)=>({id:i===0?'starter':name.toLowerCase().replaceAll(' ','-'),name,cost,count,first,odds}));
export const PACK_BY_ID=new Map(PACKS.map(pack=>[pack.id,pack]));
export const FOSSIL_PACK_COVERS={
 'bone-bed':'ankylosaurus','cretaceous-valley':'spinosaurus','fossil-crown':'stegosaurus'
};
export const OPPONENTS=[
 {id:'trail',name:'Trail Scout',note:'A starting challenge for your first team.',team:['meerkat','fox','squirrel'],reward:52,level:0},
 {id:'river',name:'River Ranger',note:'A quicker team that changes up its moves.',team:['otter','coyote','badger'],reward:70,level:1},
 {id:'peaks',name:'Summit Keeper',note:'Strong attacks from the forest and sky.',team:['wolf','eagle','jaguar'],reward:92,level:1},
 {id:'ice',name:'Glacier Warden',note:'Sturdy defenders and powerful finishers.',team:['polar-bear','snow-leopard','orca'],reward:127,level:2},
 {id:'fossil',name:'Fossil Keeper',note:'A full team of prehistoric animals.',team:['triceratops','smilodon','trex'],reward:166,level:2},
 {id:'crest-canyon',name:'Crest Canyon',note:'Watch for an echo blast and two kinds of headlong charge.',team:['parasaurolophus','pachycephalosaurus','triceratops'],reward:175,level:2},
 {id:'fern-ridge',name:'Fern Ridge',note:'Tail spikes, heavy armor, and a towering stomp.',team:['stegosaurus','ankylosaurus','brachiosaurus'],reward:184,level:2},
 {id:'cretaceous-rivals',name:'Cretaceous Rivals',note:'Face a claw leap, a horn charge, and a river surge.',team:['velociraptor','carnotaurus','spinosaurus'],reward:202,level:2},
 {id:'abyss',name:'Abyss Keeper',note:'Ancient power meets creatures from the depths.',team:['comet-dragon','void-squid','leviathan'],reward:215,level:2}
];
export const OPPONENT_BY_ID=new Map(OPPONENTS.map(bot=>[bot.id,bot]));

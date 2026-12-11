const tiers=['Bronze','Silver','Gold'];
export const ABILITIES=[
 {id:'quick-step',name:'Quick Step',price:4,icon:'↗',role:'runner',description:'Speed up by 35% for 1.2 seconds.',active:{boost:1.35,seconds:1.2}},
 {id:'spin-shoes',name:'Spin Shoes',price:6,icon:'↻',role:'runner',description:'Spin faster so your next dodge comes up sooner.',spinDuration:.32},
 {id:'long-reach',name:'Long Reach',price:8,icon:'⌁',role:'tagger',description:'Tag runners from a little farther away.',reach:.38},
 {id:'head-start',name:'Head Start',price:10,icon:'⇥',role:'runner',description:'Start each crossing 1½ yards closer to the field.',headStart:1.5},
 {id:'side-dash',name:'Side Dash',price:12,icon:'↔',role:'runner',description:'Dash four yards sideways. Hold left or right to pick a side.',active:{dash:4}},
 {id:'late-surge',name:'Late Surge',price:16,icon:'⌛',role:'runner',description:'Run 30% faster in the final five seconds.',lateBoost:1.3},
 {id:'tag-rush',name:'Tag Rush',price:20,icon:'⚡',role:'tagger',description:'Get a short burst of speed every time you tag a runner.',tagBoost:1.32,tagBoostSeconds:2.3},
 {id:'tag-shield',name:'One-Tag Shield',price:24,icon:'⬟',role:'runner',description:'Block the first tag that hits you in each crossing.',shield:1},
 {id:'freeze-tag',name:'Freeze Tag',price:28,icon:'❄',role:'runner',description:'Freeze the nearest tagger within seven yards for two seconds.',active:{freeze:2,range:7}},
 {id:'long-sprint',name:'Long Sprint',price:32,icon:'»',role:'runner',description:'Run 55% faster for 2.4 seconds.',active:{boost:1.55,seconds:2.4}},
 {id:'overtime',name:'Overtime',price:38,icon:'◷',role:'runner',description:'Add four seconds to crossings you run in.',clock:4},
 {id:'phase-run',name:'Phase Run',price:44,icon:'◇',role:'runner',description:'Let tags pass through you for 2.3 seconds.',active:{phase:2.3}},
 {id:'invisibility',name:'Invisibility',price:52,icon:'◌',role:'runner',description:'Disappear from taggers for four seconds. You can still see a faint outline.',active:{ghost:4}},
 {id:'double-shield',name:'Double Shield',price:60,icon:'⛨',role:'runner',description:'Block two separate tags each crossing.',shield:2},
 {id:'time-freeze',name:'Time Freeze',price:72,icon:'✷',role:'runner',description:'Freeze every tagger for three seconds.',active:{freeze:3,range:Infinity}}
].map((ability,index)=>({...ability,tier:tiers[Math.floor(index/5)]}));

const lookup=new Map(ABILITIES.map(ability=>[ability.id,ability]));
export const abilityById=id=>lookup.get(id)||null;

export const CHESTS=[
 {id:'bronze',name:'Starter Chest',tier:'Bronze',crossings:0,coins:1},
 {id:'silver',name:'Silver Chest',tier:'Silver',crossings:12,coins:2},
 {id:'gold',name:'Gold Chest',tier:'Gold',crossings:40,coins:3}
];

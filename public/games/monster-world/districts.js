// The last 42 metres descend into a covered storm drain.
export const elevation=z=>Math.max(-6,Math.min(0,(86-z)*.5));
export const district=p=>p.z>=86?'Floodgate sewers':p.z>=45?'Haunted forest':p.x<=-46?'Raptor research lab':p.x>=46?'Abandoned hospital':p.z>7?'Downtown ruins':'Northhaven';
export const sites=[
 [-72,-30,24,15,9,'lab'],[-78,12,12,21,7,'lab'],[-57,34,17,13,6,'lab'],
 [70,-31,28,16,13,'hospital'],[78,12,13,23,10,'hospital'],[59,34,17,13,8,'hospital'],
 [-15,15,12,12,14,'tower'],[15,15,12,12,11,'tower'],[36,36,12,12,16,'tower'],
 [36,15,12,12,13,'tower'],[-15,36,12,12,15,'tower']
].map(([x,z,w,d,h,type])=>({x,z,w,d,h,type}));
export const pines=[];
for(let i=0;i<10;i++)for(let j=0;j<4;j++){
 const x=-81+i*18+(j%2?3:-2),z=49+j*11+(i%3-1)*2;
 if(Math.abs(x)>6)pines.push({x,z,w:1,d:1});
}
export const car={x:54,z:-5};
export const additions=[
 ['crawler',54,-5],['phantom',70,-17],['spider',29,62],['wolf',-47,49],
 ['toxic',61,12],['vampire',-26,34],['archer',25,15],
 ['raptor',-62,-14],['raptor',-68,-10],['raptor',-56,-11],
 ['tree',-29,71],['giant',5,37],['shark',-27,111],['python',27,116],
 ['lava',-63,15],['watcher',78,32],['dragon',2,71]
];
function type(name,hp,speed,reach,damage,r,wind,hint){
 return {name,hp,speed,reach,damage,r,wind,hint};
}
export const species={
 crawler:type('Crawler',60,6.6,1.8,12,.42,.43,'Ambush!'),
 phantom:type('Phantom',100,3.3,2.1,14,.44,.56,'Watch its eyes'),
 spider:type('Giant Spider',120,3.6,2.4,12,.7,.56,'Dodge its web'),
 wolf:type('Werewolf',150,5.1,2.1,17,.57,.53,'Sidestep the leap'),
 toxic:type('Toxic Zombie',110,2.9,2,14,.48,.63,'Avoid green pools'),
 vampire:type('Vampire',180,4.9,2,16,.47,.51,'Drains health'),
 archer:type('Skeleton Archer',90,2.8,2,10,.44,.57,'Dodge arrows'),
 raptor:type('Mutant Raptor',160,5.6,2.2,13,.59,.49,'Pack attack'),
 tree:type('Tree Monster',250,2.8,3.2,19,.78,.85,'Run from the roots'),
 giant:type('Rock Giant',350,3.3,3.5,24,1.12,.89,'Dodge flying cars'),
 shark:type('Land Shark',220,5.8,2.7,18,.75,.65,'Watch the fin'),
 python:type('Mutant Python',280,4.6,2.5,13,.66,.6,'Swing to break free'),
 lava:type('Lava Beast',400,3.4,3.2,21,.97,.76,'Get out of the fire'),
 watcher:type('The Watcher',500,8,2.3,25,.58,.57,'Look at its eye'),
 dragon:type('Shadow Dragon',750,6,3.6,23,1,.9,'Strike after it dives'),
 eater:type('World Eater',3000,4.4,4.2,28,1.25,1.12,'Dodge purple lightning')
};

export const HOUSE_ID='house';
export const FLOOR_RISE=3.4;
export const STAIR_FLOOR=2;
export const STAIRS={x:1.55,width:2.2,bottom:5,top:-3};
export const floorOf=actor=>actor.floor??0;

export function actorHeight(actor){
 const floor=floorOf(actor);
 if(floor!==STAIR_FLOOR)return floor*FLOOR_RISE;
 return Math.max(0,Math.min(1,(STAIRS.bottom-actor.z)/(STAIRS.bottom-STAIRS.top)))*FLOOR_RISE;
}

const rooms=[];
const walls=[];
const props=[];
const spots=[];
const room=(floor,x,z,w,d,label,surface,tint)=>rooms.push({floor,x,z,w,d,label,surface,tint});
const wall=(floor,x,z,w,d,exterior=false)=>walls.push({floor,x,z,w,d,h:3.17,kind:'wall',exterior});
const prop=(floor,kind,x,z,w,d,h,yaw=0)=>props.push({floor,kind,x,z,w,d,h,yaw});
function hide(floor,x,z,label,peek=null){
 spots.push({id:spots.length,floor,x,z,label,peek});
}

for(const floor of [0,1]){
 wall(floor,-12,0,.28,28,true);wall(floor,12,0,.28,28,true);
 wall(floor,0,-14,24,.28,true);wall(floor,0,14,24,.28,true);
 for(const side of [-1,1]){
  const x=side*3.25;
  const doors=side===1?[[-11.1,-8.9],[-4.8,-2.6],[6.5,8.7]]:[[-9.15,-6.85],[6.5,8.7]];
  let last=-14;
  for(const [start,end] of doors){wall(floor,x,(last+start)/2,.23,start-last);last=end;}
  wall(floor,x,(last+14)/2,.23,14-last);
  wall(floor,side*7.66,0,8.73,.23);
 }
 wall(floor,7.66,-7,8.73,.23);
 // An open stairwell separated from the hallway by a low railing in the model.
 props.push({floor,kind:'stairwell',x:STAIRS.x,z:(STAIRS.bottom+STAIRS.top)/2,
  w:STAIRS.width,d:STAIRS.bottom-STAIRS.top,h:1});
}

room(0,-7.62,7,8.7,14,'Dining room','oak',0xf5ebd8);
room(0,7.62,7,8.7,14,'Living room','oak',0xe9dbc6);
room(0,-7.62,-7,8.7,14,'Kitchen and pantry','tile',0xe9e7de);
room(0,7.62,-3.5,8.7,7,'Downstairs bathroom','tile',0xdcdfd4);
room(0,7.62,-10.5,8.7,7,'Laundry room','tile',0xe5e5d8);
room(1,-7.62,7,8.7,14,'Kids’ room','oak',0xdadce8);
room(1,7.62,7,8.7,14,'Main bedroom','oak',0xe9d9cb);
room(1,-7.62,-7,8.7,14,'Upstairs bathroom','tile',0xd8e6df);
room(1,7.62,-3.5,8.7,7,'Study','oak',0xe0d6c7);
room(1,7.62,-10.5,8.7,7,'Storage room','oak',0xded9ca);

// Ground floor furniture.
prop(0,'dining',-8.15,8.4,3.4,1.72,1.21);
for(const [x,z,yaw] of [[-10.15,8.4,Math.PI/2],[-6.15,8.4,-Math.PI/2],[-8.15,7.1,0],[-8.15,9.7,Math.PI]])
 prop(0,'chair',x,z,.68,.72,1.45,yaw);
prop(0,'sideboard',-9.2,12.75,3.9,.70,1.4,Math.PI);
hide(0,-8.23,10.62,'Under the dining table',{x:-8.15,y:.56,z:8.4});
hide(0,-10.78,11.72,'Behind the dining sideboard',{x:-10.85,y:.94,z:12.78});

prop(0,'sofa',9.1,10.8,4.25,1.55,1.24,Math.PI);
prop(0,'coffee',9.1,8.59,2.45,1.16,.59);
prop(0,'piano',10.78,3.36,1.23,2.75,1.46,-Math.PI/2);
prop(0,'fireplace',7.57,1.02,3.5,1.22,2.35,0);
prop(0,'lamp',11.1,12.25,.67,.67,2.25);
hide(0,9.6,12.18,'Behind the living-room couch',{x:9.9,y:.77,z:11.95});
hide(0,10.93,5.42,'Beside the upright piano',{x:11.36,y:.84,z:4.8});
hide(0,5.86,2.04,'Beside the fireplace');

prop(0,'kitchen',-10.97,-7.5,1.46,7.45,1.19,Math.PI/2);
prop(0,'island',-7.51,-6.1,2.6,1.3,1.19);
prop(0,'fridge',-10.65,-12.43,1.4,1.5,2.72);
prop(0,'wardrobe',-7.86,-12.94,2.82,1.3,2.78);
prop(0,'cabinet',-10.48,-1.07,2.35,1.18,1.21,Math.PI);
hide(0,-7.86,-11.72,'Inside the kitchen pantry');
hide(0,-8.96,-1.56,'Inside the kitchen cupboard');

prop(0,'shower',10.74,-5.68,1.9,1.92,2.64,Math.PI);
prop(0,'vanity',7.68,-6.1,2.69,1.26,1.12,0);
prop(0,'toilet',10.65,-1.31,.95,1.58,1.13,Math.PI);
hide(0,10.64,-3.91,'Behind the downstairs shower curtain',{x:10.65,y:1.13,z:-5.48});
hide(0,7.65,-4.98,'Under the downstairs sink',{x:7.68,y:.64,z:-6.04});

prop(0,'laundry',10.28,-12.77,2.7,1.3,1.37,0);
prop(0,'laundry-bin',10.73,-8.52,1.22,1.2,1.05,Math.PI);
prop(0,'sideboard',6.47,-12.82,2.62,.8,1.42,0);
hide(0,10.67,-9.49,'Inside the laundry hamper');

// Upper floor furniture.
prop(1,'bunk',-9.94,8.63,2.38,4.32,2.88);
prop(1,'arcade',-10.26,5.05,1.45,1.37,2.18,Math.PI/2);
prop(1,'wardrobe',-8.8,12.93,2.6,1.22,2.81,Math.PI);
prop(1,'bookshelf',-5.5,12.96,2.05,.83,2.23,Math.PI);
prop(1,'desk',-8.22,1.18,2.51,1.22,1.15,0);
hide(1,-8.26,7.77,'Behind the two bunk pillows',{x:-9.94,y:1.21,z:7.12});
hide(1,-8.25,9.30,'Under the bunk blanket',{x:-9.84,y:1.04,z:10.49});
hide(1,-8.22,10.61,'In the upper bunk’s stuffed-animal pile',{x:-9.25,y:2.70,z:9.61});
hide(1,-10.62,3.90,'Behind the PAC-MAN machine',{x:-11.56,y:1.36,z:5.2});
hide(1,-8.2,11.73,'Inside the kids’ closet');

prop(1,'bed',9.22,9.7,3.81,4.28,1.48,Math.PI);
prop(1,'wardrobe',9.65,1.38,3.32,1.42,2.84);
prop(1,'sideboard',6.26,12.95,2.6,.91,1.33,Math.PI);
prop(1,'lamp',11,12.71,.7,.7,2.27);
hide(1,6.83,9.71,'Under the main bed',{x:9.16,y:.38,z:9.13});
hide(1,9.65,2.6,'Inside the main bedroom closet');

prop(1,'shower',-10.66,-12.48,2.02,2.13,2.66,0);
prop(1,'vanity',-10.71,-7.55,1.2,2.67,1.14,Math.PI/2);
prop(1,'toilet',-10.64,-3.84,.99,1.51,1.12,Math.PI/2);
prop(1,'wardrobe',-10.03,-1.13,2.6,1.24,2.66,Math.PI);
hide(1,-10.6,-10.97,'Behind the upstairs shower curtain');
hide(1,-9.61,-7.43,'Under the upstairs sink');
hide(1,-9.97,-2.23,'Inside the linen closet');

prop(1,'desk',9.25,-5.72,2.78,1.38,1.21,0);
prop(1,'bookshelf',10.50,-.89,2.31,.85,2.43,Math.PI);
prop(1,'armchair',6.56,-5.80,1.34,1.2,1.24);
hide(1,9.25,-4.41,'Under the study desk',{x:9.25,y:.53,z:-5.54});

prop(1,'boxes',10.26,-12.79,2.44,1.52,1.91);
prop(1,'sideboard',6.37,-12.72,2.27,1.18,1.47);
hide(1,10.27,-11.49,'Behind the storage boxes');

// Additional furniture keeps the original hiding spot IDs stable for friend rooms.
prop(0,'display-hutch',-10.95,3.10,1.18,2.55,2.37,Math.PI/2);
hide(0,-9.87,3.10,'Inside the dining display cabinet',{x:-10.86,y:.99,z:3.10});

prop(0,'blanket-chest',5.20,4.21,1.78,.92,.91,Math.PI);
hide(0,5.22,5.16,'Inside the living-room blanket chest',{x:5.24,y:.52,z:4.25});

prop(0,'broom-cupboard',-4.44,-11.03,1.50,1.48,2.56,-Math.PI/2);
hide(0,-5.59,-10.99,'Inside the broom cupboard',{x:-4.44,y:1.13,z:-11.03});

prop(0,'towel-cabinet',4.83,-1.13,1.45,1.20,2.35,Math.PI);
hide(0,4.83,-2.23,'Inside the downstairs towel cabinet',{x:4.83,y:1.06,z:-1.20});

prop(0,'ironing-board',8.42,-10.11,1.96,.77,1.20);
hide(0,8.39,-9.25,'Under the ironing board',{x:8.47,y:.61,z:-10.09});

prop(1,'toy-chest',-10.73,2.07,1.53,.91,.89);
hide(1,-10.73,3.02,'Inside the toy chest',{x:-10.71,y:.54,z:2.08});

prop(1,'window-bench',5.36,4.16,2.54,1.05,1.10);
hide(1,5.39,5.15,'Inside the window bench',{x:5.37,y:.57,z:4.22});

prop(1,'bathtub',-6.50,-11.35,2.75,1.36,.93);
hide(1,-6.52,-10.15,'Inside the upstairs bathtub',{x:-6.48,y:.72,z:-11.13});

prop(1,'file-cabinet',10.88,-2.72,1.14,1.03,1.55,-Math.PI/2);
hide(1,9.89,-2.76,'Beside the study filing cabinet',{x:10.91,y:.99,z:-3.29});

prop(1,'covered-rack',10.75,-9.07,1.28,2.55,2.43,-Math.PI/2);
hide(1,9.66,-9.11,'Behind the storage shelves’ canvas cover',{x:10.8,y:1.2,z:-8.91});

export const HOUSE={
 id:HOUSE_ID,name:'Oakwood House',short:'Two-floor House',detail:'STAIRCASE + '+spots.length+' HIDING SPOTS',
 description:'Explore two floors of a furnished family home. Hide under the dining table, in a bunk bed, behind the arcade machine, or inside a closet.',
 sky:0xb5c4bd,size:32,limits:{x:11.85,z:13.85},spawn:{x:-1.42,z:11,floor:0},
 rooms,obstacles:[...walls,...props],spots,zones:[],stairs:STAIRS,hideTime:30,seekTime:140
};

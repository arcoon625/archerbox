import assert from 'node:assert/strict';
import {Box3,Vector3,Matrix4,Scene,PerspectiveCamera,HemisphereLight,DirectionalLight} from '../public/vendor/three.module.js';
import {makeStadiumBowl,updateStadiumBowl} from '../public/games/touchdown-rush/stadium.js';
import {makeWeatherScene} from '../public/games/touchdown-rush/weather-scene.js';
import {STADIUMS,dispose} from '../public/games/touchdown-rush/scene.js';
import {teamRoster} from '../public/games/touchdown-rush/rosters.js';
import {makeSideline} from '../public/games/touchdown-rush/sideline.js';
import {injuryTraining} from '../public/games/touchdown-rush/injuries.js';
import {createGame} from '../public/games/touchdown-rush/rules.js';
import {scoreboardState} from '../public/games/touchdown-rush/scoreboard.js';
import {FIELD,SIDELINE} from '../public/games/touchdown-rush/field.js';
import {coveredVenue,homeVenue} from '../public/games/touchdown-rush/nfl-venues.js';
import {TEAMS} from '../public/games/touchdown-rush/teams.js';
import {teamLogoUrl} from '../public/games/touchdown-rush/team-branding.js';
import {makeRoom,readyPlayer,publicRoom} from '../server/matches.js';
import fs from 'node:fs';

const teams=[{name:'Cowboys',color:0x003594},{name:'Chiefs',color:0xe31837}];
for(const [i,cfg] of STADIUMS.entries()){
 const homeIndex=i%2,bowl=makeStadiumBowl(i,cfg,teams,homeIndex),g=createGame(),before=JSON.stringify(g),matrix=new Matrix4(),p=new Vector3();let draws=0,triangles=0,logoCount=0,homeLogos=0;
 assert(bowl.userData.fanCount>8500,'each stadium has a full crowd');
 const ribbons=bowl.children.filter(mesh=>mesh.name==='Live stadium ribbon board');
 assert.equal(ribbons.length,4,'all sides of the stadium get a ribbon board');
 assert.equal(new Set(ribbons.map(mesh=>mesh.material)).size,1,'ribbons share the same live display');
 assert.equal(bowl.userData.homeIndex,homeIndex);
 assert.equal(bowl.userData.homeFanCount,Math.round(bowl.userData.fanCount*.95),'95% quota uses occupied seats, not a random probability');
 assert.equal(bowl.userData.homeFanCount+bowl.userData.awayFanCount,bowl.userData.fanCount);
 bowl.traverse(mesh=>{
  if(!mesh.isMesh)return;draws++;const geometry=mesh.geometry,positions=geometry.attributes.position;
  for(const x of positions.array)assert(Number.isFinite(x),'finite stadium geometry');
  triangles+=(geometry.index?.count??positions.count)/3*(mesh.count??1);
  if(mesh.name.includes('shirt logos')){logoCount+=mesh.count;if(mesh.userData.teamIndex===homeIndex)homeLogos+=mesh.count;}
  if(mesh.name.startsWith('Crowd '))for(let n=0;n<mesh.count;n++){
   mesh.getMatrixAt(n,matrix);p.setFromMatrixPosition(matrix);
   assert(Math.abs(p.x)>32||Math.abs(p.z)>66,'every fan stays outside the playing field');
  }
 });
 assert.equal(logoCount,bowl.userData.fanCount,'every spectator wears their team logo');assert.equal(homeLogos,bowl.userData.homeFanCount,'home shirts use home logos even when the CPU hosts');
 assert(draws<=45,'large crowd and architecture remain instanced');assert(triangles<3500000,'spectator detail stays within the stadium triangle budget');
 const bounds=new Box3().setFromObject(bowl);assert(bounds.min.x<-60&&bounds.max.x>60&&bounds.min.z<-95&&bounds.max.z>95);assert(bounds.max.y>=39,'stadium includes floodlight towers');
 updateStadiumBowl(bowl,1,g);assert.equal(JSON.stringify(g),before,'cosmetic stadium does not mutate match state');
 g.scores[0]=3;updateStadiumBowl(bowl,2,g);assert.equal(bowl.userData.uniform.energy.value,1,'points trigger cheering');
 updateStadiumBowl(bowl,10,g);assert.equal(bowl.userData.uniform.energy.value,0,'crowd returns to normal');
 g.scores[1]=6;updateStadiumBowl(bowl,11,g,true);assert.equal(bowl.userData.uniform.time.value,0);assert.equal(bowl.userData.uniform.energy.value,0,'reduced motion freezes crowd');
 updateStadiumBowl(bowl,0,createGame());assert.equal(bowl.userData.uniform.energy.value,0,'new match resets crowd reaction');
 let textureDisposed=false,geometryDisposed=false,instances=0,released=0;const mesh=bowl.children.find(m=>m.isMesh);mesh.geometry.addEventListener('dispose',()=>geometryDisposed=true);
 bowl.traverse(m=>{if(m.isInstancedMesh){instances++;m.addEventListener('dispose',()=>released++);}});
 const texture=bowl.userData.scoreboard.texture;if(texture)texture.addEventListener('dispose',()=>textureDisposed=true);
 dispose(bowl);assert(geometryDisposed);assert.equal(released,instances,'changing stadium frees every instance buffer');if(texture)assert(textureDisposed);
 console.log(`${cfg.name}: ${bowl.userData.fanCount} fans, ${draws} stadium draws, ${Math.round(triangles/1000)}k triangles; safe bounds, score reactions and reduced motion passed.`);
}

const nflVenues=TEAMS.map(homeVenue);
assert(nflVenues.every(Boolean),'every NFL team has a named home venue');
assert.equal(new Set(nflVenues).size,30,'the New York and Los Angeles teams share venues');
assert.equal(homeVenue({id:'custom-test',custom:true,mark:'DAL'}),null,'created teams retain the original stadium choices');
const landmarks={
 DAL:'Center-hung Cowboys video board',ATL:'Mercedes-Benz Halo Board',LV:'Al Davis Memorial Torch',
 LAR:'SoFi Infinity Screen',NE:'Gillette Stadium lighthouse',TB:'Buccaneer Cove pirate ship'
};
for(const mark of ['DAL','ATL','LV','LAR','NE','TB','KC','SF','SEA']){
 const home=TEAMS.find(team=>team.mark===mark),venue=homeVenue(home),cfg=STADIUMS[0];
 const visitor=TEAMS.find(team=>team.mark===(mark==='DAL'?'KC':'DAL'));
 const bowl=makeStadiumBowl(0,cfg,[visitor,home],1,venue);
 assert.equal(bowl.userData.homeTeamId,home.id);
 const sign=bowl.getObjectByName('Venue sign: '+venue.name);
 assert.equal(sign.userData.venueName,venue.name);
 assert(sign.geometry.attributes.position.count>=16,'venue branding appears at field level and above the end zones');
 if(landmarks[mark])assert(bowl.getObjectByName(landmarks[mark]),mark+' needs its signature stadium feature');
 if(coveredVenue(venue))assert(new Box3().setFromObject(bowl).max.y>42,'indoor venues have room above the gameplay camera');
 let draws=0,triangles=0;
 bowl.traverse(mesh=>{
  if(!mesh.isMesh)return;
  const geo=mesh.geometry;
  draws++;
  triangles+=(geo.index?.count??geo.attributes.position.count)/3*(mesh.count??1);
 });
 assert(draws<=59&&triangles<3500000,'venue features keep the large stadium within its draw and triangle budgets');
 dispose(bowl);
}
console.log('All 32 home mappings, shared venues, branding, signature landmarks and render budgets passed.');

for(const team of TEAMS){const path=new URL(teamLogoUrl(team));assert(fs.statSync(path).size>1000,'all 32 logos are bundled locally');assert.equal(fs.readFileSync(path).subarray(1,4).toString(),'PNG');}
assert.equal(FIELD.width,160/3);assert.equal(FIELD.length,120);assert.equal(FIELD.hashInner*2*3,18.5);assert.equal(FIELD.hashLength*3,2);
const g=createGame();let board=scoreboardState(g,1);assert.equal(board.homeIndex,1);assert.equal(board.clock,'15:00');assert.equal(board.toGo,'10');assert.equal(board.ballOn,'OWN 20');
g.scores=[7,3];g.offense=1;g.line=22;g.goal=32;g.down=3;g.clock=89.2;board=scoreboardState(g,1);assert.deepEqual(board.scores,[7,3]);assert.equal(board.clock,'1:30');assert.equal(board.down,'3RD');assert.equal(board.ballOn,'OPP 28');assert.equal(board.offense,1);
g.goal=50;assert.equal(scoreboardState(g).toGo,'GOAL');g.placeKick={kind:'extraPoint'};assert.equal(scoreboardState(g).status,'EXTRA POINT');g.ended=true;assert.equal(scoreboardState(g).clock,'FINAL');
for(const homeSide of [0,1]){
 const r=makeRoom('stadium-test',{id:'host',name:'Archer',color:'#123456'},{id:'guest',name:'Echo',color:'#654321'},0,100,'touchdown-rush');
 readyPlayer(r,'host',{team:'san-francisco-49ers',homeSide},100);readyPlayer(r,'guest',{team:'kansas-city-chiefs',homeSide:1-homeSide},100);
 const expected=homeSide===0?'san-francisco-49ers':'kansas-city-chiefs';assert.equal(r.match.homeTeamId,expected);assert.equal(publicRoom(r,'host').match.homeTeamId,expected);assert.equal(publicRoom(r,'guest').match.homeTeamId,expected,'friends see the same home branding after scores and teams swap perspective');
}
console.log('Home/away selection, all team logos, exact crowd quota, NFL field spacing, live scoreboard and friend venue agreement passed.');


// Stadium sideline people share instance buffers and follow the match only visually.
const sideRosters=[teamRoster('dallas-cowboys'),teamRoster('kansas-city-chiefs')];
const sidelines=makeSideline(teams,0,sideRosters),sideGame=createGame(),crew=sidelines.group.userData;
for(const team of [0,1]){
 const staff=crew.people.filter(person=>person.team===team);
 for(const role of ['Head coach','Position coach','Backup player','Athletic trainer','Ball attendant','Equipment staff','Camera operator','Photographer'])assert(staff.some(person=>person.role===role));
 assert(staff.every(person=>Math.sign(person.home.x)===(team===0?-1:1)&&Math.abs(person.home.x)>FIELD.width/2+2));
 const backups=staff.filter(person=>person.role==='Backup player');
 assert.equal(backups.length,14);
 assert.equal(new Set(backups.map(person=>person.number)).size,backups.length);
 const activeNumbers=[...sideRosters[team].offense,...sideRosters[team].defense].map(player=>player.number);
 assert(backups.every(person=>!activeNumbers.includes(person.number)));
 assert(backups.some(person=>!person.seated));
 assert.equal(backups.filter(person=>person.withCoach).length,3);
 for(const player of backups.filter(person=>person.seated)){
  assert.equal(Math.abs(player.root.position.x),SIDELINE.bench);
  assert(Math.abs(player.body.position.y*player.root.scale.y-.665)<1e-6);
 }
}
const tents=sidelines.group.children.filter(child=>child.name==='Blue medical tent');
assert.equal(tents.length,2);
for(const tent of tents){
 const bounds=new Box3().setFromObject(tent);
 assert(Math.min(Math.abs(bounds.min.x),Math.abs(bounds.max.x))>=FIELD.width/2+9);
 assert(Math.max(Math.abs(bounds.min.x),Math.abs(bounds.max.x))<SIDELINE.wall-.25);
 assert(tent.children.some(mesh=>mesh.material.color.getHex()===0x1764ba));
}
assert.equal(sidelines.group.children.filter(mesh=>mesh.isInstancedMesh).length,6);
sideGame.line=9;sideGame.goal=6;
const unchanged=JSON.stringify(sideGame);
sidelines.update(.1,sideGame);
assert.deepEqual(crew.chainCrew.map(person=>person.root.position.z),[9.48,16,6]);
assert.equal(crew.chain.position.z,11);
assert.equal(crew.chain.scale.z,10);
assert.equal(JSON.stringify(sideGame),unchanged);
sideGame.offense=1;sideGame.viewDirection=1;sideGame.line=-19;sideGame.goal=-13;
sidelines.update(.2,sideGame);
assert.deepEqual(crew.chainCrew.slice(1).map(person=>person.root.position.z),[-23,-13]);

sideGame.actors[5].x=-23;sideGame.actors[5].z=22;
assert(injuryTraining(sideGame));
sidelines.update(.3,sideGame);
sidelines.update(.8,sideGame);
const trainers=crew.people.filter(person=>person.role==='Athletic trainer');
assert.equal(trainers.filter(person=>!person.root.position.equals(person.home)).length,1);
sidelines.update(1,sideGame,true);
assert(trainers.every(person=>person.root.position.equals(person.home)));
sidelines.update(3,sideGame);
assert(trainers.every(person=>person.root.position.equals(person.home)),'old injury notices do not call staff out every play');
dispose(sidelines.group);
console.log('Both sideline crews, blue tents, first-down chains, and visual-only injury response passed.');


// Weather changes the new sky and lighting while the dome follows the game camera.
const skyScene=new Scene(),camera=new PerspectiveCamera(),ambient=new HemisphereLight(),sun=new DirectionalLight(),fill=new DirectionalLight();
const venueWeather=makeWeatherScene(skyScene,{setClearColor(){}},ambient,sun,fill),sky=skyScene.getObjectByName('Stadium sky');
camera.position.set(8,21,32);
venueWeather.update({kind:'clear'},1,camera,0);
const sunColor=sun.color.getHex(),dayFill=fill.intensity;
assert(sky.position.equals(camera.position));
assert(sky.material.uniforms.clouds.value>0);
venueWeather.update({kind:'clear'},1,camera,1);
assert.notEqual(sun.color.getHex(),sunColor);
assert(fill.intensity>dayFill);
assert.equal(sky.material.uniforms.daylight.value,0);
venueWeather.update({kind:'snow'},1,camera,2);
assert.equal(skyScene.fog.far,66);
assert.equal(sky.material.uniforms.clouds.value,0);
assert.equal(sky.material.uniforms.daylight.value,0);
dispose(skyScene);

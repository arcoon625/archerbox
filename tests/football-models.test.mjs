import assert from 'node:assert/strict';
import {Box3,Vector3} from '../public/vendor/three.module.js';
import {makePlayer,animatePlayer,celebrationJoints} from '../public/games/touchdown-rush/players.js';
import {approachCatch,catchTuck} from '../public/games/touchdown-rush/catch-motion.js';
import {dispose} from '../public/games/touchdown-rush/scene.js';
import {TEAMS} from '../public/games/touchdown-rush/teams.js';
import {createGame} from '../public/games/touchdown-rush/rules.js';
import {CELEBRATIONS,celebrationPose} from '../public/games/touchdown-rush/celebrations.js';

for(const [i,t] of TEAMS.entries()){
 const model=makePlayer(t.color,i,{...t,playerName:'Test Athlete '+i,role:i%2?'WR':'LT',away:i%2===1}),r=model.userData;
 assert.equal(r.jerseyNumber,i);assert.equal(r.arms.length,2);assert.equal(r.elbows.length,2);assert.equal(r.knees.length,2);assert.equal(r.ankles.length,2);
 // Check the printed texture from an outside viewer on BOTH jersey faces.
 // Increasing texture U must run left-to-right on screen, never mirror 17/23.
 model.traverse(mesh=>{if(mesh.material!==r.uniform)return;const p=mesh.geometry.getAttribute('position'),uv=mesh.geometry.getAttribute('uv');for(const side of [-1,1]){const row=new Map();for(let j=0;j<p.count;j++)if(Math.abs(p.getY(j)-.52)<.001&&side*p.getZ(j)>.2){row.set(side*p.getX(j),uv.getX(j));}const points=[...row].sort((a,b)=>a[0]-b[0]);assert(points.length>=3,'front and back jersey print are sampled');for(let j=1;j<points.length;j++)assert(points[j][1]>points[j-1][1],'jersey text reads left-to-right from outside');}});
 model.updateMatrixWorld(true);const size=new Box3().setFromObject(model).getSize(new Vector3());assert(size.y>1.8&&size.y<2.4,'human-scale players use yards, matching the field');assert(size.x<1.3,'athletes remain narrower than tackle distance');
 let draws=0;model.traverse(m=>{if(!m.isMesh)return;draws++;const p=m.geometry.getAttribute('position'),n=m.geometry.getAttribute('normal');for(let j=0;j<p.count;j++){assert(Number.isFinite(p.getX(j))&&Number.isFinite(p.getY(j))&&Number.isFinite(p.getZ(j)));assert(Number.isFinite(n.getX(j))&&Number.isFinite(n.getY(j))&&Number.isFinite(n.getZ(j)));}});assert(draws<=52,'static parts are batched on each bone, including detailed faces');
 for(let phase=0;phase<12;phase++){const actor={id:i,role:r.role,moving:phase%2?9:0,juke:phase%3?0:.4};const original=JSON.stringify(actor);animatePlayer(model,actor,phase*.15,{carrier:phase===2,quarterback:phase===3,catching:phase===4,throwTime:phase===5?.12:undefined,kickTime:phase===6?.3:undefined,ready:phase===0,blocking:phase===7,holdingKick:phase===8});model.updateMatrixWorld(true);r.ballGrip.getWorldPosition(size);assert(size.toArray().every(Number.isFinite));assert.equal(JSON.stringify(actor),original,'cosmetic motion cannot modify game rules');}
 dispose(model);
}
const runner=makePlayer(0x003594,88,{role:'WR'}),lineman=makePlayer(0x003594,73,{role:'LT'});assert(lineman.userData.bulk>runner.userData.bulk);
const rig=runner.userData,grip=new Vector3();
animatePlayer(runner,{moving:0,role:'QB'},2,{quarterback:true,throwTime:.085});
rig.ballGrip.getWorldPosition(grip);const windup=grip.clone();
animatePlayer(runner,{moving:0,role:'QB'},2.12,{throwTime:.205});
rig.ballGrip.getWorldPosition(grip);assert(grip.z<windup.z-.24,'the hand carries the ball forward from a windup to release');
for(const [i,point] of [[0,new Vector3(.9,2.38,-.8)],[1,new Vector3(-.7,.64,-.7)],[2,new Vector3(.2,1.58,.78)]]){
 const receive={x:point.x,y:point.y,z:point.z,reach:1,secured:true};
 runner.position.set(0,0,0);runner.rotation.set(0,0,0);
 animatePlayer(runner,{moving:7,role:'WR'},3+i/20,{carrier:true,receive});
 assert(rig.catchBall.equals(point),'the first frame keeps the ball at its exact contact point');
 const hands=rig.hands.map(hand=>hand.getWorldPosition(new Vector3()));
 assert(hands.every(hand=>hand.distanceTo(point)<.32),'both gloves reach toward high, low and over-the-shoulder passes');
 if(i===0)assert(runner.position.y>0,'the athlete rises to catch a high pass');
 if(i===1)assert(rig.upperBody.position.y<.75,'a low pass pulls the torso down');
 if(i===2){
  assert(Math.abs(runner.rotation.y)>1&&Math.abs(rig.upperBody.rotation.y)>.55,'a throw behind the receiver turns both hips and shoulders');
  runner.position.set(0,0,0);runner.rotation.set(0,0,0);
  const age=.16;
  animatePlayer(runner,{moving:7,role:'WR'},3.12+i/20,{carrier:true,receive:{...receive,age,tuck:catchTuck(age)}});
  assert(rig.catchBall.z<point.z-.55,'the receiver pulls the ball across and into the chest');
  assert.equal(catchTuck(age),0,'the tuck waits until the receiver brings the ball in');
  assert(rig.hands.every(hand=>hand.getWorldPosition(new Vector3()).distanceTo(rig.catchBall)<.24),'both gloves stay near the ball during the pull-in');
 }
 runner.position.set(0,0,0);runner.rotation.set(0,0,0);
 animatePlayer(runner,{moving:7,role:'WR'},3.22+i/20,{carrier:true,receive:{...receive,tuck:1}});
 rig.ballGrip.getWorldPosition(grip);
 assert(rig.catchBall.distanceTo(grip)<.001,'the ball settles into the running grip smoothly');
}
runner.position.set(0,0,0);runner.rotation.set(0,0,0,'YXZ');
const diveBall=new Vector3(1.9,1.02,0);
animatePlayer(runner,{moving:7,role:'WR'},3.4,{carrier:true,receive:{x:diveBall.x,y:diveBall.y,z:diveBall.z,dive:1,reach:1,secured:true}});
assert(runner.rotation.x<-1.2,'a diving receiver lays out horizontally');
assert(rig.catchBall.equals(diveBall),'the diving catch preserves the ball’s contact point');
assert(rig.hands.every(hand=>hand.getWorldPosition(new Vector3()).distanceTo(diveBall)<.26),'both gloves reach the ball while diving');
runner.position.set(0,0,0);runner.rotation.set(0,0,0,'YXZ');
animatePlayer(runner,{moving:0,role:'RB'},3.42,{carrier:true,runnerMove:{kind:'dive',progress:.49,side:1}});
rig.ballGrip.getWorldPosition(grip);
assert(runner.rotation.x<-1.2&&grip.z<-.45&&grip.y<.65,'the runner stretches the ball forward close to the turf');
const tracking=approachCatch({x:0,z:0},{x:2.95,y:2.5,z:0,elapsed:.51,duration:1});
assert(tracking.look>.5&&tracking.reach===0,'the receiver looks at the pass before extending the hands');
runner.position.set(0,0,0);runner.rotation.set(0,0,0);
animatePlayer(runner,{moving:8,role:'WR'},3.5,{carrier:true,hurdle:.5});
assert(rig.legs[0].rotation.x>1.4&&rig.knees[1].rotation.x<-1.5,'a hurdle raises the lead leg and tucks the trailing leg');
const moveActor={moving:8,role:'RB'};
animatePlayer(runner,moveActor,3.65,{carrier:true,runnerMove:{kind:'spin',progress:.5,side:1}});
assert(runner.rotation.y< -2.8,'spin rotates the whole athlete');
runner.rotation.y=0;
animatePlayer(runner,moveActor,3.72,{carrier:true,runnerMove:{kind:'stiffArm',progress:.5,side:1},carryLeft:1});
assert(rig.arms[1].rotation.z>1&&rig.elbows[1].rotation.x<.2,'the stiff-arm reaches to the side');
assert.equal(rig.elbows[0].rotation.x,1.64,'the other hand protects the football');
rig.leftBallGrip.getWorldPosition(grip);assert(grip.toArray().every(Number.isFinite));
animatePlayer(runner,moveActor,3.79,{carrier:true,runnerMove:{kind:'breakTackle',progress:.46,side:1}});
assert(rig.upperBody.rotation.y>.35&&rig.arms[0].rotation.x>.5,'breaking a tackle turns the shoulders and rips away');
animatePlayer(runner,{moving:0,role:'WR'},4,{tackle:{time:.62,side:1,role:'carrier'}});
assert(runner.rotation.x<-1,'the tackle follows through toward the turf');
runner.rotation.set(0,0,0);runner.position.y=0;
animatePlayer(runner,{moving:7,role:'QB'},4.5,{carrier:true,slideTime:.38});
assert(rig.upperBody.position.y<.45&&rig.legs[0].rotation.x>1.45,'a slide lowers the hips and sends the leading foot ahead');
assert(runner.position.z<-.7,'the pose glides forward visually');
runner.position.z=0;
assert(rig.handShapes.every(({open,fist})=>open.visible&&!fist.visible));
celebrationJoints(runner,'flex',1,celebrationPose('flex',1));
assert(rig.handShapes.every(({open,fist})=>!open.visible&&fist.visible),'both gloves are clenched during Flex');
celebrationJoints(runner,'flex',6);
assert(rig.handShapes.every(({open,fist})=>open.visible&&!fist.visible),'ending Flex restores the ordinary gloves');
const game=createGame(),snapshot=JSON.stringify(game);
for(const celebration of CELEBRATIONS)for(let t=0;t<=6;t+=.15){const p=celebrationPose(celebration.id,t);celebrationJoints(runner,celebration.id,t,p);for(let i=0;i<2;i++){runner.userData.arms[i].rotation.set(...p.arms[i]);runner.userData.legs[i].rotation.set(...p.legs[i]);}runner.updateMatrixWorld(true);runner.userData.ballGrip.getWorldPosition(new Vector3());assert(runner.userData.elbows.every(e=>Number.isFinite(e.rotation.x)));}
assert.equal(JSON.stringify(game),snapshot);dispose(runner);dispose(lineman);
console.log('Football models passed: 32 team kits, distinct athlete builds, bounded draw calls, finite geometry/normals, articulated run/carry/pass/catch/kick poses, five celebrations, and unchanged rules state.');

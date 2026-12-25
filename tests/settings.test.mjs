import {test} from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/index.js';
import {fantasyDatabase} from './helpers/fantasy-db.mjs';
import {assignKey,duration} from '../public/settings/preferences.js';

async function setup(t){
 const {db,sqlite}=fantasyDatabase();
 t.after(()=>sqlite.close());
 async function request(path,user,body){
  const headers={Origin:'https://arcade.test','Content-Type':'application/json'};
  if(user?.cookie)headers.Cookie=user.cookie;
  if(user?.code)headers['X-Archerbox-Player']=user.code;
  const response=await worker.fetch(new Request('https://arcade.test/api/'+path,{method:body?'POST':'GET',headers,body:JSON.stringify(body)}),{DB:db});
  return {status:response.status,data:await response.json(),cookie:response.headers.get('set-cookie')?.split(';')[0]};
 }
 async function join(username){
  const {cookie,status}=await request('session',null,{username});
  assert.equal(status,200);
  return {cookie,...sqlite.prepare('SELECT id,public_id AS playerId,code FROM social_profiles WHERE name=?').get(username)};
 }
 const a=await join('PlayerA'),b=await join('PlayerB');
 const social=(user,path,body)=>request('social/'+path,user,body);
 const set=async(key,value)=>assert.equal((await social(b,'settings',{action:'privacy',key,value})).status,200);
 return {a,b,sqlite,request,social,set};
}

test('privacy follows the player and protects both kinds of friend requests, invites, messages and presence',async t=>{
 const {a,b,social,set}=await setup(t);
 const initial=(await social(b,'settings')).data;
 assert.ok(initial.created>0);
 assert.deepEqual(initial.privacy,{offline:false,requests:true,invites:true,chat:true});
 const add=()=>social(a,'add',{code:b.code});
 await set('requests',false);
 assert.equal((await add()).status,403);
 assert.equal((await social(a,'friend-request',{playerId:b.playerId})).status,403);
 await set('requests',true);
 assert.equal((await add()).status,200);
 await social(b,'state');
 const state=async()=>(await social(a,'state')).data;
 assert.equal((await state()).friends[0].online,true);
 await set('offline',true);
 assert.equal((await state()).friends[0].online,false);
 await set('invites',false);
 for(const game of ['turbo-kart-racing','school-trouble']){
  assert.equal((await social(a,'invite',{game,track:0,friend:b.id,friends:[b.id]})).status,403);
 }
 assert.equal((await social(a,'chat?friend='+b.id)).status,200);
 await set('chat',false);
 assert.equal((await social(a,'chat?friend='+b.id)).status,403);
 assert.equal((await social(b,'chat?friend='+a.id)).status,403);
 await set('invites',true);
 assert.equal((await social(a,'invite',{track:0,friend:b.id})).status,200);
 assert.equal((await social(b,'settings',{action:'block',player:a.playerId})).status,200);
 assert.equal((await state()).friends.length,0);
 assert.equal((await social(b,'state')).data.incoming.length,0);
 assert.equal((await add()).status,403);
 assert.equal((await social(b,'settings')).data.players[0].blocked,1);
 assert.equal((await social(b,'settings',{action:'unblock',player:a.playerId})).status,200);
 assert.equal((await state()).friends.length,0);
 assert.equal((await add()).status,200);
});

test('reports require text, are stored privately, and are rate limited',async t=>{
 const {a,social,sqlite}=await setup(t);
 const report=message=>social(a,'settings',{action:'report',game:'lobby',message});
 assert.equal((await report('')).status,400);
 assert.ok((await report('Test report')).data.ticket);
 assert.equal((await report('Test report')).status,429);
 assert.equal(sqlite.prepare('SELECT message FROM bug_reports').get().message,'Test report');
});

test('a move preserves friendships, revokes the old session and accepts an unchanged transfer only once',async t=>{
 const {a,b,sqlite,social,request}=await setup(t);
 await social(a,'add',{code:b.code});
 const move=(player,body)=>request('session/transfer',player,body);
 const digest='a'.repeat(64),prepare={action:'prepare',digest};
 const make=async()=>({action:'claim',secret:(await move(a,prepare)).data.secret,digest});
 assert.equal((await move({cookie:a.cookie},prepare)).status,403);
 const cancelled=await make();
 await move(a,{action:'cancel'});
 assert.equal((await move(null,cancelled)).status,410);
 const expired=await make();
 sqlite.exec('UPDATE browser_sessions SET move_until=0');
 assert.equal((await move(null,expired)).status,410);
 const claim=await make();
 assert.equal((await move(b,claim)).status,409);
 assert.equal((await move(null,{...claim,digest:'b'.repeat(64)})).status,410);
 const result=await move(null,{...claim,action:'stage'});
 assert.equal(result.status,200);
 assert.equal(result.data.player,a.code);
 assert.equal((await move(null,claim)).status,409);
 assert.equal((await social(a,'state')).status,200);
 assert.equal((await move(result,claim)).status,200);
 assert.notEqual(result.cookie,a.cookie);
 assert.equal((await move(null,claim)).status,410);
 assert.equal((await social(a,'state')).status,401);
 assert.equal((await social({cookie:result.cookie},'state')).status,409);
 const current=await social({...a,cookie:result.cookie},'state');
 assert.equal(current.data.profile.code,a.code);
 assert.equal(current.data.friends[0].id,b.id);
});

test('changing controls swaps conflicting keys and history counts hours',()=>{
 const keys=assignKey({},'KeyW','KeyT');
 assert.equal(keys.KeyT,'KeyW');
 const changed=assignKey(keys,'KeyS','KeyT');
 assert.equal(changed.KeyW,'KeyS');
 assert.equal(changed.KeyS,'KeyT');
 assert.equal(duration(3720000),'1h 2m');
});

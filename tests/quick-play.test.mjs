import {test} from 'node:test';
import assert from 'node:assert/strict';
import worker,{MatchRoom} from '../worker/index.js';

test('temporary players can start private games with D1 down, without profile access',async()=>{
 const objects=new Map(),env={MATCH_ROOMS:{idFromName:n=>n,get(key){
  if(!objects.has(key)){
   const data=new Map();
   objects.set(key,new MatchRoom({waitUntil:()=>{},blockConcurrencyWhile:f=>f(),storage:{
    get:async k=>data.get(k),setAlarm:async()=>{},put:async(k,v)=>{
     if(typeof k==='string')data.set(k,v);else for(const [a,b] of Object.entries(k))data.set(a,b);
    }
   }},env));
  }
  return objects.get(key);
 }}};
 const origin='https://arcade.test';
 const post=(cookie,body,path='/api/quick')=>worker.fetch(new Request(origin+path,{method:'POST',headers:{origin,cookie,'content-type':'application/json'},body:JSON.stringify(body)}),env);
 assert.equal((await post('',{action:'create',game:'megacolor-hider'})).status,401);
 assert.equal((await post('',{action:'name',name:'  '})).status,400);
 const cookies=[];
 for(let i=0;i<5;i++){
  const r=await post('',{action:'name',name:'Test'+i});
  assert.match(r.headers.get('set-cookie'),/^archerbox_quick=.*HttpOnly/);
  cookies.push(r.headers.get('set-cookie').split(';')[0]);
 }
 for(const game of ['megacolor-hider','dogs-v-skeletons']){
  const {code}=await (await post(cookies[0],{action:'create',game})).json();
  assert.match(code,/^[0-9a-f]{12}$/);
  for(const cookie of cookies.slice(1,4))assert.ok((await post(cookie,{action:'join',code})).ok);
  assert.equal((await post(cookies[4],{action:'join',code})).ok,false);
  assert.equal((await post(cookies[2],{action:'start',code})).status,403);
  const {room}=await (await post(cookies[0],{action:'start',code})).json();
  const path='/api/social/room/'+room;
  const cmd={action:'input',clientId:crypto.randomUUID(),seq:1,input:{}};
  const state=await (await post(cookies[3],cmd,path)).json();
  assert.equal(state.game,game);assert.equal(state.players.length,4);
  assert.equal((await post(cookies[4],cmd,path)).status,403);
  assert.equal((await post(cookies[0],cmd,path+'/score')).ok,false);
 }
});

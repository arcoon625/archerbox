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
 for(const game of ['monster-world','megacolor-hider','dogs-v-skeletons']){
  const {code}=await (await post(cookies[0],{action:'create',game})).json();
  assert.match(code,/^[0-9a-f]{12}$/);
  for(const cookie of cookies.slice(1,game==='monster-world'?2:4))assert.ok((await post(cookie,{action:'join',code})).ok);
  if(game!=='monster-world')assert.equal((await post(cookies[4],{action:'join',code})).ok,false);
  assert.equal((await post(cookies[2],{action:'start',code})).status,403);
  const {room}=await (await post(cookies[0],{action:'start',code})).json();
  const path='/api/social/room/'+room;
  const cmd={action:'input',clientId:crypto.randomUUID(),seq:1,input:{}};
  if(game==='monster-world'){
   const boot=await (await post(cookies[0],{...cmd,action:'event',eventSeq:1,event:'escape'},path)).json();
   assert(boot.match.team[0].launched);
   for(const cookie of cookies.slice(2,4)){
    const late=await (await post(cookie,{action:'join',code})).json();
    assert.equal(late.room,room);
   }
   assert.equal((await post(cookies[4],{action:'join',code})).ok,false);
  }
  const state=await (await post(cookies[3],cmd,path)).json();
  assert.equal(state.game,game);assert.equal(state.players.length,4);
  assert.equal((await post(cookies[4],cmd,path)).status,403);
  assert.equal((await post(cookies[0],cmd,path+'/score')).ok,false);
 }
});

test('saved games share the active device generation only, without changing account or temporary saves',async()=>{
 const {readFileSync}=await import('node:fs'),vm=await import('node:vm');
 const source=readFileSync(new URL('../public/quick-play/device.js',import.meta.url),'utf8');
 const prefix='archerbox-save:season:',values=new Map([
  ['__archerbox_restart_epoch','season'],[prefix+'archerbox-lobby-v1',JSON.stringify({profile:{name:'TestPlayer'}})],
  [prefix+'archerbox-dogs-v-skeletons-v1','saved'],['archerbox-dogs-v-skeletons-v1','old']
 ]);
 const raw={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};
 function open(){
  const window={fetch:()=>{},addEventListener(){}};
  vm.runInNewContext(source,{window,localStorage:raw,sessionStorage:raw,document:{querySelector:()=>({content:'alpha'})},location:{pathname:'/saved'}});
  return window;
 }
 const page=open();
 assert.equal(page.savedPlayer.name,'TestPlayer');
 assert.equal(page.localStorage.getItem('archerbox-dogs-v-skeletons-v1'),'saved');
 page.localStorage.setItem('archerbox-dogs-v-skeletons-v1','next');
 assert.equal(values.get(prefix+'archerbox-dogs-v-skeletons-v1'),'next');
 assert.equal(values.get('archerbox-dogs-v-skeletons-v1'),'old');
 values.set(prefix+'archerbox-verified-device','different');
 assert.equal(open().savedPlayer,undefined);
 values.delete(prefix+'archerbox-verified-device');
 values.set('__archerbox_restart_pending','yes');
 assert.throws(()=>page.localStorage.setItem('archerbox-dogs-v-skeletons-v1','bad'));
 assert.equal(open().savedPlayer,undefined);
});

test('scores stay on the original device until accepted, with one cumulative high score per run',async()=>{
 const {queueDeviceScore,syncDeviceScores}=await import('../public/charts/device-scores.js');
 const data=new Map(),storage={get length(){return data.size},key:i=>[...data.keys()][i],getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
 for(const progress of [5,12,9])queueDeviceScore(storage,'alpha',{game:'dogs-v-skeletons',event:'elimination',run:'test',progress});
 assert.equal(data.size,1);
 let sent=0,offline=true;
 const send=async(path,opts)=>{
  if(offline)return Response.json({},{status:503});
  if(path.endsWith('/play'))return Response.json({session:'session'});
  assert.equal(opts.headers['X-Saved-Device'],'alpha');
  assert.equal(JSON.parse(opts.body).progress,12);sent++;
  return Response.json({ok:true});
 };
 const sync=syncDeviceScores('alpha','player',{send,storage});
 assert.equal(await sync(),1);
 offline=false;
 await syncDeviceScores('other','other',{send,storage})();
 assert.equal(sent,0);
 assert.equal(await sync(),0);
 assert.equal(await sync(),0);
 assert.equal(sent,1);
});

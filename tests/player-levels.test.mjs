import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fantasyDatabase} from './helpers/fantasy-db.mjs';
import worker from '../worker/index.js';
import {handleCharts} from '../server/charts.js';
import {GAMES} from '../public/catalog.js';
import {METRICS} from '../public/charts/rules.js';
import {XP_REWARDS,levelInfo,levelThreshold,xpFor} from '../public/progression/rules.js';
import {createLevelClient} from '../public/progression/client.js';

test('all games award fitting XP and level thresholds stay exact',()=>{
  assert.deepEqual(new Set(XP_REWARDS.map(r=>r.game)),new Set(GAMES.map(g=>g.id)));
  assert.deepEqual(XP_REWARDS.map(r=>r.game+'/'+r.event).sort(),METRICS.flatMap(m=>Object.keys(m.events).map(e=>m.game+'/'+e)).sort());
  assert.equal(xpFor('neon-clash','elimination'),10);
  assert.equal(xpFor('touchdown-rush','touchdown'),50);
  assert.equal(xpFor('turbo-kart-racing','finish'),75);
  assert.equal(xpFor('fake','purchase'),0);
  assert.equal(levelInfo(0).level,1);assert.equal(levelInfo(99).remainingXP,1);
  assert.equal(levelInfo(100).level,2);assert.equal(levelInfo(100).earnedXP,0);assert.equal(levelInfo(100).neededXP,150);
  assert.equal(levelInfo(249).level,2);assert.equal(levelInfo(250).level,3);
  for(let level=1;level<=10000;level++){
    const start=levelThreshold(level),s=levelInfo(start);
    assert.equal(s.level,level);assert.equal(s.earnedXP,0);assert.equal(s.neededXP,100+(level-1)*50);
    assert.equal(levelInfo(s.nextLevelXP-1).level,level);
    assert.equal(levelInfo(s.nextLevelXP).level,level+1);
  }
  assert.equal(levelInfo(levelThreshold(5)).title,'Explorer');
  assert.equal(levelInfo(levelThreshold(100)).title,'Archerbox Icon');
  for(const invalid of [-1,NaN,Infinity,'100',1.5])assert.equal(levelInfo(invalid).totalXP,0);
});

test('server-owned XP credits saved achievements once, persists, and isolates browser profiles',async t=>{
  t.mock.timers.enable({apis:['Date'],now:Date.UTC(2026,11,6)});
  const {db,sqlite}=fantasyDatabase();
  const env={DB:db,ASSETS:{fetch:async()=>new Response('asset')}};
  async function request(path,{cookie,body,headers={}}={}){
    const response=await worker.fetch(new Request('https://arcade.test/api/'+path,{method:body?'POST':'GET',headers:{Origin:'https://arcade.test',...(body?{'Content-Type':'application/json'}:{}),...(cookie?{Cookie:cookie}:{}),...headers},...(body?{body:JSON.stringify(body)}:{})}),env);
    return {status:response.status,cookie:response.headers.get('Set-Cookie')?.split(';')[0],cache:response.headers.get('Cache-Control'),...await response.json()};
  }
  const first=await request('session',{body:{username:'One',color:'#abcdef'}}),second=await request('session',{body:{username:'Two'}});
  const cookie=first.cookie,other=second.cookie;
  let state=await request('charts/player',{cookie});assert.equal(state.level,1);assert.equal(state.totalXP,0);assert.equal(state.achievements,0);assert.equal(state.gamesPlayed,0);assert.match(state.cache,/no-store/);
  assert.equal((await request('charts/player')).status,401);
  assert.equal((await request('charts/player',{headers:{'oai-authenticated-user-id':'forged'}})).status,401);
  assert.equal((await request('charts/player',{cookie,body:{xp:999999,level:100}})).status,404);
  const rs=await request('charts/play',{cookie,body:{game:'neon-clash'}});
  const submit=(progress,extras={})=>request('charts/progress',{cookie,body:{game:'neon-clash',event:'elimination',run:'match-one',progress,session:rs.session,...extras}});
  assert.equal((await submit(5,{xp:100000,level:99})).added,5);
  state=await request('charts/player',{cookie});assert.equal(state.totalXP,50);assert.equal(state.level,1);
  await submit(5);await submit(3);state=await request('charts/player',{cookie});assert.equal(state.totalXP,50);
  await submit(10);state=await request('charts/player',{cookie});assert.equal(state.totalXP,100);assert.equal(state.level,2);assert.equal(state.earnedXP,0);
  const fs=await request('charts/play',{cookie,body:{game:'touchdown-rush'}});
  await request('charts/progress',{cookie,body:{game:'touchdown-rush',event:'touchdown',run:'football-one',progress:1,session:fs.session}});
  state=await request('charts/player',{cookie});assert.equal(state.totalXP,150);assert.equal(state.level,2);assert.equal(state.achievements,11);assert.equal(state.gamesPlayed,2);
  assert.equal((await request('charts/player?xp=999999&user=other',{cookie})).totalXP,150);
  const freshSession=await request('charts/play',{cookie,body:{game:'neon-clash'}});
  await submit(10,{session:freshSession.session});assert.equal((await request('charts/player',{cookie})).totalXP,150);
  assert.equal((await request('charts/player',{cookie:other})).totalXP,0);
  // A fresh client reads previous server results; no local coin balance or XP import is needed.
  const restored=await request('charts/player',{cookie,headers:{'oai-authenticated-user-id':'someone-else'}});
  assert.equal(restored.totalXP,150);assert.equal(restored.level,2);
  assert.equal('userId' in restored,false);assert.equal('code' in restored,false);
  const addPastScore=sqlite.prepare(`INSERT INTO chart_scores (id,user_id,game,session_id,event,run,progress,amount,points,created)
    SELECT ?,user_id,?,'retired-session',?,'retired-run',1,1,1,created FROM chart_scores WHERE session_id=? LIMIT 1`);
  addPastScore.run('past-maze','outpost-maze','finish',rs.session);
  addPastScore.run('past-basket','basketball-stars','basket',rs.session);
  const historical=await request('charts/player',{cookie});
  assert.equal(historical.totalXP,240,'earned XP survives game removal');
  assert.equal(historical.achievements,13);
  assert.equal(historical.gamesPlayed,2,'count only games in the current catalog');
  const golf=await request('charts/play',{cookie,body:{game:'mini-golf'}});
  assert.equal(golf.status,200);
  const round={game:'mini-golf',event:'finish',run:'golf-one',progress:1,session:golf.session};
  assert.equal((await request('charts/progress',{cookie,body:round})).added,1);
  assert.equal((await request('charts/progress',{cookie,body:round})).added,0);
  const afterGolf=await request('charts/player',{cookie});
  assert.equal(afterGolf.totalXP,330);
  assert.equal(afterGolf.achievements,14);
  assert.equal(afterGolf.gamesPlayed,3);
  const indexes=sqlite.prepare("PRAGMA index_list('chart_scores')").all();assert(indexes.some(i=>i.name==='chart_scores_user_game_event'));
  sqlite.close();
});

test('XP refresh handles a game event during loading, celebrates once, preserves errors, and drops a stale identity response',async()=>{
  const responses=[],states=[],ups=[],errors=[];
  const fetcher=()=>new Promise(resolve=>responses.push(resolve));
  const client=createLevelClient({fetcher,onState:s=>states.push(s),onLevelUp:s=>ups.push(s.level),onError:e=>errors.push(e.message)});
  const payload=xp=>Response.json({...levelInfo(xp),achievements:1,gamesPlayed:1});
  const tick=()=>new Promise(resolve=>setImmediate(resolve));
  client.connect('profile-one');responses.shift()(payload(90));await tick();assert.equal(client.getState().totalXP,90);
  const pending=client.refresh();void client.refresh({celebrate:true});
  responses.shift()(payload(90));await tick();
  assert.equal(responses.length,1);responses.shift()(payload(100));await pending;
  assert.equal(client.getState().level,2);assert.deepEqual(ups,[2]);
  const repeat=client.refresh({celebrate:true});responses.shift()(payload(100));await repeat;assert.deepEqual(ups,[2]);
  const failed=client.refresh({celebrate:true});responses.shift()(Response.json({error:'Offline'},{status:503}));await failed;
  assert.equal(client.getState().totalXP,100);assert.equal(errors.length,1);
  const stale=client.refresh();client.connect('profile-two');responses.shift()(payload(999999));await stale;await tick();
  assert.equal(client.getState(),null);assert.equal(responses.length,1);
  responses.shift()(payload(0));await tick();assert.equal(client.getState().level,1);assert.equal(client.getState().totalXP,0);assert.deepEqual(ups,[2]);
});

test('June 25 doubles only the new XP recorded within the Pacific event day',async()=>{
  const {db,sqlite}=fantasyDatabase();
  try {
    const start=Date.UTC(2027,5,25,7),end=Date.UTC(2027,5,26,7);
    const user='event-player',game='neon-clash';
    sqlite.prepare('INSERT INTO social_profiles (id,code,name,color,seen,created) VALUES (?,?,?,?,?,?)')
      .run(user,'event12345','EventPlayer','#c0f16b',start-1,start-1);
    async function api(path,now,body){
      const response=await handleCharts(new Request('https://arcade.test/api/charts/'+path,{
        method:body?'POST':'GET',
        headers:{'oai-authenticated-user-id':user,Origin:'https://arcade.test','Content-Type':'application/json'},
        ...(body?{body:JSON.stringify(body)}:{})
      }),db,{now:()=>now});
      const result=await response.json();
      assert(response.ok,JSON.stringify(result));
      return result;
    }
    const first=await api('play',start-1,{game});
    const submit=(progress,time,session=first.session)=>api('progress',time,{
      game,event:'elimination',run:'event-run',progress,session,xp_multiplier:99
    });
    await submit(1,start-1);
    const before=await api('player',start-1);
    assert.equal(before.totalXP,10);
    assert.equal(before.xpEvent.active,false);
    assert.equal(before.xpEvent.year,2027);

    await submit(2,start);
    assert.equal((await submit(2,start)).added,0);
    const live=await api('player',start);
    assert.equal(live.totalXP,30);
    assert.equal(live.xpEvent.active,true);
    assert.equal(live.xpEvent.multiplier,2);

    const last=await api('play',end-1,{game});
    await submit(3,end-1,last.session);
    assert.equal((await api('player',end-1)).totalXP,50);
    await submit(4,end,last.session);
    const after=await api('player',end);
    assert.equal(after.totalXP,60);
    assert.equal(after.achievements,4);
    assert.equal(after.xpEvent.active,false);
    assert.equal(after.xpEvent.year,2028);
    assert.equal((await api('player',Date.UTC(2028,5,25,7))).totalXP,60);
    assert.equal((await api('player',Date.UTC(2028,5,25,7))).xpEvent.active,true);
    const board=await api('leaderboard?game='+game,end);
    assert.equal(board.yourEntry.score,4);
    assert.deepEqual(sqlite.prepare('SELECT xp_multiplier FROM chart_scores ORDER BY created').all().map(r=>r.xp_multiplier),[1,2,2,1]);
  } finally {sqlite.close();}
});

test('XP cache reads only appended scores, counts double XP and recovers after score removal',async()=>{
 const {playerLevels}=await import('../server/player-levels.js');
 const {db,sqlite}=fantasyDatabase();
 const now=Date.now(),queries=[],prepare=db.prepare;
 db.prepare=sql=>{queries.push(sql);return prepare(sql)};
 const insert=sqlite.prepare(`INSERT INTO chart_scores (id,user_id,game,session_id,event,run,progress,amount,points,created,xp_multiplier)
  VALUES (?,?,'neon-clash','session','elimination','run',1,1,1,?,?)`);
 let record;
 const cache={read:async()=>structuredClone(record),write:async r=>{record=structuredClone(r)}};
 for(let i=0;i<1000;i++)insert.run('achievement'+i,'a',now,1);
 const read=async()=> (await playerLevels(db,'a',now,cache)).totalXP;
 assert.equal(await read(),10000);
 queries.length=0;
 assert.equal(await read(),10000);
 assert.equal(queries.length,1);
 assert.match(queries[0],/ORDER BY rowid DESC LIMIT 1/);
 insert.run('elsewhere','b',now,1);insert.run('bonus','a',now,2);
 assert.equal(await read(),10020);
 assert.match(queries.at(-1),/NOT INDEXED WHERE rowid>\?/);
 assert.equal((await playerLevels(db,'b',now,cache)).totalXP,10);
 assert.equal(await read(),10020);
 sqlite.exec("DELETE FROM chart_scores WHERE id='bonus'");
 insert.run('replacement','b',now,1);
 assert.equal(await read(),10000);
 sqlite.close();
});

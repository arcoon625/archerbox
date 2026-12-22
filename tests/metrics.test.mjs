import {readFileSync} from 'node:fs';
import {reportCache} from '../public/metrics-cache.js';
import {DatabaseSync} from 'node:sqlite';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {metrics} from '../server/metrics.js';

const migration=readFileSync(new URL('../drizzle/0017_metric_visits.sql',import.meta.url),'utf8');
test('dashboard counts visits across reloads and range boundaries without reading raw starts',async()=>{
 const db=new DatabaseSync(':memory:');
 db.exec(`CREATE TABLE social_profiles(id TEXT PRIMARY KEY,name TEXT);
 CREATE TABLE chart_sessions(user_id TEXT,game TEXT,started INTEGER);
 CREATE INDEX by_player ON chart_sessions(user_id,game,started);
 CREATE TABLE chart_presence(user_id TEXT,game TEXT,seen INTEGER);
 INSERT INTO social_profiles VALUES ('a','Alex'),('b','Alex');`);
 db.exec(migration);
 let scans=0;
 const adapter={prepare(sql){
  if(sql.includes('chart_sessions'))scans++;
  return {bind:(...args)=>({all:async()=>({results:db.prepare(sql).all(...args).map(r=>({...r}))})})};
 }};
 const now=500*86400000;
 const report=q=>metrics(adapter,new URLSearchParams(q),now);
 assert.equal((await report('days=0')).bins,1);
 const add=db.prepare('INSERT INTO chart_sessions VALUES(?,?,?)');
 for(const minutes of [1442,1439,1409,1409,30,0])add.run('a','fruit-seas',now-minutes*60000);
 add.run('b','fruit-seas',now);
 add.run('gone','fruit-seas',now);
 add.run('a','build-battle',now);
 scans=0;
 const r=await report('days=1');
 assert.equal(scans,0);
 assert.equal(r.totals.sessions,6);
 assert.deepEqual(r.previous,{players:1,sessions:1});
 assert.deepEqual(r.games[0],{game:'fruit-seas',players:2,sessions:4});
 assert.deepEqual(r.trend,[{bucket:0,players:1,sessions:1},{bucket:23,players:2,sessions:4}]);
 assert.equal((await report('days=1&people=1&game=fruit-seas')).people.length,2);
 for(const days of [0,7,30])assert.equal((await report('days='+days)).games[0].sessions,5);
 db.close();
});

test('backfill and late starts agree with the 30 minute rule, and resets remove visits',()=>{
 const db=new DatabaseSync(':memory:');
 db.exec(`CREATE TABLE social_profiles(id TEXT PRIMARY KEY);
 INSERT INTO social_profiles VALUES ('a');
 CREATE TABLE chart_sessions(user_id TEXT,game TEXT,started INTEGER);
 INSERT INTO chart_sessions VALUES ('a','g',0),('a','g',3000000),('a','g',3000000),('old','g',100);`);
 db.exec(migration);
 const times=()=>db.prepare('SELECT started FROM metric_visits ORDER BY started').all().map(r=>r.started);
 assert.deepEqual(times(),[0,3000000]);
 const add=db.prepare("INSERT INTO chart_sessions VALUES('a','g',?)");
 add.run(1500000);
 assert.deepEqual(times(),[0]);
 add.run(4800000);
 assert.deepEqual(times(),[0,4800000]);
 db.exec('DELETE FROM social_profiles');
 assert.deepEqual(times(),[]);
 db.close();
});

test('repeat requests share one load until expiry or refresh, and failures retry',async()=>{
 let now=0,calls=0;
 const cache=reportCache(async()=>{if(++calls===4)throw Error('Offline');return calls},()=>now);
 const q={days:1};
 assert.deepEqual(await Promise.all([cache.get(q),cache.get(q)]),[1,1]);
 assert.equal(await cache.get({days:7}),2);
 assert.equal(await cache.get(q),1);
 now=60000;
 assert.equal(await cache.get(q),3);
 cache.clear();
 await assert.rejects(cache.get(q));
 assert.equal(await cache.get(q),5);
});

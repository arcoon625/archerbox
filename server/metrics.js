import {DAY} from '../public/charts/rules.js';

// Scan starts in player/game order once. Collapse reloads before joining
// profiles, and reuse those visits for all the dashboard's summaries.
const visits=`WITH ordered AS (
 SELECT user_id,game,started,
 LAG(started) OVER (PARTITION BY user_id,game ORDER BY started,rowid) prior
 FROM chart_sessions WHERE started BETWEEN ? AND ?
), visits AS MATERIALIZED (
 SELECT s.user_id,s.game,s.started,p.name FROM ordered s JOIN social_profiles p ON p.id=s.user_id
 WHERE s.started>=? AND (prior IS NULL OR s.started-prior>=1800000)
)`;
const counts='COUNT(DISTINCT user_id) players, COUNT(*) sessions';
export async function metrics(db,params,now=Date.now()){
 const days=Number(params.get('days')??1),game=params.get('game')||'';
 const offset=Number(params.get('offset')||0);
 if(![1,7,30,0].includes(days)||(game&&!/^[a-z0-9-]{1,80}$/.test(game))||!Number.isSafeInteger(offset)||offset<0)
  throw Object.assign(Error('Invalid metrics filter.'),{status:400});
 const start=days?now-days*DAY:0;
 const query=(sql,...args)=>db.prepare(sql).bind(...args).all().then(r=>r.results);
 if(params.has('people')){
  // Group by profile, even when two people use the same display name.
  const people=await query(`${visits}, activity AS (
    SELECT s.user_id,s.name,s.game,COUNT(*) plays FROM visits s
    WHERE instr(lower(s.name),lower(?))>0 AND (?='' OR s.game=?)
    GROUP BY s.user_id,s.game
   ) SELECT name,SUM(plays) sessions,json_group_object(game,plays) games
   FROM activity GROUP BY user_id ORDER BY sessions DESC,name COLLATE NOCASE,user_id LIMIT 26 OFFSET ?`,
   start-1800000,now,start,(params.get('q')||'').slice(0,64),game,game,offset);
  return {more:people.length>25,people:people.slice(0,25).map(p=>({...p,games:JSON.parse(p.games)}))};
 }
 const [rows,live]=await Promise.all([
  query(`${visits}, summary AS (
   SELECT MIN(started) first,${counts},
   COUNT(DISTINCT CASE WHEN started>=? THEN user_id END) day,
   COUNT(DISTINCT CASE WHEN started>=? THEN user_id END) week,
   COUNT(DISTINCT CASE WHEN started>=? THEN user_id END) month
   FROM visits
  ), bounds AS (
   SELECT COALESCE(?,first,?) origin FROM summary
  ), limits AS (
   SELECT origin,COALESCE(?,MIN(30,MAX(1,CAST((?-origin+?-1)/? AS INTEGER)))) bins FROM bounds
  ), chart AS (
   SELECT *,MAX(1,CAST((?-origin+bins-1)/bins AS INTEGER)) width FROM limits
  )
  SELECT 'total' kind,NULL label,players,sessions,first,day,week,month,origin,bins,width FROM summary,chart
  UNION ALL SELECT 'game',game,${counts},NULL,NULL,NULL,NULL,NULL,NULL,NULL FROM visits WHERE started>=? GROUP BY game
  UNION ALL SELECT 'trend',MIN(bins-1,CAST((started-origin)/width AS INTEGER)) bucket,${counts},NULL,NULL,NULL,NULL,NULL,NULL,NULL
   FROM visits,chart WHERE started>=origin GROUP BY bucket
  UNION ALL SELECT 'previous',NULL,${counts},NULL,NULL,NULL,NULL,NULL,NULL,NULL FROM visits WHERE started>=? AND started<?`,
   0,now,0,now-DAY,now-7*DAY,now-30*DAY,days?start:null,now,days===1?24:days||null,now,DAY,DAY,now,start,start-days*DAY,start),
  query(`SELECT COUNT(DISTINCT user_id) players FROM chart_presence JOIN social_profiles p ON p.id=user_id
    WHERE game IS NOT NULL AND chart_presence.seen>? AND chart_presence.seen<=?`,now-75000,now)
 ]);
 const [{kind,label,origin:from,bins,width,...totals}]=rows;
 const groups=(type,key)=>rows.filter(r=>r.kind===type).map(({label,players,sessions})=>({...(key?{[key]:label}:{}),players,sessions}));
 const games=groups('game','game').sort((a,b)=>b.players-a.players||b.sessions-a.sessions||a.game.localeCompare(b.game));
 return {now,from,bins,width,totals,games,trend:groups('trend','bucket'),live:live[0].players,previous:days?groups('previous')[0]:undefined};
}

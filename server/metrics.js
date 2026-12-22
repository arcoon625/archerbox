import {DAY} from '../public/charts/rules.js';

// metric_visits holds one row per visit, regardless of reload count.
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
  const people=await query(`WITH activity AS (
    SELECT s.user_id,p.name,s.game,COUNT(*) plays FROM metric_visits s JOIN social_profiles p ON p.id=s.user_id
    WHERE s.started BETWEEN ? AND ? AND instr(lower(p.name),lower(?))>0 AND (?='' OR s.game=?)
    GROUP BY s.user_id,s.game
   ) SELECT name,SUM(plays) sessions,json_group_object(game,plays) games
   FROM activity GROUP BY user_id ORDER BY sessions DESC,name COLLATE NOCASE,user_id LIMIT 26 OFFSET ?`,
   start,now,(params.get('q')||'').slice(0,64),game,game,offset);
  return {more:people.length>25,people:people.slice(0,25).map(p=>({...p,games:JSON.parse(p.games)}))};
 }
 const [rows,live]=await Promise.all([
  query(`WITH summary AS (
   SELECT MIN(started) first,${counts},
   COUNT(DISTINCT CASE WHEN started>=? THEN user_id END) day,
   COUNT(DISTINCT CASE WHEN started>=? THEN user_id END) week,
   COUNT(DISTINCT CASE WHEN started>=? THEN user_id END) month
   FROM metric_visits WHERE started<=?
  ), bounds AS (
   SELECT COALESCE(?,first,?) origin FROM summary
  ), limits AS (
   SELECT origin,COALESCE(?,MIN(30,MAX(1,CAST((?-origin+?-1)/? AS INTEGER)))) bins FROM bounds
  ), chart AS (
   SELECT *,MAX(1,CAST((?-origin+bins-1)/bins AS INTEGER)) width FROM limits
  )
  SELECT 'total' kind,NULL label,players,sessions,first,day,week,month,origin,bins,width FROM summary,chart
  UNION ALL SELECT 'game',game,${counts},NULL,NULL,NULL,NULL,NULL,NULL,NULL FROM metric_visits WHERE started BETWEEN ? AND ? GROUP BY game
  UNION ALL SELECT 'trend',MIN(bins-1,CAST((started-origin)/width AS INTEGER)) bucket,${counts},NULL,NULL,NULL,NULL,NULL,NULL,NULL
   FROM metric_visits,chart WHERE started BETWEEN origin AND ? GROUP BY bucket
  UNION ALL SELECT 'previous',NULL,${counts},NULL,NULL,NULL,NULL,NULL,NULL,NULL FROM metric_visits WHERE started>=? AND started<?`,
   now-DAY,now-7*DAY,now-30*DAY,now,days?start:null,now,days===1?24:days||null,now,DAY,DAY,now,start,now,now,start-days*DAY,start),
  query(`SELECT COUNT(DISTINCT user_id) players FROM chart_presence JOIN social_profiles p ON p.id=user_id
    WHERE game IS NOT NULL AND chart_presence.seen>? AND chart_presence.seen<=?`,now-75000,now)
 ]);
 const [{kind,label,origin:from,bins,width,...totals}]=rows;
 const groups=(type,key)=>rows.filter(r=>r.kind===type).map(({label,players,sessions})=>({...(key?{[key]:label}:{}),players,sessions}));
 const games=groups('game','game').sort((a,b)=>b.players-a.players||b.sessions-a.sessions||a.game.localeCompare(b.game));
 return {now,from,bins,width,totals,games,trend:groups('trend','bucket'),live:live[0].players,previous:days?groups('previous')[0]:undefined};
}

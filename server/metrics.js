import {DAY,metricFor} from '../public/charts/rules.js';

const source='FROM chart_sessions s JOIN social_profiles p ON p.id=s.user_id';
const counts='COUNT(DISTINCT s.user_id) players, COUNT(*) sessions';
const windowed=source+' WHERE started BETWEEN ? AND ?';

export async function metrics(db,params,now=Date.now()){
 const days=Number(params.get('days')??1),game=params.get('game')||'';
 const offset=Number(params.get('offset')||0);
 if(![1,7,30,0].includes(days)||(game&&!metricFor(game))||!Number.isSafeInteger(offset)||offset<0)
  throw Object.assign(Error('Invalid metrics filter.'),{status:400});
 const start=days?now-days*DAY:0;
 const query=(sql,...args)=>db.prepare(sql).bind(...args).all().then(r=>r.results);
 if(params.has('people')){
  // Group by profile, even when two people use the same display name.
  const people=await query(`WITH activity AS (
    SELECT s.user_id,p.name,s.game,COUNT(*) plays ${windowed}
    AND instr(lower(p.name),lower(?))>0 AND (?='' OR s.game=?)
    GROUP BY s.user_id,s.game
   ) SELECT name,SUM(plays) sessions,json_group_object(game,plays) games
   FROM activity GROUP BY user_id ORDER BY sessions DESC,name COLLATE NOCASE,user_id LIMIT 26 OFFSET ?`,
   start,now,(params.get('q')||'').slice(0,64),game,game,offset);
  return {more:people.length>25,people:people.slice(0,25).map(p=>({...p,games:JSON.parse(p.games)}))};
 }
 const [totals]=await query(`SELECT MIN(started) first,${counts},
  COUNT(DISTINCT CASE WHEN started>=? THEN user_id END) day,
  COUNT(DISTINCT CASE WHEN started>=? THEN user_id END) week,
  COUNT(DISTINCT CASE WHEN started>=? THEN user_id END) month
  ${source} WHERE started<=?`,now-DAY,now-7*DAY,now-30*DAY,now);
 const from=days?start:totals.first??now;
 const bins=days===1?24:days||Math.min(30,Math.max(1,Math.ceil((now-from)/DAY)));
 const width=Math.max(1,Math.ceil((now-from)/bins));
 const [games,trend,live,previous]=await Promise.all([
  query(`SELECT game,${counts} ${windowed} GROUP BY game ORDER BY players DESC,sessions DESC,game`,from,now),
  query(`SELECT MIN(?,CAST((started-?)/? AS INTEGER)) bucket,${counts} ${windowed} GROUP BY bucket`,bins-1,from,width,from,now),
  query(`SELECT COUNT(DISTINCT user_id) players FROM chart_presence JOIN social_profiles p ON p.id=user_id
    WHERE game IS NOT NULL AND chart_presence.seen>? AND chart_presence.seen<=?`,now-75000,now),
  days?query(`SELECT ${counts} ${windowed}`,start-days*DAY,start-1):null
 ]);
 return {now,from,bins,width,totals,games,trend,live:live[0].players,previous:previous?.[0]};
}

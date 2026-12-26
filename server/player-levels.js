import {xpEvent,pullDay} from './arcade-events.js';
import {XP_REWARDS,levelInfo} from '../public/progression/rules.js';

// Keep XP from achievements saved before these games left the catalog.
const historicXP=[
  ['outpost-maze','finish',75],
  ['basketball-stars','basket',15]
];
const xpRates=new Map([
  ...XP_REWARDS.map(({game,event,xp})=>[game+'/'+event,xp]),
  ...historicXP.map(([game,event,xp])=>[game+'/'+event,xp])
]);
const currentGames=new Set(XP_REWARDS.map(({game})=>game));
// Scores are append-only until a player resets. Keep only totals and a
// watermark in private session storage. A removed/reused rowid invalidates
// the watermark. Bound the delta scan even on a busy shared database.
async function totals(db,id,cache){
 const full=async end=>(await db.prepare(`SELECT game,event,SUM(amount) AS amount,SUM(amount*xp_multiplier) AS xpAmount
   FROM chart_scores WHERE user_id=? ${end===undefined?'':'AND rowid<=?'} GROUP BY game,event`)
   .bind(id,...(end===undefined?[]:[end])).all()).results;
 if(!cache)return full();
 const previous=await cache.read().catch(()=>null);
 const last=await db.prepare('SELECT rowid AS cursor,id AS marker FROM chart_scores ORDER BY rowid DESC LIMIT 1').first();
 if(!last)return [];
 let rows;
 if(previous?.owner===id&&last.cursor>=previous.cursor&&last.cursor-previous.cursor<=256){
  if(last.cursor===previous.cursor&&last.marker===previous.marker)return previous.rows;
  const valid=await db.prepare('SELECT 1 FROM chart_scores WHERE rowid=? AND id=?').bind(previous.cursor,previous.marker).first();
  if(valid){
   rows=previous.rows;
   const recent=await db.prepare(`SELECT game,event,SUM(amount) AS amount,SUM(amount*xp_multiplier) AS xpAmount
    FROM chart_scores NOT INDEXED WHERE rowid>? AND rowid<=? AND user_id=? GROUP BY game,event`)
    .bind(previous.cursor,last.cursor,id).all();
   for(const item of recent.results){
    const old=rows.find(r=>r.game===item.game&&r.event===item.event);
    if(old){old.amount+=item.amount;old.xpAmount+=item.xpAmount}
    else rows.push(item);
   }
  }
 }
 rows??=await full(last.cursor);
 await cache.write({...last,owner:id,rows}).catch(()=>{});
 return rows;
}
export async function playerLevels(db,id,now,cache) {
  const results=await totals(db,id,cache);
  let xp=0,achievements=0;
  const played=new Set();
  for(const {game,event,amount,xpAmount} of results){
    xp+=xpAmount*(xpRates.get(game+'/'+event)||0);
    achievements+=amount;
    if(currentGames.has(game))played.add(game);
  }
  return {...levelInfo(xp),achievements,gamesPlayed:played.size,asOf:now,xpEvent:xpEvent(now),pullDay:pullDay(now)};
}

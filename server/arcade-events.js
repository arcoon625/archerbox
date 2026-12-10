import {annualPacificEvent,pullDay} from '../public/events/schedule.js';
import {HOLIDAYS} from '../public/events/holidays.js';
export {pullDay};

const DOUBLE_XP_DAY={name:'Double XP Day',month:6,day:25,multiplier:2};

export function xpEvent(now){
 return annualPacificEvent(now,DOUBLE_XP_DAY);
}

export function arcadeEvents(now){
 const events=HOLIDAYS.map(event=>annualPacificEvent(now,event));
 events.push({...pullDay(now),id:'pull-day'});
 return events.sort((a,b)=>Number(b.active)-Number(a.active)||a.year-b.year||a.month-b.month||a.day-b.day);
}

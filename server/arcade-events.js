import {annualPacificEvent} from '../public/events/schedule.js';
export {pullDay} from '../public/events/schedule.js';

const DOUBLE_XP_DAY={name:'Double XP Day',month:6,day:25,multiplier:2};

export function xpEvent(now){
 return annualPacificEvent(now,DOUBLE_XP_DAY);
}

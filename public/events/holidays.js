import {annualPacificEvent} from './schedule.js?v=holidays1';

export const HOLIDAYS=[
 {id:'new-year',name:'New Year’s Day',month:1,day:1,item:{id:'head-53',category:'head',name:'Firework Crown',kind:'fireworkcrown',color:'#b59af0',accent:'#f3ce73',pattern:'gold stars and firework bursts',price:30}},
 {id:'spring-bloom',name:'Spring Bloom',month:4,day:10,lastDay:12,item:{id:'head-54',category:'head',name:'Wildflower Crown',kind:'flowers',color:'#e8a1bd',accent:'#f4d479',pattern:'spring flowers',price:30}},
 {id:'anniversary',name:'Double XP Day',month:6,day:25,item:{id:'head-52',category:'head',name:'Archerbox Party Hat',kind:'partyhat',color:'#7c5ec4',accent:'#d9fa78',pattern:'confetti and a pom-pom',price:25}},
 {id:'halloween',name:'Halloween',month:10,day:31,item:{id:'head-51',category:'head',name:'Pumpkin Hat',kind:'pumpkinhat',color:'#e78a31',accent:'#6f9952',pattern:'jack-o-lantern',price:40}},
 {id:'winter',name:'Winter Gift Week',month:12,day:20,lastDay:25,item:{id:'pet-52',category:'pet',name:'Santa Polar Bear',kind:'santabear',color:'#f1ede0',accent:'#bf393b',pattern:'white fur and a Santa hat',price:60}}
];
const byItem=new Map(HOLIDAYS.map(event=>[event.item.id,event]));
export const holidayForItem=id=>byItem.get(id);
export const holidayItems=HOLIDAYS.map(event=>event.item);
export const holidayOffer=(id,now=Date.now())=>{
 const holiday=holidayForItem(id);
 return holiday?annualPacificEvent(now,holiday):null;
};

import {annualPacificEvent} from './schedule.js?v=holidays1';

export const HOLIDAYS=[
 {id:'new-year',name:'New Year’s Day',month:1,day:1,item:{id:'head-53',category:'head',name:'Firework Crown',kind:'fireworkcrown',color:'#b59af0',accent:'#f3ce73',pattern:'gold stars and firework bursts',price:30}},
 {id:'snow-day',name:'Snow Day',month:1,day:16,lastDay:18,item:{id:'back-11',category:'back',name:'Snowflake Wings',kind:'crystal',color:'#8bbedf',accent:'#effcfe',pattern:'snowflake',price:45}},
 {id:'valentine',name:'Valentine’s Day',month:2,day:14,item:{id:'face-53',category:'face',name:'Candy Heart Shades',kind:'heartglasses',color:'#ef638b',accent:'#ffd3df',pattern:'candy heart',price:30}},
 {id:'lucky-day',name:'Lucky Day',month:3,day:17,item:{id:'head-56',category:'head',name:'Lucky Clover Top Hat',kind:'cloverhat',color:'#278657',accent:'#e6c46b',pattern:'four-leaf clover',price:35}},
 {id:'spring-bloom',name:'Spring Bloom',month:4,day:10,lastDay:12,item:{id:'head-54',category:'head',name:'Wildflower Crown',kind:'flowers',color:'#e8a1bd',accent:'#f4d479',pattern:'spring flowers',price:30}},
 {id:'anniversary',name:'Double XP Day',month:6,day:25,item:{id:'head-52',category:'head',name:'Archerbox Party Hat',kind:'partyhat',color:'#7c5ec4',accent:'#d9fa78',pattern:'confetti and a pom-pom',price:25}},
 {id:'summer-splash',name:'Summer Splash',month:7,day:10,lastDay:12,item:{id:'back-12',category:'back',name:'Sunset Surfboard',kind:'surfboard',color:'#ec845c',accent:'#66d9ce',pattern:'sunset and waves',price:45}},
 {id:'harvest-fest',name:'Harvest Festival',month:9,day:22,lastDay:24,item:{id:'pet-54',category:'pet',name:'Harvest Fox',kind:'fox',color:'#d46538',accent:'#f7d5a1',pattern:'autumn leaves',price:50}},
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

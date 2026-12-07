const DOUBLE_XP_DAY={
 name:'Double XP Day',
 month:6,
 day:25,
 multiplier:2,
 timeZone:'America/Los_Angeles'
};
const pacificDate=new Intl.DateTimeFormat('en-US',{timeZone:DOUBLE_XP_DAY.timeZone,year:'numeric',month:'numeric',day:'numeric'});

export function xpEvent(now){
 const date={};
 for(const {type,value} of pacificDate.formatToParts(now)){
  if(type!=='literal')date[type]=Number(value);
 }
 const calendarDay=date.month*100+date.day;
 const eventDay=DOUBLE_XP_DAY.month*100+DOUBLE_XP_DAY.day;
 return {...DOUBLE_XP_DAY,active:calendarDay===eventDay,year:date.year+Number(calendarDay>eventDay)};
}

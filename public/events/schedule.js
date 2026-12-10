const timeZone='America/Los_Angeles';
const calendar=new Intl.DateTimeFormat('en-US',{timeZone,year:'numeric',month:'numeric',day:'numeric'});
const label=new Intl.DateTimeFormat('en-US',{month:'long',day:'numeric',year:'numeric',timeZone:'UTC'});

export function annualPacificEvent(now,event){
 const date={};
 for(const {type,value} of calendar.formatToParts(now)){
  if(type!=='literal')date[type]=Number(value);
 }
 const today=date.month*100+date.day,eventDay=event.month*100+event.day;
 const lastDay=event.month*100+(event.lastDay??event.day);
 return {...event,timeZone,active:today>=eventDay&&today<=lastDay,year:date.year+Number(today>lastDay)};
}

export function pullDay(now){
 return annualPacificEvent(now,{name:'Pull Day',month:10,day:5});
}

export function eventDateLabel({year,month,day}){
 return label.format(Date.UTC(year,month-1,day));
}

export function eventWindowLabel(event){
 return event.lastDay?label.formatRange(Date.UTC(event.year,event.month-1,event.day),Date.UTC(event.year,event.month-1,event.lastDay)):eventDateLabel(event);
}

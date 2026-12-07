const timeZone='America/Los_Angeles';
const calendar=new Intl.DateTimeFormat('en-US',{timeZone,year:'numeric',month:'numeric',day:'numeric'});
const label=new Intl.DateTimeFormat('en-US',{month:'long',day:'numeric',year:'numeric',timeZone:'UTC'});

export function annualPacificEvent(now,event){
 const date={};
 for(const {type,value} of calendar.formatToParts(now)){
  if(type!=='literal')date[type]=Number(value);
 }
 const today=date.month*100+date.day,eventDay=event.month*100+event.day;
 return {...event,timeZone,active:today===eventDay,year:date.year+Number(today>eventDay)};
}

export function pullDay(now){
 return annualPacificEvent(now,{name:'Pull Day',month:10,day:5});
}

export function eventDateLabel({year,month,day}){
 return label.format(Date.UTC(year,month-1,day));
}

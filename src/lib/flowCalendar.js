'use strict';
// Wall-clock calendar scheduling, with explicit IANA time zones.
// A missing/nonexistent local time (spring-forward gap) is skipped;
// a repeated local time (fall-back) is scheduled once per local date.
const formatterCache=new Map();
function formatter(zone){
  if(!formatterCache.has(zone))formatterCache.set(zone,new Intl.DateTimeFormat('en-GB',{
    timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',
    hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'
  }));
  return formatterCache.get(zone);
}
function parts(instant,zone){
  const values={};
  for(const p of formatter(zone).formatToParts(new Date(instant))){
    if(p.type!=='literal')values[p.type]=Number(p.value);
  }
  return values;
}
function validate(rule){
  if(!rule||typeof rule!=='object'||Array.isArray(rule))throw Error('Calendar schedule is required');
  const frequency=rule.frequency;
  if(!['daily','weekly','monthly'].includes(frequency))throw Error('Calendar frequency must be daily, weekly or monthly');
  if(typeof rule.time!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(rule.time))
    throw Error('Calendar time must be HH:mm');
  if(typeof rule.timezone!=='string'||rule.timezone.length>64)
    throw Error('Calendar timezone must be an IANA time zone');
  try{formatter(rule.timezone).format(new Date());}
  catch{throw Error('Calendar timezone is invalid');}
  let days=[];
  if(frequency==='weekly'){
    if(!Array.isArray(rule.days)||rule.days.length<1||rule.days.length>7||
       rule.days.some(day=>!Number.isInteger(day)||day<0||day>6)||
       new Set(rule.days).size!==rule.days.length)
      throw Error('Choose one or more unique weekdays (0=Sunday through 6=Saturday)');
    days=[...rule.days].sort((a,b)=>a-b);
  }
  const dayOfMonth=frequency==='monthly'?Number(rule.dayOfMonth):null;
  if(frequency==='monthly'&&(!Number.isInteger(dayOfMonth)||dayOfMonth<1||dayOfMonth>28))
    throw Error('Monthly day must be between 1 and 28');
  return {frequency,time:rule.time,timezone:rule.timezone,days,dayOfMonth};
}
function offsetAt(instant,zone){
  const p=parts(instant,zone);
  const localAsUtc=Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second);
  return localAsUtc-Math.floor(instant/1000)*1000;
}
function sameDate(p,y,m,d){return p.year===y&&p.month===m&&p.day===d;}
function nextOccurrence(input,afterMs=Date.now(),previousSlot=null){
  const rule=validate(input);
  if(!Number.isFinite(afterMs))throw Error('Invalid scheduling clock');
  const start=parts(afterMs,rule.timezone);
  const dateBase=Date.UTC(start.year,start.month-1,start.day);
  const [hour,minute]=rule.time.split(':').map(Number);
  const previous=previousSlot!=null?parts(new Date(previousSlot).getTime(),rule.timezone):null;
  // Allow an extra calendar cycle for nonexistent local times during DST gaps.
  for(let day=0;day<76;day++){
    const d=new Date(dateBase+day*86400000),y=d.getUTCFullYear(),m=d.getUTCMonth()+1,dt=d.getUTCDate();
    if(rule.frequency==='weekly'&&!rule.days.includes(d.getUTCDay()))continue;
    if(rule.frequency==='monthly'&&dt!==rule.dayOfMonth)continue;
    if(previous&&sameDate(previous,y,m,dt))continue;
    const naive=Date.UTC(y,m-1,dt,hour,minute);
    // Capture time-zone offsets on either side of a DST transition.
    const offsets=new Set([
      offsetAt(naive-86400000,rule.timezone),
      offsetAt(naive-21600000,rule.timezone),
      offsetAt(naive+21600000,rule.timezone),
      offsetAt(naive+86400000,rule.timezone)
    ]);
    const candidates=[];
    for(const offset of offsets){
      const utc=naive-offset,p=parts(utc,rule.timezone);
      if(sameDate(p,y,m,dt)&&p.hour===hour&&p.minute===minute&&utc>afterMs)
        candidates.push(utc);
    }
    if(candidates.length)return new Date(Math.min(...candidates)).toISOString();
  }
  throw Error('No upcoming time exists for this calendar schedule');
}
module.exports={validate,nextOccurrence};

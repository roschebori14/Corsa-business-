import {db} from './fb.js';

const DAY=86400000;
export {SOURCES,normalizeSource,normalizeDevice,sessionKey} from './analytics-utils.js';
import {normalizeSource,normalizeDevice,sessionKey} from './analytics-utils.js';
// Records one page view. `unique` is true only the first time a session is seen that day.
export async function recordVisit(biz,day,{session,source,device,ownHost}){
  const src=normalizeSource(source,ownHost),dev=normalizeDevice(device);
  let unique=false;
  if(session&&String(session).length>=8&&String(session).length<=80){
    const r=await db().ref(`pageVisitSessions/${biz.id}/${day}/${sessionKey(session)}`).transaction(v=>v?undefined:Date.now());
    unique=r.committed;
  }
  const result=await db().ref(`pageVisitDaily/${biz.id}/${day}`).transaction(v=>{
    const cur=v&&typeof v==='object'?v:{};
    const sources={...(cur.sources||{})},devices={...(cur.devices||{})};
    sources[src]=(Number(sources[src])||0)+1;devices[dev]=(Number(devices[dev])||0)+1;
    return {...cur,count:(Number(cur.count)||0)+1,unique:(Number(cur.unique)||0)+(unique?1:0),sources,devices,updatedAt:Date.now()};
  });
  return {committed:result.committed,count:result.snapshot.val()?.count||1,unique};
}
export async function recordEvent(biz,day,type){
  const field={booking_start:'bookingStarts',contact_click:'contactClicks'}[type];
  if(!field)return false;
  const r=await db().ref(`pageVisitDaily/${biz.id}/${day}`).transaction(v=>{
    const cur=v&&typeof v==='object'?v:{};
    return {...cur,[field]:(Number(cur[field])||0)+1,updatedAt:Date.now()};
  });
  return r.committed;
}
const dayKey=(ms,offsetMin)=>new Date(ms+offsetMin*60000).toISOString().slice(0,10);

// Aggregates the last `days` days into totals, a zero-filled series and breakdowns.
export async function getAnalytics(biz,days=30,offsetMin=60){
  days=[7,30,90].includes(days)?days:30;
  const now=Date.now(),keys=[];
  for(let i=days-1;i>=0;i--)keys.push(dayKey(now-i*DAY,offsetMin));
  const snap=await db().ref(`pageVisitDaily/${biz.id}`).orderByKey().startAt(keys[0]).endAt(keys[keys.length-1]).get();
  const raw=snap.val()||{};
  const series=keys.map(date=>{const v=raw[date]||{};return {date,views:Number(v.count)||0,unique:Number(v.unique)||0,bookingStarts:Number(v.bookingStarts)||0,contactClicks:Number(v.contactClicks)||0}});
  const sources={},devices={};
  for(const v of Object.values(raw)){
    for(const [k,n] of Object.entries(v.sources||{}))sources[k]=(sources[k]||0)+(Number(n)||0);
    for(const [k,n] of Object.entries(v.devices||{}))devices[k]=(devices[k]||0)+(Number(n)||0);
  }
  const since=Date.parse(keys[0]+'T00:00:00Z')-offsetMin*60000;
  const bookingRows=Object.values((await db().ref(`bookings/${biz.id}`).orderByChild('createdAt').startAt(since).get()).val()||{});
  const bookings=bookingRows.filter(b=>!['cancelled','rejected'].includes(b.status)&&b.source!=='manual').length;
  const sum=f=>series.reduce((n,d)=>n+d[f],0);
  const totals={views:sum('views'),unique:sum('unique'),bookingStarts:sum('bookingStarts'),contactClicks:sum('contactClicks'),bookings};
  totals.conversion=totals.unique?Math.min(100,Math.round(bookings/totals.unique*1000)/10):0;
  const topSources=Object.entries(sources).sort((a,b)=>b[1]-a[1]).map(([name,count])=>({name,count}));
  return {days,series,totals,sources:topSources,devices};
}
export async function weeklySummary(biz,offsetMin=60){
  const a=await getAnalytics(biz,7,offsetMin);
  return {views7:a.totals.views,unique7:a.totals.unique,bookingStarts7:a.totals.bookingStarts,topSource:a.sources[0]?a.sources[0].name.replace('_',' '):''};
}

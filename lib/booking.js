import {get,set,del,db,newId,upd} from './fb.js';
import {notify} from './notify.js';
import {reserveSlot} from './booking-lock.js';
export const toMin=t=>{const [h,m]=String(t??'').split(':').map(Number);return h*60+m};
// Firebase returns sparse arrays as objects and drops empty ones, so always normalise before iterating.
const asList=v=>Array.isArray(v)?v:(v&&typeof v==='object'?Object.values(v):[]);
export const toTime=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const DAYS=['sun','mon','tue','wed','thu','fri','sat'];
export function nowLocal(biz={}){const d=new Date(Date.now()+Number(biz.timezoneOffsetMin??process.env.TZ_OFFSET_MIN??60)*60000);return {date:d.toISOString().slice(0,10),min:d.getUTCHours()*60+d.getUTCMinutes()}}
export const dayOf=date=>DAYS[new Date(date+'T00:00:00Z').getUTCDay()];
export const isActive=b=>b.status==='active'&&(Date.now()<b.trialEndsAt||Date.now()<(b.paidUntil||0));

export async function slots(biz,svc,date){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date||''))return [];
  const h=biz.hours?.[dayOf(date)]; if(!h||h.closed||!h.open||!h.close)return [];
  if(asList(biz.closedDates).includes(date))return [];
  const dur=Number(svc.duration)||30, step=Number(biz.slotStep)||30, o=toMin(h.open), c=toMin(h.close), n=nowLocal(biz);
  if(!Number.isFinite(o)||!Number.isFinite(c))return [];
  const locks=Object.values((await get(`locks/${biz.id}/${date}`))||{}).filter(l=>l&&typeof l==='object'&&Number.isFinite(Number(l.s))&&Number.isFinite(Number(l.e))); const out=[];
  const breaks=asList(biz.breaks).filter(b=>b&&Number.isFinite(toMin(b.start))&&Number.isFinite(toMin(b.end)));
  for(let s=o;s+dur<=c;s+=step){
    if(date<n.date||(date===n.date&&s<=n.min))continue;
    if(breaks.some(b=>s<toMin(b.end)&&s+dur>toMin(b.start)))continue;
    if(locks.some(l=>s<l.e&&s+dur>l.s))continue;
    out.push(toTime(s));
  }
  return out;
}
// Atomic slot lock: Realtime DB transaction on the day node => only one concurrent writer wins.
async function lock(bizId,date,id,s,e){
  // Firebase aborts on undefined. Returning null would delete all locks for the day.
  const r=await db().ref(`locks/${bizId}/${date}`).transaction(cur=>reserveSlot(cur,id,s,e)??undefined);
  return r.committed;
}
export async function createBooking(biz,{serviceId,date,time,name,phone,email,notes,source}){
  const svc=await get(`services/${biz.id}/${serviceId}`);
  if(!svc||svc.active===false)return {ok:false,error:'Unknown service'};
  if(!name?.trim()||!phone?.trim())return {ok:false,error:'Name and phone are required'};
  if(String(name).trim().length>100||String(phone).trim().length>40||String(email||'').length>160||String(notes||'').length>1500)return {ok:false,error:'Please shorten the booking details and try again.'};
  if(!isActive(biz))return {ok:false,error:'This business is not accepting bookings right now'};
  if(!/^\d{2}:\d{2}$/.test(time||'')||!(await slots(biz,svc,date)).includes(time))return {ok:false,error:'That time is not available'};
  const id=newId(), s=toMin(time), e=s+Number(svc.duration);
  if(!(await lock(biz.id,date,id,s,e)))return {ok:false,error:'That time was just taken, please pick another'};
  const b={id,serviceId,serviceName:svc.name,price:svc.price,duration:svc.duration,date,time,customerName:name.trim(),phone:phone.trim(),email:(email||'').trim(),notes:notes||'',status:biz.autoApprove===false?'pending':'confirmed',source:source||'web',createdAt:Date.now()};
  try{await set(`bookings/${biz.id}/${id}`,b)}catch{await del(`locks/${biz.id}/${date}/${id}`);return {ok:false,error:'Could not save the booking'}}
  try {await db().ref('platformCounters/bookings').transaction(v=>(Number(v)||0)+1)}
  catch(e){console.error('Booking saved; counter update failed:',e)}
  try {
    const key=b.phone.replace(/\D/g,'')||id,customerRef=db().ref(`customers/${biz.id}/${key}`),createdAt=Date.now();
    const customerResult=await customerRef.transaction(cur=>cur
      ?{...cur,key,name:b.customerName,phone:b.phone,email:b.email||cur.email||'',lastBooking:createdAt,bookings:(Number(cur.bookings)||0)+1}
      :{key,name:b.customerName,phone:b.phone,email:b.email||'',notes:'',createdAt,lastBooking:createdAt,bookings:1,counterCreatedBy:id});
    if(customerResult.committed&&customerResult.snapshot.val()?.counterCreatedBy===id)await db().ref('platformCounters/customers').transaction(v=>(Number(v)||0)+1);
    await notify(biz,'booking',`New booking: ${b.customerName}`,`${b.serviceName} on ${date} at ${time} (${b.status})`);
  } catch (e) { console.error('Booking saved; secondary customer/notification update failed:',e); }
  return {ok:true,booking:b};
}
export async function setStatus(biz,id,status){
  const b=await get(`bookings/${biz.id}/${id}`); if(!b)return {ok:false,error:'Not found'};
  if(['cancelled','rejected','completed'].includes(status))await del(`locks/${biz.id}/${b.date}/${id}`);
  await upd(`bookings/${biz.id}/${id}`,{status}); return {ok:true};
}
export async function reschedule(biz,id,date,time){
  const b=await get(`bookings/${biz.id}/${id}`); if(!b)return {ok:false,error:'Not found'};
  if(!['pending','confirmed'].includes(b.status))return {ok:false,error:'Only pending or confirmed bookings can be rescheduled.'};
  const svc=await get(`services/${biz.id}/${b.serviceId}`)||{duration:b.duration};
  const free=await slots(biz,svc,date);
  const sameSlot=date===b.date&&time===b.time;
  if(!sameSlot&&!free.includes(time))return {ok:false,error:'That time is not available'};
  const s=toMin(time),e=s+Number(b.duration);
  if(!(await lock(biz.id,date,id,s,e)))return {ok:false,error:'That time was just taken'};
  // On the same day the transaction already replaced the old lock under this id.
  const changes={[`bookings/${biz.id}/${id}/date`]:date,[`bookings/${biz.id}/${id}/time`]:time};
  if(date!==b.date)changes[`locks/${biz.id}/${b.date}/${id}`]=null;
  await db().ref().update(changes);
  return {ok:true};
}

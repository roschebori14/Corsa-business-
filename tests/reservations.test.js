import {it,expect,beforeEach} from 'vitest';
import {reset,get,set,list} from './fake-db';
import {createBooking,reschedule} from '../lib/booking.js';

const biz={id:'studio',status:'active',paidUntil:Date.now()+86400000,
  hours:Object.fromEntries(['sun','mon','tue','wed','thu','fri','sat'].map(d=>[d,{open:'08:00',close:'16:00'}]))};
const request={serviceId:'cut',name:'Sam',phone:'123',date:'2099-11-15',time:'09:00'};
const path='locks/studio/'+request.date;
beforeEach(async()=>{
  reset();
  await set('services/studio/cut',{id:'cut',name:'Haircut',duration:30,price:1000});
});

it('allows just one simultaneous reservation without clearing other locks',async()=>{
  await set(path+'/earlier',{s:480,e:510});
  const results=await Promise.all([createBooking(biz,request),createBooking(biz,request)]);
  expect(results.filter(r=>r.ok)).toHaveLength(1);
  expect(await list('bookings/studio')).toHaveLength(1);
  const winner=results.find(r=>r.ok).booking;
  expect(await get(path)).toEqual({earlier:{s:480,e:510},[winner.id]:{s:540,e:570}});
});

it('keeps the replacement lock when moving on the same day',async()=>{
  const {booking}=await createBooking(biz,request);
  expect((await reschedule(biz,booking.id,request.date,'10:00')).ok).toBe(true);
  expect(await get(path+'/'+booking.id)).toEqual({s:600,e:630});
  expect((await createBooking(biz,{...request,time:'10:00'})).ok).toBe(false);
  expect((await createBooking(biz,request)).ok).toBe(true);
});

it('moves a reservation across dates and releases only the original day',async()=>{
  const {booking}=await createBooking(biz,request);
  const next='2099-11-16';
  await reschedule(biz,booking.id,next,'11:00');
  expect(await get(path+'/'+booking.id)).toBeNull();
  expect(await get('locks/studio/'+next+'/'+booking.id)).toEqual({s:660,e:690});
  expect(await get('bookings/studio/'+booking.id)).toMatchObject({date:next,time:'11:00'});
});

import {describe,it,expect} from 'vitest';
import {slots} from '../lib/booking.js';
const hours=Object.fromEntries(['mon','tue','wed','thu','fri','sat','sun'].map(d=>[d,{open:'08:00',close:'10:00'}]));
describe('slots',()=>{
  it('tolerates Firebase-shaped (object) breaks and closed dates and malformed entries',async()=>{
    const biz={id:'b1',hours,breaks:{1:{start:'09:00',end:'09:30'},2:{}},closedDates:{0:'2099-01-01'},slotStep:30};
    const out=await slots(biz,{duration:30},'2099-06-03');
    expect(out).toEqual(['08:00','08:30','09:30']);
  });
  it('returns no slots for malformed opening hours instead of throwing',async()=>{
    expect(await slots({id:'b1',hours:{...hours,mon:{open:'bad',close:'10:00'}}},{duration:30},'2099-06-01')).toEqual([]);
  });
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {toMin,toTime,dayOf,nowLocal,isActive} from '../lib/booking.js';

test('time conversion is stable at day boundaries',()=>{
  assert.equal(toMin('00:00'),0);
  assert.equal(toMin('23:59'),1439);
  assert.equal(toTime(0),'00:00');
  assert.equal(toTime(1439),'23:59');
});
test('dayOf uses calendar date rather than server timezone',()=>{
  assert.equal(dayOf('2026-12-15'),'tue');
  assert.equal(dayOf('2026-12-13'),'sun');
});
test('business timezone offset is applied to local booking date and minutes',()=>{
  const realNow=Date.now;
  try{
    Date.now=()=>Date.parse('2026-12-15T23:30:00.000Z');
    assert.deepEqual(nowLocal({timezoneOffsetMin:60}),{date:'2026-12-16',min:30});
    assert.deepEqual(nowLocal({timezoneOffsetMin:-300}),{date:'2026-12-15',min:1110});
  }finally{Date.now=realNow;}
});
test('subscription activity requires approved status and an unexpired trial or paid period',()=>{
  const now=Date.now();
  assert.equal(isActive({status:'active',trialEndsAt:now+1000,paidUntil:0}),true);
  assert.equal(isActive({status:'pending',trialEndsAt:now+1000,paidUntil:0}),false);
  assert.equal(isActive({status:'active',trialEndsAt:now-1000,paidUntil:now-1}),false);
  assert.equal(isActive({status:'active',trialEndsAt:now-1000,paidUntil:now+1000}),true);
});

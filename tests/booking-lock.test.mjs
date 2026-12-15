import test from 'node:test';
import assert from 'node:assert/strict';
import {reserveSlot} from '../lib/booking-lock.js';
test('overlapping concurrent booking reservations are rejected',()=>{
  const first=reserveSlot({},'booking-a',540,600);
  assert.deepEqual(first,{'booking-a':{s:540,e:600}});
  assert.equal(reserveSlot(first,'booking-b',570,630),null);
});
test('adjacent and independent staff-time reservations remain available',()=>{
  const first=reserveSlot({},'booking-a',540,600);
  assert.deepEqual(reserveSlot(first,'booking-b',600,660),{'booking-a':{s:540,e:600},'booking-b':{s:600,e:660}});
});
test('a booking may replace its own lock without conflicting with itself',()=>{
  const current={'booking-a':{s:540,e:600}};
  assert.deepEqual(reserveSlot(current,'booking-a',600,660),{'booking-a':{s:600,e:660}});
});

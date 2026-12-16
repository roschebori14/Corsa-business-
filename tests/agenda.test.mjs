import {test} from 'node:test';
import assert from 'node:assert/strict';
import {weekFrom,bookingSummary} from '../lib/agenda.js';

test('seven local dates span a leap day',()=>{
  assert.deepEqual(weekFrom('2028-02-28'), ['2028-02-28','2028-02-29','2028-03-01','2028-03-02','2028-03-03','2028-03-04','2028-03-05']);
});
test('agenda omits private fields and cancelled slots and separates upcoming from earlier today',()=>{
  const date='2026-12-30';
  const base={date,status:'confirmed',price:100,phone:'private'};
  const rows=[{...base,time:'13:00'}, {...base,time:'09:00',source:'ai'},
    {...base,date:'2027-01-01',time:'08:00',status:'pending'},
    {...base,date:'2027-01-06',time:'14:00'},
    {...base,status:'completed'}, {...base,status:'cancelled'}];
  const stats=bookingSummary(rows,{date,min:700});
  assert.deepEqual(stats.agenda.map(b=>b.time),['09:00','13:00','08:00']);
  assert.equal('phone' in stats.agenda[0],false);
  assert.equal(stats.upcoming,2);
  assert.equal(stats.revenue,400);
  assert.equal(stats.aiBookings,1);
  assert.equal(stats.pending,1);
});

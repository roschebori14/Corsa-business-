import {beforeEach,expect,it} from 'vitest';
import {reset,set} from './fake-db';
import {call,jar,tokenFor} from './helpers';
import * as routes from '../app/api/[...path]/route.js';

beforeEach(async()=>{
  reset();
  jar.corsa=await tokenFor('owner');
  await set('users/owner',{id:'owner',role:'owner',bizId:'studio',status:'active'});
  await set('businesses/studio',{id:'studio',status:'active',timezoneOffsetMin:60});
});

it('paginates ties and finds pending requests outside the latest 100 for this owner only',async()=>{
  for(let n=0;n<120;n++){
    const id='b'+String(n).padStart(3,'0');
    await set('bookings/studio/'+id,{id,createdAt:100,status:n?'completed':'pending'});
  }
  await set('bookings/other/x',{id:'x',createdAt:500,status:'pending'});
  const fetchPage=async query=>(await call(routes,'GET','bookings',{query})).json;
  const page=await fetchPage('');
  expect(page.length).toBe(100);
  const older=await fetchPage('?before=100&key='+page.at(-1).id);
  expect(older.length).toBe(20);
  expect(new Set([...page,...older].map(b=>b.id)).size).toBe(120);
  expect((await fetchPage('?status=pending')).map(b=>b.id)).toEqual(['b000']);
});

it('keeps the agenda tenant scoped and available only to signed-in owners',async()=>{
  await set('bookings/other/x',{id:'x',createdAt:500,status:'pending'});
  const stats=await call(routes,'GET','stats');
  expect(stats.json).toMatchObject({bookings:0,pending:0,agenda:[]});
  delete jar.corsa;
  expect((await call(routes,'GET','stats')).status).toBe(401);
});

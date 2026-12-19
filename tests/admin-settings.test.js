import {beforeEach,expect,it} from 'vitest';
import {reset,get,set,list} from './fake-db.js';
import {call,jar,tokenFor} from './helpers.js';
import * as routes from '../app/api/[...path]/route.js';

const request=(method,body)=>call(routes,method,'super/settings',{body,origin:'https://corsa.test'});
beforeEach(async()=>{
  reset();
  jar.corsa=await tokenFor('admin');
  await set('users/admin',{id:'admin',role:'super',status:'active',email:'admin@example.com'});
  await set('platformSettings',{defaultTrialDays:7,monthlyPriceXaf:5000,other:'untouched'});
});

it('returns the saved values, updates the public plan and keeps an audit entry',async()=>{
  const values={maintenance:false,publicRegistration:false,defaultTrialDays:0,monthlyPriceXaf:7500,supportEmail:'team@example.com'};
  expect(await request('POST',values)).toEqual({status:200,json:values});
  expect((await request('GET')).json).toEqual(values);
  expect(await get('platformSettings/other')).toBe('untouched');
  expect(await list('audit')).toMatchObject([{action:'platform_settings_updated',by:'admin@example.com'}]);
  expect((await call(routes,'GET','public/plan')).json).toEqual({trialDays:0,price:7500});
});

it.each([{defaultTrialDays:91},{defaultTrialDays:''},{monthlyPriceXaf:-1},{monthlyPriceXaf:1.2},
  {monthlyPriceXaf:10000001},{supportEmail:'invalid'},{maintenance:'false'}])
('rejects invalid settings without partially applying other fields (%#)',async input=>{
  expect((await request('POST',{publicRegistration:false,...input})).status).toBe(400);
  expect(await get('platformSettings/publicRegistration')).toBeNull();
  expect(await list('audit')).toEqual([]);
});

it('restricts settings writes to super admins',async()=>{
  await set('users/admin/role','owner');
  expect((await request('POST',{defaultTrialDays:30})).status).toBe(403);
  expect(await get('platformSettings/defaultTrialDays')).toBe(7);
});

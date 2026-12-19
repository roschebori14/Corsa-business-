import {beforeEach,afterEach,it,expect,vi} from 'vitest';
import {call,jar,tokenFor} from './helpers.js';
import {reset,set,upd,get} from './fake-db.js';
import * as routes from '../app/api/[...path]/route.js';
import {GET as health} from '../app/api/health/route.js';
import {issue,issueCustomer,me,customerMe} from '../lib/auth.js';
import {limited} from '../lib/rate.js';
import config from '../next.config.mjs';
import rules from '../database.rules.json';

const owner={id:'u',role:'owner',bizId:'b',status:'active'};
const origin='https://corsa.test';
beforeEach(async()=>{
  reset();
  for(const name of Object.keys(jar))delete jar[name];
  await set('users/u',owner);
  await set('businesses/b',{id:'b',status:'active',paymentGateway:{apiKey:'fixture'}});
});
afterEach(()=>vi.unstubAllEnvs());
it('keeps customers, businesses and suspended accounts separate',async()=>{
  await issueCustomer({id:'u'});
  jar.corsa=jar.corsa_customer;
  expect(await me()).toBeNull();
  await issue(owner);
  jar.corsa_customer=jar.corsa;
  expect(await customerMe()).toBeNull();
  expect((await me()).id).toBe('u');
  await upd('users/u',{status:'suspended'});
  expect(await me()).toBeNull();
});
it('invalidates business sessions after a password change',async()=>{
  await issue(owner);
  await upd('users/u',{passwordChangedAt:Date.now()});
  expect(await me()).toBeNull();
  await issue(await get('users/u'));
  expect((await me()).id).toBe('u');
});
it('requires actual customer email verification before displaying history',async()=>{
  await set('customerUsers/u',{id:'u',emailVerified:true,email:'demo@example.com'});
  await issueCustomer({id:'u'});
  expect((await call(routes,'GET','customer/bookings')).status).toBe(403);
  await upd('customerUsers/u',{emailVerifiedAt:Date.now()});
  expect((await call(routes,'GET','customer/bookings')).status).toBe(200);
});
it('blocks guest, owner-to-admin and cross-origin writes',async()=>{
  expect((await call(routes,'GET','services')).status).toBe(401);
  jar.corsa=await tokenFor('u');
  expect((await call(routes,'GET','super/overview')).status).toBe(403);
  for(const attacker of [undefined,'https://other.test','http://corsa.test']){
    expect((await call(routes,'POST','notifications/read',{origin:attacker,body:{}})).status).toBe(403);
  }
  expect((await call(routes,'POST','notifications/read',{origin,body:{}})).status).toBe(200);
});
it('does not return payment credentials to the dashboard',async()=>{
  await issue(owner);
  const data=await call(routes,'GET','me');
  expect(data.json.biz.id).toBe('b');
  expect(data.json.biz).not.toHaveProperty('paymentGateway');
});
it('restricts diagnostic details to authenticated headers',async()=>{
  vi.stubEnv('CRON_SECRET','test-value');
  const url=origin+'/api/health?secret=test-value';
  const minimal=await health(new Request(url));
  expect(minimal.headers.get('cache-control')).toBe('no-store');
  expect(await minimal.json()).not.toHaveProperty('env');
  const detailed=await health(new Request(origin+'/api/health',{headers:{authorization:'Bearer test-value'}}));
  expect(await detailed.json()).toHaveProperty('env');
});
it('fails closed without scheduled job configuration',async()=>{
  vi.stubEnv('CRON_SECRET',undefined);
  expect((await call(routes,'GET','cron/reminders')).status).toBe(403);
});
it('rejects invalid object payloads and oversized requests',async()=>{
  expect((await call(routes,'POST','auth/login',{body:[]})).status).toBe(400);
  expect((await call(routes,'POST','auth/login',{body:{email:'a'.repeat(270000)}})).status).toBe(413);
});
it('enforces the window limit independently per key',async()=>{
  expect(await limited('one',1)).toBe(false);
  expect(await limited('one',1)).toBe(true);
  expect(await limited('two',1)).toBe(false);
});
it('ships deny-by-default database rules and enforced framing protection',async()=>{
  expect(rules.rules['.read']).toBe(false);
  expect(rules.rules['.write']).toBe(false);
  const headers=(await config.headers())[0].headers;
  expect(headers.find(h=>h.key==='Content-Security-Policy').value).toContain("frame-ancestors 'none'");
});

it('checks the full account address before issuing recovery mail',async()=>{
  await set('userByEmail/name_tag@example_com','u');
  await upd('users/u',{email:'name.tag@example.com'});
  const result=await call(routes,'POST','auth/forgot-password',{body:{email:'name_tag@example.com'}});
  expect(result.status).toBe(200);
  expect(await get('emailActionTokens')).toBeNull();
});
it('rejects untrusted public link schemes and normalizes social handles',async()=>{
  const {publicLink}=await import('../lib/public-links.js');
  expect(publicLink('data:text/html,hello')).toBe('');
  expect(publicLink('https://example.org/','facebook')).toBe('');
  expect(publicLink('@myshop','instagram')).toBe('https://www.instagram.com/myshop');
  expect(publicLink('https://example.org')).toBe('https://example.org/');
});

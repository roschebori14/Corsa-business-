import {beforeEach, expect, it} from 'vitest';
import {reset, list} from './fake-db.js';
import {call} from './helpers.js';
import {runAssistant} from '@/lib/ai';
import * as routes from '../app/api/[...path]/route.js';

const business = {
  businessName:'Studio', category:'Beauty & Salon', description:'Hair salon', address:'Akwa',
  ownerName:'Jo', phone:'123456789', logo:'https://example.com/logo.png',
  email:'owner@example.com', password:'test-password', paymentMethods:{momo:{enabled:true,number:'+237 677123456',accountName:'Jo'},orange:{enabled:false}}
};
const assistant = {
  style:'Friendly and concise', info:'Next to the library', rules:'24 hours notice',
  answers:['Walk-ins welcome.', ' Cash only. ', 'Bring a photo.']
};
const register = data => call(routes, 'POST', 'auth/register', {body:{...business, assistant:data}});
beforeEach(reset);

it.each([null, {...assistant, info:' '}, {...assistant, rules:[]}, {...assistant, answers:['a']},
  {...assistant, answers:['one','two','   ']}, {...assistant, answers:['one','two','x'.repeat(1501)]}])
('rejects incomplete assistant setup before writing an account (%#)', async input => {
  expect((await register(input)).status).toBe(400);
  expect(await list('businesses')).toHaveLength(0);
  expect(await list('users')).toHaveLength(0);
});

it('saves editable FAQs and handles exact customer questions without a model call', async () => {
  const result = await register({...assistant,enabled:false,extra:'discard me'});
  expect(result.status).toBe(200);
  expect(result.json).toMatchObject({pendingApproval:true, verificationRequired:false});
  const [biz] = await list('businesses');
  expect(biz.status).toBe('pending');
  expect(biz.ai).toMatchObject({enabled:true,info:assistant.info,rules:assistant.rules,style:assistant.style});
  expect(biz.ai.extra).toBeUndefined();
  expect(biz.ai.faqs).toHaveLength(3);
  expect(biz.ai.faqs[1].a).toBe('Cash only.');
  expect(await runAssistant({...biz,paymentMethods:{}},[],[],' HOW can I pay ?')).toEqual({manual:true,reply:'Cash only.'});
  expect(await runAssistant(biz,[],[],' What should I bring?')).toEqual({manual:true,reply:'Bring a photo.'});
});

it('rejects registration without at least one valid customer payment method', async () => {
  const result=await call(routes,'POST','auth/register',{body:{...business,paymentMethods:{momo:{enabled:false},orange:{enabled:false}},assistant}});
  expect(result.status).toBe(400);expect(await list('businesses')).toHaveLength(0);
});

it('answers customer payment questions with configured methods instead of stale FAQ text',async()=>{
  await register(assistant);const [biz]=await list('businesses');
  const result=await runAssistant(biz,[],[],'How can I pay?');
  expect(result.reply).toContain('+237 677123456');
  expect(result.reply).toContain('MTN Mobile Money');
  expect(result.reply).not.toContain('Orange Money');
});
it('stores configured customer payment methods on the business', async()=>{
  await register(assistant);const [biz]=await list('businesses');expect(biz.paymentMethods.momo).toEqual({enabled:true,number:'+237 677123456',accountName:'Jo'});expect(biz.paymentMethods.orange.enabled).toBe(false);
});

it('stores French starter questions for French applications', async () => {
  await register({...assistant,locale:'fr',answers:['Oui','En espèces','Une photo']});
  const [biz] = await list('businesses');
  expect(biz.ai.faqs[1].q).toBe('Comment puis-je payer ?');
  expect(await runAssistant({...biz,paymentMethods:{}},[],[],'Comment puis-je payer ?')).toEqual({manual:true,reply:'En espèces'});
});

it.each([undefined, '', '  '])('allows registration without a logo (%#)', async logo=>{
  const result=await call(routes,'POST','auth/register',{body:{...business,assistant,logo}});
  expect(result.status).toBe(200);
  expect(await list('businesses')).toMatchObject([{logo:'',status:'pending'}]);
});
it.each(['http://example.org/logo.jpg','javascript:alert(1)',{}])('rejects an invalid supplied logo (%#)',async logo=>{
  const result=await call(routes,'POST','auth/register',{body:{...business,assistant,logo}});
  expect(result.status).toBe(400);
  expect(await list('businesses')).toHaveLength(0);
});

import {describe,it,expect} from 'vitest';
import {ruleBasedReply,hoursText,isFrench} from '../lib/ai-fallback.js';
import {fallbackProviders,callFallbackProviders} from '../lib/llm-fallback.js';
const hours=Object.fromEntries(['mon','tue','wed','thu','fri','sat'].map(d=>[d,{open:'08:00',close:'18:00'}]));hours.sun={closed:true};
const biz={name:'Salon Rosch',address:'Buea, Cameroon',phone:'+237650674817',hours,policies:'Cancel 24h before.',paymentInfo:'MoMo 650674817',ai:{name:'Rosa'}};
const services=[{name:'Haircut',price:5000,duration:30},{name:'Hidden',price:1,duration:5,active:false}];
const r=m=>ruleBasedReply({biz,services,message:m});
describe('rule-based fallback',()=>{
  it('answers "Where to book" and "How do I book" with booking help, not an address',()=>{
    expect(r('Where to book')).toMatch(/book right here/);expect(r('How do I book')).toMatch(/book right here/);
  });
  it('lists only active services with real prices',()=>{expect(r('what are your prices?')).toMatch(/Haircut: 5.000 XAF \(30 min\)/);expect(r('prices')).not.toMatch(/Hidden/)});
  it('groups opening hours',()=>{expect(hoursText(hours)).toBe('Mon–Sat: 08:00–18:00, Sun: closed');expect(r('what time do you open')).toMatch(/Mon–Sat: 08:00–18:00/)});
  it('answers location, contact, payment, policy and greetings from saved data',()=>{
    expect(r('where are you located?')).toMatch(/Buea/);expect(r('your phone number?')).toMatch(/650674817/);
    expect(r('how can I pay')).toMatch(/MoMo/);expect(r('cancellation policy')).toMatch(/24h/);expect(r('Hello')).toMatch(/Rosa/);
  });
  it('replies in French when the customer writes French',()=>{expect(isFrench('Quels sont vos horaires ?',biz)).toBe(true);expect(r('Quels sont vos horaires ?')).toMatch(/Nos horaires/);expect(r('Comment réserver ?')).toMatch(/réserver directement/)});
  it('never invents: returns null when it has no data or no matching intent',()=>{
    expect(r('do you do bridal makeup on mars?')).toBeNull();
    expect(ruleBasedReply({biz:{name:'X'},services:[],message:'what are your prices'})).toBeNull();
  });
});
describe('backup AI providers',()=>{
  it('are only enabled when keys exist',()=>{expect(fallbackProviders({})).toEqual([]);expect(fallbackProviders({GROQ_API_KEY:'k'})[0].name).toBe('groq')});
  it('falls through providers and parses JSON',async()=>{
    const f=async url=>url.includes('groq')?{ok:false,status:429,text:async()=>'quota'}:{ok:true,status:200,json:async()=>({choices:[{message:{content:'{"reply":"hi","action":null}'}}]})};
    const out=await callFallbackProviders({system:'s',contents:[{role:'user',parts:[{text:'hi'}]}],providers:fallbackProviders({GROQ_API_KEY:'a',OPENROUTER_API_KEY:'b'}),fetchImpl:f});
    expect(out.json.reply).toBe('hi');expect(out.model).toMatch(/^openrouter:/);
  });
});

it('keeps the assistant aligned with enquiry-only cards in both languages',async()=>{
  const {runAssistant}=await import('../lib/ai.js');
  const profile={profileServices:['Nails','Lashes']};
  const {reply}=await runAssistant(profile,[],[],'What services are available?');
  expect(reply).toContain('Nails');
  expect(reply).toContain('Lashes');
  expect(reply).toContain('contact us directly');
  expect(reply).not.toContain('XAF');
  expect((await runAssistant(profile,[],[],'Quels services proposez-vous ?')).reply).toContain('Contactez-nous');
  expect((await runAssistant(profile,[],[],'Book nails today')).reply).toContain('contact the business');
});

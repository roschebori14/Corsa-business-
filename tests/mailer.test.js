import {describe,it,expect,vi,beforeEach} from 'vitest';
import {emailProviders,emailConfigured,sendMail,parseFrom} from '../lib/mailer.js';
import {notify} from '../lib/notify.js';
import {reset,store} from './fake-db.js';
const base={EMAIL_FROM:'CORSA Business <alerts@corsa.test>'};
describe('mailer',()=>{
  it('detects configured providers and honours the order',()=>{
    expect(emailProviders({})).toEqual([]);expect(emailConfigured({})).toBe(false);
    expect(emailProviders({...base,RESEND_API_KEY:'r',BREVO_API_KEY:'b',SMTP_HOST:'h',SMTP_USER:'u',SMTP_PASS:'p'})).toEqual(['resend','brevo','smtp']);
    expect(emailProviders({...base,BREVO_API_KEY:'b',SMTP_HOST:'h',SMTP_USER:'u',SMTP_PASS:'p',EMAIL_PROVIDER_ORDER:'smtp,brevo'})).toEqual(['smtp','brevo']);
    expect(emailProviders({SMTP_HOST:'smtp.gmail.com',SMTP_USER:'me@gmail.com',SMTP_PASS:'x'})).toEqual(['smtp']);
  });
  it('parses sender addresses',()=>{expect(parseFrom('Acme <a@b.co>')).toEqual({name:'Acme',email:'a@b.co'});expect(parseFrom('a@b.co').email).toBe('a@b.co')});
  it('falls back to the next provider when the first fails',async()=>{
    const calls=[];const f=async url=>{calls.push(url);return url.includes('resend')?{ok:false,status:403,text:async()=>'domain not verified'}:{ok:true,status:201,text:async()=>''}};
    const r=await sendMail({to:'x@y.co',subject:'s',text:'t'},{env:{...base,RESEND_API_KEY:'r',BREVO_API_KEY:'b'},fetchImpl:f});
    expect(r.ok).toBe(true);expect(r.provider).toBe('brevo');expect(r.errors[0]).toMatch(/resend HTTP 403/);expect(calls).toHaveLength(2);
  });
  it('can send through SMTP when API providers are absent or failing',async()=>{
    const sent=[];const transportFactory=async()=>({sendMail:async m=>{sent.push(m)}});
    const r=await sendMail({to:'x@y.co',subject:'s',text:'t'},{env:{SMTP_HOST:'h',SMTP_USER:'me@gmail.com',SMTP_PASS:'p'},transportFactory});
    expect(r.ok).toBe(true);expect(r.provider).toBe('smtp');expect(sent[0].from).toBe('me@gmail.com');
  });
  it('reports every failure when all providers fail',async()=>{
    const r=await sendMail({to:'x@y.co',subject:'s',text:'t'},{env:{...base,RESEND_API_KEY:'r',BREVO_API_KEY:'b'},fetchImpl:async()=>({ok:false,status:500,text:async()=>'boom'})});
    expect(r.ok).toBe(false);expect(r.errors).toHaveLength(2);
  });
  it('refuses cleanly with no provider or no recipient',async()=>{
    expect((await sendMail({to:'x@y.co',subject:'s',text:'t'},{env:{}})).error).toMatch(/No e-mail provider/);
    expect((await sendMail({to:'',subject:'s',text:'t'},{env:base})).error).toMatch(/Recipient/);
  });
});
describe('notify e-mail',()=>{
  beforeEach(()=>{reset();vi.unstubAllGlobals();Object.assign(process.env,{BREVO_API_KEY:'b',EMAIL_FROM:'CORSA <alerts@corsa.test>'});delete process.env.RESEND_API_KEY});
  it('emails important events, respects the opt-out and throttles chat messages',async()=>{
    const f=vi.fn(async()=>({ok:true,status:201,text:async()=>''}));vi.stubGlobal('fetch',f);
    const biz={id:'b1',email:'owner@x.co'};
    expect((await notify(biz,'booking','New booking','Haircut')).emailSent).toBe(true);
    expect((await notify(biz,'message','New chat','hi')).emailSent).toBe(true);
    expect((await notify(biz,'message','New chat','hi again')).reason).toBe('Throttled');
    expect((await notify({...biz,notifyEmail:false},'booking','New booking','x')).reason).toBe('Email alerts disabled');
    expect((await notify(biz,'visit','Visitors','x')).reason).toBe('In-dashboard only event');
    expect(f).toHaveBeenCalledTimes(2);
  });
  it('still stores the in-dashboard notification when e-mail delivery fails',async()=>{
    vi.stubGlobal('fetch',async()=>({ok:false,status:500,text:async()=>'down'}));
    const r=await notify({id:'b2',email:'o@x.co'},'booking','New booking','x');
    expect(r.stored).toBe(true);expect(r.emailSent).toBe(false);expect(Object.keys(store.notifications.b2)).toHaveLength(1);
    expect(store.system.lastEmailError.message).toMatch(/brevo HTTP 500/);
  });
});

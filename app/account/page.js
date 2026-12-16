'use client';
import {useEffect,useState} from 'react';
import {api} from '@/lib/client';
import {useLang,LanguageSwitch} from '@/components/i18n';

export default function CustomerAccount(){
  const {t}=useLang();
  const [customer,setCustomer]=useState(null),[bookings,setBookings]=useState([]),[mode,setMode]=useState('login');
  const [form,setForm]=useState({name:'',email:'',phone:'',password:''}),[busy,setBusy]=useState(false),[error,setError]=useState(''),[verifyNotice,setVerifyNotice]=useState(false);
  async function load(){try{const r=await api('customer/me');setCustomer(r.customer);const b=await api('customer/bookings');setBookings(b.bookings||[])}catch{setCustomer(null)}}
  useEffect(()=>{load()},[]);
  const change=k=>e=>setForm(v=>({...v,[k]:e.target.value}));
  async function submit(e){
    e.preventDefault();setBusy(true);setError('');
    try{const path=mode==='register'?'customer/register':'customer/login';const result=await api(path,'POST',form);if(result.verificationRequired){setVerifyNotice(true);return;}await load();}
    catch(e){setError(e.message||'Unable to sign in. Please try again.')}
    finally{setBusy(false)}
  }
  async function signOut(){await api('customer/logout','POST',{});setCustomer(null);setBookings([])}
  return <main className="wrap" style={{maxWidth:900,minHeight:'75vh',paddingTop:40,paddingBottom:60}}>
    <div className="row" style={{justifyContent:'space-between'}}><a href="/" className="mut">← CORSA Business</a><LanguageSwitch/></div>
    <header style={{margin:'28px 0'}}><span className="market-kicker dark">{t('CUSTOMER ACCOUNT')}</span><h1 style={{margin:'8px 0'}}>{t('Your bookings, in one place.')}</h1><p className="mut">{t('Create an account to see appointments you have made with participating businesses using the same verified email address.')}</p></header>
    {customer?<section className="card">
      <div className="row" style={{justifyContent:'space-between',alignItems:'center',flexWrap:'wrap'}}><div><h2 style={{margin:'0 0 4px'}}>{t('Welcome,')} {customer.name}</h2><p className="mut">{customer.email}</p></div><button className="btn g" onClick={signOut}>{t('Sign out')}</button></div>
      <h3 style={{marginTop:28}}>{t('Booking history')}</h3>
      {bookings.length?<div style={{display:'grid',gap:12}}>{bookings.map(b=><article key={b.businessSlug+'-'+b.id} className="card" style={{padding:16}}>
        <div className="row" style={{justifyContent:'space-between',gap:12,flexWrap:'wrap'}}><div><b>{b.serviceName||t('Appointment')}</b><p className="mut" style={{margin:'4px 0'}}><a href={'/b/'+encodeURIComponent(b.businessSlug)}>{b.businessName}</a></p></div><span className="pill">{t(b.status)}</span></div>
        <p style={{margin:'8px 0 0'}}>{b.date} · {b.time}{b.price!=null?' · '+Number(b.price).toLocaleString()+' XAF':''}</p>{b.receiptUrl&&<p style={{margin:'10px 0 0'}}><a className="btn s g" href={b.receiptUrl} download>{t('Download receipt')}</a></p>}
      </article>)}</div>:<p className="mut">{t('No matching bookings were found. Future bookings must use this account\'s email address.')}</p>}
    </section>:<section className="card" style={{maxWidth:520}}>
      <div className="row" style={{gap:8,marginBottom:20}}><button className={'btn '+(mode==='login'?'':'g')} onClick={()=>setMode('login')}>{t('Sign in')}</button><button className={'btn '+(mode==='register'?'':'g')} onClick={()=>setMode('register')}>{t('Create account')}</button></div>
      <form onSubmit={submit}>
        {mode==='register'&&<><label htmlFor="customer-name">{t('Full name')}</label><input id="customer-name" required maxLength={100} value={form.name} onChange={change('name')}/></>}
        <label htmlFor="customer-email">{t('Email')}</label><input id="customer-email" type="email" autoComplete="email" required value={form.email} onChange={change('email')}/>
        {mode==='register'&&<><label htmlFor="customer-phone">{t('Phone number')}</label><input id="customer-phone" type="tel" maxLength={40} value={form.phone} onChange={change('phone')}/></>}
        <label htmlFor="customer-password">{t('Password')}</label><input id="customer-password" type="password" autoComplete={mode==='login'?'current-password':'new-password'} minLength={mode==='login'?1:10} required value={form.password} onChange={change('password')}/>
        {mode==='register'&&<p className="mut">{t('Use at least 10 characters. Keep your password private.')}</p>}
        {verifyNotice&&<div className="card" role="status"><b>{t('Check your email to verify your account.')}</b><p className="mut">{t('We sent a verification link. You must verify the email before viewing booking history.')}</p><button type="button" className="btn g" onClick={async()=>{try{await api('customer/resend-verification','POST',{email:form.email});setError(t('If the account is awaiting verification, a new link has been sent.'))}catch(e){setError(e.message)}}}>{t('Resend verification link')}</button></div>}
        {error&&<p className="err" role="alert">{error}</p>}
        <button className="btn" type="submit" disabled={busy} style={{marginTop:12}}>{busy?t('Please wait…'):mode==='register'?t('Create customer account'):t('Sign in')}</button>
      </form>
    </section>}
  </main>;
}

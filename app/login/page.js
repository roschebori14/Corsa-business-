'use client';
import {useState,useEffect} from 'react';
import {api} from '@/lib/client';
export default function Login(){
  const [reg,setReg]=useState(false),[f,setF]=useState({}),[err,setErr]=useState(''),[busy,setBusy]=useState(false);
  useEffect(()=>{setReg(new URLSearchParams(location.search).get('mode')==='register')},[]);
  const s=k=>e=>setF({...f,[k]:e.target.value});
  async function go(e){e.preventDefault();setErr('');setBusy(true);
    try{const r=await api(reg?'auth/register':'auth/login','POST',f);location.href=r.role==='super'?'/super':'/dashboard'}
    catch(x){setErr(x.message);setBusy(false)}
  }
  return <main style={{minHeight:'100vh',display:'grid',gridTemplateColumns:'minmax(0,1fr) minmax(340px,480px)',background:'#fff'}}>
    <section style={{padding:'clamp(28px,6vw,80px)',background:'radial-gradient(circle at 15% 20%,#2879dd55,transparent 32%),linear-gradient(145deg,#0d2d5d,#145bc0 65%,#132d51)',color:'#fff',display:'flex',flexDirection:'column',justifyContent:'space-between',minHeight:'100vh'}}>
      <a href="/" style={{color:'#fff',fontSize:20,fontWeight:850,letterSpacing:'-.04em'}}>CORSA <span style={{fontWeight:450,color:'#b9d7ff'}}>Business</span></a>
      <div style={{maxWidth:540}}>
        <div style={{fontSize:12,fontWeight:800,letterSpacing:'.12em',color:'#b9d7ff'}}>YOUR BUSINESS, IN CONTROL</div>
        <h1 style={{fontSize:'clamp(38px,5vw,58px)',lineHeight:1.06,letterSpacing:'-.055em',margin:'18px 0'}}>A simpler way to manage your customer journey.</h1>
        <p style={{fontSize:17,color:'#e1edff',maxWidth:470}}>Appointments, customer conversations and your digital front desk, brought together in one workspace.</p>
      </div>
      <div style={{fontSize:12,color:'#c4dcff'}}>Secure business access · Powered by CORSA</div>
    </section>
    <section style={{display:'flex',alignItems:'center',justifyContent:'center',padding:24,background:'#f7f9fc'}}>
      <form onSubmit={go} className="card" style={{width:'100%',maxWidth:390,padding:28,boxShadow:'0 20px 60px #102b5012'}}>
        <a href="/" style={{fontSize:12,fontWeight:750,color:'var(--mut)'}}>← Back to home</a>
        <div style={{marginTop:25,marginBottom:24}}>
          <div style={{fontSize:12,color:'var(--pri)',fontWeight:850,letterSpacing:'.1em'}}>{reg?'GET STARTED':'WELCOME BACK'}</div>
          <h2 style={{fontSize:29,marginTop:7}}>{reg?'Create your workspace':'Sign in to CORSA'}</h2>
          <p className="mut" style={{fontSize:14}}>{reg?'Set up your business account in a few steps.':'Continue managing your business.'}</p>
        </div>
        {reg&&<><label htmlFor="businessName">Business name</label><input id="businessName" autoComplete="organization" required value={f.businessName||''} onChange={s('businessName')} placeholder="e.g. Blue Palm Salon"/>
          <label htmlFor="category">Business category</label><input id="category" value={f.category||''} onChange={s('category')} placeholder="Salon, hotel, clinic…"/></>}
        <label htmlFor="email">Email address</label><input id="email" type="email" autoComplete="email" required value={f.email||''} onChange={s('email')} placeholder="you@example.com"/>
        <label htmlFor="password">Password {reg&&<span className="mut">(at least 8 characters)</span>}</label><input id="password" type="password" autoComplete={reg?'new-password':'current-password'} required value={f.password||''} onChange={s('password')} placeholder="Enter your password"/>
        {err&&<div role="alert" className="card" style={{padding:11,marginTop:15,marginBottom:0,borderColor:'#f2b8b8',background:'#fff6f6',color:'var(--bad)',fontSize:13}}>{err}</div>}
        <button className="btn" style={{width:'100%',marginTop:20,padding:12}} disabled={busy}>{busy?'Please wait…':reg?'Create business account':'Sign in'} <span aria-hidden="true">→</span></button>
        <p style={{textAlign:'center',fontSize:13,marginTop:19,marginBottom:0}}>{reg?'Already have an account?':'New to CORSA?'} <button type="button" onClick={()=>{setReg(!reg);setErr('')}} style={{border:0,background:'none',color:'var(--pri)',fontWeight:800,cursor:'pointer'}}>{reg?'Sign in':'Create an account'}</button></p>
      </form>
    </section>
    <style jsx>{`@media(max-width:760px){main{grid-template-columns:1fr!important}main>section:first-child{display:none!important}main>section:last-child{min-height:100vh;padding:18px!important}}`}</style>
  </main>;
}

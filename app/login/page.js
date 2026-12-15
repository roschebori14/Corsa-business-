'use client';
import {useState,useEffect} from 'react';
import {api} from '@/lib/client';
export default function Login(){
  const [reg,setReg]=useState(false),[f,setF]=useState({}),[err,setErr]=useState(''),[busy,setBusy]=useState(false);
  useEffect(()=>{setReg(new URLSearchParams(location.search).get('mode')==='register')},[]);
  const s=k=>e=>setF({...f,[k]:e.target.value});
  async function go(e){e.preventDefault();setErr('');setBusy(true);
    try{const r=await api(reg?'auth/register':'auth/login','POST',f);location.href=r.role==='super'?'/super':'/dashboard'}catch(x){setErr(x.message);setBusy(false)}}
  return <div className="wrap" style={{maxWidth:420,paddingTop:50}}><h2>CORSA Business</h2>
  <form className="card" onSubmit={go}><h3>{reg?'Create your business':'Sign in'}</h3>
  {reg&&<><label>Business name</label><input required onChange={s('businessName')}/><label>Category (salon, hotel, clinic…)</label><input onChange={s('category')}/></>}
  <label>Email</label><input type="email" required onChange={s('email')}/><label>Password {reg&&'(8+ characters)'}</label><input type="password" required onChange={s('password')}/>
  {err&&<p className="err">{err}</p>}<p><button className="btn" disabled={busy}>{reg?'Start free trial':'Sign in'}</button></p>
  <a href="#" onClick={e=>{e.preventDefault();setReg(!reg)}}>{reg?'Already registered? Sign in':'New business? Register'}</a></form></div>}

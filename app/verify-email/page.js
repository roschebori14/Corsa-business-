'use client';
import {useEffect,useState} from 'react';
import {api} from '@/lib/client';
export default function VerifyEmail(){
 const [status,setStatus]=useState('Checking your verification link…');const [ok,setOk]=useState(false),[customer,setCustomer]=useState(false);
 useEffect(()=>{const token=new URLSearchParams(location.search).get('token')||'';if(!token){setStatus('This verification link is missing its token.');return;}api('auth/verify-email','POST',{token}).then(result=>{setOk(true);setCustomer(result.customer===true);setStatus('Your email address is verified. You can now sign in.');}).catch(e=>setStatus(e.message||'This link is invalid or expired.'));},[]);
 return <main className="wrap" style={{maxWidth:560,paddingTop:80}}><section className="card"><span className="mut">CORSA BUSINESS · ACCOUNT SECURITY</span><h1>Verify your email</h1><p role="status">{status}</p>{ok&&<a className="btn" href={customer?'/account':'/login'}>Continue to {customer?'your account':'sign in'}</a>}{!ok&&<a href="/login">Back to sign in</a>}</section></main>;
}

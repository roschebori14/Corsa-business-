'use client';
import {useState} from 'react';
import {api} from '@/lib/client';
export default function ResetPassword(){
 const [password,setPassword]=useState(''),[confirm,setConfirm]=useState(''),[status,setStatus]=useState(''),[busy,setBusy]=useState(false),[done,setDone]=useState(false);
 async function submit(e){e.preventDefault();setStatus('');if(password!==confirm){setStatus('Passwords do not match.');return;}const token=new URLSearchParams(location.search).get('token')||'';setBusy(true);try{await api('auth/reset-password','POST',{token,password});setDone(true);setStatus('Your password has been changed. You can now sign in.');}catch(x){setStatus(x.message||'Could not reset password.')}finally{setBusy(false)}}
 return <main className="wrap" style={{maxWidth:560,paddingTop:80}}><section className="card"><span className="mut">CORSA BUSINESS · ACCOUNT SECURITY</span><h1>Reset your password</h1>{!done&&<form onSubmit={submit}><label>New password</label><input type="password" minLength={10} maxLength={128} required value={password} onChange={e=>setPassword(e.target.value)}/><label>Confirm new password</label><input type="password" minLength={10} maxLength={128} required value={confirm} onChange={e=>setConfirm(e.target.value)}/><button className="btn" disabled={busy}>{busy?'Saving…':'Set new password'}</button></form>}<p role="status">{status}</p>{done&&<a className="btn" href="/login">Continue to sign in</a>}</section></main>;
}

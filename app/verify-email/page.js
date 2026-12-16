'use client';
import {useEffect,useRef,useState} from 'react';
import {CircleCheck,CircleAlert,LoaderCircle,ArrowRight} from 'lucide-react';
import OwnerBrand from '@/components/OwnerBrand';
import {api} from '@/lib/client';
import './verify.css';

export default function VerifyEmail(){
  const [state,setState]=useState('loading'),[message,setMessage]=useState(''),[customer,setCustomer]=useState(false);
  const started=useRef(false);
  useEffect(()=>{
    if(started.current)return;started.current=true;
    const token=new URLSearchParams(location.search).get('token')||'';
    if(!/^[a-f0-9]{64}$/.test(token)){setState('error');setMessage('This verification link is incomplete. Please copy the full link from your email, or request a new one.');return;}
    api('auth/verify-email','POST',{token})
      .then(result=>{setCustomer(result.customer===true);setState('ok');})
      .catch(e=>{setState('error');setMessage(e.message||'This verification link is invalid or expired.');});
  },[]);
  const dest=customer?'/account':'/login';
  return <main className="verify">
    <div className="verify-card" role="status" aria-live="polite">
      <OwnerBrand/>
      {state==='loading'&&<><span className="verify-icon spin"><LoaderCircle size={34}/></span><h1>Verifying your email…</h1><p>This only takes a moment.</p></>}
      {state==='ok'&&<><span className="verify-icon ok"><CircleCheck size={36}/></span><h1>Email verified</h1><p>Your email address is confirmed. You can now sign in to {customer?'your account':'CORSA Business'}.</p><a className="btn" href={dest}>Continue to {customer?'your account':'sign in'} <ArrowRight size={18}/></a></>}
      {state==='error'&&<><span className="verify-icon bad"><CircleAlert size={36}/></span><h1>Link problem</h1><p>{message}</p><p className="verify-hint">If you already verified, just sign in. Otherwise request a fresh link from the sign-in page.</p><a className="btn" href="/login">Back to sign in</a></>}
    </div>
    <small className="verify-foot">CORSA Business · Account security</small>
  </main>;
}

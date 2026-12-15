'use client';
import {useEffect,useState} from 'react';
export default function ManageBooking(){
  const [params,setParams]=useState({slug:'',id:'',token:''});
  const {slug,id,token}=params;
  const [booking,setBooking]=useState(null),[date,setDate]=useState(''),[time,setTime]=useState(''),[slots,setSlots]=useState([]),[message,setMessage]=useState('Loading booking…'),[busy,setBusy]=useState(false),[paymentBusy,setPaymentBusy]=useState(false);
  const load=async()=>{
    try{const r=await fetch('/api/public/'+encodeURIComponent(slug)+'/booking/'+encodeURIComponent(id)+'?token='+encodeURIComponent(token));const d=await r.json();if(!r.ok)throw new Error(d.error||'Could not load booking');setBooking(d.booking);setDate(d.booking.date);setMessage('Your booking is ready to manage.');}
    catch(e){setMessage(e.message);}
  };
  const pay=async()=>{
    setPaymentBusy(true);setMessage('');
    try{const r=await fetch('/api/public/'+encodeURIComponent(slug)+'/booking/'+encodeURIComponent(id)+'/pay',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Could not start payment');window.location.href=d.link;}
    catch(e){setMessage(e.message);setPaymentBusy(false);}
  };
  useEffect(()=>{const q=new URLSearchParams(window.location.search);setParams({slug:q.get('slug')||'',id:q.get('id')||'',token:q.get('token')||''});},[]);
  useEffect(()=>{if(slug&&id&&token)load();else if(slug||id||token)setMessage('This booking link is incomplete.');},[slug,id,token]);
  useEffect(()=>{if(!slug||!id||!token||!new URLSearchParams(window.location.search).get('paid'))return;
    fetch('/api/public/'+encodeURIComponent(slug)+'/booking/'+encodeURIComponent(id)+'/verify-payment',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token})}).then(r=>r.json()).then(async result=>{await load();setMessage(result.status==='SUCCESSFUL'?'Payment confirmed. Your booking is marked as paid.':'Payment status: '+(result.status||'PENDING')+'. Refresh this page to check again.');}).catch(()=>setMessage('Payment could not be verified yet. Your booking has not been marked as paid.'));
  },[slug,id,token]);
  useEffect(()=>{if(!booking||!date)return;fetch('/api/public/'+encodeURIComponent(slug)+'/slots?service='+encodeURIComponent(booking.serviceId)+'&date='+encodeURIComponent(date)).then(r=>r.json()).then(d=>setSlots(d.slots||[])).catch(()=>setSlots([]));},[booking,date,slug]);
  const act=async(action,body={})=>{
    setBusy(true);setMessage('');
    try{const r=await fetch('/api/public/'+encodeURIComponent(slug)+'/booking/'+encodeURIComponent(id)+'/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token,...body})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Request failed');await load();setMessage(action==='cancel'?'Your booking has been cancelled.':'Your booking has been rescheduled.');}
    catch(e){setMessage(e.message);}finally{setBusy(false);}
  };
  return <main style={{maxWidth:680,margin:'48px auto',padding:20,fontFamily:'system-ui,sans-serif',color:'#172033'}}>
    <a href="/" style={{color:'#245db5',fontWeight:700,textDecoration:'none'}}>CORSA Business</a>
    <section style={{marginTop:24,padding:24,border:'1px solid #e2e8f0',borderRadius:18,background:'#fff',boxShadow:'0 12px 35px #0f172a0d'}}>
      <h1 style={{marginTop:0}}>Manage your booking</h1>
      {booking&&<><p><b>{booking.serviceName}</b></p><p>{booking.date} at {booking.time}</p><p>Status: <b>{booking.status}</b></p><p>Amount: <b>{Number(booking.price||0).toLocaleString()} XAF</b> · Payment: <b>{booking.paymentStatus==='paid'?'Paid':'Not paid'}</b></p>{booking.onlinePayments&&booking.paymentStatus!=='paid'&&['pending','confirmed'].includes(booking.status)&&<button disabled={paymentBusy} onClick={pay} style={{marginTop:8,padding:'12px 18px',border:0,borderRadius:9,background:'#0f766e',color:'#fff',fontWeight:700}}>{paymentBusy?'Opening secure checkout…':'Pay securely with Mobile Money'}</button>}
        {['pending','confirmed'].includes(booking.status)&&<>
          <hr style={{border:0,borderTop:'1px solid #e5e7eb',margin:'22px 0'}}/>
          <h2 style={{fontSize:18}}>Reschedule</h2>
          <label style={{display:'block',marginBottom:6}}>New date</label><input type="date" value={date} min={new Date().toISOString().slice(0,10)} onChange={e=>{setDate(e.target.value);setTime('')}} style={{padding:12,border:'1px solid #cbd5e1',borderRadius:9,width:'100%'}}/>
          <label style={{display:'block',margin:'14px 0 6px'}}>Available time</label><select value={time} onChange={e=>setTime(e.target.value)} style={{padding:12,border:'1px solid #cbd5e1',borderRadius:9,width:'100%'}}><option value="">Choose a time</option>{slots.map(x=><option key={x}>{x}</option>)}</select>
          <button disabled={busy||!time} onClick={()=>act('reschedule',{date,time})} style={{marginTop:14,padding:'12px 18px',border:0,borderRadius:9,background:'#1d4ed8',color:'#fff',fontWeight:700}}>Reschedule booking</button>
          <button disabled={busy} onClick={()=>{if(confirm('Cancel this booking?'))act('cancel')}} style={{marginTop:14,marginLeft:10,padding:'12px 18px',border:0,borderRadius:9,background:'#fee2e2',color:'#991b1b',fontWeight:700}}>Cancel booking</button>
        </>}
      </>}
      <p role="status" aria-live="polite" style={{marginTop:20,color:'#475569'}}>{message}</p>
    </section>
  </main>;
}

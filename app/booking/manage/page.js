'use client';
import {useFeedback} from '@/components/Feedback';
import {useEffect,useState} from 'react';
import {Download,CalendarClock,Ban} from 'lucide-react';
import OwnerBrand from '@/components/OwnerBrand';
import './manage.css';
export default function ManageBooking(){
  const {ask}=useFeedback();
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
  const receiptHref=booking&&!['cancelled','rejected'].includes(booking.status)?'/api/public/'+encodeURIComponent(slug)+'/booking/'+encodeURIComponent(id)+'/receipt?token='+encodeURIComponent(token)+(typeof navigator!=='undefined'&&(navigator.language||'').startsWith('fr')?'&lang=fr':''):'';
  const open=booking&&['pending','confirmed'].includes(booking.status);
  return <main className="owner-ui mg">
    <header className="mg-top"><OwnerBrand/></header>
    <div className="mg-wrap">
      <section className="mg-card" aria-labelledby="mg-title">
        <h1 id="mg-title">Manage your booking</h1>
        {booking?<>
          <div className="mg-head"><div><b>{booking.serviceName}</b><span>{booking.date} at {booking.time}</span></div><em className={'mg-pill '+booking.status}>{booking.status}</em></div>
          <dl className="mg-facts"><div><dt>Amount</dt><dd>{Number(booking.price||0).toLocaleString('fr-FR')} XAF</dd></div><div><dt>Payment</dt><dd>{booking.paymentStatus==='paid'?'Paid':'Not paid'}</dd></div></dl>
          <div className="mg-actions">
            {receiptHref&&<a className="btn" href={receiptHref} download><Download size={17} aria-hidden="true"/> Download receipt (PDF)</a>}
            {booking.onlinePayments&&booking.paymentStatus!=='paid'&&open&&<button className="btn g" disabled={paymentBusy} onClick={pay}>{paymentBusy?'Opening secure checkout…':'Pay securely with Mobile Money'}</button>}
          </div>
          {open&&<section className="mg-section">
            <h2><CalendarClock size={18} aria-hidden="true"/> Reschedule</h2>
            <label htmlFor="mg-date">New date</label><input id="mg-date" type="date" value={date} min={new Date().toISOString().slice(0,10)} onChange={e=>{setDate(e.target.value);setTime('')}}/>
            <label htmlFor="mg-time">Available time</label><select id="mg-time" value={time} onChange={e=>setTime(e.target.value)}><option value="">Choose a time</option>{slots.map(x=><option key={x}>{x}</option>)}</select>
            <div className="mg-actions"><button className="btn" disabled={busy||!time} onClick={()=>act('reschedule',{date,time})}>Reschedule booking</button>
            <button className="btn g mg-danger" disabled={busy} onClick={async()=>{if(await ask('Cancel this booking?',{action:'Cancel booking'}))act('cancel')}}><Ban size={16} aria-hidden="true"/> Cancel booking</button></div>
          </section>}
        </>:null}
        <p className="mg-msg" role="status" aria-live="polite">{message}</p>
      </section>
    </div>
  </main>;
}

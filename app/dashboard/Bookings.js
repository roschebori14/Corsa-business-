import {useFeedback} from '@/components/Feedback';
import {useState,useEffect} from 'react';
import {CalendarPlus, X} from 'lucide-react';
import {api,xaf,today} from '@/lib/client';
import {useLang} from '@/components/i18n';

function AppointmentForm({initial,done,close}) {
  const {t}=useLang();
  const moving=initial.id;
  const [services,setServices]=useState(null);
  const [form,setForm]=useState({serviceId:initial.serviceId||'',date:initial.date||today(),time:'',name:'',phone:''});
  const [slots,setSlots]=useState(null);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  useEffect(()=>{
    if(moving)return;
    let current=true;
    api('services').then(rows=>{
      if(!current)return;
      const active=rows.filter(s=>s.active!==false);
      setServices(active);
      if(active.length)setForm(f=>({...f,serviceId:active[0].id}));
    }).catch(e=>setError(e.message));
    return ()=>{current=false};
  },[moving]);
  useEffect(()=>{
    if(!form.serviceId||!form.date)return;
    let current=true;
    api('slots?service='+encodeURIComponent(form.serviceId)+'&date='+form.date)
      .then(r=>{if(current)setSlots(r.slots)})
      .catch(e=>{if(current)setError(e.message)});
    return ()=>{current=false};
  },[form.serviceId,form.date]);

  function change(patch){
    setError('');
    setSlots(null);
    setForm({...form,...patch,time:''});
  }
  async function submit(e){
    e.preventDefault();
    if(busy)return;
    setBusy(true);
    try {
      if(moving)await api('bookings/'+moving+'/reschedule','POST',{date:form.date,time:form.time});
      else await api('bookings','POST',form);
      done();
    }catch(e){setError(e.message);setBusy(false)}
  }
  return <form className="card appointment-form" onSubmit={submit}>
    <div className="panel-title">
      <h2>{moving?t('Move')+' · '+initial.customerName:t('Add booking')}</h2>
      <button className="icon-btn" type="button" onClick={close} aria-label={t('Close')} disabled={busy}><X size={17}/></button>
    </div>
    {!moving&&services?.length===0?<p>{t('Add a service before taking bookings.')}</p>:<>
      <div className="grid">
        {!moving&&<label>{t('Service')}<select required value={form.serviceId} onChange={e=>change({serviceId:e.target.value})}>
          {services?.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
        </select></label>}
        <label>{t('Date')}<input required type="date" value={form.date} onChange={e=>change({date:e.target.value})}/></label>
        <label>{t('Time')}<select required value={form.time} onChange={e=>setForm({...form,time:e.target.value})}>
          <option value="">—</option>{slots?.map(time=><option key={time}>{time}</option>)}
        </select></label>
      </div>
      {!moving&&<div className="grid">
        <label>{t('Name')}<input required maxLength={100} value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label>
        <label>{t('Phone')}<input required type="tel" maxLength={40} value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></label>
      </div>}
      {slots?.length===0&&<p role="status">{t('No free times on this date.')}</p>}
      <button className="btn" disabled={busy||!form.time}>{t(busy?'Please wait…':moving?'Save':'Create')}</button>
    </>}
    {error&&<p role="alert" className="err">{error}</p>}
  </form>;
}

export default function Bookings({initial}) {
  const {ask,notify}=useFeedback();
  const {t}=useLang();
  const [filter,setFilter]=useState(initial.filter||'all');
  const [rows,setRows]=useState(null);
  const [error,setError]=useState('');
  const [edit,setEdit]=useState(initial.add?{date:initial.date}:null);
  const [busy,setBusy]=useState(false);
  const [refresh,setRefresh]=useState(0);
  const [more,setMore]=useState(false);
  useEffect(()=>{
    let current=true;
    setRows(null);setError('');setMore(false);
    api('bookings?status='+filter).then(data=>{
      if(current){setRows(data);setMore(data.length===100)}
    }).catch(e=>{if(current)setError(e.message)});
    return ()=>{current=false};
  },[filter,refresh]);
  async function older(){
    setBusy(true);
    try{
      const last=rows.at(-1);
      const data=await api('bookings?status='+filter+'&before='+last.createdAt+'&key='+encodeURIComponent(last.id));
      setRows(rows.concat(data));
      setMore(data.length===100);
    }catch(e){setError(e.message)}
    finally{setBusy(false)}
  }
  async function status(id,status){
    if(busy)return;
    setBusy(true);setError('');
    try{
      await api('bookings/'+id+'/status','POST',{status});
      notify(t('Booking updated'));
      setRefresh(n=>n+1);
    }catch(e){setError(e.message)}
    finally{setBusy(false)}
  }
  return <>
    {edit&&<AppointmentForm key={edit.id||'new'} initial={edit} close={()=>setEdit(null)} done={()=>{
      setEdit(null);setFilter('all');setRefresh(n=>n+1);
    }}/>}
    <section className="card booking-list">
      <div className="panel-title">
        <select aria-label={t('Status')} disabled={busy} value={filter} onChange={e=>setFilter(e.target.value)}>
          {['all','pending','confirmed','completed','cancelled','rejected'].map(s=><option key={s} value={s}>{t(s)}</option>)}
        </select>
        {!edit&&<button className="btn s" onClick={()=>setEdit({})}><CalendarPlus size={17}/>{t('Add booking')}</button>}
      </div>
      {error&&<p role="alert" className="err">{error}</p>}
      {!error&&!rows&&<p>{t('Loading…')}</p>}
      {rows?.length===0&&<p className="mut">{t('No bookings.')}</p>}
      {rows?.map(b=><article key={b.id}>
        <div><strong>{b.date}</strong><small>{b.time}</small></div>
        <div><strong>{b.customerName}</strong><small>{b.phone}</small></div>
        <div>{b.serviceName}<small>{xaf(b.price)} · {b.source}</small></div>
        <span className={'pill '+b.status}>{t(b.status)}</span>
        <div className="row">
          {b.status==='pending'&&<>
            <button disabled={busy} className="btn s" onClick={()=>status(b.id,'confirmed')}>{t('Accept')}</button>
            <button disabled={busy} className="btn s g" onClick={()=>status(b.id,'rejected')}>{t('Reject')}</button>
          </>}
          {b.status==='confirmed'&&<>
            <button disabled={busy} className="btn s" onClick={()=>status(b.id,'completed')}>{t('Done')}</button>
            <button disabled={busy} className="btn s g" onClick={()=>{setEdit(b);window.scrollTo(0,0)}}>{t('Move')}</button>
            <button disabled={busy} className="btn s g" onClick={async()=>await ask(t('Cancel booking?')+' '+b.customerName+' · '+b.date+' '+b.time,{action:'Cancel booking'})&&status(b.id,'cancelled')}>{t('Cancel')}</button>
          </>}
        </div>
      </article>)}
      {more&&<button disabled={busy} className="btn g" onClick={older}>{t('Load older bookings')}</button>}
    </section>
  </>;
}

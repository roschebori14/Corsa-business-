'use client';
import {useState,useEffect,useCallback} from 'react';
import {api,uploadImage,xaf,today} from '@/lib/client';
import {useLang,LanguageSwitch} from '@/components/i18n';
import PushSetup from '@/components/PushSetup';
const DAYS=[['mon','Monday'],['tue','Tuesday'],['wed','Wednesday'],['thu','Thursday'],['fri','Friday'],['sat','Saturday'],['sun','Sunday']];
const TABS=[['Overview','grid'],['Bookings','calendar'],['Staff & Calendar','users'],['Services','layers'],['Customers','users'],['Messages','message'],['AI Assistant','spark'],['Profile & Hours','settings'],['Notifications','bell'],['Billing','wallet']];
function Glyph({name}){const paths={grid:'M3 3h7v7H3z M14 3h7v7h-7z M14 14h7v7h-7z M3 14h7v7H3z',calendar:'M7 2v4 M17 2v4 M3 9h18 M5 4h14a2 2 0 0 1 2 2v13H3V6a2 2 0 0 1 2-2z',layers:'m12 3 9 5-9 5-9-5 9-5z M3 12l9 5 9-5 M3 16l9 5 9-5',users:'M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M20 8v6 M23 11h-6',message:'M21 11.5a8.5 8.5 0 0 1-8.5 8.5 9 9 0 0 1-4-.9L3 21l1.9-5.5a9 9 0 0 1-.9-4A8.5 8.5 0 0 1 12.5 3h.5a8.5 8.5 0 0 1 8 8v.5z',spark:'m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3z M19 14l1.2 2.8L23 18l-2.8 1.2L19 22l-1.2-2.8L15 18l2.8-1.2L19 14z',settings:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.8 3.1-.2-.1a1.7 1.7 0 0 0-1.9.3l-.1.1h-3.6l-.1-.2a1.7 1.7 0 0 0-1.5-1 1.7 1.7 0 0 0-1.5 1l-.1.2H5.4l-.1-.2a1.7 1.7 0 0 0-1.5-1l-.2.1-1.8-3.1.1-.1a1.7 1.7 0 0 0 .3-1.9l-.1-.2v-3.6l.2-.1a1.7 1.7 0 0 0 1-1.5 1.7 1.7 0 0 0-1-1.5l-.2-.1 1.8-3.1.2.1a1.7 1.7 0 0 0 1.9-.3l.1-.1h3.6l.1.2a1.7 1.7 0 0 0 1.5 1 1.7 1.7 0 0 0 1.5-1l.1-.2h3.6l.1.2a1.7 1.7 0 0 0 1.5 1l.2-.1 1.8 3.1-.1.1a1.7 1.7 0 0 0-.3 1.9l.1.2v3.6z',bell:'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21h4',wallet:'M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v13H3z M3 8h18 M16 14h2'};return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]||paths.grid}/></svg>}

export default function Dash(){
  const {t}=useLang();
  const [d,setD]=useState(null),[tab,setTab]=useState('Overview'),[unread,setUnread]=useState(0),[menuOpen,setMenuOpen]=useState(false),[showTour,setShowTour]=useState(false);
  const load=useCallback(async()=>{try{const r=await api('me');if(!r.user||r.user.role!=='owner'){location.href='/login';return}setD(r)}catch{location.href='/login'}},[]);
  useEffect(()=>{load()},[load]);
  useEffect(()=>{if(!d?.user?.createdAt)return;try{const fresh=Date.now()-d.user.createdAt<30*86400000;if(fresh&&localStorage.getItem('corsa-owner-tour-v1')!=='done')setShowTour(true)}catch{}},[d]);
  useEffect(()=>{if(!d)return;const t=()=>api('notifications').then(n=>setUnread(n.filter(x=>!x.read).length)).catch(()=>{});t();const i=setInterval(t,8000);return()=>clearInterval(i)},[d]);
  if(!d)return <p className="wrap">Loading…</p>;
  const {biz,billing}=d; const link=`${location.origin}/b/${biz.slug}`;
  return <div className="dash-shell">
    <button className="dash-scrim" aria-label="Close navigation" onClick={()=>setMenuOpen(false)} hidden={!menuOpen}/>
    <aside className={'dash-sidebar'+(menuOpen?' open':'')}>
      <a className="dash-brand" href="/"><span className="dash-brand-mark">C</span><span>CORSA <small>BUSINESS</small></span></a>
      <div className="dash-workspace"><span className="dash-avatar">{(biz.name||'B').slice(0,1).toUpperCase()}</span><span><b>{biz.name}</b><small>Business workspace</small></span></div>
      <div className="dash-nav-label">WORKSPACE</div>
      <nav className="dash-nav" aria-label="Business management">
        {TABS.map(([name,icon])=><button key={name} className={'dash-nav-item'+(tab===name?' active':'')} onClick={()=>{setTab(name);setMenuOpen(false)}}><Glyph name={icon}/><span>{t(name)}</span>{name==='Notifications'&&unread>0&&<i>{unread}</i>}</button>)}
      </nav>
      <div className="dash-side-bottom"><a href={link} target="_blank" rel="noreferrer"><Glyph name="grid"/> View public page ↗</a><a href="https://wa.me/237690479077" target="_blank" rel="noreferrer"><Glyph name="message"/> CORSA support</a></div>
    </aside>
    <main className="dash-main">
      <header className="dash-topbar">
        <button className="dash-menu-btn" onClick={()=>setMenuOpen(true)} aria-label="Open navigation"><span></span><span></span><span></span></button>
        <div><div className="dash-eyebrow">{t('Business workspace')}</div><h1>{t(tab)}</h1></div>
        <div className="dash-top-actions"><LanguageSwitch/><a className="btn s g dash-view-link" href={link} target="_blank" rel="noreferrer" >{t('View my page')} ↗</a><button className="btn s g" onClick={async()=>{await api('auth/logout','POST');location.href='/login'}} >{t('Log out')}</button></div>
      </header>
      <div className="wrap dash-content">
        {biz.status==='pending'&&<div className="card" style={{borderColor:'#f1d59b',background:'#fff9eb',padding:24}}><h2>{t('Business application under review')}</h2><p>{t('Your business profile has been submitted. It will not appear in public search or accept online bookings until CORSA approves it.')}</p><p className="mut">You can sign out while our team reviews your details.</p></div>}
        {biz.status==='suspended'&&<div className="card err"><h2>{t('Business account suspended')}</h2><p>Your public listing and booking services are currently unavailable. Contact CORSA support for assistance.</p></div>}
        {biz.status==='active'&&<>{!billing.active&&<div className="card err"><b>{t('Your subscription is inactive.')}</b> {t('Customers cannot book until you renew. Open Billing to review your plan.')}</div>}
        {tab==='Overview'&&<Overview link={link}/>}
        {tab==='Bookings'&&<Bookings/>}
        {tab==='Staff & Calendar'&&<StaffCalendar biz={biz}/>}
        {tab==='Services'&&<Services/>}
        {tab==='Customers'&&<Customers/>}
        {tab==='Messages'&&<Messages/>}
        {tab==='AI Assistant'&&<AI biz={biz} reload={load} on={d.integrations.ai}/>}
        {tab==='Profile & Hours'&&<Profile biz={biz} reload={load} cloud={d.integrations.cloudinary}/>}
        {tab==='Notifications'&&<><PushSetup/><Notifs/></>}
        {tab==='Billing'&&<Billing b={billing} on={d.integrations.fapshi} reload={load}/>}</>}
      </div>
    </main>
    {showTour&&<OwnerQuickTour onDone={()=>{try{localStorage.setItem('corsa-owner-tour-v1','done')}catch{}setShowTour(false)}}/>}
  </div>;
}
function StaffCalendar({biz}){
 const [staff,setStaff]=useState([]),[data,setData]=useState({bookings:[]}),[date,setDate]=useState(today()),[name,setName]=useState(''),[message,setMessage]=useState('');
 const load=async()=>{const [team,cal]=await Promise.all([api('staff'),api('calendar?date='+date+'&days=7')]);setStaff(team);setData(cal)};
 useEffect(()=>{load().catch(e=>setMessage(e.message))},[date]);
 const add=async()=>{try{await api('staff','POST',{name,availability:biz.hours||{}});setName('');await load()}catch(e){setMessage(e.message)}};
 const assign=async(id,staffId)=>{try{await api('bookings/'+id+'/assign','POST',{staffId});await load()}catch(e){setMessage(e.message)}};
 const updateHours=async(member,day,key,value)=>{const availability={...member.availability,[day]:{...(member.availability?.[day]||{}),[key]:value}};try{await api('staff/'+member.id,'PUT',{availability});await load()}catch(e){setMessage(e.message)}};
 const days=Array.from({length:7},(_,i)=>{const d=new Date(date+'T00:00:00');d.setDate(d.getDate()+i);return d.toISOString().slice(0,10)});
 return <div style={{display:'grid',gap:16}}>
  <section className="card"><h3>{t('Team members')}</h3><p className="mut">{t('Create staff profiles and set individual working hours.')}</p><div className="row" style={{flexWrap:'wrap'}}><input style={{flex:'1 1 180px'}} value={name} onChange={e=>setName(e.target.value)} placeholder={t('Staff member name')}/><button className="btn" disabled={!name.trim()} onClick={add}>{t('Add staff')}</button></div>
   {staff.map(member=><details key={member.id} style={{borderTop:'1px solid var(--line)',padding:'12px 0'}}><summary style={{cursor:'pointer',fontWeight:750}}>{member.name} · {member.active?t('Active'):t('Inactive')}</summary><div style={{display:'grid',gap:7,marginTop:10}}>{DAYS.map(([day,label])=>{const h=member.availability?.[day]||{closed:true};return <div key={day} className="row" style={{flexWrap:'wrap'}}><span style={{width:74}}>{t(label)}</span><input aria-label={label+' opening time'} type="time" style={{width:105}} value={h.open||''} disabled={!!h.closed} onChange={e=>updateHours(member,day,'open',e.target.value)}/><input aria-label={label+' closing time'} type="time" style={{width:105}} value={h.close||''} disabled={!!h.closed} onChange={e=>updateHours(member,day,'close',e.target.value)}/><label style={{margin:0}}><input type="checkbox" style={{width:'auto'}} checked={!!h.closed} onChange={e=>updateHours(member,day,'closed',e.target.checked)}/> {t('Closed')}</label></div>})}<div className="row"><button className="btn s g" onClick={async()=>{await api('staff/'+member.id,'PUT',{active:!member.active});await load()}}>{member.active?t('Deactivate'):t('Activate')}</button><button className="btn s d" onClick={async()=>{if(confirm(t('Remove this staff member?'))){try{await api('staff/'+member.id,'DELETE');await load()}catch(e){setMessage(e.message)}}}}>{t('Remove')}</button></div></div></details>)}
   {!staff.length&&<p className="mut">{t('No team members yet.')}</p>}
  </section>
  <section className="card"><div className="row" style={{justifyContent:'space-between',flexWrap:'wrap'}}><div><h3>{t('Weekly calendar')}</h3><p className="mut">{t('Assign appointments to staff. Overlapping assignments are blocked.')}</p></div><input aria-label={t('Week starting')} type="date" value={date} onChange={e=>setDate(e.target.value)}/></div>
   {days.map(day=>{const d=new Date(day+'T00:00:00'),rows=data.bookings.filter(x=>x.date===day);return <div key={day} style={{borderTop:'1px solid var(--line)',padding:'10px 0'}}><b>{d.toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'short'})}</b>{rows.map(book=><div key={book.id} style={{display:'grid',gridTemplateColumns:'minmax(0,1fr) minmax(0,145px)',gap:8,marginTop:8,alignItems:'center'}}><span>{book.time} · {book.customerName}<small className="mut" style={{display:'block'}}>{book.serviceName} · {book.status}</small></span><select aria-label={'Assign '+book.customerName} value={book.staffId||''} onChange={e=>assign(book.id,e.target.value)}><option value="">{t('Unassigned')}</option>{staff.filter(x=>x.active).map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></div>)}{!rows.length&&<p className="mut">{t('No appointments.')}</p>}</div>})}
  </section>{message&&<p role="status">{message}</p>}
 </div>;
}
function OwnerQuickTour({onDone}){
 const {t}=useLang();const [left,setLeft]=useState(30),[step,setStep]=useState(0);
 const steps=[['Your business workspace','This is your control centre. Use the left menu to move between the tools.'],['Set up your services','Add clear service names, prices and durations so customers know what they can book.'],['Set your profile and hours','Add a strong cover image, logo, address, contact details and accurate opening hours.'],['Manage bookings and messages','Review requests, confirm or reschedule appointments, and reply to customer conversations.'],['Configure your AI and publish','Teach the assistant your policies and FAQs, then share your public business page link.']];
 useEffect(()=>{const timer=setInterval(()=>setLeft(v=>{if(v<=1){clearInterval(timer);onDone();return 0}const next=v-1;setStep(Math.min(4,Math.floor((30-next)/6)));return next}),1000);return()=>clearInterval(timer)},[onDone]);
 return <div className="owner-tour-backdrop"><section className="owner-tour card" role="dialog" aria-modal="true" aria-label={t('Your 30-second CORSA tour')}><div className="owner-tour-top"><span>{t('NEW OWNER QUICK TOUR')}</span><b>{left}s</b></div><div className="owner-tour-progress"><i style={{width:((30-left)/30*100)+'%'}}/></div><div className="owner-tour-count">{t('STEP')} {step+1} / 5</div><h2>{t(steps[step][0])}</h2><p>{t(steps[step][1])}</p><div className="owner-tour-bottom"><button className="text-button" onClick={onDone}>{t('Skip tour')}</button><button className="btn" onClick={()=>{if(step===4)onDone();else{setStep(x=>Math.min(4,x+1));setLeft(v=>Math.max(1,v-6))}}}>{step===4?t('Finish') : t('Next')}</button></div></section></div>;
}
function Overview({link}){
  const {t}=useLang();
  const [s,setS]=useState(null);useEffect(()=>{api('stats').then(setS)},[]);if(!s)return null;
  const items=[['Page visits today',s.pageVisitsToday||0],['Customers',s.customers],['Total bookings',s.bookings],['Upcoming',s.upcoming],['Completed',s.completed],['Cancelled',s.cancelled],['Pending requests',s.pending],['Revenue (confirmed)',xaf(s.revenue)],['Unread chats',s.unreadMessages],['Need attention',s.needsAttention],['Booked by AI',s.aiBookings]];
  return <><div className="card"><b>{t('Your public link:')}</b> <a href={link}>{link}</a></div><div className="grid">{items.map(([k,v])=><div className="card stat" key={k}><b>{v}</b><span>{t(k)}</span></div>)}</div></>;
}
function Bookings(){
  const {t}=useLang();
  const [bs,setBs]=useState([]),[f,setF]=useState('all'),[msg,setMsg]=useState(''),[add,setAdd]=useState(false);
  const load=()=>api('bookings').then(setBs);useEffect(()=>{load()},[]);
  const st=async(id,status)=>{setMsg('');try{await api(`bookings/${id}/status`,'POST',{status});load()}catch(e){setMsg(e.message)}};
  const mv=async b=>{const date=prompt('New date (YYYY-MM-DD)',b.date);if(!date)return;const time=prompt('New time (HH:MM)',b.time);if(!time)return;
    try{await api(`bookings/${b.id}/reschedule`,'POST',{date,time});load()}catch(e){setMsg(e.message)}};
  const shown=bs.filter(b=>f==='all'||b.status===f);
  return <div className="card"><div className="row" style={{justifyContent:'space-between'}}><h3>{t('Bookings')}</h3><span className="row">
    <select style={{width:'auto'}} value={f} onChange={e=>setF(e.target.value)}>{['all','pending','confirmed','completed','cancelled','rejected'].map(x=><option key={x}>{x}</option>)}</select>
    <button className="btn s" onClick={()=>setAdd(!add)}>{t('+ Manual booking')}</button></span></div>
    {add&&<Manual done={()=>{setAdd(false);load()}}/>}{msg&&<p className="err">{msg}</p>}
    <div style={{overflowX:'auto'}}><table><thead><tr><th>{t('When')}</th><th>{t('Customer')}</th><th>{t('Service')}</th><th>{t('Status')}</th><th></th></tr></thead><tbody>
    {shown.map(b=><tr key={b.id}><td>{b.date}<br/>{b.time}</td><td>{b.customerName}<br/><span className="mut">{b.phone}</span></td><td>{b.serviceName}<br/><span className="mut">{xaf(b.price)} · {b.source}</span></td>
      <td><span className={'pill '+b.status}>{b.status}</span></td><td><div className="row">
      {b.status==='pending'&&<><button className="btn s" onClick={()=>st(b.id,'confirmed')}>{t('Accept')}</button><button className="btn s d" onClick={()=>st(b.id,'rejected')}>{t('Reject')}</button></>}
      {b.status==='confirmed'&&<><button className="btn s" onClick={()=>st(b.id,'completed')}>{t('Done')}</button><button className="btn s g" onClick={()=>mv(b)}>{t('Move')}</button><button className="btn s d" onClick={()=>confirm('Cancel booking?')&&st(b.id,'cancelled')}>{t('Cancel')}</button></>}
      </div></td></tr>)}</tbody></table>{!shown.length&&<p className="mut">No bookings.</p>}</div></div>;
}
function Manual({done}){
  const {t}=useLang();
  const [sv,setSv]=useState([]),[f,setF]=useState({date:today()}),[sl,setSl]=useState([]),[err,setErr]=useState('');
  useEffect(()=>{api('services').then(s=>{setSv(s);if(s[0])setF(x=>({...x,serviceId:s[0].id}))})},[]);
  useEffect(()=>{if(f.serviceId&&f.date)api(`slots?service=${f.serviceId}&date=${f.date}`).then(r=>setSl(r.slots))},[f.serviceId,f.date]);
  const s=k=>e=>setF({...f,[k]:e.target.value});
  return <div className="card" style={{background:'#f8fafc'}}><div className="grid">
    <div><label>{t('Service')}</label><select value={f.serviceId||''} onChange={s('serviceId')}>{sv.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
    <div><label>{t('Date')}</label><input type="date" value={f.date} onChange={s('date')}/></div>
    <div><label>{t('Time')}</label><select value={f.time||''} onChange={s('time')}><option value="">—</option>{sl.map(t=><option key={t}>{t}</option>)}</select></div>
    <div><label>{t('Name')}</label><input onChange={s('name')}/></div><div><label>{t('Phone')}</label><input onChange={s('phone')}/></div></div>
    {err&&<p className="err">{err}</p>}<p><button className="btn" onClick={async()=>{try{await api('bookings','POST',{...f,customerName:f.name});done()}catch(e){setErr(e.message)}}}>{t('Create')}</button></p></div>;
}
function Services(){
  const {t}=useLang();
  const [l,setL]=useState([]),[f,setF]=useState({name:'',price:'',duration:30,description:''});
  const load=()=>api('services').then(setL);useEffect(()=>{load()},[]);
  return <div className="card"><h3>{t('Services & pricing')}</h3>
    <table><tbody>{l.map(s=><tr key={s.id}><td><b>{s.name}</b><br/><span className="mut">{s.description}</span></td><td>{xaf(s.price)}</td><td>{s.duration} min</td>
      <td><button className="btn s d" onClick={async()=>{await api('services/'+s.id,'DELETE');load()}}>Delete</button></td></tr>)}</tbody></table>
    <h4>{t('Add service')}</h4><div className="grid"><div><label>{t('Name')}</label><input value={f.name} onChange={e=>setF({...f,name:e.target.value})}/></div>
    <div><label>Price (XAF)</label><input type="number" value={f.price} onChange={e=>setF({...f,price:e.target.value})}/></div>
    <div><label>Duration (min)</label><input type="number" value={f.duration} onChange={e=>setF({...f,duration:e.target.value})}/></div></div>
    <label>{t('Description')}</label><input value={f.description} onChange={e=>setF({...f,description:e.target.value})}/>
    <p><button className="btn" onClick={async()=>{try{await api('services','POST',f);setF({name:'',price:'',duration:30,description:''});load()}catch(e){alert(e.message)}}}>{t('Add')}</button></p></div>;
}
function Customers(){
  const {t}=useLang();
  const [l,setL]=useState([]),[q,setQ]=useState(''),[selected,setSelected]=useState(null),[history,setHistory]=useState([]),[historyBusy,setHistoryBusy]=useState(false),[historyError,setHistoryError]=useState('');
  const load=()=>api('customers').then(setL);useEffect(()=>{load()},[]);
  const shown=l.filter(c=>(c.name+c.phone+(c.email||'')).toLowerCase().includes(q.toLowerCase()));
  async function openHistory(c){setSelected(c);setHistory([]);setHistoryError('');setHistoryBusy(true);try{const r=await api('customers/'+encodeURIComponent(c.key)+'/bookings');setHistory(r.bookings||[])}catch(e){setHistoryError(e.message)}finally{setHistoryBusy(false)}}
  return <div className="grid" style={{gridTemplateColumns:'repeat(auto-fit,minmax(260px,1fr))'}}>
    <section className="card"><h3>{t('Customers')}</h3><input placeholder={t('Search…')} value={q} onChange={e=>setQ(e.target.value)}/>
    <div style={{overflowX:'auto'}}><table><tbody>{shown.map(c=><tr key={c.key}><td><b>{c.name}</b><br/><span className="mut">{c.phone} {c.email}</span></td><td>{c.bookings} bookings</td>
    <td><input aria-label={'Notes for '+c.name} defaultValue={c.notes} placeholder={t('Notes')} onBlur={e=>api('customers/'+c.key,'PUT',{notes:e.target.value,status:c.status})}/><button className="btn s g" onClick={()=>openHistory(c)}>{t('Booking history')}</button></td></tr>)}</tbody></table></div>{!shown.length&&<p className="mut">No customers yet.</p>}</section>
    {selected&&<section className="card"><div className="row" style={{justifyContent:'space-between'}}><h3>{selected.name}</h3><button className="btn s g" onClick={()=>setSelected(null)}>{t('Close')}</button></div><p className="mut">{selected.phone} · {selected.email||''}</p><h4>{t('Booking history')}</h4>{historyBusy?<p>{t('Loading…')}</p>:historyError?<p className="err">{historyError}</p>:history.length?<div style={{overflowX:'auto'}}><table><thead><tr><th>{t('Date')}</th><th>{t('Service')}</th><th>{t('Status')}</th><th>{t('Amount')}</th></tr></thead><tbody>{history.map(b=><tr key={b.id}><td>{b.date}<br/>{b.time}</td><td>{b.serviceName}</td><td>{b.status}</td><td>{xaf(b.price)}</td></tr>)}</tbody></table></div>:<p className="mut">{t('No booking history found.')}</p>}</section>}
  </div>;
}
function Messages(){
  const {t}=useLang();
  const [cs,setCs]=useState([]),[cur,setCur]=useState(null),[ms,setMs]=useState([]),[draft,setDraft]=useState('');
  const loadC=()=>api('conversations').then(setCs);
  useEffect(()=>{loadC();const i=setInterval(loadC,5000);return()=>clearInterval(i)},[]);
  useEffect(()=>{if(!cur)return;const g=()=>api('conversations/'+cur.id).then(setMs);g();const i=setInterval(g,4000);return()=>clearInterval(i)},[cur?.id]);
  const c=cs.find(x=>x.id===cur?.id)||cur;
  return <div className="grid" style={{gridTemplateColumns:'repeat(auto-fit,minmax(260px,1fr))'}}>
    <div className="card"><h3>{t('Conversations')}</h3>{cs.map(x=><div key={x.id} onClick={()=>setCur(x)} style={{cursor:'pointer',padding:'8px 0',borderBottom:'1px solid var(--line)'}}>
      <b>{x.customerName}</b> {x.needsAttention&&<span className="pill pending">needs you</span>} {x.unread>0&&<span className="pill confirmed">{x.unread}</span>} <span className="pill">{x.mode}</span><br/><span className="mut">{x.lastText}</span></div>)}
      {!cs.length&&<p className="mut">No conversations yet.</p>}</div>
    {c&&<div className="card"><div className="row" style={{justifyContent:'space-between'}}><h3>{c.customerName}</h3>
      <button className="btn s g" onClick={async()=>{await api(`conversations/${c.id}/mode`,'POST',{mode:c.mode==='ai'?'human':'ai'});loadC()}}>{c.mode==='ai'?'Take over (pause AI)':'Hand back to AI'}</button></div>
      <div className="chat">{ms.map(m=><div key={m.id} className={'m '+m.from}>{m.text}</div>)}</div>
      <div className="row" style={{marginTop:8}}><input style={{flex:1}} value={draft} onChange={e=>setDraft(e.target.value)} placeholder={t('Reply manually…')}/>
      <button className="btn" onClick={async()=>{if(!draft.trim())return;await api(`conversations/${c.id}/reply`,'POST',{text:draft});setDraft('');loadC()}}>{t('Send')}</button></div></div>}</div>;
}
function AI({biz,reload,on}){
  const {t}=useLang();
  const [a,setA]=useState({enabled:true,name:'',style:'',language:'',info:'',rules:'',questions:'',faqs:[],...biz.ai}),[ok,setOk]=useState('');
  const s=k=>e=>setA({...a,[k]:e.target.value}),fq=(i,k,v)=>setA({...a,faqs:a.faqs.map((f,j)=>j===i?{...f,[k]:v}:f)});
  return <div className="card"><h3>{t('AI Assistant')}</h3>{!on&&<p className="err">Central AI key (GEMINI_API_KEY) not configured: only your manual FAQ answers will work; other questions are escalated to you.</p>}
    <label><input type="checkbox" style={{width:'auto'}} checked={a.enabled} onChange={e=>setA({...a,enabled:e.target.checked})}/> Assistant enabled</label>
    <div className="grid"><div><label>Assistant name</label><input value={a.name} onChange={s('name')}/></div><div><label>Language (blank = customer's)</label><input value={a.language} onChange={s('language')}/></div></div>
    <label>Personality & style</label><input value={a.style} onChange={s('style')}/>
    <label>Business knowledge (anything the AI may tell customers)</label><textarea value={a.info} onChange={s('info')}/>
    <label>Booking, cancellation & rescheduling rules</label><textarea value={a.rules} onChange={s('rules')}/>
    <label>Questions to ask when booking</label><input value={a.questions} onChange={s('questions')}/>
    <h4>Manual answers (FAQ) — used first, no AI</h4>
    {a.faqs.map((f,i)=><div className="card" key={i} style={{background:'#f8fafc'}}><label>Question</label><input value={f.q} onChange={e=>fq(i,'q',e.target.value)}/><label>Trigger keywords (comma separated)</label><input value={f.keywords} onChange={e=>fq(i,'keywords',e.target.value)}/>
      <label>Answer</label><textarea value={f.a} onChange={e=>fq(i,'a',e.target.value)}/><button className="btn s d" onClick={()=>setA({...a,faqs:a.faqs.filter((_,j)=>j!==i)})}>{t('Remove')}</button></div>)}
    <button className="btn s g" onClick={()=>setA({...a,faqs:[...a.faqs,{q:'',keywords:'',a:''}]})}>+ Add FAQ</button>
    <p><button className="btn" onClick={async()=>{await api('biz','PUT',{ai:a});setOk('Saved');reload()}}>{t('Save')}</button> <span className="ok">{ok}</span></p></div>;
}
function Profile({biz,reload,cloud}){
  const {t}=useLang();
  const [p,setP]=useState({...biz,hours:biz.hours||{},breaks:biz.breaks||[],closedDates:biz.closedDates||[]}),[ok,setOk]=useState(''),[publicSlug,setPublicSlug]=useState(biz.slug||''),[urlBusy,setUrlBusy]=useState(false),[urlMessage,setUrlMessage]=useState(''),[gateway,setGateway]=useState({apiUser:'',apiKey:'',baseUrl:'https://sandbox.fapshi.com'}),[gatewayStatus,setGatewayStatus]=useState({configured:false,enabled:false,encryptionReady:false}),[gatewayMessage,setGatewayMessage]=useState('');
  const s=k=>e=>setP({...p,[k]:e.target.value}),h=(d,k,v)=>setP({...p,hours:{...p.hours,[d]:{...p.hours[d],[k]:v}}});
  useEffect(()=>{api('payment-gateway').then(setGatewayStatus).catch(()=>{})},[biz.id]);
  const up=k=>async e=>{try{const u=await uploadImage(e.target.files[0],biz.id);setP(x=>({...x,[k]:u}))}catch(x){alert(x.message)}};
  return <div className="card"><h3>{t('Business profile')}</h3>
    <div className="grid"><div><label>{t('Business name')}</label><input value={p.name||''} onChange={s('name')}/></div><div><label>{t('Category')}</label><input value={p.category||''} onChange={s('category')}/></div>
    <div><label>Phone / WhatsApp</label><input value={p.phone||''} onChange={s('phone')}/></div><div><label>Contact email</label><input value={p.email||''} onChange={s('email')}/></div></div>
    <section className="card" style={{margin:'16px 0',background:'#f8fafc'}}><h4>Public business URL</h4><p className="mut">Your business name should be part of the link. Use a short, memorable version (letters, numbers and hyphens).</p><div className="row" style={{flexWrap:'wrap',gap:8}}><span className="mut">corsa-business.vercel.app/b/</span><input aria-label="Public URL name" maxLength={40} value={publicSlug} onChange={e=>setPublicSlug(e.target.value)} style={{flex:'1 1 160px'}}/><button className="btn s" disabled={urlBusy||!publicSlug.trim()||publicSlug===biz.slug} onClick={async()=>{setUrlBusy(true);setUrlMessage('');try{const result=await api('business-url','PUT',{slug:publicSlug});setPublicSlug(result.slug);setUrlMessage('Public link updated. Your previous link will redirect here.');reload()}catch(e){setUrlMessage(e.message)}finally{setUrlBusy(false)}}}>{urlBusy?'Saving…':'Update link'}</button></div><p className="mut" style={{overflowWrap:'anywhere'}}>Current: <a href={'/b/'+biz.slug} target="_blank" rel="noreferrer">https://corsa-business.vercel.app/b/{biz.slug}</a></p>{urlMessage&&<p role="status" className="mut">{urlMessage}</p>}</section>
    <label>{t('Address')}</label><input value={p.address||''} onChange={s('address')}/><label>Payment details shown to customers (MoMo / Orange numbers, instructions)</label><textarea value={p.paymentInfo||''} onChange={s('paymentInfo')}/>
    <section className="card" style={{margin:'16px 0',background:'#f8fafc'}}><h4>{t('Online Mobile Money payments')}</h4><p className="mut">{t('Connect your own Fapshi service. Credentials are encrypted before storage and are never returned to the browser. Start with Sandbox.')}</p><p className="mut">{t('Status:')} {gatewayStatus.enabled?t('Enabled'):gatewayStatus.configured?t('Configured but disabled'):t('Not configured')}</p><div className="grid"><div><label>{t('Fapshi API user')}</label><input autoComplete="off" value={gateway.apiUser} onChange={e=>setGateway(v=>({...v,apiUser:e.target.value}))}/></div><div><label>{t('Fapshi API key')}</label><input type="password" autoComplete="new-password" value={gateway.apiKey} onChange={e=>setGateway(v=>({...v,apiKey:e.target.value}))}/></div><div><label>{t('Environment')}</label><select value={gateway.baseUrl} onChange={e=>setGateway(v=>({...v,baseUrl:e.target.value}))}><option value="https://sandbox.fapshi.com">{t('Sandbox')}</option><option value="https://live.fapshi.com">{t('Live')}</option></select></div></div><div className="row" style={{marginTop:10,flexWrap:'wrap'}}><button className="btn s" disabled={!gateway.apiUser.trim()||!gateway.apiKey.trim()||!gatewayStatus.encryptionReady} onClick={async()=>{setGatewayMessage('');try{await api('payment-gateway','PUT',gateway);setGatewayStatus(v=>({...v,configured:true,enabled:true}));setGateway({apiUser:'',apiKey:'',baseUrl:gateway.baseUrl});setGatewayMessage(t('Payment service saved securely.'))}catch(e){setGatewayMessage(e.message)}}}>{t('Save payment service')}</button><button className="btn s d" onClick={async()=>{try{await api('payment-gateway','DELETE',{});setGatewayStatus(v=>({...v,configured:false,enabled:false}));setGatewayMessage(t('Online payments disabled.'))}catch(e){setGatewayMessage(e.message)}}}>{t('Disable online payments')}</button></div>{!gatewayStatus.encryptionReady&&<p className="err">{t('CORSA has not configured the encryption key required to store merchant credentials safely.')}</p>}{gatewayMessage&&<p role="status">{gatewayMessage}</p>}</section><label>{t('Description')}</label><textarea value={p.description||''} onChange={s('description')}/><label>Policies</label><textarea value={p.policies||''} onChange={s('policies')}/>
    <div className="grid"><div><label>Logo {!cloud&&'(Cloudinary not configured)'}</label><input type="file" accept="image/*" disabled={!cloud} onChange={up('logo')}/>{p.logo&&<img src={p.logo} height="50"/>}</div>
    <div><label>Cover image</label><input type="file" accept="image/*" disabled={!cloud} onChange={up('cover')}/>{p.cover&&<img src={p.cover} height="50"/>}</div></div>
    <h4>Opening hours</h4>{DAYS.map(([k,n])=>{const x=p.hours[k]||{};return <div className="row" key={k} style={{marginBottom:4}}><span style={{width:90}}>{n}</span>
      <input type="time" style={{width:120}} value={x.open||''} onChange={e=>h(k,'open',e.target.value)}/><input type="time" style={{width:120}} value={x.close||''} onChange={e=>h(k,'close',e.target.value)}/>
      <label style={{margin:0}}><input type="checkbox" style={{width:'auto'}} checked={!!x.closed} onChange={e=>h(k,'closed',e.target.checked)}/> closed</label></div>})}
    <h4>Breaks (apply every day)</h4>{p.breaks.map((b,i)=><div className="row" key={i}><input type="time" style={{width:120}} value={b.start} onChange={e=>setP({...p,breaks:p.breaks.map((x,j)=>j===i?{...x,start:e.target.value}:x)})}/>
      <input type="time" style={{width:120}} value={b.end} onChange={e=>setP({...p,breaks:p.breaks.map((x,j)=>j===i?{...x,end:e.target.value}:x)})}/><button className="btn s d" onClick={()=>setP({...p,breaks:p.breaks.filter((_,j)=>j!==i)})}>×</button></div>)}
    <button className="btn s g" onClick={()=>setP({...p,breaks:[...p.breaks,{start:'12:00',end:'13:00'}]})}>+ Break</button>
    <label>Holidays / unavailable dates (comma separated, YYYY-MM-DD)</label><input value={p.closedDates.join(',')} onChange={e=>setP({...p,closedDates:e.target.value.split(',').map(x=>x.trim()).filter(Boolean)})}/>
    <div className="grid"><div><label>Slot interval (minutes)</label><input type="number" value={p.slotStep||30} onChange={e=>setP({...p,slotStep:Number(e.target.value)})}/></div><div><label>Business timezone (UTC offset)</label><select value={p.timezoneOffsetMin??60} onChange={e=>setP({...p,timezoneOffsetMin:Number(e.target.value)})}>{[[-300,'UTC−05:00'],[-240,'UTC−04:00'],[-60,'UTC−01:00'],[0,'UTC±00:00'],[60,'UTC+01:00 · Cameroon'],[120,'UTC+02:00'],[180,'UTC+03:00'],[240,'UTC+04:00'],[300,'UTC+05:00'],[330,'UTC+05:30'],[480,'UTC+08:00'],[540,'UTC+09:00']].map(([v,label])=><option key={v} value={v}>{label}</option>)}</select></div>
    <div><label>New bookings</label><select value={p.autoApprove===false?'manual':'auto'} onChange={e=>setP({...p,autoApprove:e.target.value==='auto'})}><option value="auto">Approve automatically</option><option value="manual">I approve manually</option></select></div>
    <div><label>Email alerts</label><select value={p.notifyEmail===false?'no':'yes'} onChange={e=>setP({...p,notifyEmail:e.target.value==='yes'})}><option value="yes">On</option><option value="no">Off</option></select></div></div>
    <p><button className="btn" onClick={async()=>{const {id,slug,ai,...rest}=p;await api('biz','PUT',rest);setOk('Saved');reload()}}>{t('Save')}</button> <span className="ok">{ok}</span></p></div>;
}
function Notifs(){
  const {t}=useLang();
  const [l,setL]=useState([]);useEffect(()=>{api('notifications').then(x=>{setL(x);api('notifications/read','POST')})},[]);
  return <div className="card"><h3>{t('Notifications')}</h3>{l.map(n=><div key={n.id} style={{padding:'8px 0',borderBottom:'1px solid var(--line)',fontWeight:n.read?400:700}}>{n.title}<br/><span className="mut" style={{fontWeight:400}}>{n.body} · {new Date(n.createdAt).toLocaleString()}</span></div>)}{!l.length&&<p className="mut">Nothing yet.</p>}</div>;
}
function Billing({b,on,reload}){
  const {t}=useLang();
  const [m,setM]=useState(1),[msg,setMsg]=useState(''),[kind,setKind]=useState(''),[busy,setBusy]=useState(false),[payments,setPayments]=useState([]),[historyLoading,setHistoryLoading]=useState(true),[historyError,setHistoryError]=useState('');
  const d=value=>value?new Date(value).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}):'—';
  const price=Number(b.price)||0,amount=price*m;
  const trial=Number(b.trialEndsAt)>Date.now()&&Number(b.paidUntil||0)<=Date.now();
  const expiry=Number(b.paidUntil)>Date.now()?b.paidUntil:b.trialEndsAt;
  const loadHistory=async()=>{setHistoryLoading(true);setHistoryError('');try{const r=await api('billing/history');setPayments(r.payments||[])}catch(e){setHistoryError(e.message||'Could not load payment history.')}finally{setHistoryLoading(false)}};
  useEffect(()=>{loadHistory()},[]);
  useEffect(()=>{const q=new URLSearchParams(location.search);if(q.get('paid')||q.get('transId')){
    setBusy(true);setKind('info');setMsg('Checking your payment securely with Fapshi…');
    api('billing/verify','POST',{transId:q.get('transId')||undefined}).then(async r=>{
      const status=String(r.status||'UNKNOWN').toUpperCase();
      setKind(status==='SUCCESSFUL'?'success':status==='PENDING'||status==='CREATED'?'info':'error');
      setMsg(status==='SUCCESSFUL'?'Payment confirmed. Your subscription has been updated.':status==='PENDING'||status==='CREATED'?'Your payment is not confirmed yet. Check the status again shortly.':status==='AMOUNT_MISMATCH'?'The payment amount did not match the expected amount. Contact support before trying again.':'Payment status: '+status);
      await loadHistory();await reload();
    }).catch(()=>{setKind('error');setMsg('We could not verify the payment right now. Your payment has not been marked as successful. Try checking again shortly.')}).finally(()=>setBusy(false));
  }},[]);
  async function pay(){setBusy(true);setMsg('');setKind('');try{const r=await api('billing/checkout','POST',{months:m});if(!r.link)throw new Error('Payment link was not returned.');location.href=r.link}catch(e){setKind('error');setMsg(e.message||'Could not start payment. Please try again.');setBusy(false)}}
  async function checkPayment(){setBusy(true);setKind('info');setMsg('Checking the latest payment status…');try{const transId=new URLSearchParams(location.search).get('transId');const r=await api('billing/verify','POST',{transId:transId||undefined});const status=String(r.status||'UNKNOWN').toUpperCase();setKind(status==='SUCCESSFUL'?'success':status==='PENDING'||status==='CREATED'?'info':'error');setMsg(status==='SUCCESSFUL'?'Payment confirmed. Your subscription is up to date.':status==='PENDING'||status==='CREATED'?'Payment is still pending. Please check again shortly.':status==='AMOUNT_MISMATCH'?'The amount could not be verified. Contact support.':'Payment status: '+status);await loadHistory();await reload()}catch(e){setKind('error');setMsg(e.message||'Unable to check payment status.')}finally{setBusy(false)}}
  const statusLabel=s=>({SUCCESSFUL:'Paid',CREATED:'Started',PENDING:'Pending',FAILED:'Failed',EXPIRED:'Expired'}[String(s||'').toUpperCase()]||s||'Unknown');
  return <div className="billing-page">
    <section className="billing-hero card">
      <div className="billing-hero-copy"><span className="billing-kicker">CORSA BUSINESS · SUBSCRIPTION</span><h2>One workspace. Your business, running.</h2><p>Keep your public profile visible, accept appointments and manage customer conversations with one subscription.</p><div className="billing-trust-points"><span>✓ Secure Mobile Money</span><span>✓ Verified payment status</span><span>✓ Instant access extension</span></div></div>
      <div className="billing-status"><span className={'billing-status-dot '+(b.active?'is-active':'is-inactive')}></span><div><small>YOUR SUBSCRIPTION</small><b>{b.active?(trial?'Free trial active':'Active'):'Inactive'}</b><em>{expiry&&Number(expiry)>0?(trial?'Trial ends ':'Access through ')+d(expiry):'No active access period'}</em></div></div>
    </section>
    <div className="billing-grid">
      <section className="card billing-plan-card">
        <div className="billing-card-head"><div><span className="billing-kicker">YOUR PLAN</span><h3>CORSA Business</h3></div><span className={'billing-pill '+(b.active?'good':'bad')}>{b.active?'Active':'Inactive'}</span></div>
        <div className="billing-price"><b>{xaf(price)}</b><span>/ month</span></div>
        <p className="billing-muted">A simple subscription for your business workspace. No commission is deducted from the appointments you manage here.</p>
        <div className="billing-facts">
          <div><span>Access status</span><b>{b.active?'Available':'Renewal required'}</b></div>
          <div><span>{trial?'Trial ends':'Current access ends'}</span><b>{d(expiry)}</b></div>
          <div><span>Last paid-through date</span><b>{d(b.paidUntil)}</b></div>
          <div><span>Payment channel</span><b>MTN MoMo / Orange Money</b></div>
        </div>
        <div className="billing-includes"><b>Everything included</b><span>✓ Public business page and service catalogue</span><span>✓ Appointment booking and calendar management</span><span>✓ Customer records, messages and notifications</span><span>✓ AI assistant tools, when configured</span><span>✓ Business performance overview</span></div>
      </section>
      <section className="card billing-checkout-card">
        <span className="billing-kicker">RENEW OR EXTEND</span><h3>Choose your subscription</h3><p className="billing-muted">Select a period. Any unused paid time is preserved and the new period is added after it.</p>
        <div className="billing-period-options" role="group" aria-label="Subscription duration">
          {[1,3,6,12].map(x=><button type="button" key={x} className={'billing-period-option'+(m===x?' selected':'')} aria-pressed={m===x} onClick={()=>setM(x)}><b>{x} {x===1?'month':'months'}</b><span>{xaf(price*x)}</span>{x===12&&<small>ANNUAL</small>}</button>)}
        </div>
        <div className="billing-total"><div><span>Total due</span><small>{m} month{m>1?'s':''} · {xaf(price)} per month</small></div><b>{xaf(amount)}</b></div>
        {on?<button className="btn billing-pay-btn" disabled={busy||price<=0} onClick={pay}>{busy?'Please wait…':'Continue securely to Mobile Money'} <span>→</span></button>:<div className="billing-unavailable"><b>Online payment is not configured</b><p>{b.instructions||'Contact CORSA support for payment instructions.'}</p><a href="https://wa.me/237690479077" target="_blank" rel="noreferrer">Contact CORSA support ↗</a></div>}
        <div className="billing-secure-note"><b>Payment safety</b><span>Fapshi processes the payment. CORSA independently checks the transaction status and exact amount before extending access. A return to this page alone does not count as payment.</span></div>
        {msg&&<div className={'billing-message '+kind} role="status" aria-live="polite">{msg}</div>}
        {on&&<button className="billing-check-link" disabled={busy} onClick={checkPayment}>Check latest payment status</button>}
      </section>
    </div>
    <section className="card billing-history-card"><div className="billing-card-head"><div><span className="billing-kicker">PAYMENT RECORDS</span><h3>Payment history</h3><p className="billing-muted">Your latest subscription transactions and receipts.</p></div><button className="btn s g" onClick={loadHistory} disabled={historyLoading}>{historyLoading?'Loading…':'Refresh'}</button></div>
      {historyLoading?<div className="billing-empty"><b>Loading transactions…</b><span>Retrieving your secure payment records.</span></div>:historyError?<div className="billing-message error" role="alert">{historyError}</div>:payments.length?<div className="billing-history-list">{payments.map(p=><div className="billing-history-row" key={p.transId}><div className="billing-history-icon">↗</div><div className="billing-history-main"><b>{p.months} month{Number(p.months)>1?'s':''} subscription</b><small>{d(p.createdAt)} · Transaction: {String(p.transId||'').slice(-10)}</small>{p.receiptId&&<small>Receipt: {p.receiptId}</small>}</div><div className="billing-history-amount"><b>{xaf(p.amount)}</b><span className={'billing-pill '+(String(p.status).toUpperCase()==='SUCCESSFUL'?'good':String(p.status).toUpperCase()==='FAILED'||String(p.status).toUpperCase()==='EXPIRED'?'bad':'pending')}>{statusLabel(p.status)}</span></div></div>)}</div>:<div className="billing-empty"><b>No transactions yet</b><span>Your subscription payments will appear here after you start a checkout.</span></div>}
    </section>
  </div>;
}

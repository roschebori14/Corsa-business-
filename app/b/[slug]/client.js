'use client';
import {useState,useEffect,useRef} from 'react';
import {usePathname} from 'next/navigation';
import {api,xaf,today} from '@/lib/client';
import {useLang,LanguageSwitch} from '@/components/i18n';
import {Download,CircleCheck,Clock} from 'lucide-react';
import './booking.css';
const DN={mon:'Mon',tue:'Tue',wed:'Wed',thu:'Thu',fri:'Fri',sat:'Sat',sun:'Sun'};
export default function BizClient({slug}){
  const {t}=useLang();const pathname=usePathname();
  const [b,setB]=useState(null),[nf,setNf]=useState(false);
  useEffect(()=>{api('public/'+slug).then(setB).catch(()=>setNf(true))},[slug]);
  useEffect(()=>{
    if(!slug)return;
    try{
      const key='corsa-visit-'+slug;
      let session=sessionStorage.getItem(key);
      if(!session){session='v_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,14);sessionStorage.setItem(key,session)}
      const device=/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)?'mobile':'desktop';
      api('public/'+slug+'/visit','POST',{session,source:document.referrer||'direct',device}).catch(()=>{});
    }catch{}
  },[slug]);
  useEffect(()=>{
    if(!b)return;
    const send=type=>api('public/'+slug+'/event','POST',{type}).catch(()=>{});
    const onClick=e=>{if(e.target.closest?.('a[href^="tel:"],a[href^="mailto:"],a[href*="wa.me"]'))send('contact_click')};
    const form=document.getElementById('profile-booking'),started=()=>send('booking_start');
    document.addEventListener('click',onClick);form?.addEventListener('focusin',started,{once:true});form?.addEventListener('click',started,{once:true});
    return ()=>{document.removeEventListener('click',onClick);form?.removeEventListener('focusin',started);form?.removeEventListener('click',started)};
  },[b,slug]);
  if(nf)return <div className="wrap"><h2>{t('Business not found')}</h2></div>; if(!b)return <p className="wrap">{t('Loading…')}</p>;
  const mapUrl=b.address?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(b.address):'';
  const phoneDigits=String(b.phone||'').replace(/[^0-9]/g,'');
  const whatsapp=phoneDigits?'https://wa.me/'+phoneDigits:'';
  const reviewAverage=b.reviews?.length?(b.reviews.reduce((n,r)=>n+Number(r.rating||0),0)/b.reviews.length).toFixed(1):null;
  return <main className="public-profile">
    <div className="profile-hero" style={b.cover?{backgroundImage:'linear-gradient(90deg,rgba(8,20,38,.78),rgba(8,20,38,.16)),url('+b.cover+')'}:{}}>
      <div className="profile-hero-nav"><a href="/" className="profile-back">← {t('Explore businesses')}</a><LanguageSwitch/></div>
      <div className="profile-hero-inner">
        <div className="profile-identity">
          <div className="profile-logo">{b.logo?<img src={b.logo} alt={b.name+' logo'}/>:<span>{b.name.slice(0,1).toUpperCase()}</span>}</div>
          <div className="profile-title"><span className="profile-category">{t(b.category)}</span><h1>{b.name}</h1>
            <div className="profile-badges">{reviewAverage&&<span className="profile-rating">★ {reviewAverage} · {b.reviews.length} {t('reviews')}</span>}{b.verified&&<span className="profile-verified">✓ {t('Verified business')}</span>}<span className={b.open?'profile-open':'profile-closed'}>{b.open?'● '+t('Accepting bookings'):'● '+t('Booking unavailable')}</span></div>
            {b.address&&<a className="profile-address" href={mapUrl} target="_blank" rel="noreferrer">⌖ {b.address} ↗</a>}
          </div>
        </div>
        <div className="profile-hero-actions"><button className="btn profile-book-cta" onClick={()=>document.getElementById('profile-booking')?.scrollIntoView({behavior:'smooth'})}>{t('Book an appointment')} ↓</button><button className="profile-share" onClick={()=>{if(navigator.share)navigator.share({title:b.name,url:location.href}).catch(()=>{});else if(navigator.clipboard)navigator.clipboard.writeText(location.href)}}>{t('Share page')}</button></div>
      </div>
    </div>
    <div className="wrap profile-layout">
      <div className="profile-main">
        <section className="profile-section profile-about"><div className="profile-section-heading"><span>{t('WELCOME')}</span><h2>{t('About this business')}</h2></div><p>{b.description||t('Explore services and booking information.')}</p>
          <div className="profile-quickfacts">{b.address&&<a href={mapUrl} target="_blank" rel="noreferrer"><b>⌖</b><span>{t('Location')}<small>{b.address}</small></span></a>}{b.phone&&<a href={'tel:'+b.phone}><b>☎</b><span>{t('Call business')}<small>{b.phone}</small></span></a>}{b.website&&<a href={b.website} target="_blank" rel="noreferrer"><b>↗</b><span>{t('Website')}<small>{t('Visit website')}</small></span></a>}</div>
        </section>
        <section className="profile-section"><div className="profile-section-heading"><span>{t('WHAT WE OFFER')}</span><h2>{t('Services and pricing')}</h2><p>{t('Choose a service to see the price and appointment duration.')}</p></div>
          {b.services?.length?<div className="profile-services">{b.services.map(s=><article className="profile-service" key={s.id}><div className="profile-service-icon">✦</div><div className="profile-service-copy"><h3>{s.name}</h3>{s.description&&<p>{s.description}</p>}<small>◷ {s.duration} {t('minutes')}</small></div><div className="profile-service-price"><b>{xaf(s.price)}</b><button onClick={()=>document.getElementById('profile-booking')?.scrollIntoView({behavior:'smooth'})} disabled={!b.open}>{t('Book')}</button></div></article>)}</div>:<div className="profile-empty">{t('No services have been published yet.')}</div>}
        </section>
        <Reviews slug={slug} reviews={b.reviews||[]}/>
        {b.open&&<div id="profile-booking" className="profile-booking-wrap"><Book b={b} slug={slug}/></div>}
        <section className="profile-section"><div className="profile-section-heading"><span>{t('PLAN YOUR VISIT')}</span><h2>{t('Opening hours')}</h2></div><div className="profile-hours">{Object.entries(DN).map(([k,n])=>{const h=b.hours?.[k];return <div key={k}><span>{t(n)}</span><b>{h&&!h.closed?h.open+' – '+h.close:t('Closed')}</b></div>})}</div></section>
        {b.policies&&<section className="profile-section"><div className="profile-section-heading"><span>{t('GOOD TO KNOW')}</span><h2>{t('Business policies')}</h2></div><p className="profile-policy">{b.policies}</p></section>}
        {b.paymentInfo&&<section className="profile-section"><div className="profile-section-heading"><span>{t('PAYMENT')}</span><h2>{t('Payment information')}</h2></div><p className="profile-policy">{b.paymentInfo}</p></section>}
      </div>
      <aside className="profile-aside">
        <section className="profile-aside-card"><span className="profile-aside-kicker">{t('READY TO BOOK?')}</span><h3>{t('Make your next appointment')}</h3><p>{t('Choose a service and request a time directly from this page. No customer account is required.')}</p><button className="btn block" disabled={!b.open||!b.services?.length} onClick={()=>document.getElementById('profile-booking')?.scrollIntoView({behavior:'smooth'})}>{t('Book now')}</button>{!b.open&&<small>{t('Online booking is currently unavailable.')}</small>}</section>
        <section className="profile-aside-card"><h3>{t('Contact this business')}</h3>{b.phone&&<a href={'tel:'+b.phone} className="profile-contact-link">☎ {t('Call')} · {b.phone}</a>}{whatsapp&&<a href={whatsapp} target="_blank" rel="noreferrer" className="profile-contact-link">◉ WhatsApp</a>}{b.email&&<a href={'mailto:'+b.email} className="profile-contact-link">✉ {b.email}</a>}{mapUrl&&<a href={mapUrl} target="_blank" rel="noreferrer" className="profile-contact-link">⌖ {t('Get directions')}</a>}{b.website&&<a href={b.website} target="_blank" rel="noreferrer" className="profile-contact-link">↗ {t('Official website')}</a>}{b.socials?.instagram&&<a href={b.socials.instagram.startsWith('http')?b.socials.instagram:'https://instagram.com/'+b.socials.instagram.replace('@','')} target="_blank" rel="noreferrer" className="profile-contact-link">◎ Instagram</a>}{b.socials?.facebook&&<a href={b.socials.facebook} target="_blank" rel="noreferrer" className="profile-contact-link">f Facebook</a>}</section>
        {b.aiEnabled&&<div className="profile-ai-note">✦ {t('Have a question?')}<br/><span>{t('Chat with the business assistant using the button at the bottom of this page.')}</span></div>}
      </aside>
    </div>
    <footer className="profile-footer"><a href="/">CORSA <b>Business</b></a><span>{t('Discover local businesses and book with confidence.')}</span></footer>
    {b.aiEnabled&&<Chat slug={slug} name={b.aiName}/>}
  </main>;
}
function Reviews({slug,reviews}){
 const {t}=useLang();const [name,setName]=useState(''),[rating,setRating]=useState('5'),[comment,setComment]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 async function submit(e){e.preventDefault();setBusy(true);setMessage('');try{await api('public/'+slug+'/reviews','POST',{name,rating:Number(rating),comment});setMessage(t('Thanks. Your review has been submitted for moderation.'));setName('');setComment('')}catch(e){setMessage(e.message)}finally{setBusy(false)}}
 return <section className="profile-section"><div className="profile-section-heading"><span>{t('CUSTOMER FEEDBACK')}</span><h2>{t('Reviews')}</h2><p>{reviews.length?t('Reviews from visitors who have shared their experience.') : t('Be the first to share your experience.')}</p></div>
 {reviews.length>0&&<div className="profile-review-list">{reviews.map(r=><article className="profile-review" key={r.id}><div className="profile-review-head"><b>{r.name}</b><span>{'★'.repeat(r.rating||0)}{'☆'.repeat(5-(r.rating||0))}</span></div><p>{r.comment}</p><small>{new Date(r.createdAt).toLocaleDateString()}</small></article>)}</div>}
 <form className="profile-review-form" onSubmit={submit}><h3>{t('Write a review')}</h3><div className="grid"><div><label>{t('Your name')}</label><input required maxLength={80} value={name} onChange={e=>setName(e.target.value)}/></div><div><label>{t('Rating')}</label><select value={rating} onChange={e=>setRating(e.target.value)}><option value="5">★★★★★ · 5</option><option value="4">★★★★☆ · 4</option><option value="3">★★★☆☆ · 3</option><option value="2">★★☆☆☆ · 2</option><option value="1">★☆☆☆☆ · 1</option></select></div></div><label>{t('Your experience')}</label><textarea required minLength={10} maxLength={1200} rows={3} value={comment} onChange={e=>setComment(e.target.value)}/><p className="mut">{t('Reviews are checked by the platform before appearing publicly.')}</p>{message&&<p className="ok">{message}</p>}<button className="btn" disabled={busy}>{busy?t('Submitting…'):t('Submit review')}</button></form>
 </section>;
}
function Book({b,slug}){
  const {t,lang}=useLang();
  const [f,setF]=useState({serviceId:b.services[0]?.id,date:today()}),[sl,setSl]=useState([]),[res,setRes]=useState(null),[manageUrl,setManageUrl]=useState(''),[receiptUrl,setReceiptUrl]=useState(''),[err,setErr]=useState('');
  useEffect(()=>{if(f.serviceId)api(`public/${slug}/slots?service=${f.serviceId}&date=${f.date}`).then(r=>{setSl(r.slots);setF(x=>({...x,time:''}))})},[f.serviceId,f.date,slug]);
  const s=k=>e=>setF({...f,[k]:e.target.value});
  async function go(){setErr('');try{const result=await api(`public/${slug}/book`,'POST',{...f,name:f.name,phone:f.phone,email:f.email});setRes(result.booking);setManageUrl(result.manageUrl||'');setReceiptUrl(result.receiptUrl||'')}catch(e){setErr(e.message);api(`public/${slug}/slots?service=${f.serviceId}&date=${f.date}`).then(r=>setSl(r.slots))}}
  if(res){const confirmed=res.status==='confirmed';return <div className="card bk-done" role="status"><div className="bk-done-icon">{confirmed?<CircleCheck size={30} aria-hidden="true"/>:<Clock size={30} aria-hidden="true"/>}</div><h3>{t(confirmed?'Booking confirmed':'Request received')}</h3><p className="mut">{confirmed?t('Your receipt is ready. We also sent it to your email if you gave one.'):t('The business will confirm shortly. You can download your receipt now.')}</p>
    <dl className="bk-summary"><div><dt>{t('Service')}</dt><dd>{res.serviceName}</dd></div><div><dt>{t('Date')}</dt><dd>{res.date} · {res.time}</dd></div>{res.price!=null&&<div><dt>{t('Amount')}</dt><dd>{Number(res.price||0).toLocaleString('fr-FR')} XAF</dd></div>}<div><dt>{t('Reference')}</dt><dd>{res.ref}</dd></div></dl>
    <div className="bk-actions">{receiptUrl&&<a className="btn" href={receiptUrl+(lang==='fr'?'&lang=fr':'')} download><Download size={17} aria-hidden="true"/> {t('Download receipt')}</a>}{manageUrl&&<a className="btn g" href={manageUrl}>{t('Manage, reschedule or cancel booking')}</a>}</div>
    <p className="mut bk-note">{t('Keep this private booking link safe. You can use it without creating an account.')}</p></div>}
  if(!b.services.length)return null;
  return <div className="card profile-booking-card"><div className="profile-section-heading"><span>{t('BOOK DIRECTLY')}</span><h2>{t('Book an appointment')}</h2><p>{t('Complete the details below. You can book without creating an account.')}</p></div><div className="grid"><div><label>{t('Service')}</label><select value={f.serviceId} onChange={s('serviceId')}>{b.services.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
    <div><label>{t('Date')}</label><input type="date" min={today()} value={f.date} onChange={s('date')}/></div></div>
    <label>{t('Available times')}</label><div className="row">{sl.map(t=><button key={t} className={'slot'+(f.time===t?' on':'')} onClick={()=>setF({...f,time:t})}>{t}</button>)}{!sl.length&&<span className="mut">{t('No free times on this date.')}</span>}</div>
    <div className="grid"><div><label>{t('Your name')}</label><input onChange={s('name')}/></div><div><label>{t('Phone')}</label><input onChange={s('phone')}/></div><div><label>{t('Email (optional)')}</label><input onChange={s('email')}/></div></div>
    {err&&<p className="err">{err}</p>}<p><button className="btn" disabled={!f.time||!f.name||!f.phone} onClick={go}>{t('Confirm booking')}</button></p></div>;
}
function Chat({slug,name}){
  const {t}=useLang();
  const [open,setOpen]=useState(false),[ms,setMs]=useState([]),[draft,setDraft]=useState(''),[busy,setBusy]=useState(false),cid=useRef(null),token=useRef(null),end=useRef();
  useEffect(()=>{cid.current=localStorage.getItem('chat_'+slug);token.current=localStorage.getItem('chat_token_'+slug)},[slug]);
  useEffect(()=>{if(!open)return;const g=()=>cid.current&&token.current&&api(`public/${slug}/chat?conv=${encodeURIComponent(cid.current)}&token=${encodeURIComponent(token.current)}`).then(r=>setMs(r.messages)).catch(()=>{});g();const i=setInterval(g,4000);return()=>clearInterval(i)},[open,slug]);
  useEffect(()=>{end.current?.scrollIntoView()},[ms,busy]);
  async function send(){if(!draft.trim()||busy)return;const m=draft;setDraft('');setBusy(true);setMs(x=>[...x,{from:'customer',text:m}]);
    try{const r=await api(`public/${slug}/chat`,'POST',{message:m,convId:cid.current,token:token.current});cid.current=r.convId;token.current=r.convToken;localStorage.setItem('chat_'+slug,r.convId);localStorage.setItem('chat_token_'+slug,r.convToken);
      const h=await api(`public/${slug}/chat?conv=${encodeURIComponent(r.convId)}&token=${encodeURIComponent(r.convToken)}`);setMs(h.messages)}catch(e){if(String(e.message).includes('Conversation access expired')){localStorage.removeItem('chat_'+slug);localStorage.removeItem('chat_token_'+slug);cid.current=null;token.current=null;try{const r=await api(`public/${slug}/chat`,'POST',{message:m});cid.current=r.convId;token.current=r.convToken;localStorage.setItem('chat_'+slug,r.convId);localStorage.setItem('chat_token_'+slug,r.convToken);const h=await api(`public/${slug}/chat?conv=${encodeURIComponent(r.convId)}&token=${encodeURIComponent(r.convToken)}`);setMs(h.messages)}catch(x){setMs(x=>[...x,{from:'ai',text:e.message}])}}else setMs(x=>[...x,{from:'ai',text:e.message}])}setBusy(false)}
  return <div style={{position:'fixed',right:14,bottom:14,width:open?'min(360px,calc(100vw - 28px))':'auto',zIndex:9}}>
    {open?<div className="card" style={{boxShadow:'0 8px 30px #0003'}}><div className="row" style={{justifyContent:'space-between'}}><b>💬 {name}</b><button className="btn s g" onClick={()=>setOpen(false)}>×</button></div>
      <div className="chat">{!ms.length&&<p className="mut">{t('Hi! Ask me about services, prices or book an appointment.')}</p>}{ms.map((m,i)=><div key={i} className={'m '+m.from}>{m.text}</div>)}{busy&&<div className="m ai typing" role="status" aria-label={t('Assistant is typing')}><i/><i/><i/></div>}<div ref={end}/></div>
      <div className="row" style={{marginTop:8,flexWrap:'nowrap'}}><input value={draft} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>e.key==='Enter'&&send()} placeholder={t('Type a message…')}/><button className="btn" onClick={send}>{busy?'…':t('Send')}</button></div></div>
    :<button className="btn" style={{borderRadius:99,padding:'12px 18px'}} onClick={()=>setOpen(true)}>💬 {t('Chat with us')}</button>}</div>;
}

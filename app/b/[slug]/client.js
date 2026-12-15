'use client';
import {useState,useEffect,useRef} from 'react';
import {usePathname} from 'next/navigation';
import {api,xaf,today} from '@/lib/client';
import {useLang,LanguageSwitch} from '@/components/i18n';
const DN={mon:'Mon',tue:'Tue',wed:'Wed',thu:'Thu',fri:'Fri',sat:'Sat',sun:'Sun'};
export default function BizClient({slug}){
  const {t}=useLang();const pathname=usePathname();
  const [b,setB]=useState(null),[nf,setNf]=useState(false);
  useEffect(()=>{api('public/'+slug).then(setB).catch(()=>setNf(true))},[slug]);
  if(nf)return <div className="wrap"><h2>{t('Business not found')}</h2></div>; if(!b)return <p className="wrap">{t('Loading…')}</p>;
  return <div><div className="cover" style={b.cover?{backgroundImage:`url(${b.cover})`}:{}}/>
    <div className="wrap"><div className="row" style={{justifyContent:'flex-end'}}><LanguageSwitch/></div>{b&&<script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify({'@context':'https://schema.org','@type':'LocalBusiness',name:b.name,description:b.description,url:'https://corsa-business.vercel.app'+pathname,image:b.cover||b.logo||undefined,telephone:b.phone||undefined,email:b.email||undefined,address:b.address?{'@type':'PostalAddress',streetAddress:b.address,addressCountry:'CM'}:undefined,openingHoursSpecification:Object.entries(b.hours||{}).filter(([,h])=>h&&!h.closed).map(([day,h])=>({'@type':'OpeningHoursSpecification',dayOfWeek:({'mon':'Monday','tue':'Tuesday','wed':'Wednesday','thu':'Thursday','fri':'Friday','sat':'Saturday','sun':'Sunday'})[day],opens:h.open,closes:h.close})),hasOfferCatalog:{'@type':'OfferCatalog',name:'Services',itemListElement:(b.services||[]).map(s=>({'@type':'Offer','itemOffered':{'@type':'Service',name:s.name,description:s.description},price:s.price,priceCurrency:'XAF'}))}})}}/>}<div className="row">{b.logo&&<img src={b.logo} height="64" style={{borderRadius:12}}/>}<div><h1>{b.name} {b.verified&&<span title={t('Verified business')} style={{display:'inline-flex',verticalAlign:'middle',alignItems:'center',gap:4,fontSize:12,fontWeight:800,color:'#08764f',background:'#dcf6e9',borderRadius:99,padding:'5px 9px'}}>✓ Verified</span>}</h1><span className="mut">{b.category}</span></div></div>
    <p>{b.description}</p>{b.website&&<p><a href={b.website} target="_blank" rel="noreferrer">{t('Visit website ↗')}</a></p>}{b.socials?.instagram&&<p><a href={b.socials.instagram.startsWith('http')?b.socials.instagram:'https://instagram.com/'+b.socials.instagram.replace('@','')} target="_blank" rel="noreferrer">Instagram</a></p>}{b.socials?.facebook&&<p><a href={b.socials.facebook} target="_blank" rel="noreferrer">Facebook</a></p>}{!b.open&&<p className="err">{t('Online booking is currently unavailable.')}</p>}
    <div className="card"><h3>{t('Services')}</h3>{b.services.map(s=><div key={s.id} className="row" style={{justifyContent:'space-between',padding:'6px 0'}}><span><b>{s.name}</b> <span className="mut">{s.duration} min</span></span><b>{xaf(s.price)}</b></div>)}</div>
    {b.open&&<Book b={b} slug={slug}/>}
    <div className="grid"><div className="card"><h3>{t('Hours')}</h3>{Object.entries(DN).map(([k,n])=>{const h=b.hours?.[k];return <div key={k}>{n}: {h&&!h.closed?`${h.open} – ${h.close}`:t('Closed')}</div>})}</div>
    <div className="card"><h3>{t('Contact')}</h3>{b.address&&<div>📍 {b.address}</div>}{b.phone&&<div>📞 {b.phone}</div>}{b.email&&<div>✉️ {b.email}</div>}{b.policies&&<p className="mut">{b.policies}</p>}</div></div>
    {b.paymentInfo&&<div className="card"><h3>{t('How to pay')}</h3><p style={{whiteSpace:'pre-wrap'}}>{b.paymentInfo}</p></div>}
    {b.aiEnabled&&<Chat slug={slug} name={b.aiName}/>}</div></div>;
}
function Book({b,slug}){
  const {t}=useLang();
  const [f,setF]=useState({serviceId:b.services[0]?.id,date:today()}),[sl,setSl]=useState([]),[res,setRes]=useState(null),[err,setErr]=useState('');
  useEffect(()=>{if(f.serviceId)api(`public/${slug}/slots?service=${f.serviceId}&date=${f.date}`).then(r=>{setSl(r.slots);setF(x=>({...x,time:''}))})},[f.serviceId,f.date,slug]);
  const s=k=>e=>setF({...f,[k]:e.target.value});
  async function go(){setErr('');try{setRes((await api(`public/${slug}/book`,'POST',{...f,name:f.name,phone:f.phone})).booking)}catch(e){setErr(e.message);api(`public/${slug}/slots?service=${f.serviceId}&date=${f.date}`).then(r=>setSl(r.slots))}}
  if(res)return <div className="card"><h3 className="ok">{res.status==='confirmed'?'Booking confirmed':'Request received'}</h3><p>{res.serviceName} — {res.date} at {res.time}<br/>Reference: <b>{res.ref}</b></p></div>;
  if(!b.services.length)return null;
  return <div className="card"><h3>{t('Book an appointment')}</h3><div className="grid"><div><label>{t('Service')}</label><select value={f.serviceId} onChange={s('serviceId')}>{b.services.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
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
  useEffect(()=>{end.current?.scrollIntoView()},[ms]);
  async function send(){if(!draft.trim()||busy)return;const m=draft;setDraft('');setBusy(true);setMs(x=>[...x,{from:'customer',text:m}]);
    try{const r=await api(`public/${slug}/chat`,'POST',{message:m,convId:cid.current,token:token.current});cid.current=r.convId;token.current=r.convToken;localStorage.setItem('chat_'+slug,r.convId);localStorage.setItem('chat_token_'+slug,r.convToken);
      const h=await api(`public/${slug}/chat?conv=${encodeURIComponent(r.convId)}&token=${encodeURIComponent(r.convToken)}`);setMs(h.messages)}catch(e){if(String(e.message).includes('Conversation access expired')){localStorage.removeItem('chat_'+slug);localStorage.removeItem('chat_token_'+slug);cid.current=null;token.current=null;try{const r=await api(`public/${slug}/chat`,'POST',{message:m});cid.current=r.convId;token.current=r.convToken;localStorage.setItem('chat_'+slug,r.convId);localStorage.setItem('chat_token_'+slug,r.convToken);const h=await api(`public/${slug}/chat?conv=${encodeURIComponent(r.convId)}&token=${encodeURIComponent(r.convToken)}`);setMs(h.messages)}catch(x){setMs(x=>[...x,{from:'ai',text:e.message}])}}else setMs(x=>[...x,{from:'ai',text:e.message}])}setBusy(false)}
  return <div style={{position:'fixed',right:14,bottom:14,width:open?'min(360px,calc(100vw - 28px))':'auto',zIndex:9}}>
    {open?<div className="card" style={{boxShadow:'0 8px 30px #0003'}}><div className="row" style={{justifyContent:'space-between'}}><b>💬 {name}</b><button className="btn s g" onClick={()=>setOpen(false)}>×</button></div>
      <div className="chat">{!ms.length&&<p className="mut">{t('Hi! Ask me about services, prices or book an appointment.')}</p>}{ms.map((m,i)=><div key={i} className={'m '+m.from}>{m.text}</div>)}<div ref={end}/></div>
      <div className="row" style={{marginTop:8,flexWrap:'nowrap'}}><input value={draft} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>e.key==='Enter'&&send()} placeholder={t('Type a message…')}/><button className="btn" onClick={send}>{busy?'…':t('Send')}</button></div></div>
    :<button className="btn" style={{borderRadius:99,padding:'12px 18px'}} onClick={()=>setOpen(true)}>💬 {t('Chat with us')}</button>}</div>;
}

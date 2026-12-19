'use client';
import {listingIcon} from '@/lib/service-icons';
import {useFeedback} from '@/components/Feedback';
import {useState,useEffect,useRef} from 'react';
import {usePathname} from 'next/navigation';
import {api,xaf,today} from '@/lib/client';
import {useLang,LanguageSwitch} from '@/components/i18n';
import {CalendarDays,ArrowUpRight,Download,CircleCheck,Clock,MessageCircle,Send,Sparkles,X,Copy,ExternalLink,Trash2} from 'lucide-react';
import './booking.css';
const DN={mon:'Mon',tue:'Tue',wed:'Wed',thu:'Thu',fri:'Fri',sat:'Sat',sun:'Sun'};
export default function BizClient({slug}){
  const {copyText}=useFeedback();
  const {t}=useLang();const pathname=usePathname();
  const [selectedService,selectService]=useState('');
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
  const localNumber=/^[26]\d{8}$/.test(phoneDigits)&&!String(b.phone).trim().startsWith('+');
  const whatsapp=phoneDigits?'https://wa.me/'+(localNumber?'237':'')+phoneDigits:'';
  const reviewAverage=b.reviews?.length?(b.reviews.reduce((n,r)=>n+Number(r.rating||0),0)/b.reviews.length).toFixed(1):null;
  const hasServices=Boolean(b.services?.length),hasProducts=Boolean(b.products?.length);
  const profileServices=hasServices?[]:b.profileServices||[];
  const showServices=hasServices||profileServices.length>0;
  const overviewOnly=!showServices&&b.profileOverview;
  function book(id){
    if(id)selectService(id);
    document.getElementById('profile-booking')?.scrollIntoView({behavior:'smooth'});
  }
  return <main className="public-profile">
    <div className="profile-hero" style={b.cover?{backgroundImage:'linear-gradient(90deg,rgba(8,20,38,.78),rgba(8,20,38,.16)),url('+b.cover+')'}:{}}>
      <div className="profile-hero-nav"><a href="/" className="profile-back">← {t('Explore businesses')}</a><LanguageSwitch/></div>
      <div className="profile-hero-inner">
        <div className="profile-identity">
          <div className="profile-logo">{b.logo?<img src={b.logo} alt={b.name+' logo'}/>:<span>{b.name.slice(0,1).toUpperCase()}</span>}</div>
          <div className="profile-title"><span className="profile-category">{t(b.category)}</span><h1>{b.name}</h1>
            <div className="profile-badges">{reviewAverage&&<span className="profile-rating">★ {reviewAverage} · {b.reviews.length} {t('reviews')}</span>}{b.verified&&<span className="profile-verified">✓ {t('Verified business')}</span>}{hasServices&&<span className={b.open?'profile-open':'profile-closed'}>{b.open?'● '+t('Accepting bookings'):'● '+t('Booking unavailable')}</span>}</div>
            {b.address&&<a className="profile-address" href={mapUrl} target="_blank" rel="noreferrer">⌖ {b.address} ↗</a>}
          </div>
        </div>
        <div className="profile-hero-actions">{hasServices&&b.open&&<button className="btn profile-book-cta" onClick={()=>book()}>{t('Book an appointment')} ↓</button>}
          {showServices&&<a className="btn profile-book-cta" href="#services">{t('Services')} ↓</a>}
          {overviewOnly&&<a className="btn profile-book-cta" href="#services">{t('About this business')} ↓</a>}
          {hasProducts&&<a className="btn profile-book-cta" href="#products">{t('Products')} ↓</a>}
          <button className="profile-share" onClick={()=>{if(navigator.share)navigator.share({title:b.name,url:location.href}).catch(()=>{});else copyText(location.href)}}>{t('Share page')}</button></div>
      </div>
    </div>
    <div className="wrap profile-layout">
      <div className="profile-main">
        <section className="profile-section profile-about" id={overviewOnly?'services':undefined}>
          <div className="profile-section-heading"><span>{t(overviewOnly?'WHAT WE OFFER':'WELCOME')}</span><h2>{t('About this business')}</h2></div>
          {overviewOnly?<div className="profile-summary-card">
            <ListingPhoto item={{name:b.name}} Icon={listingIcon({description:b.description},b.category)}/>
            <p>{b.description}</p>
            <Enquire whatsapp={whatsapp} email={b.email} question={t('Hello, I would like to know more about what you offer.')}/>
          </div>:<p>{b.description||t('Explore services and booking information.')}</p>}
          <div className="profile-quickfacts">{b.address&&<a href={mapUrl} target="_blank" rel="noreferrer"><b>⌖</b><span>{t('Location')}<small>{b.address}</small></span></a>}{b.phone&&<a href={'tel:'+b.phone}><b>☎</b><span>{t('Call business')}<small>{b.phone}</small></span></a>}{b.website&&<a href={b.website} target="_blank" rel="noreferrer"><b>↗</b><span>{t('Website')}<small>{t('Visit website')}</small></span></a>}</div>
        </section>
        {showServices&&<Listings kind={hasServices?'services':'enquiries'}
          items={hasServices?b.services:profileServices.map(name=>({name}))}
          category={b.category} book={book} open={b.open} whatsapp={whatsapp} email={b.email}/>}
        {hasProducts&&<Listings kind="products" items={b.products} whatsapp={whatsapp} email={b.email}/>}
        <Reviews slug={slug} reviews={b.reviews||[]}/>
        {hasServices&&b.open&&<div id="profile-booking" className="profile-booking-wrap"><Book b={b} slug={slug} serviceId={selectedService||b.services[0].id} selectService={selectService}/></div>}
        <section className="profile-section"><div className="profile-section-heading"><span>{t('PLAN YOUR VISIT')}</span><h2>{t('Opening hours')}</h2></div><div className="profile-hours">{Object.entries(DN).map(([k,n])=>{const h=b.hours?.[k];return <div key={k}><span>{t(n)}</span><b>{h&&!h.closed?h.open+' – '+h.close:t('Closed')}</b></div>})}</div></section>
        {b.policies&&<section className="profile-section"><div className="profile-section-heading"><span>{t('GOOD TO KNOW')}</span><h2>{t('Business policies')}</h2></div><p className="profile-policy">{b.policies}</p></section>}
        {b.paymentInfo&&<section className="profile-section"><div className="profile-section-heading"><span>{t('PAYMENT')}</span><h2>{t('Payment information')}</h2></div><p className="profile-policy">{b.paymentInfo}</p></section>}
      </div>
      <aside className="profile-aside">
        {hasServices&&<section className="profile-aside-card"><span className="profile-aside-kicker">{t('READY TO BOOK?')}</span><h3>{t('Make your next appointment')}</h3><p>{t('Choose a service and request a time directly from this page. No customer account is required.')}</p><button className="btn block" disabled={!b.open||!b.services?.length} onClick={()=>document.getElementById('profile-booking')?.scrollIntoView({behavior:'smooth'})}>{t('Book now')}</button>{!b.open&&<small>{t('Online booking is currently unavailable.')}</small>}</section>}
        <section className="profile-aside-card"><h3>{t('Contact this business')}</h3>{b.phone&&<a href={'tel:'+b.phone} className="profile-contact-link">☎ {t('Call')} · {b.phone}</a>}{whatsapp&&<a href={whatsapp} target="_blank" rel="noreferrer" className="profile-contact-link">◉ WhatsApp</a>}{b.email&&<a href={'mailto:'+b.email} className="profile-contact-link">✉ {b.email}</a>}{mapUrl&&<a href={mapUrl} target="_blank" rel="noreferrer" className="profile-contact-link">⌖ {t('Get directions')}</a>}{b.website&&<a href={b.website} target="_blank" rel="noreferrer" className="profile-contact-link">↗ {t('Official website')}</a>}{b.socials?.instagram&&<a href={b.socials.instagram.startsWith('http')?b.socials.instagram:'https://instagram.com/'+b.socials.instagram.replace('@','')} target="_blank" rel="noreferrer" className="profile-contact-link">◎ Instagram</a>}{b.socials?.facebook&&<a href={b.socials.facebook} target="_blank" rel="noreferrer" className="profile-contact-link">f Facebook</a>}</section>
        {b.aiEnabled&&<div className="profile-ai-note">✦ {t('Have a question?')}<br/><span>{t('Chat with the business assistant using the button at the bottom of this page.')}</span></div>}
      </aside>
    </div>
    <footer className="profile-footer"><a href="/">CORSA <b>Business</b></a><span>{t('Discover local businesses and book with confidence.')}</span></footer>
    {b.aiEnabled&&<Chat slug={slug} name={b.aiName}/>}
  </main>;
}
function ListingPhoto({item,Icon}){
  const [failed,setFailed]=useState(false);
  const initials=String(item.name||'').trim().split(/\s+/).slice(0,2)
    .map(word=>Array.from(word)[0]).join('').toUpperCase();
  if(!item.image||failed)return <div className="listing-symbol" aria-hidden="true">
    {Icon?<Icon size={21}/>:initials||<Sparkles size={21}/>}
  </div>;
  return <a className="listing-photo" href={item.image} target="_blank" rel="noreferrer">
    <img loading="lazy" src={item.image} alt={item.name} onError={()=>setFailed(true)}/>
  </a>;
}

function Enquire({whatsapp,email,question}){
  const {t}=useLang();
  const contact=whatsapp?whatsapp+'?text='+encodeURIComponent(question)
    :email?'mailto:'+email+'?body='+encodeURIComponent(question):'';
  if(!contact)return null;
  return <a className="listing-action listing-contact" target="_blank" rel="noreferrer" href={contact}>
    {whatsapp?<MessageCircle size={16} aria-hidden="true"/>:<ArrowUpRight size={16} aria-hidden="true"/>}
    {whatsapp?'WhatsApp':t('Email')}
  </a>;
}

function Listings({kind,items,category,book,open,whatsapp,email}){
  const {t}=useLang();
  const product=kind==='products',enquiry=kind==='enquiries';
  return <section className="profile-section catalogue-showcase" id={product?'products':'services'}>
    <div className="profile-section-heading">
      <span>{t(product?'OUR CATALOGUE':'WHAT WE OFFER')}</span>
      <h2>{t(product?'Products':enquiry?'Services':'Services and pricing')}</h2>
      {enquiry&&<p>{t('Contact the business for prices and availability.')}</p>}
    </div>
    <div className="public-listings">
      {items.map(item=>{
        const question=t(product?'Hello, is this product available?':'Hello, can I get the price and availability for this service?')+' '+item.name;
        return <article key={item.id||item.name}>
          <ListingPhoto key={item.image} item={item} Icon={listingIcon(item,category,product)}/>
          <div className="listing-info">
            <h3>{item.name}</h3>
            {item.description&&<p>{item.description}</p>}
          </div>
          {!enquiry&&<div className="listing-terms">
            <b>{xaf(item.price)}</b>
            {!product&&<small><Clock size={13} aria-hidden="true"/>{item.duration} min</small>}
          </div>}
          {kind==='services'?<button className="listing-action" disabled={!open} onClick={()=>book(item.id)}>
            <CalendarDays size={16} aria-hidden="true"/>{t('Book now')}
          </button>:<Enquire whatsapp={whatsapp} email={email} question={question}/>}
        </article>;
      })}
    </div>
  </section>;
}
function Reviews({slug,reviews}){
 const {t}=useLang();const [name,setName]=useState(''),[rating,setRating]=useState('5'),[comment,setComment]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 async function submit(e){e.preventDefault();setBusy(true);setMessage('');try{await api('public/'+slug+'/reviews','POST',{name,rating:Number(rating),comment});setMessage(t('Thanks. Your review has been submitted for moderation.'));setName('');setComment('')}catch(e){setMessage(e.message)}finally{setBusy(false)}}
 return <section className="profile-section"><div className="profile-section-heading"><span>{t('CUSTOMER FEEDBACK')}</span><h2>{t('Reviews')}</h2><p>{reviews.length?t('Reviews from visitors who have shared their experience.') : t('Be the first to share your experience.')}</p></div>
 {reviews.length>0&&<div className="profile-review-list">{reviews.map(r=><article className="profile-review" key={r.id}><div className="profile-review-head"><b>{r.name}</b><span>{'★'.repeat(r.rating||0)}{'☆'.repeat(5-(r.rating||0))}</span></div><p>{r.comment}</p><small>{new Date(r.createdAt).toLocaleDateString()}</small></article>)}</div>}
 <form className="profile-review-form" onSubmit={submit}><h3>{t('Write a review')}</h3><div className="grid"><div><label>{t('Your name')}</label><input required maxLength={80} value={name} onChange={e=>setName(e.target.value)}/></div><div><label>{t('Rating')}</label><select value={rating} onChange={e=>setRating(e.target.value)}><option value="5">★★★★★ · 5</option><option value="4">★★★★☆ · 4</option><option value="3">★★★☆☆ · 3</option><option value="2">★★☆☆☆ · 2</option><option value="1">★☆☆☆☆ · 1</option></select></div></div><label>{t('Your experience')}</label><textarea required minLength={10} maxLength={1200} rows={3} value={comment} onChange={e=>setComment(e.target.value)}/><p className="mut">{t('Reviews are checked by the platform before appearing publicly.')}</p>{message&&<p className="ok">{message}</p>}<button className="btn" disabled={busy}>{busy?t('Submitting…'):t('Submit review')}</button></form>
 </section>;
}
function Book({b,slug,serviceId,selectService}){
  const {t,lang}=useLang();
  const [f,setF]=useState({date:today()}),[sl,setSl]=useState([]),[res,setRes]=useState(null),[manageUrl,setManageUrl]=useState(''),[receiptUrl,setReceiptUrl]=useState(''),[err,setErr]=useState('');
  useEffect(()=>{
    let current=true;
    setSl([]);setErr('');setF(x=>({...x,time:''}));
    api(`public/${slug}/slots?service=${serviceId}&date=${f.date}`)
      .then(r=>{if(current)setSl(r.slots)})
      .catch(e=>{if(current)setErr(e.message)});
    return ()=>{current=false};
  },[serviceId,f.date,slug]);
  const s=k=>e=>setF({...f,[k]:e.target.value});
  async function go(){setErr('');try{const result=await api(`public/${slug}/book`,'POST',{...f,serviceId});setRes(result.booking);setManageUrl(result.manageUrl||'');setReceiptUrl(result.receiptUrl||'')}catch(e){setErr(e.message);api(`public/${slug}/slots?service=${serviceId}&date=${f.date}`).then(r=>setSl(r.slots))}}
  if(res){const confirmed=res.status==='confirmed';return <div className="card bk-done" role="status"><div className="bk-done-icon">{confirmed?<CircleCheck size={30} aria-hidden="true"/>:<Clock size={30} aria-hidden="true"/>}</div><h3>{t(confirmed?'Booking confirmed':'Request received')}</h3><p className="mut">{confirmed?t('Your receipt is ready. We also sent it to your email if you gave one.'):t('The business will confirm shortly. You can download your receipt now.')}</p>
    <dl className="bk-summary"><div><dt>{t('Service')}</dt><dd>{res.serviceName}</dd></div><div><dt>{t('Date')}</dt><dd>{res.date} · {res.time}</dd></div>{res.price!=null&&<div><dt>{t('Amount')}</dt><dd>{Number(res.price||0).toLocaleString('fr-FR')} XAF</dd></div>}<div><dt>{t('Reference')}</dt><dd>{res.ref}</dd></div></dl>
    <div className="bk-actions">{receiptUrl&&<a className="btn" href={receiptUrl+(lang==='fr'?'&lang=fr':'')} download><Download size={17} aria-hidden="true"/> {t('Download receipt')}</a>}{manageUrl&&<a className="btn g" href={manageUrl}>{t('Manage, reschedule or cancel booking')}</a>}</div>
    <p className="mut bk-note">{t('Keep this private booking link safe. You can use it without creating an account.')}</p></div>}
  if(!b.services.length)return null;
  return <div className="card profile-booking-card"><div className="profile-section-heading"><span>{t('BOOK DIRECTLY')}</span><h2>{t('Book an appointment')}</h2><p>{t('Complete the details below. You can book without creating an account.')}</p></div><div className="grid"><div><label>{t('Service')}</label><select value={serviceId} onChange={e=>selectService(e.target.value)}>{b.services.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
    <div><label>{t('Date')}</label><input type="date" min={today()} value={f.date} onChange={s('date')}/></div></div>
    <label>{t('Available times')}</label><div className="row">{sl.map(t=><button key={t} className={'slot'+(f.time===t?' on':'')} onClick={()=>setF({...f,time:t})}>{t}</button>)}{!sl.length&&<span className="mut">{t('No free times on this date.')}</span>}</div>
    <div className="grid"><div><label>{t('Your name')}</label><input onChange={s('name')}/></div><div><label>{t('Phone')}</label><input onChange={s('phone')}/></div><div><label>{t('Email (optional)')}</label><input onChange={s('email')}/></div></div>
    {err&&<p className="err">{err}</p>}<p><button className="btn" disabled={!f.time||!f.name||!f.phone} onClick={go}>{t('Confirm booking')}</button></p></div>;
}

function ChatMessageText({text}){
  const {copyText}=useFeedback();
  const [copied,setCopied]=useState('');
  const source=String(text||'');
  const pattern=/(https?:\/\/[^\s<>"']+|\/api\/public\/[^\s<>"']+)/g;
  const parts=[];let last=0,match,index=0;
  while((match=pattern.exec(source))){
    let raw=match[0],url=raw;
    while(/[),.!?;:]$/.test(url))url=url.slice(0,-1);
    if(!url)continue;
    parts.push(source.slice(last,match.index));
    const key='link-'+index++;
    const label=/receipt/i.test(url)?'Open receipt':'Open booking details';
    parts.push(<span className="corsa-chat-link-card" key={key}>
      <a href={url} target="_blank" rel="noopener noreferrer" className="corsa-chat-link-open"><ExternalLink size={14}/>{label}</a>
      <button type="button" className="corsa-chat-link-copy" onClick={async()=>{
        if(await copyText(new URL(url,location.origin).href)){
          setCopied(key);setTimeout(()=>setCopied(x=>x===key?'':x),1800);
        }
      }} aria-label="Copy secure link">{copied===key?'Copied':<><Copy size={13}/>Copy link</>}</button>
    </span>);
    last=match.index+url.length;
    if(raw.length>url.length){parts.push(raw.slice(url.length));last=match.index+raw.length}
  }
  parts.push(source.slice(last));
  return <>{parts}</>;
}

function Chat({slug,name}){
  const {ask}=useFeedback();
  const {t}=useLang();
  const [open,setOpen]=useState(false),[ms,setMs]=useState([]),[draft,setDraft]=useState(''),[busy,setBusy]=useState(false),[loading,setLoading]=useState(false),[error,setError]=useState('');
  const cid=useRef(null),token=useRef(null),end=useRef(null),input=useRef(null),loaded=useRef(false);
  useEffect(()=>{
    try{cid.current=localStorage.getItem('chat_'+slug);token.current=localStorage.getItem('chat_token_'+slug)}catch{}
    loaded.current=false;setMs([]);setError('');
  },[slug]);
  useEffect(()=>{
    if(!open||loaded.current)return;
    let live=true;setLoading(true);
    const load=async()=>{
      if(!cid.current||!token.current){loaded.current=true;setLoading(false);return}
      try{const r=await api(`public/${slug}/chat?conv=${encodeURIComponent(cid.current)}&token=${encodeURIComponent(token.current)}`);if(live)setMs(r.messages||[])}
      catch{if(live){try{localStorage.removeItem('chat_'+slug);localStorage.removeItem('chat_token_'+slug)}catch{}cid.current=null;token.current=null}}
      finally{if(live){loaded.current=true;setLoading(false)}}
    };
    load();return()=>{live=false};
  },[open,slug]);
  useEffect(()=>{end.current?.scrollIntoView({behavior:'smooth',block:'end'})},[ms,busy]);
  async function clearConversation(){
    if(busy)return;
    const confirmed=await ask(t('Clear this conversation on this device? Previous messages will remain in the business inbox.'),{action:'Clear chat'});
    if(!confirmed)return;
    try{
      localStorage.removeItem('chat_'+slug);
      localStorage.removeItem('chat_token_'+slug);
    }catch{}
    cid.current=null;
    token.current=null;
    loaded.current=true;
    setMs([]);
    setDraft('');
    setError('');
  }
  async function send(textOverride){
    const message=String(textOverride??draft).trim();if(!message||busy)return;
    setDraft('');setError('');setBusy(true);
    const localId='local-'+Date.now();
    setMs(x=>[...x,{id:localId,from:'customer',text:message,at:Date.now()}]);
    try{
      const r=await api(`public/${slug}/chat`,'POST',{message,convId:cid.current,token:token.current});
      cid.current=r.convId;token.current=r.convToken;
      try{localStorage.setItem('chat_'+slug,r.convId);localStorage.setItem('chat_token_'+slug,r.convToken)}catch{}
      setMs(x=>[...x.filter(m=>m.id!==localId),{from:'customer',text:message,at:Date.now()},{from:'ai',text:r.reply||t('Your message has been sent to the business team.'),at:Date.now()+1,responseMs:r.responseMs,fast:r.fast}]);
    }catch(e){
      if(String(e.message||e).includes('Conversation access expired')){
        try{localStorage.removeItem('chat_'+slug);localStorage.removeItem('chat_token_'+slug)}catch{}
        cid.current=null;token.current=null;
        try{
          const r=await api(`public/${slug}/chat`,'POST',{message});
          cid.current=r.convId;token.current=r.convToken;
          try{localStorage.setItem('chat_'+slug,r.convId);localStorage.setItem('chat_token_'+slug,r.convToken)}catch{}
          setMs(x=>[...x.filter(m=>m.id!==localId),{from:'customer',text:message,at:Date.now()},{from:'ai',text:r.reply||t('Your message has been sent to the business team.'),at:Date.now()+1}]);
          return;
        }catch(retryError){e=retryError}
      }
      setError(e.message||t('Message could not be sent. Please try again.'));
      setMs(x=>x.filter(m=>m.id!==localId));
      setDraft(message);
    }finally{setBusy(false);input.current?.focus()}
  }
  return <div className="corsa-chat-root">
    {open?<section className="corsa-chat-panel" aria-label={t('Business assistant chat')}>
      <header className="corsa-chat-header">
        <div className="corsa-chat-avatar"><Sparkles size={19}/></div>
        <div className="corsa-chat-heading"><strong>{name||t('Business assistant')}</strong><span><i/> {t('Online · ready to help')}</span></div>
        <div className="corsa-chat-header-actions">
          <button className="corsa-chat-clear" type="button" onClick={clearConversation} disabled={busy||(!ms.length&&!cid.current)} aria-label={t('Clear conversation')} title={t('Clear conversation')}><Trash2 size={17}/></button>
          <button className="corsa-chat-close" type="button" onClick={()=>setOpen(false)} aria-label={t('Close chat')}><X size={20}/></button>
        </div>
      </header>
      <div className="corsa-chat-messages" aria-live="polite" aria-relevant="additions text">
        <div className="corsa-chat-welcome"><div className="corsa-chat-welcome-icon"><Sparkles size={18}/></div><strong>{t('How can we help?')}</strong><p>{t('Ask about services, prices, opening hours or appointments.')}</p></div>
        {loading&&<div className="corsa-chat-loading">{t('Loading your conversation…')}</div>}
        {!loading&&ms.map((m,i)=><div key={m.id||m.at||i} className={'corsa-chat-row '+(m.from==='customer'?'is-customer':'is-assistant')}><div className="corsa-chat-bubble"><ChatMessageText text={m.text}/></div>{m.from!=='customer'&&Number.isFinite(Number(m.responseMs))&&<small className="corsa-chat-meta">{m.fast?t('Instant answer'):t('Answered in')} {m.fast?'':(Number(m.responseMs)/1000).toFixed(1)+'s'}</small>}</div>)}
        {busy&&<div className="corsa-chat-row is-assistant"><div className="corsa-chat-bubble corsa-chat-typing" role="status" aria-label={t('Assistant is thinking')}><i/><i/><i/></div></div>}
        {error&&<div className="corsa-chat-error" role="alert">{error} <button type="button" onClick={()=>send(draft)}>{t('Retry')}</button></div>}
        <div ref={end}/>
      </div>
      {!ms.length&&!loading&&<div className="corsa-chat-suggestions"><button type="button" onClick={()=>send(t('What services do you offer?'))}>{t('View services')}</button><button type="button" onClick={()=>send(t('What are your opening hours?'))}>{t('Opening hours')}</button><button type="button" onClick={()=>send(t('How can I book an appointment?'))}>{t('Book an appointment')}</button></div>}
      <form className="corsa-chat-composer" onSubmit={e=>{e.preventDefault();send()}}>
        <textarea ref={input} rows={1} maxLength={1000} value={draft} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send()}}} placeholder={t('Write your message…')} aria-label={t('Write your message')}/>
        <button type="submit" disabled={!draft.trim()||busy} aria-label={t('Send message')}>{busy?<span className="corsa-chat-send-spinner"/>:<Send size={18}/>}</button>
      </form>
      <div className="corsa-chat-footnote">{t('Powered by CORSA Business')} · {t('Please do not share sensitive information')}</div>
    </section>:<button className="corsa-chat-launcher" type="button" onClick={()=>setOpen(true)}><span><MessageCircle size={20}/></span>{t('Chat with us')}<i/></button>}
  </div>;
}

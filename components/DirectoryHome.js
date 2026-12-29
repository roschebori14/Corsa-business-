'use client';
import {useEffect,useRef,useState} from 'react';
import {api} from '@/lib/client';
import {useLang,LanguageSwitch} from '@/components/i18n';
import TawkSupport from '@/components/TawkSupport';
import OwnerBrand from '@/components/OwnerBrand';
import {Search,MapPin,BadgeCheck,ArrowRight,CalendarCheck,Receipt,Store,Bell,Check,Download,Eye,Clock} from 'lucide-react';
import '../app/home.css';
const categories=['Beauty & Salon','Barber','Restaurant & Food','Hotel & Accommodation','Health & Clinic','Fitness & Wellness','Education','Automotive & Repair','Photography & Events','Professional Services','Retail & Shopping','Other'];

const reduced=()=>typeof window!=='undefined'&&window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
function CountUp({to,suffix=''}){
  const ref=useRef(null),[n,setN]=useState(0);
  useEffect(()=>{
    const el=ref.current;if(!el)return;
    if(reduced()||!('IntersectionObserver' in window)){setN(to);return}
    let raf,io=new IntersectionObserver(([e])=>{
      if(!e.isIntersecting)return;io.disconnect();
      const t0=performance.now(),dur=1100,tick=now=>{const p=Math.min(1,(now-t0)/dur);setN(Math.round(to*(1-Math.pow(1-p,3))));if(p<1)raf=requestAnimationFrame(tick)};
      raf=requestAnimationFrame(tick);
    },{threshold:.4});
    io.observe(el);return ()=>{io.disconnect();cancelAnimationFrame(raf)};
  },[to]);
  return <span ref={ref}>{n.toLocaleString()}{suffix}</span>;
}
const NAV=[['directory','Explore businesses'],['how','How it works'],['for-business','For business owners']];
export default function Home({initialCategory=''}){
 const {t,lang}=useLang();
 const [q,setQ]=useState(''),[location,setLocation]=useState(''),[category,setCategory]=useState(initialCategory),[items,setItems]=useState([]),[total,setTotal]=useState(0),[loading,setLoading]=useState(true),[loadingMore,setLoadingMore]=useState(false),[cursor,setCursor]=useState(null),[hasMore,setHasMore]=useState(false),[error,setError]=useState('');
 async function search(next={}){setLoading(true);setError('');setCursor(null);try{const p=new URLSearchParams();const term=next.q??q,loc=next.location??location,cat=next.category??category;if(term)p.set('q',term);if(loc)p.set('location',loc);if(cat)p.set('category',cat);p.set('limit','24');const r=await api('public/directory?'+p.toString()).catch(async()=>{await new Promise(z=>setTimeout(z,1500));return api('public/directory?'+p.toString())});setItems(r.items||[]);setTotal(r.total??null);setCursor(r.nextCursor||null);setHasMore(!!r.hasMore)}catch(e){setError('We could not load businesses right now. Please try again.')}finally{setLoading(false)}}
 async function loadMore(){if(!cursor||loadingMore)return;setLoadingMore(true);try{const p=new URLSearchParams({limit:'24',cursor});if(q.trim())p.set('q',q.trim());if(location.trim())p.set('location',location.trim());if(category.trim())p.set('category',category.trim());const r=await api('public/directory?'+p.toString());setItems(old=>[...old,...(r.items||[]).filter(x=>!old.some(y=>y.slug===x.slug))]);setCursor(r.nextCursor||null);setHasMore(!!r.hasMore)}catch(e){setError('Could not load more businesses. Please try again.')}finally{setLoadingMore(false)}}
 useEffect(()=>{search({category:initialCategory})},[]);
 const chooseCategory=c=>{setCategory(c);search({category:c})};

 const [ready,setReady]=useState(false),[scrolled,setScrolled]=useState(false),[menu,setMenu]=useState(false),[active,setActive]=useState('');
 useEffect(()=>{setReady(true)},[]);
 useEffect(()=>{
  const on=()=>setScrolled(window.scrollY>14);on();
  window.addEventListener('scroll',on,{passive:true});return ()=>window.removeEventListener('scroll',on);
 },[]);
 useEffect(()=>{
  if(!menu)return;
  const key=e=>{if(e.key==='Escape')setMenu(false)};
  document.addEventListener('keydown',key);const prev=document.body.style.overflow;document.body.style.overflow='hidden';
  return ()=>{document.removeEventListener('keydown',key);document.body.style.overflow=prev};
 },[menu]);
 useEffect(()=>{
  if(!('IntersectionObserver' in window))return;
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)setActive(e.target.id)}),{rootMargin:'-40% 0px -55% 0px'});
  NAV.forEach(([id])=>{const el=document.getElementById(id);if(el)io.observe(el)});return ()=>io.disconnect();
 },[]);
 useEffect(()=>{ // scroll-reveal: re-run when cards change
  const els=[...document.querySelectorAll('[data-reveal]:not(.in)')];
  if(!('IntersectionObserver' in window)||reduced()){els.forEach(e=>e.classList.add('in'));return}
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.12,rootMargin:'0px 0px -40px 0px'});
  els.forEach(e=>io.observe(e));return ()=>io.disconnect();
 },[items,loading,error]);

 const steps=[[Search,'Find a business','Search by name, service or town.'],[CalendarCheck,'Pick a time','Choose a service and an open slot.'],[Receipt,'Get your receipt','Download it right after you book.']];
 const features=[[Store,'A public page and link','Share one link on WhatsApp, Facebook or Instagram.'],[CalendarCheck,'Bookings, 24/7','Clients book online while you work or sleep.'],[Receipt,'Receipts and emails','Branded PDF receipts and booking emails, automatic.'],[Eye,'Traffic you can see','Know who visits your page and where they come from.']];
 const close=()=>setMenu(false);
 const count=total??items.length;
 return <main className={'owner-ui home'+(ready?' js':'')}><TawkSupport/>
  <header className={'hn'+(scrolled||menu?' solid':'')}>
   <div className="hn-bar"><OwnerBrand/>
    <nav className="hn-links" aria-label={t('Main')}>{NAV.map(([id,label])=><a key={id} href={'#'+id} className={active===id?'on':''}>{t(label)}</a>)}<a href="/account">{t('My bookings')}</a></nav>
    <div className="hn-actions"><LanguageSwitch/><a className="hn-signin" href="/login">{t('Business sign in')}</a><a className="hn-cta" href="/login?mode=register">{t('List your business')}</a>
     <button className="hn-burger" aria-label={t(menu?'Close menu':'Open menu')} aria-expanded={menu} aria-controls="hn-menu" onClick={()=>setMenu(!menu)}><i/><i/><i/></button></div></div>
   <div id="hn-menu" className={'hn-menu'+(menu?' open':'')} hidden={!menu&&!ready}>
    <nav aria-label={t('Main')}>{NAV.map(([id,label])=><a key={id} href={'#'+id} onClick={close}>{t(label)}</a>)}<a href="/account" onClick={close}>{t('My bookings')}</a><a href="/login" onClick={close}>{t('Business sign in')}</a></nav>
    <a className="btn" href="/login?mode=register" onClick={close}>{t('List your business')} <ArrowRight size={16} aria-hidden="true"/></a></div>
  </header>
  {menu&&<div className="hn-scrim" onClick={close} aria-hidden="true"/>}

  <section className="hero"><span className="orb o1" aria-hidden="true"/><span className="orb o2" aria-hidden="true"/><span className="orb o3" aria-hidden="true"/>
   <div className="hero-grid"><div className="hero-intro">
     <p className="hero-kicker rise" style={{'--d':'0ms'}}><i/> {t('Book local services online')}</p>
     <h1><span className="rise" style={{'--d':'80ms'}}>{t('Find the right service.')}</span> <span className="rise grad" style={{'--d':'200ms'}}>{t('Book with confidence.')}</span></h1>
     <p className="hero-sub rise" style={{'--d':'320ms'}}>{t('Explore local businesses, compare services and arrange your next appointment.')}</p>
     <div className="hero-owner-actions rise" style={{'--d':'380ms'}}>
      <a className="hero-owner-primary" href="/login?mode=register"><Store size={17} aria-hidden="true"/>{t('List your business')}<ArrowRight size={16} aria-hidden="true"/></a>
      <a className="hero-owner-secondary" href="/login">{t('Business sign in')}</a>
     </div>
     <form className="hero-search rise" style={{'--d':'440ms'}} role="search" onSubmit={e=>{e.preventDefault();search();document.getElementById('directory')?.scrollIntoView({behavior:reduced()?'auto':'smooth'})}}><label className="sr-only" htmlFor="home-q">{t('Business, service or category')}</label><div className="home-field"><Search size={18} aria-hidden="true"/><input id="home-q" value={q} onChange={e=>setQ(e.target.value)} placeholder={t('Business, service or category')}/></div><label className="sr-only" htmlFor="home-location">{t('Town or neighbourhood')}</label><div className="home-field"><MapPin size={18} aria-hidden="true"/><input id="home-location" value={location} onChange={e=>setLocation(e.target.value)} placeholder={t('Town or neighbourhood')}/></div><button className="btn" type="submit">{t('Search')}</button></form>
     <ul className="hero-points rise" style={{'--d':'560ms'}}><li><Check size={15} aria-hidden="true"/>{t('Free for clients')}</li><li><Check size={15} aria-hidden="true"/>{t('Instant PDF receipts')}</li><li><Check size={15} aria-hidden="true"/>{t('Reminders by email')}</li></ul></div>
    <div className="hero-visual" aria-hidden="true">
     <div className="fc fc-book"><div className="fc-top"><span className="fc-av">C</span><div><b>{t('Your appointment')}</b><small>{t('Tomorrow')} · 14:30</small></div><em><Check size={12}/>{t('Confirmed')}</em></div><div className="fc-line"><i style={{width:'78%'}}/></div><div className="fc-line short"><i style={{width:'52%'}}/></div></div>
     <div className="fc fc-receipt"><div className="fc-top"><span className="fc-ic"><Receipt size={18}/></span><div><b>{t('Receipt')} RC-4F2A9C</b><small>15 000 XAF</small></div></div><div className="fc-btn"><Download size={14}/>{t('Download PDF')}</div></div>
     <div className="fc fc-note"><span className="fc-ic dark"><Bell size={16}/></span><div><b>{t('New booking')}</b><small>{t('Just now')}</small></div></div>
    </div></div></section>

  <section className="stats" aria-label={t('Highlights')}><div className="stats-in">
   <div data-reveal style={{'--i':0}}><b>{count>0?<CountUp to={Number(count)}/>:'∞'}</b><span>{count>0?t('businesses listed'):t('room for your business')}</span></div>
   <div data-reveal style={{'--i':1}}><b><CountUp to={24} suffix="/7"/></b><span>{t('online booking')}</span></div></div></section>

  <section id="directory" className="home-section"><div className="home-head" data-reveal><div><h2>{t('What are you looking for?')}</h2></div><button className="text-button" onClick={()=>{setCategory('');search({category:''})}}>{t('Clear filters')}</button></div>
   {initialCategory&&<p className="home-category-intro">{lang==='fr'?'Découvrez les entreprises et services de cette catégorie au Cameroun. Comparez les informations, explorez les prestations disponibles et prenez rendez-vous directement auprès des professionnels locaux.':'Explore businesses and services in this category across Cameroon. Compare business information, discover available services and book appointments directly with local providers.'}</p>}
   <div className="home-chips" role="group" aria-label={t('Browse by category')} data-reveal>{categories.map(c=><button key={c} aria-pressed={category===c} className={'home-chip'+(category===c?' on':'')} onClick={()=>chooseCategory(category===c?'':c)}>{t(c)}</button>)}</div>
   <div className="home-head home-results" data-reveal><div><h2>{category?t(category):t('Businesses to explore')}</h2><p>{total===null?`${items.length} ${t('businesses shown')}`:`${total} ${t('approved businesses listed')}`}</p></div></div>
   {loading?<div className="home-grid" role="status" aria-label={t('Loading…')}>{[0,1,2,3].map(i=><div className="home-card skeleton" key={i}><div className="home-card-image"/><div className="home-card-body"><i/><i/><i/></div></div>)}</div>:error?<div className="home-note err" role="alert">{error} <button type="button" className="btn s" onClick={()=>search()}>{t('Try again')}</button></div>:items.length===0?<div className="home-note home-empty"><Store size={30} aria-hidden="true"/><h3>{t('No businesses found yet')}</h3><p>{t('Try another search or category. New businesses appear here after approval.')}</p><a href="/login?mode=register" className="btn">{t('List the first business')}</a></div>:<div className="home-grid">{items.map((b,i)=><a className="home-card" data-reveal style={{'--i':i%6}} href={'/b/'+encodeURIComponent(b.slug)} key={b.slug}><div className="home-card-image">{b.cover||b.logo?<img src={b.cover||b.logo} alt="" loading="lazy"/>:<span aria-hidden="true">{b.name.slice(0,1).toUpperCase()}</span>}</div><div className="home-card-body"><div className="home-card-meta"><span>{b.category}</span>{b.verified&&<span className="home-verified"><BadgeCheck size={13} aria-hidden="true"/> {t('Verified')}</span>}</div><h3>{b.name}</h3><p>{b.description||t('Explore services and booking information.')}</p><small><MapPin size={13} aria-hidden="true"/> {b.address||t('Location not provided')}</small><b className="home-card-link">{t('View business & book →')}</b></div></a>)}</div>}{hasMore&&<div className="home-more"><button className="btn g" disabled={loadingMore} onClick={loadMore}>{loadingMore?t('Loading…'):t('Load more businesses')}</button></div>}
  </section>

  <section id="how" className="how"><div className="how-in"><h2 data-reveal>{t('How it works')}</h2><ol>{steps.map(([Icon,title,text],i)=><li key={title} data-reveal style={{'--i':i}}><span className="how-n">{i+1}</span><span className="how-ic"><Icon size={22} aria-hidden="true"/></span><b>{t(title)}</b><p>{t(text)}</p></li>)}</ol></div></section>

  <section id="for-business" className="owner"><div className="owner-in"><div className="owner-copy" data-reveal><h2>{t('Bring your business online.')}</h2><p>{t('Create a public page, publish your services and manage bookings in one workspace.')}</p><a className="btn" href="/login?mode=register">{t('List your business')} <ArrowRight size={16} aria-hidden="true"/></a></div>
   <ul className="owner-feats">{features.map(([Icon,title,text],i)=><li key={title} data-reveal style={{'--i':i}}><span><Icon size={20} aria-hidden="true"/></span><div><b>{t(title)}</b><small>{t(text)}</small></div></li>)}</ul></div></section>
  <footer className="site-footer"><div className="site-footer-inner"><div><a href="/" className="site-brand">CORSA <span>Business</span></a><p>Discover local services and book directly with businesses.</p></div><div><h3>{t('Contact')}</h3><p>Need help? {t('Contact')} our support team.</p><div className="footer-contact-actions"><a className="contact-icon whatsapp-icon" href="https://wa.me/237690479077" target="_blank" rel="noreferrer" aria-label="Contact CORSA on WhatsApp" title="WhatsApp"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M20.52 3.48A11.8 11.8 0 0 0 12.1 0C5.55 0 .22 5.32.22 11.87c0 2.1.55 4.16 1.6 5.98L.12 24l6.3-1.65a11.9 11.9 0 0 0 5.68 1.45h.01c6.55 0 11.88-5.33 11.88-11.88 0-3.17-1.24-6.15-3.47-8.44ZM12.1 21.78a9.9 9.9 0 0 1-5.05-1.39l-.36-.21-3.74.98 1-3.65-.24-.38a9.84 9.84 0 0 1-1.51-5.26c0-5.46 4.45-9.9 9.91-9.9a9.82 9.82 0 0 1 7.01 2.91 9.84 9.84 0 0 1 2.9 7.01c0 5.46-4.45 9.9-9.92 9.9Zm5.43-7.41c-.3-.15-1.77-.87-2.04-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.47-.89-.79-1.49-1.77-1.67-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.49s1.07 2.89 1.22 3.09c.15.2 2.1 3.2 5.08 4.49.71.31 1.27.5 1.7.64.72.23 1.37.2 1.88.12.57-.08 1.77-.72 2.02-1.42.25-.7.25-1.3.17-1.42-.07-.13-.27-.2-.57-.35Z"/></svg></a><a className="contact-icon email-icon" href="mailto:roschebori14@gmail.com" aria-label="Email CORSA at roschebori14@gmail.com" title="roschebori14@gmail.com"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M2.5 5.5A2.5 2.5 0 0 1 5 3h14a2.5 2.5 0 0 1 2.5 2.5v13A2.5 2.5 0 0 1 19 21H5a2.5 2.5 0 0 1-2.5-2.5v-13Zm2.2-.3 7.3 6.03 7.3-6.03H4.7Zm14.3 2.1-6.37 5.27a1 1 0 0 1-1.27 0L5 7.3v11.2c0 .28.22.5.5.5h14a.5.5 0 0 0 .5-.5V7.3Z"/></svg></a></div><a className="footer-email" href="mailto:roschebori14@gmail.com">roschebori14@gmail.com</a></div><div className="site-footer-legal"><h3>{t('Legal')}</h3><a href="/legal/terms">{t('Terms of Service')}</a><a href="/legal/privacy">{t('Privacy Policy')}</a><a href="/legal/cancellation">{t('Cancellation & Refunds')}</a><a href="/legal/cookies">{t('Cookie Notice')}</a></div></div><div className="site-footer-bottom">© {new Date().getFullYear()} CORSA Business. All rights reserved.<span>Created by CORSA.</span></div></footer>
 </main>
}

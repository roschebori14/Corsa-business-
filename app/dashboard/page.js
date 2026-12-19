'use client';
import {useFeedback} from '@/components/Feedback';
import {useState,useEffect,useCallback,useRef} from 'react';
import {Compass,Bell,CalendarDays,CalendarRange,ChevronRight,Copy,ExternalLink,Headset,Layers,LayoutDashboard,LogOut,Menu,MessagesSquare,Settings2,Sparkles,Users,Wallet,X,Clock,Check,Store,Eye} from 'lucide-react';
import {api,uploadImage,xaf,today} from '@/lib/client';
import {weekFrom} from '@/lib/agenda';
import {useLang,LanguageSwitch} from '@/components/i18n';
import PushSetup from '@/components/PushSetup';
import EmailNotifySetup from '@/components/EmailNotifySetup';
import OwnerBrand from '@/components/OwnerBrand';
import Bookings from './Bookings';
import Catalogue from './Catalogue';
import Assistant from './Assistant';
import Overview from './Overview';
import Analytics from './Analytics';
import LiveAlerts from './LiveAlerts';
import './dashboard.css';
import Tour,{steps} from './Tour';

const DAYS=[['mon','Monday'],['tue','Tuesday'],['wed','Wednesday'],['thu','Thursday'],['fri','Friday'],['sat','Saturday'],['sun','Sunday']];
const groups=[
  ['Workspace', [['Overview',LayoutDashboard],['Bookings',CalendarDays],['Staff & Calendar',CalendarRange],['Products & services',Layers],['Customers',Users]]],
  ['Communication', [['Messages',MessagesSquare],['AI Assistant',Sparkles],['Notifications',Bell]]],
  ['Business', [['Page Analytics',Eye],['Profile & Hours',Settings2],['Billing',Wallet]]]
];

export default function Dash(){
  const {copyText}=useFeedback();
  const {t,lang}=useLang();
  const [d,setD]=useState(null);
  const [view,setView]=useState({tab:'Overview'});
  const [unread,setUnread]=useState(0);
  const [error,setError]=useState('');
  const [copied,setCopied]=useState(false);
  const drawer=useRef(null);
  const {tab}=view;
  const [step,setStep]=useState(null);
  const launcher=useRef(null);
  const key=d?.biz?.id?'corsa-owner-tour-v2:'+d.biz.id:null;
  const isActive=d?.biz?.status==='active';
  useEffect(()=>{
    if(!key||!isActive)return;
    const query=new URLSearchParams(location.search);
    if(query.has('paid')||query.has('transId'))return;
    try{
      if(!localStorage.getItem(key)){
        localStorage.setItem(key,'seen');
        setStep(0);
      }
    }catch{/* The compass still works when browser storage is disabled. */}
  },[key,isActive]);
  const closeTour=useCallback(()=>{
    setStep(null);
    launcher.current?.focus();
  },[]);
  function guide(i){
    const next=steps[i][0];
    if(next!==tab)open(next);
    else window.scrollTo({top:0,behavior:'instant'});
    setStep(i);
  }
  const load=useCallback(async()=>{
    setError('');
    try{
      const data=await api('me');
      if(data.user?.role!=='owner'){location.replace('/login');return}
      if(!data.biz)throw new Error('Business not found');
      setD(data);
    }catch(e){setError(e.message)}
  },[]);
  useEffect(()=>{
    const q=new URLSearchParams(location.search);
    if(q.get('paid')||q.get('transId'))setView({tab:'Billing'});
    load();
  },[load]);
  function open(tab,options={}){
    setStep(null);
    drawer.current?.close();
    setView(previous=>({tab,...options,alertVisit:(previous.alertVisit||0)+1}));
    window.scrollTo({top:0,behavior:'instant'});
  }
  async function logout(){
    try{await api('auth/logout','POST');location.assign('/login')}
    catch(e){setError(e.message)}
  }
  const retry=error&&<div className="card" role="alert">{t(error)} <button className="btn g s" onClick={load}>{t('Try again')}</button></div>;
  if(!d)return <main className="owner-ui wrap">{retry||<p role="status">{t('Loading…')}</p>}</main>;
  const {biz,billing,integrations}=d;
  const link=location.origin+'/b/'+biz.slug;
  const active=biz.status==='active';
  async function copy(){
    if(await copyText(link)){
      setCopied(true);
      setTimeout(()=>setCopied(false),2000);
    }
  }
  const navigation=<>
    <div className="rail-top">
      <OwnerBrand/>
      <button className="icon-btn mobile-control" onClick={()=>drawer.current.close()} aria-label={t('Close menu')}><X size={19}/></button>
    </div>
    <div className="business-id">
      {biz.logo?<img alt="" src={biz.logo}/>:<Store size={22}/>}
      <div><strong>{biz.name}</strong><small>{t(biz.category||'Business workspace')}</small></div>
    </div>
    {active&&<nav aria-label={t('Business workspace')}>
      {groups.map(([label,tabs])=><section key={label}>
        <h2>{t(label)}</h2>
        {tabs.map(([name,Icon])=><button key={name} aria-current={tab===name?'page':undefined} onClick={()=>open(name)}>
          <Icon size={18}/>{t(name)}
          {name==='Notifications'&&unread>0&&<b>{unread}</b>}
        </button>)}
      </section>)}
    </nav>}
    <div className="rail-end">
      {active&&<a href={link} target="_blank" rel="noreferrer"><ExternalLink size={17}/>{t('View my page')}</a>}
      <a href="https://wa.me/237690479077" target="_blank" rel="noreferrer"><Headset size={17}/>{t('CORSA support')}</a>
      <button onClick={logout}><LogOut size={17}/>{t('Log out')}</button>
    </div>
  </>;
  return <div className="owner-ui workspace">
    <aside className="owner-rail">{navigation}</aside>
    <dialog className="owner-drawer" ref={drawer} onClick={e=>{if(e.target===drawer.current)drawer.current.close()}}>
      <div className="owner-rail">{navigation}</div>
    </dialog>
    <LiveAlerts enabled={d?.biz.status==='active'} onUnread={setUnread} onOpen={()=>open('Notifications')}/>
    <main>
      <header className="workspace-bar">
        <button className="icon-btn mobile-control" aria-label={t('Open menu')} onClick={()=>drawer.current.showModal()}><Menu size={21}/></button>
        <span>{biz.name}</span>
        {active&&<>
          <button className="tour-launch" ref={launcher} type="button" aria-expanded={step!==null}
            aria-label={lang==='fr'?'Visite guidée':'Guided tour'} title={lang==='fr'?'Visite guidée':'Guided tour'}
            onClick={()=>step===null?guide(Math.max(0,steps.findIndex(row=>row[0]===tab))):closeTour()}>
            <Compass size={18}/><span>{lang==='fr'?'Visite':'Tour'}</span>
          </button>
          <button className="btn g s" onClick={copy} title={t('Copy link')} aria-label={t(copied?'Copied':'Copy link')}>
            {copied?<Check size={16}/>:<Copy size={16}/>}<span>{t(copied?'Copied':'Copy link')}</span>
          </button>
          <button className="icon-btn" aria-label={t('Notifications')} onClick={()=>open('Notifications')}>
            <Bell size={19}/>{unread>0&&<i/>}
          </button>
        </>}
        <LanguageSwitch/>
        <button className="owner-initial" title={t('Log out')} aria-label={t('Log out')} onClick={logout}><LogOut size={17}/></button>
      </header>
      <div className="workspace-content">
        {retry}
        {!active?<section className="card application">
          <Clock size={35}/>
          <h1>{t(biz.status==='pending'?'Business application under review':'Business account suspended')}</h1>
          <p>{t(biz.status==='pending'?'Your business profile has been submitted. It will not appear in public search or accept online bookings until CORSA approves it.':'Your public listing and booking services are currently unavailable. Contact CORSA support for assistance.')}</p>
          <button className="btn" onClick={load}>{t('Check status')}</button>
        </section>:<>
          {!billing.active&&<div className="subscription-alert">
            <span>{t('Your subscription is inactive.')} {t('Customers cannot book until you renew. Open Billing to review your plan.')}</span>
            {tab!=='Billing'&&<button className="inline-action" onClick={()=>open('Billing')}>{t('Billing')}<ChevronRight size={17}/></button>}
          </div>}
          {step!==null&&<Tour key={step} index={step} go={guide} close={closeTour} groups={groups}/>}
          <div className="tour-targets" onChangeCapture={()=>setStep(null)}>
          {tab!=='Overview'&&<h1>{t(tab)}</h1>}
          {tab==='Overview'&&<Overview open={open} biz={biz} aiOnline={integrations.ai}/>}
          {tab==='Bookings'&&<Bookings initial={view}/>}
          {tab==='Staff & Calendar'&&<StaffCalendar biz={biz} start={view.date}/>}
          {tab==='Products & services'&&<Catalogue bizId={biz.id}/>}
          {tab==='Customers'&&<Customers/>}
          {tab==='Messages'&&<Messages/>}
          {tab==='AI Assistant'&&<Assistant biz={biz} reload={load} on={integrations.ai}/>}
          {tab==='Page Analytics'&&<Analytics biz={biz}/>}
          {tab==='Profile & Hours'&&<Profile biz={biz} reload={load} cloud={integrations.cloudinary}/>}
          {tab==='Notifications'&&<><div data-guide="delivery"><PushSetup/></div><EmailNotifySetup/><Notifs key={view.alertVisit} touring={step!==null} onRead={()=>setUnread(0)}/></>}
          {tab==='Billing'&&<Billing touring={step!==null} b={billing} on={integrations.fapshi} reload={load}/>}
          </div>
        </>}
      </div>
    </main>
  </div>;
}
function StaffCalendar({biz,start}){
  const {ask}=useFeedback();
 const {t,lang}=useLang();
 const [staff,setStaff]=useState([]),[data,setData]=useState({bookings:[]}),[date,setDate]=useState(start||today()),[name,setName]=useState(''),[message,setMessage]=useState('');
 const load=async()=>{if(!date)return;const cal=await api('calendar?date='+date+'&days=7');setStaff(cal.staff||[]);setData(cal)};
 useEffect(()=>{load().catch(e=>setMessage(e.message))},[date]);
 const add=async()=>{try{await api('staff','POST',{name,availability:biz.hours||{}});setName('');await load()}catch(e){setMessage(e.message)}};
 const assign=async(id,staffId)=>{try{await api('bookings/'+id+'/assign','POST',{staffId});await load()}catch(e){setMessage(e.message)}};
 const updateHours=async(member,day,key,value)=>{const availability={...member.availability,[day]:{...(member.availability?.[day]||{}),[key]:value}};try{await api('staff/'+member.id,'PUT',{availability});await load()}catch(e){setMessage(e.message)}};
 const days=weekFrom(date);
 return <div style={{display:'grid',gap:16}}>
  <section className="card"><h3 data-guide="team">{t('Team members')}</h3><p className="mut">{t('Create staff profiles and set individual working hours.')}</p><div className="row" style={{flexWrap:'wrap'}}><input style={{flex:'1 1 180px'}} value={name} onChange={e=>setName(e.target.value)} placeholder={t('Staff member name')}/><button className="btn" disabled={!name.trim()} onClick={add}>{t('Add staff')}</button></div>
   {staff.map(member=><details key={member.id} style={{borderTop:'1px solid var(--line)',padding:'12px 0'}}><summary style={{cursor:'pointer',fontWeight:750}}>{member.name} · {member.active?t('Active'):t('Inactive')}</summary><div style={{display:'grid',gap:7,marginTop:10}}>{DAYS.map(([day,label])=>{const h=member.availability?.[day]||{closed:true};return <div key={day} className="row" style={{flexWrap:'wrap'}}><span style={{width:74}}>{t(label)}</span><input aria-label={label+' opening time'} type="time" style={{width:105}} value={h.open||''} disabled={!!h.closed} onChange={e=>updateHours(member,day,'open',e.target.value)}/><input aria-label={label+' closing time'} type="time" style={{width:105}} value={h.close||''} disabled={!!h.closed} onChange={e=>updateHours(member,day,'close',e.target.value)}/><label style={{margin:0}}><input type="checkbox" style={{width:'auto'}} checked={!!h.closed} onChange={e=>updateHours(member,day,'closed',e.target.checked)}/> {t('Closed')}</label></div>})}<div className="row"><button className="btn s g" onClick={async()=>{await api('staff/'+member.id,'PUT',{active:!member.active});await load()}}>{member.active?t('Deactivate'):t('Activate')}</button><button className="btn s d" onClick={async()=>{if(await ask(t('Remove this staff member?')+' '+member.name,{action:'Remove'})){try{await api('staff/'+member.id,'DELETE');await load()}catch(e){setMessage(e.message)}}}}>{t('Remove')}</button></div></div></details>)}
   {!staff.length&&<p className="mut">{t('No team members yet.')}</p>}
  </section>
  <section className="card"><div className="row" style={{justifyContent:'space-between',flexWrap:'wrap'}}><div><h3>{t('Weekly calendar')}</h3><p className="mut">{t('Assign appointments to staff. Overlapping assignments are blocked.')}</p></div><input aria-label={t('Week starting')} type="date" value={date} onChange={e=>setDate(e.target.value)}/></div>
   {days.map(day=>{const d=new Date(day+'T00:00:00'),rows=data.bookings.filter(x=>x.date===day);return <div key={day} style={{borderTop:'1px solid var(--line)',padding:'10px 0'}}><b>{d.toLocaleDateString(lang,{weekday:'long',day:'numeric',month:'short'})}</b>{rows.map(book=><div key={book.id} style={{display:'grid',gridTemplateColumns:'minmax(0,1fr) minmax(0,145px)',gap:8,marginTop:8,alignItems:'center'}}><span>{book.time} · {book.customerName}<small className="mut" style={{display:'block'}}>{book.serviceName} · {book.status}</small></span><select aria-label={'Assign '+book.customerName} value={book.staffId||''} onChange={e=>assign(book.id,e.target.value)}><option value="">{t('Unassigned')}</option>{staff.filter(x=>x.active).map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></div>)}{!rows.length&&<p className="mut">{t('No appointments.')}</p>}</div>})}
  </section>{message&&<p role="status">{message}</p>}
 </div>;
}
function Customers(){
  const {notify}=useFeedback();
  const {t}=useLang();
  const [l,setL]=useState([]),[q,setQ]=useState(''),[selected,setSelected]=useState(null),[history,setHistory]=useState([]),[historyBusy,setHistoryBusy]=useState(false),[historyError,setHistoryError]=useState('');
  const load=()=>api('customers').then(setL);useEffect(()=>{load()},[]);
  const shown=l.filter(c=>(c.name+c.phone+(c.email||'')).toLowerCase().includes(q.toLowerCase()));
  async function openHistory(c){setSelected(c);setHistory([]);setHistoryError('');setHistoryBusy(true);try{const r=await api('customers/'+encodeURIComponent(c.key)+'/bookings');setHistory(r.bookings||[])}catch(e){setHistoryError(e.message)}finally{setHistoryBusy(false)}}
  return <div className="grid" style={{gridTemplateColumns:'repeat(auto-fit,minmax(min(260px,100%),1fr))'}}>
    <section className="card"><h3 data-guide="clients">{t('Customers')}</h3><input placeholder={t('Search…')} value={q} onChange={e=>setQ(e.target.value)}/>
    <div style={{overflowX:'auto'}}><table><tbody>{shown.map(c=><tr key={c.key}><td><b>{c.name}</b><br/><span className="mut">{c.phone} {c.email}</span></td><td>{c.bookings} bookings</td>
    <td><input aria-label={'Notes for '+c.name} defaultValue={c.notes} placeholder={t('Notes')} onBlur={e=>{const input=e.target,notes=input.value;if(notes!==(input.dataset.saved??input.defaultValue))api('customers/'+c.key,'PUT',{notes,status:c.status}).then(()=>{input.dataset.saved=notes}).catch(e=>notify(e.message,'error'))}}/><button className="btn s g" onClick={()=>openHistory(c)}>{t('Booking history')}</button></td></tr>)}</tbody></table></div>{!shown.length&&<p className="mut">{t('No customers yet.')}</p>}</section>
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
  return <div className="grid" style={{gridTemplateColumns:'repeat(auto-fit,minmax(min(260px,100%),1fr))'}}>
    <div className="card"><h3 data-guide="chat">{t('Conversations')}</h3>{cs.map(x=><div key={x.id} onClick={()=>setCur(x)} style={{cursor:'pointer',padding:'8px 0',borderBottom:'1px solid var(--line)'}}>
      <b>{x.customerName}</b> {x.needsAttention&&<span className="pill pending">needs you</span>} {x.unread>0&&<span className="pill confirmed">{x.unread}</span>} <span className="pill">{x.mode}</span><br/><span className="mut">{x.lastText}</span></div>)}
      {!cs.length&&<p className="mut">{t('No conversations yet.')}</p>}</div>
    {c&&<div className="card"><div className="row" style={{justifyContent:'space-between'}}><h3>{c.customerName}</h3>
      <button className="btn s g" onClick={async()=>{await api(`conversations/${c.id}/mode`,'POST',{mode:c.mode==='ai'?'human':'ai'});loadC()}}>{t(c.mode==='ai'?'Take over (pause AI)':'Hand back to AI')}</button></div>
      <div className="chat">{ms.map(m=><div key={m.id} className={'m '+m.from}>{m.text}</div>)}</div>
      <div className="row" style={{marginTop:8}}><input style={{flex:1}} value={draft} onChange={e=>setDraft(e.target.value)} placeholder={t('Reply manually…')}/>
      <button className="btn" onClick={async()=>{if(!draft.trim())return;await api(`conversations/${c.id}/reply`,'POST',{text:draft});setDraft('');loadC()}}>{t('Send')}</button></div></div>}</div>;
}
function Profile({biz,reload,cloud}){
  const {notify}=useFeedback();
  const {t}=useLang();
  const [p,setP]=useState({...biz,hours:biz.hours||{},breaks:biz.breaks||[],closedDates:biz.closedDates||[]}),[publicSlug,setPublicSlug]=useState(biz.slug||''),[urlBusy,setUrlBusy]=useState(false),[urlMessage,setUrlMessage]=useState(''),[gateway,setGateway]=useState({apiUser:'',apiKey:'',baseUrl:'https://sandbox.fapshi.com'}),[gatewayStatus,setGatewayStatus]=useState({configured:false,enabled:false,encryptionReady:false}),[gatewayMessage,setGatewayMessage]=useState('');
  const s=k=>e=>setP({...p,[k]:e.target.value}),h=(d,k,v)=>setP({...p,hours:{...p.hours,[d]:{...p.hours[d],[k]:v}}});
  useEffect(()=>{api('payment-gateway').then(setGatewayStatus).catch(()=>{})},[biz.id]);
  const up=k=>async e=>{try{const u=await uploadImage(e.target.files[0],biz.id);setP(x=>({...x,[k]:u}))}catch(x){notify(t(x.message),'error')}};
  return <div className="card"><h3>{t('Business profile')}</h3>
    <div className="grid"><div><label>{t('Business name')}</label><input value={p.name||''} onChange={s('name')}/></div><div><label>{t('Category')}</label><input value={p.category||''} onChange={s('category')}/></div>
    <div><label>Phone / WhatsApp</label><input value={p.phone||''} onChange={s('phone')}/></div><div><label>Contact email</label><input value={p.email||''} onChange={s('email')}/></div></div>
    <section className="card" style={{margin:'16px 0',background:'#f8fafc'}}><h4>Public business URL</h4><p className="mut">Your business name should be part of the link. Use a short, memorable version (letters, numbers and hyphens).</p><div className="row" style={{flexWrap:'wrap',gap:8}}><span className="mut">corsa-business.vercel.app/b/</span><input aria-label="Public URL name" maxLength={40} value={publicSlug} onChange={e=>setPublicSlug(e.target.value)} style={{flex:'1 1 160px'}}/><button className="btn s" disabled={urlBusy||!publicSlug.trim()||publicSlug===biz.slug} onClick={async()=>{setUrlBusy(true);setUrlMessage('');try{const result=await api('business-url','PUT',{slug:publicSlug});setPublicSlug(result.slug);setUrlMessage('Public link updated. Your previous link will redirect here.');reload()}catch(e){setUrlMessage(e.message)}finally{setUrlBusy(false)}}}>{urlBusy?'Saving…':'Update link'}</button></div><p className="mut" style={{overflowWrap:'anywhere'}}>Current: <a href={'/b/'+biz.slug} target="_blank" rel="noreferrer">https://corsa-business.vercel.app/b/{biz.slug}</a></p>{urlMessage&&<p role="status" className="mut">{urlMessage}</p>}</section>
    <label>{t('Business description')}<textarea maxLength={1500} value={p.description||''} onChange={s('description')}/></label>
    <label>{t('Address')}</label><input value={p.address||''} onChange={s('address')}/>
    <section className="card" style={{margin:'16px 0',background:'#f8fafc'}}>
      <h4>{t('Customer payment methods')}</h4><p className="mut">{t('These details are shown to customers and can be shared by your AI assistant. Disable a method if you no longer accept it.')}</p>
      {['momo','orange'].map(key=>{const pm=p.paymentMethods?.[key]||{enabled:false,number:'',accountName:''};return <div key={key} style={{padding:'10px 0',borderBottom:'1px solid var(--line)'}}>
        <label style={{display:'flex',alignItems:'center',gap:9}}><input type="checkbox" style={{width:'auto'}} checked={!!pm.enabled} onChange={e=>setP(v=>({...v,paymentMethods:{...(v.paymentMethods||{}),[key]:{...pm,enabled:e.target.checked}}}))}/><strong>{key==='momo'?'MTN Mobile Money':'Orange Money'}</strong></label>
        {pm.enabled&&<div className="grid"><label>{t('Payment number')}<input type="tel" inputMode="tel" maxLength={24} value={pm.number||''} onChange={e=>setP(v=>({...v,paymentMethods:{...(v.paymentMethods||{}),[key]:{...pm,number:e.target.value}}}))}/></label>
        <label>{t('Account holder name')}<input maxLength={100} value={pm.accountName||''} onChange={e=>setP(v=>({...v,paymentMethods:{...(v.paymentMethods||{}),[key]:{...pm,accountName:e.target.value}}}))}/></label></div>}
      </div>})}
      <p className="mut">{t('Customers pay the business directly. CORSA does not verify these manual transfers.')}</p>
    </section>
    <section className="card" style={{margin:'16px 0',background:'#f8fafc'}}><h4>{t('Online Mobile Money payments')}</h4><p className="mut">{t('Connect your own Fapshi service. Credentials are encrypted before storage and are never returned to the browser. Start with Sandbox.')}</p><p className="mut">{t('Status:')} {gatewayStatus.enabled?t('Enabled'):gatewayStatus.configured?t('Configured but disabled'):t('Not configured')}</p><div className="grid"><div><label>{t('Fapshi API user')}</label><input autoComplete="off" value={gateway.apiUser} onChange={e=>setGateway(v=>({...v,apiUser:e.target.value}))}/></div><div><label>{t('Fapshi API key')}</label><input type="password" autoComplete="new-password" value={gateway.apiKey} onChange={e=>setGateway(v=>({...v,apiKey:e.target.value}))}/></div><div><label>{t('Environment')}</label><select value={gateway.baseUrl} onChange={e=>setGateway(v=>({...v,baseUrl:e.target.value}))}><option value="https://sandbox.fapshi.com">{t('Sandbox')}</option><option value="https://live.fapshi.com">{t('Live')}</option></select></div></div><div className="row" style={{marginTop:10,flexWrap:'wrap'}}><button className="btn s" disabled={!gateway.apiUser.trim()||!gateway.apiKey.trim()||!gatewayStatus.encryptionReady} onClick={async()=>{setGatewayMessage('');try{await api('payment-gateway','PUT',gateway);setGatewayStatus(v=>({...v,configured:true,enabled:true}));setGateway({apiUser:'',apiKey:'',baseUrl:gateway.baseUrl});setGatewayMessage(t('Payment service saved securely.'))}catch(e){setGatewayMessage(e.message)}}}>{t('Save payment service')}</button><button className="btn s d" onClick={async()=>{try{await api('payment-gateway','DELETE',{});setGatewayStatus(v=>({...v,configured:false,enabled:false}));setGatewayMessage(t('Online payments disabled.'))}catch(e){setGatewayMessage(e.message)}}}>{t('Disable online payments')}</button></div>{!gatewayStatus.encryptionReady&&<p className="err">{t('CORSA has not configured the encryption key required to store merchant credentials safely.')}</p>}{gatewayMessage&&<p role="status">{gatewayMessage}</p>}</section><label>{t('Description')}</label><textarea value={p.description||''} onChange={s('description')}/><label>Policies</label><textarea value={p.policies||''} onChange={s('policies')}/>
    <div className="grid"><div><label>Logo {!cloud&&'(Cloudinary not configured)'}</label><input type="file" accept="image/*" disabled={!cloud} onChange={up('logo')}/>{p.logo&&<img src={p.logo} height="50"/>}</div>
    <div><label>Cover image</label><input type="file" accept="image/*" disabled={!cloud} onChange={up('cover')}/>{p.cover&&<img src={p.cover} height="50"/>}</div></div>
    <h4 data-guide="hours">{t('Opening hours')}</h4>{DAYS.map(([k,n])=>{const x=p.hours[k]||{};return <div className="row" key={k} style={{marginBottom:4}}><span style={{width:90}}>{t(n)}</span>
      <input type="time" aria-label={t(n)+' · '+t('Opens')} style={{width:120}} value={x.open||''} onChange={e=>h(k,'open',e.target.value)}/><input type="time" aria-label={t(n)+' · '+t('Closes')} style={{width:120}} value={x.close||''} onChange={e=>h(k,'close',e.target.value)}/>
      <label style={{margin:0}}><input type="checkbox" style={{width:'auto'}} checked={!!x.closed} onChange={e=>h(k,'closed',e.target.checked)}/>{' '}{t('Closed')}</label></div>})}
    <h4>{t('Breaks (apply every day)')}</h4>{p.breaks.map((b,i)=><div className="row" key={i}><input type="time" style={{width:120}} value={b.start} onChange={e=>setP({...p,breaks:p.breaks.map((x,j)=>j===i?{...x,start:e.target.value}:x)})}/>
      <input type="time" style={{width:120}} value={b.end} onChange={e=>setP({...p,breaks:p.breaks.map((x,j)=>j===i?{...x,end:e.target.value}:x)})}/><button className="btn s d" onClick={()=>setP({...p,breaks:p.breaks.filter((_,j)=>j!==i)})}>×</button></div>)}
    <button className="btn s g" onClick={()=>setP({...p,breaks:[...p.breaks,{start:'12:00',end:'13:00'}]})}>+ {t('Break')}</button>
    <label>{t('Holidays / unavailable dates (comma separated, YYYY-MM-DD)')}</label><input value={p.closedDates.join(',')} onChange={e=>setP({...p,closedDates:e.target.value.split(',').map(x=>x.trim()).filter(Boolean)})}/>
    <div className="grid"><div><label>{t('Slot interval (minutes)')}</label><input type="number" value={p.slotStep||30} onChange={e=>setP({...p,slotStep:Number(e.target.value)})}/></div><div><label>{t('Business timezone (UTC offset)')}</label><select value={p.timezoneOffsetMin??60} onChange={e=>setP({...p,timezoneOffsetMin:Number(e.target.value)})}>{[[-300,'UTC−05:00'],[-240,'UTC−04:00'],[-60,'UTC−01:00'],[0,'UTC±00:00'],[60,'UTC+01:00 · Cameroon'],[120,'UTC+02:00'],[180,'UTC+03:00'],[240,'UTC+04:00'],[300,'UTC+05:00'],[330,'UTC+05:30'],[480,'UTC+08:00'],[540,'UTC+09:00']].map(([v,label])=><option key={v} value={v}>{label}</option>)}</select></div>
    <div><label>{t('New bookings')}</label><select value={p.autoApprove===false?'manual':'auto'} onChange={e=>setP({...p,autoApprove:e.target.value==='auto'})}><option value="auto">{t('Approve automatically')}</option><option value="manual">{t('I approve manually')}</option></select></div>
    <div><label>{t('Email alerts')}</label><select value={p.notifyEmail===false?'no':'yes'} onChange={e=>setP({...p,notifyEmail:e.target.value==='yes'})}><option value="yes">{t('On')}</option><option value="no">{t('Off')}</option></select></div>
    <div><label>{t('Weekly page traffic report (Mondays)')}</label><select value={p.notifyDigest===false?'no':'yes'} onChange={e=>setP({...p,notifyDigest:e.target.value==='yes'})}><option value="yes">{t('On')}</option><option value="no">{t('Off')}</option></select></div>
    <div><label>{t('Email clients about their bookings')}</label><select value={p.notifyClientEmails===false?'no':'yes'} onChange={e=>setP({...p,notifyClientEmails:e.target.value==='yes'})}><option value="yes">{t('On (confirmations and receipts)')}</option><option value="no">{t('Off')}</option></select></div></div>
    <p><button className="btn" onClick={async()=>{try{const {id,slug,ai,...rest}=p;await api('biz','PUT',rest);notify(t('Saved'));reload()}catch(e){notify(t(e.message),'error')}}}>{t('Save')}</button></p></div>;
}
function Notifs({onRead,touring}){
  const {t}=useLang();
  const [rows,setRows]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const [retry,retryLoad]=useState(0);
  const preview=useRef(touring);
  async function markRead(){
    setBusy(true);setError('');
    try{
      await api('notifications/read','POST');
      setRows(list=>list?.map(n=>({...n,read:true})));
      onRead();
    }catch(e){setError(e.message)}
    finally{setBusy(false)}
  }
  useEffect(()=>{
    let current=true;
    api('notifications').then(list=>{
      if(!current)return;
      setRows(list);
      if(!preview.current&&list.some(n=>!n.read))markRead();
    }).catch(e=>{if(current)setError(e.message)});
    return ()=>{current=false};
  },[retry]);
  return <div className="card">
    <div className="panel-title">
      <h3>{t('Notifications')}</h3>
      {!touring&&rows?.some(n=>!n.read)&&<button disabled={busy} className="btn s g" onClick={markRead}>{t('Mark all as read')}</button>}
    </div>
    {error&&<p role="alert" className="err">{error} {!rows&&<button className="btn s g" onClick={()=>{setError('');retryLoad(n=>n+1)}}>{t('Try again')}</button>}</p>}
    {rows?.map(n=><div key={n.id} style={{padding:'8px 0',borderBottom:'1px solid var(--line)',fontWeight:n.read?400:700}}>{n.title}<br/><span className="mut" style={{fontWeight:400}}>{n.body} · {new Date(n.createdAt).toLocaleString()}</span></div>)}
    {!error&&!rows?.length&&<p className="mut">{t(rows?'Nothing yet.':'Loading…')}</p>}
  </div>;
}
function Billing({b,on,reload,touring}){
  const {t}=useLang();
  const [m,setM]=useState(1),[msg,setMsg]=useState(''),[kind,setKind]=useState(''),[busy,setBusy]=useState(false),[payments,setPayments]=useState([]),[historyLoading,setHistoryLoading]=useState(true),[historyError,setHistoryError]=useState('');
  const d=value=>value?new Date(value).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}):'—';
  const price=Number(b.price)||0,amount=price*m;
  const trial=Number(b.trialEndsAt)>Date.now()&&Number(b.paidUntil||0)<=Date.now();
  const expiry=Number(b.paidUntil)>Date.now()?b.paidUntil:b.trialEndsAt;
  const loadHistory=async()=>{setHistoryLoading(true);setHistoryError('');try{const r=await api('billing/history');setPayments(r.payments||[])}catch(e){setHistoryError(e.message||'Could not load payment history.')}finally{setHistoryLoading(false)}};
  useEffect(()=>{loadHistory()},[]);
  useEffect(()=>{if(touring)return;const q=new URLSearchParams(location.search);if(q.get('paid')||q.get('transId')){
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

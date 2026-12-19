'use client';
import {useFeedback} from '@/components/Feedback';
import {useState,useEffect,useMemo,useCallback} from 'react';
import {Store,Users,CalendarCheck,Wallet,Clock,Bell,Eye,Download,Search,RefreshCw,LogOut,Send,ArrowRight,Check} from 'lucide-react';
import OwnerBrand from '@/components/OwnerBrand';
import {api} from '@/lib/client';
import Bars from './charts';
import './super.css';

const TABS=['Overview','Growth','Businesses','Applications','Users','Bookings','Payments','Reviews','Announcements','System','Audit log','Settings'];
const money=n=>'XAF '+Number(n||0).toLocaleString('en-US');
const dt=n=>n?new Date(n).toLocaleString():'—';
const day=n=>n?new Date(n).toLocaleDateString():'—';
const left=ms=>{const d=Math.ceil((ms-Date.now())/86400000);return d>0?d+' day'+(d===1?'':'s')+' left':'expired'};
function csv(name,rows,cols){
  const esc=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
  const text=[cols.map(c=>esc(c[0])).join(','),...rows.map(r=>cols.map(c=>esc(typeof c[1]==='function'?c[1](r):r[c[1]])).join(','))].join('\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+text],{type:'text/csv;charset=utf-8'}));a.download=name+'-'+new Date().toISOString().slice(0,10)+'.csv';document.body.appendChild(a);a.click();a.remove();
}
const subscription=b=>{const now=Date.now();if((b.paidUntil||0)>now)return ['Paid',left(b.paidUntil),'ok'];if(now<(b.trialEndsAt||0))return ['Trial',left(b.trialEndsAt),'warn'];return ['Expired','Needs renewal','bad']};

export default function Super(){
  const {ask,notify}=useFeedback();
  const [tab,setTab]=useState('Overview'),[o,setO]=useState(null),[bs,setBs]=useState([]),[settings,setSettings]=useState({}),[msg,setMsg]=useState(''),[busy,setBusy]=useState('');
  const [d,setD]=useState({}),[days,setDays]=useState(30),[q,setQ]=useState(''),[status,setStatus]=useState('all'),[sel,setSel]=useState([]),[detail,setDetail]=useState(null),[summary,setSummary]=useState(null),[limit,setLimit]=useState(60);
  const [bc,setBc]=useState({title:'',body:'',audience:'active',email:true});

  const load=useCallback(async(refresh=false)=>{
    try{
      const m=await api('me');if(m.user?.role!=='super'){location.href='/login';return}
      const [ov,b,s]=await Promise.all([api('super/overview'),api('super/businesses'),refresh?null:api('super/settings')]);
      setO(ov);setBs(b);if(s)setSettings(s);
    }catch(e){setMsg(refresh?'Unable to refresh the dashboard. '+e.message:e.message);if(String(e.message).toLowerCase().includes('unauthorized'))location.href='/login'}
  },[]);
  useEffect(()=>{load()},[load]);

  const need={Overview:['analytics'],Growth:['analytics'],Users:['users'],Bookings:['bookings'],Payments:['payments'],Reviews:['reviews'],Announcements:['broadcasts'],System:['system']}[tab]||[];
  const wanted=tab==='Overview'?30:days;
  const pathFor=(k,n)=>k==='analytics'?'super/analytics?days='+n:{users:'super/users',bookings:'super/bookings',payments:'super/payments',reviews:'super/reviews',broadcasts:'super/broadcasts',system:'super/system'}[k];
  const fetchKey=useCallback(async(k,n=30)=>{
    try{const r=await api(pathFor(k,n));setD(x=>({...x,[k]:r,...(k==='analytics'?{analyticsDays:n}:{})}))}catch(e){setMsg(e.message)}
  },[]); // eslint-disable-line
  useEffect(()=>{if(!o)return;for(const k of need){if(!d[k]||(k==='analytics'&&d.analyticsDays!==wanted))fetchKey(k,wanted)}},[tab,o,days,d.analytics===undefined]); // eslint-disable-line

  const [jobResult,setJobResult]=useState(null);
  async function saveSettings(event){
    event.preventDefault();
    if(busy)return;
    const values={
      maintenance:!!settings.maintenance,publicRegistration:settings.publicRegistration!==false,
      defaultTrialDays:Number(settings.defaultTrialDays??7),monthlyPriceXaf:Number(settings.monthlyPriceXaf??5000),
      supportEmail:(settings.supportEmail||'').trim()
    };
    const matches=result=>Object.keys(values).every(key=>result?.[key]===values[key]);
    setBusy('settings');setMsg('');
    try{
      let saved;
      try{
        saved=await api('super/settings','POST',values);
      }catch(error){
        // A dropped response can occur after the server has committed the write.
        const stored=await api('super/settings').catch(()=>null);
        if(!matches(stored))throw error;
        saved=stored;
      }
      if(!matches(saved))throw new Error('The returned settings differ from the requested values.');
      setSettings(saved);
      notify('Platform settings saved.');
    }catch(error){
      notify('Could not confirm the settings change. '+error.message,'error');
    }finally{setBusy('')}
  }
  const act=async(key,fn,refetch)=>{
    if(busy)return false;
    setBusy(key);setMsg('');
    try{
      const result=await fn();
      if(key!=='refresh'){
        const message=typeof result==='string'?result:
          key==='dailyjob'?'Daily job completed.':
          key.startsWith('del-')||key.startsWith('delete-')?'Deleted successfully.':
          key==='bulk'?'Selected businesses updated.':'Changes saved.';
        notify(message);
      }
      await load(true);
      if(refetch)await fetchKey(refetch);
      return true;
    }catch(error){
      notify(error.message,'error');
      return false;
    }finally{setBusy('')}
  };
  const runJob=()=>act('dailyjob',async()=>{setJobResult(await api('super/run-daily-job','POST',{}))});
  const action=(id,body)=>act(id,()=>api('super/businesses/'+id,'POST',body));
  const pending=bs.filter(b=>b.status==='pending'),active=bs.filter(b=>b.status==='active'),suspended=bs.filter(b=>b.status==='suspended');
  const shown=useMemo(()=>bs.filter(b=>(status==='all'||b.status===status)&&(b.name+' '+b.email+' '+b.slug+' '+b.category+' '+b.ownerName).toLowerCase().includes(q.toLowerCase())),[bs,q,status]);
  const go=t=>{setTab(t);setQ('');setSel([]);setLimit(60);setDetail(null)};
  useEffect(()=>{setSummary(null);if(detail)api('super/businesses/'+detail.id+'/summary').then(setSummary).catch(()=>{})},[detail?.id]); // eslint-disable-line

  async function bulk(label,body){
    if(!sel.length||!await ask(label+' for '+sel.length+' business'+(sel.length>1?'es':'')+'?'))return;
    await act('bulk',async()=>{for(const id of sel)await api('super/businesses/'+id,'POST',body);setSel([])});
  }
  async function removeBusiness(b){const c=await ask('Permanent deletion. Type DELETE to remove '+b.name+' and all of its data, bookings, customers, messages and owner login. This cannot be undone.',{mode:'delete'});if(c!=='DELETE')return;if(await act('delete-'+b.id,()=>api('super/businesses/'+b.id,'DELETE',{confirmation:'DELETE'})))setDetail(null)}
  async function send(e){e.preventDefault();await act('broadcast',async()=>{const r=await api('super/broadcast','POST',bc);setBc({...bc,title:'',body:''});return `Sent to ${r.recipients} business${r.recipients===1?'':'es'}${bc.email?` (${r.emailed} emailed)`:''}.`},'broadcasts')}
  async function testEmail(){await act('testmail',async()=>{const r=await api('super/test-email','POST');return 'Test email sent to '+r.to+' via '+(r.provider||'your provider')+'. Check the inbox.'},'system')}
  const remindExpiring=()=>{const n=d.analytics?.expiring?.length||0;setBc({title:'Your CORSA subscription ends soon',body:'Your CORSA Business plan or trial ends within 7 days. Renew from Billing in your dashboard to keep your public page and bookings active.',audience:'expiring',email:true});go('Announcements');setMsg(n+' business'+(n===1?'':'es')+' will receive this reminder. Review the message and tap Send.')};

  if(!o)return <div className="owner-ui sx"><div className="sx-loading"><OwnerBrand/><p role="status">{msg||'Loading Super Admin console…'}</p>{msg&&<button className="btn s" onClick={()=>load()}>Try again</button>}</div></div>;
  const A=d.analytics,kpi=[[Store,'Businesses',o.businesses],[Check,'Approved',active.length],[Clock,'Pending review',pending.length,pending.length>0],[Store,'Suspended',suspended.length],[Users,'Users',o.users],[Users,'Customers',o.customers],[CalendarCheck,'Bookings',o.bookings],[Wallet,'Paying',o.paying],[Clock,'On trial',o.trial],[Bell,'Failed logins',o.failedLogins]];
  const Pill=({s})=><span className={'sx-pill '+String(s).toLowerCase()}>{s}</span>;
  const More=({n})=>n>limit?<button className="btn s g sx-more" onClick={()=>setLimit(limit+60)}>Show more ({n-limit} left)</button>:null;
  const Export=({onClick})=><button className="btn s g" onClick={onClick}><Download size={15}/>Export CSV</button>;
  const Table=({head,children,empty})=><div className="sx-tablewrap"><table><thead><tr>{head.map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{children}</tbody></table>{empty&&<p className="mut sx-empty">{empty}</p>}</div>;
  const Loading=()=><div className="card" role="status">Loading…</div>;

  return <div className="owner-ui sx">
    <header className="sx-top"><OwnerBrand/><span className="sx-tag">Super admin</span>
      <form className="sx-search" role="search" onSubmit={e=>{e.preventDefault();go('Businesses');setQ(e.currentTarget.elements.s.value)}}><Search size={16} aria-hidden="true"/><input name="s" placeholder="Search businesses…" aria-label="Search businesses"/></form>
      <button className="btn s g" onClick={()=>act('refresh',async()=>{setD({})})} aria-label="Refresh"><RefreshCw size={15}/></button>
      <button className="btn s g" onClick={async()=>{await api('auth/logout','POST');location.href='/login'}}><LogOut size={15}/><span className="sx-hide">Log out</span></button></header>
    <div className="sx-layout">
      <nav className="sx-nav" aria-label="Super admin sections">{TABS.map(t=><button key={t} aria-current={tab===t?'page':undefined} className={tab===t?'on':''} onClick={()=>go(t)}>{t}{t==='Applications'&&pending.length>0&&<i>{pending.length}</i>}</button>)}</nav>
      <main className="sx-main">
        <div className="sx-head"><div><small>Platform / {tab}</small><h1>{tab}</h1></div></div>
        {msg&&<div className="card sx-alert" role="status">{msg}<button aria-label="Dismiss" onClick={()=>setMsg('')}>×</button></div>}

        {tab==='Overview'&&<>
          <div className="sx-kpis">{kpi.map(([Icon,k,v,hot])=><div className={'card sx-kpi'+(hot?' hot':'')} key={k}><span><Icon size={15}/>{k}</span><b>{Number(v||0).toLocaleString()}</b></div>)}</div>
          <div className="sx-cols">
            <section className="card"><div className="sx-card-head"><h2>Needs attention</h2></div>
              {pending.length>0&&<div className="sx-todo"><b>{pending.length} application{pending.length>1?'s':''} waiting</b><button className="btn s" onClick={()=>go('Applications')}>Review <ArrowRight size={14}/></button></div>}
              {A?.expiring?.length>0&&<div className="sx-todo"><b>{A.expiring.length} subscription{A.expiring.length>1?'s':''} or trial{A.expiring.length>1?'s':''} ending within 7 days</b><button className="btn s" onClick={remindExpiring}>Send reminder <Send size={14}/></button></div>}
              {A?.funnel?.lapsed>0&&<div className="sx-todo"><b>{A.funnel.lapsed} active business{A.funnel.lapsed>1?'es have':' has'} no plan or trial</b><button className="btn s g" onClick={()=>go('Businesses')}>View</button></div>}
              {o.failedLogins>5&&<div className="sx-todo"><b>{o.failedLogins} failed logins recorded</b><button className="btn s g" onClick={()=>go('Audit log')}>Audit log</button></div>}
              {!pending.length&&!(A?.expiring?.length)&&!(A?.funnel?.lapsed)&&o.failedLogins<=5&&<p className="mut">Nothing needs attention. 🎉</p>}
            </section>
            <section className="card"><div className="sx-card-head"><h2>Recent admin activity</h2><button className="text-button" onClick={()=>go('Audit log')}>All</button></div>{(o.audit||[]).slice(0,8).map((a,i)=><div className="sx-audit" key={i}><b>{a.action}</b><span>{a.detail}</span><small>{a.by} · {dt(a.at)}</small></div>)}</section>
          </div>
          {A&&<section className="card"><div className="sx-card-head"><h2>Last 30 days</h2><button className="text-button" onClick={()=>go('Growth')}>Full growth report</button></div><div className="sx-charts"><Bars series={A.series} field="bookings" label="Bookings"/><Bars series={A.series} field="signups" label="New businesses" color="#8ab6e8"/></div></section>}
        </>}

        {tab==='Growth'&&(!A?<Loading/>:<>
          <div className="sx-bar"><div className="sx-range" role="group" aria-label="Time range">{[7,30,90].map(n=><button key={n} aria-pressed={days===n} className={days===n?'on':''} onClick={()=>setDays(n)}>{n} days</button>)}</div></div>
          <div className="sx-kpis five">{[['New businesses',A.totals.signups],['Bookings',A.totals.bookings],['Revenue',money(A.totals.revenue)],['Public page views',A.totals.views],['Est. monthly recurring',money(A.totals.mrr)]].map(([k,v])=><div className="card sx-kpi" key={k}><span>{k}</span><b>{typeof v==='number'?v.toLocaleString():v}</b></div>)}</div>
          <section className="card"><div className="sx-charts four"><Bars series={A.series} field="bookings" label="Bookings"/><Bars series={A.series} field="revenue" label="Revenue" color="#e8b86a" format={money}/><Bars series={A.series} field="signups" label="New businesses" color="#8ab6e8"/><Bars series={A.series} field="views" label="Page views" color="#a9a0e8"/></div></section>
          <div className="sx-cols">
            <section className="card"><div className="sx-card-head"><h2>Customer funnel</h2></div>{[['All businesses',A.funnel.total],['On free trial',A.funnel.trialing],['Paying',A.funnel.paying],['Lapsed (no plan)',A.funnel.lapsed]].map(([k,v])=><div className="sx-bar-row" key={k}><span>{k}</span><div><i style={{width:Math.max(3,Math.round(v/Math.max(1,A.funnel.total)*100))+'%'}}/></div><b>{v}</b></div>)}</section>
            <section className="card"><div className="sx-card-head"><h2>Top businesses</h2></div>{A.top.length?A.top.map(t=><div className="sx-top-row" key={t.id}><div><b>{t.name}</b><small>{t.bookings} bookings · {t.views} views</small></div><a href={'/b/'+t.slug} target="_blank" rel="noreferrer">Page ↗</a></div>):<p className="mut">No activity in this period.</p>}</section>
          </div>
          <section className="card"><div className="sx-card-head"><h2>Ending within 7 days</h2>{A.expiring.length>0&&<button className="btn s" onClick={remindExpiring}><Send size={14}/>Send reminder</button>}</div>{A.expiring.length?A.expiring.map(x=><div className="sx-top-row" key={x.id}><div><b>{x.name}</b><small>{x.email}</small></div><span className={'sx-chip '+(x.kind==='trial'?'warn':'ok')}>{x.kind} · {left(x.endsAt)}</span></div>):<p className="mut">Nothing is about to expire.</p>}</section>
        </>)}

        {tab==='Businesses'&&<>
          <div className="card sx-toolbar"><input placeholder="Search name, email, owner, category or slug…" value={q} onChange={e=>setQ(e.target.value)} aria-label="Search"/><select value={status} onChange={e=>setStatus(e.target.value)} aria-label="Status"><option value="all">All statuses</option>{['pending','active','suspended'].map(x=><option key={x}>{x}</option>)}</select><span className="mut">{shown.length} results</span><Export onClick={()=>csv('businesses',shown,[['Name','name'],['Email','email'],['Phone','phone'],['Owner','ownerName'],['Category','category'],['Status','status'],['Verified',b=>b.verified?'yes':'no'],['Paid until',b=>day(b.paidUntil)],['Trial ends',b=>day(b.trialEndsAt)],['Registered',b=>day(b.createdAt)],['Page',b=>'/b/'+b.slug]])}/></div>
          <label className="sx-selall"><input type="checkbox" checked={shown.length>0&&sel.length===shown.length} onChange={e=>setSel(e.target.checked?shown.map(b=>b.id):[])}/> Select all shown</label>
          <div className="sx-grid">{shown.slice(0,limit).map(b=>{const [sl,sd,sc]=subscription(b);return <article className={'card sx-biz'+(sel.includes(b.id)?' picked':'')} key={b.id}>
            <input type="checkbox" aria-label={'Select '+b.name} checked={sel.includes(b.id)} onChange={e=>setSel(e.target.checked?[...sel,b.id]:sel.filter(x=>x!==b.id))}/>
            <div className="sx-avatar">{b.logo?<img src={b.logo} alt=""/>:b.name?.slice(0,1)}</div>
            <div className="sx-biz-main"><div className="sx-biz-title"><b>{b.name}</b><Pill s={b.status}/>{b.verified&&<span className="sx-chip ok">✓ Verified</span>}</div><small>{b.category} · {b.address||'No address'}</small><small>{b.ownerName||'—'} · {b.email}</small><div className="sx-biz-sub"><span className={'sx-chip '+sc}>{sl} · {sd}</span><a href={'/b/'+b.slug} target="_blank" rel="noreferrer">Public page ↗</a></div></div>
            <div className="sx-biz-actions"><button className="btn s g" onClick={()=>setDetail(b)}>Manage</button>{b.status==='pending'&&<button className="btn s" disabled={!!busy} onClick={()=>action(b.id,{approve:true})}>Approve</button>}{b.status==='suspended'?<button className="btn s" onClick={()=>action(b.id,{status:'active'})}>Restore</button>:b.status!=='pending'&&<button className="btn s d" onClick={async()=>await ask('Suspend '+b.name+'?',{action:'Suspend'})&&action(b.id,{status:'suspended'})}>Suspend</button>}</div></article>})}</div>
          {!shown.length&&<p className="mut sx-empty">No matching businesses.</p>}<More n={shown.length}/>
          {sel.length>0&&<div className="sx-bulk" role="region" aria-label="Bulk actions"><b>{sel.length} selected</b><button className="btn s" onClick={()=>bulk('Approve & verify',{approve:true})}>Approve</button><button className="btn s g" onClick={()=>bulk('Restore',{status:'active'})}>Restore</button><button className="btn s g" onClick={()=>bulk('Add 7 trial days',{addTrialDays:7})}>+7 trial days</button><button className="btn s d" onClick={()=>bulk('Suspend',{status:'suspended'})}>Suspend</button><button className="btn s g" onClick={()=>setSel([])}>Clear</button></div>}
        </>}

        {tab==='Applications'&&<section className="card"><div className="sx-card-head"><h2>Business application queue</h2><span className="mut">{pending.length} pending</span></div>{pending.map(b=><div className="sx-app" key={b.id}><div className="sx-avatar">{b.logo?<img src={b.logo} alt=""/>:b.name?.slice(0,1)}</div><div className="sx-biz-main"><b>{b.name}</b><small>{b.category} · {b.address}</small><small>{b.ownerName} · {b.email} · {b.phone}</small><small>Applied {dt(b.createdAt)}</small></div><div className="sx-biz-actions"><button className="btn s g" onClick={()=>setDetail(b)}>Review</button><button className="btn s" disabled={busy===b.id} onClick={()=>action(b.id,{approve:true})}>Approve & verify</button></div></div>)}{!pending.length&&<p className="mut">All applications have been reviewed.</p>}</section>}

        {tab==='Users'&&(!d.users?<Loading/>:<><div className="card sx-toolbar"><input placeholder="Search accounts…" value={q} onChange={e=>setQ(e.target.value)} aria-label="Search accounts"/><Export onClick={()=>csv('users',d.users,[['Email','email'],['Role','role'],['Business','businessName'],['Status','status'],['Created',u=>day(u.createdAt)]])}/></div>
          <Table head={['Email','Role','Business','Created','Status','Action']} empty={!d.users.length&&'No accounts.'}>{d.users.filter(u=>(u.email+' '+u.businessName).toLowerCase().includes(q.toLowerCase())).slice(0,limit).map(u=><tr key={u.id}><td>{u.email}</td><td>{u.role}</td><td>{u.businessName||'—'}<small>{u.businessStatus}</small></td><td>{day(u.createdAt)}</td><td><Pill s={u.status}/></td><td>{u.role==='super'?'Protected':<div className="row"><button className={'btn s '+(u.status==='suspended'?'':'d')} onClick={()=>act(u.id,()=>api('super/users/'+u.id,'POST',{status:u.status==='suspended'?'active':'suspended'}),'users')}>{u.status==='suspended'?'Reactivate':'Suspend'}</button><button className="btn s d" onClick={async()=>{const v=await ask('Permanent account deletion. Type DELETE to remove '+u.email+'. Any linked business will be suspended.',{mode:'delete'});if(v==='DELETE')act('del-'+u.id,()=>api('super/users/'+u.id,'DELETE',{confirmation:'DELETE'}),'users')}}>Delete</button></div>}</td></tr>)}</Table><More n={d.users.length}/></>)}

        {tab==='Bookings'&&(!d.bookings?<Loading/>:<><div className="card sx-toolbar"><input placeholder="Search business, customer, phone or service…" value={q} onChange={e=>setQ(e.target.value)} aria-label="Search bookings"/><span className="mut">latest {d.bookings.length}</span><Export onClick={()=>csv('bookings',d.bookings,[['Date','date'],['Time','time'],['Business','businessName'],['Customer','customerName'],['Phone','phone'],['Service','serviceName'],['Amount','price'],['Status','status']])}/></div>
          <Table head={['Date','Business','Customer','Service','Amount','Status','Change']}>{d.bookings.filter(b=>((b.businessName||'')+(b.customerName||'')+(b.phone||'')+(b.serviceName||'')).toLowerCase().includes(q.toLowerCase())).slice(0,limit).map(b=><tr key={b.id}><td>{b.date}<small>{b.time}</small></td><td>{b.businessName}</td><td>{b.customerName}<small>{b.phone}</small></td><td>{b.serviceName}</td><td>{money(b.price)}</td><td><Pill s={b.status}/></td><td><select defaultValue={b.status} aria-label="Change status" onChange={e=>act(b.id,()=>api('super/bookings/'+b.id+'/status','POST',{status:e.target.value}),'bookings')}>{['pending','confirmed','completed','cancelled','rejected'].map(x=><option key={x}>{x}</option>)}</select></td></tr>)}</Table><More n={d.bookings.length}/></>)}

        {tab==='Payments'&&(!d.payments?<Loading/>:<><div className="card sx-toolbar"><span className="mut">{d.payments.length} records · {money(d.payments.filter(p=>p.status==='SUCCESSFUL').reduce((n,p)=>n+(Number(p.amount)||0),0))} successful</span><Export onClick={()=>csv('payments',d.payments,[['Transaction','transId'],['Business ID','bizId'],['Amount','amount'],['Months','months'],['Status','status'],['Created',p=>dt(p.createdAt)]])}/></div>
          <Table head={['Transaction','Business','Amount','Months','Status','Created']} empty={!d.payments.length&&'No payment records found.'}>{d.payments.slice(0,limit).map((p,i)=><tr key={p.transId||i}><td>{p.transId}</td><td>{(bs.find(b=>b.id===p.bizId)||{}).name||p.bizId}</td><td>{money(p.amount)}</td><td>{p.months}</td><td><Pill s={p.status}/></td><td>{dt(p.createdAt)}</td></tr>)}</Table><More n={d.payments.length}/></>)}

        {tab==='Reviews'&&(!d.reviews?<Loading/>:<section className="card"><div className="sx-card-head"><h2>Moderation queue</h2><span className="mut">{d.reviews.filter(r=>r.status==='pending').length} awaiting</span></div>{d.reviews.map(r=><div className="sx-review" key={r.id}><div><b>{r.businessName}</b> <span className="sx-stars">{'★'.repeat(r.rating||0)}</span><small>{r.name} · {dt(r.createdAt)}</small><p>{r.comment}</p></div><div className="sx-review-actions"><Pill s={r.status}/><button className="btn s" disabled={r.status==='approved'} onClick={()=>act('rv'+r.id,()=>api('super/reviews/'+r.id+'/status','POST',{bizId:r.bizId,status:'approved'}),'reviews')}>Approve</button><button className="btn s d" disabled={r.status==='rejected'} onClick={()=>act('rv'+r.id,()=>api('super/reviews/'+r.id+'/status','POST',{bizId:r.bizId,status:'rejected'}),'reviews')}>Reject</button></div></div>)}{!d.reviews.length&&<p className="mut">No reviews have been submitted.</p>}</section>)}

        {tab==='Announcements'&&<div className="sx-cols">
          <form className="card sx-form" onSubmit={send}><div className="sx-card-head"><h2>New announcement</h2></div><p className="mut">Shows in each business dashboard as a live alert and notification, and can also be emailed.</p>
            <label htmlFor="bc-title">Title</label><input id="bc-title" value={bc.title} maxLength={100} onChange={e=>setBc({...bc,title:e.target.value})} required/>
            <label htmlFor="bc-body">Message</label><textarea id="bc-body" rows={5} value={bc.body} maxLength={1000} onChange={e=>setBc({...bc,body:e.target.value})} required/>
            <label htmlFor="bc-aud">Send to</label><select id="bc-aud" value={bc.audience} onChange={e=>setBc({...bc,audience:e.target.value})}>{[['active','Active businesses'],['all','All businesses (not suspended)'],['trial','Businesses on trial'],['paying','Paying businesses'],['expiring','Ending within 7 days'],['pending','Pending applications']].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select>
            <label className="sx-check"><input type="checkbox" checked={bc.email} onChange={e=>setBc({...bc,email:e.target.checked})}/> Also send by email</label>
            <button className="btn" disabled={busy==='broadcast'}><Send size={16}/>{busy==='broadcast'?'Sending…':'Send announcement'}</button></form>
          <section className="card"><div className="sx-card-head"><h2>History</h2></div>{!d.broadcasts?<p className="mut">Loading…</p>:d.broadcasts.length?d.broadcasts.map(x=><div className="sx-audit" key={x.id}><b>{x.title}</b><span>{x.body}</span><small>{x.audience} · {x.recipients} businesses{x.email?` · ${x.emailed} emailed`:''} · {dt(x.createdAt)}</small></div>):<p className="mut">No announcements sent yet.</p>}</section></div>}

        {tab==='System'&&(!d.system?<Loading/>:<>
          <div className="sx-kpis four">{[['Database',d.system.db.ok?`Online · ${d.system.db.ms} ms`:'Unreachable',d.system.db.ok],['Email',d.system.emailConfigured?'Configured':'Not configured',d.system.emailConfigured],['Daily job',d.system.lastCron?`Ran ${dt(d.system.lastCron.at)}`:'No run recorded yet',!!d.system.lastCron],['Auth secret',d.system.jwtOk?'Strong':'Too short',d.system.jwtOk]].map(([k,v,ok])=><div className={'card sx-kpi '+(ok?'good':'hot')} key={k}><span>{k}</span><b className="sx-small">{v}</b></div>)}</div>
          <section className="card" style={{marginBottom:16}}>
            <div className="sx-card-head"><h2>Daily job</h2></div>
            <p className="mut" style={{marginTop:0}}>Runs every day at 07:00 UTC: tomorrow's booking reminders, Monday traffic summaries and database cleanup. Run it now to test it.</p>
            <button className="btn" disabled={busy==='dailyjob'} onClick={runJob}><Clock size={16}/> {busy==='dailyjob'?'Running…':'Run daily job now'}</button>
            {jobResult&&<p role="status" className="ok" style={{marginTop:10}}>Done: {jobResult.sent} reminder(s) sent, {jobResult.digests} weekly summar{jobResult.digests===1?'y':'ies'} sent.{jobResult.warnings&&jobResult.warnings.length?' Warnings: '+jobResult.warnings.join(' | '):''}</p>}
          </section>
          <div className="sx-cols"><section className="card"><div className="sx-card-head"><h2>Environment</h2></div><div className="sx-env">{Object.entries(d.system.env).map(([k,v])=><span key={k} className={v?'ok':'bad'}>{v?'✓':'✗'} {k}</span>)}</div><p className="mut">Only presence is shown. Values are never displayed.</p></section>
            <section className="card"><div className="sx-card-head"><h2>Email delivery</h2></div><button className="btn" disabled={busy==='testmail'} onClick={testEmail}><Send size={16}/>{busy==='testmail'?'Sending…':'Send a test email to me'}</button>{[['Last email error',d.system.lastEmailError],['Last API error',d.system.lastApiError],['Last AI error',d.system.lastAiError]].map(([k,v])=><div className="sx-err" key={k}><b>{k}</b>{v?<><span>{v.message||v.error||JSON.stringify(v).slice(0,260)}</span><small>{dt(v.at)}</small></>:<span className="mut">None recorded</span>}</div>)}</section></div></>)}

        {tab==='Audit log'&&<section className="card"><div className="sx-card-head"><h2>Security and activity history</h2><Export onClick={()=>csv('audit',o.audit||[],[['When',a=>dt(a.at)],['Actor','by'],['Action','action'],['Detail','detail']])}/></div><input placeholder="Filter action, actor or detail…" value={q} onChange={e=>setQ(e.target.value)} aria-label="Filter audit log"/>{(o.audit||[]).filter(a=>((a.action||'')+(a.by||'')+(a.detail||'')).toLowerCase().includes(q.toLowerCase())).map((a,i)=><div className="sx-audit" key={i}><b>{a.action}</b><span>{a.detail}</span><small>{a.by} · {dt(a.at)}</small></div>)}</section>}

        {tab==='Settings'&&<form onSubmit={saveSettings}><fieldset disabled={!!busy} className="card sx-form"><div className="sx-card-head"><h2>Platform settings</h2></div><p className="mut">Stored in Firebase. Secrets stay in Vercel environment variables and are never shown here.</p>
          <label className="sx-check"><input type="checkbox" checked={!!settings.maintenance} onChange={e=>setSettings({...settings,maintenance:e.target.checked})}/> Maintenance mode (temporarily restrict public and owner access)</label>
          <label className="sx-check"><input type="checkbox" checked={settings.publicRegistration!==false} onChange={e=>setSettings({...settings,publicRegistration:e.target.checked})}/> Allow new business applications</label>
          <div className="sx-fields"><div><label htmlFor="s-trial">Default trial days</label><input id="s-trial" required type="number" min="0" max="90" value={settings.defaultTrialDays??7} onChange={e=>setSettings({...settings,defaultTrialDays:e.target.value})}/></div><div><label htmlFor="s-price">Monthly plan price (XAF)</label><input id="s-price" required max="10000000" type="number" min="0" value={settings.monthlyPriceXaf??5000} onChange={e=>setSettings({...settings,monthlyPriceXaf:e.target.value})}/></div><div><label htmlFor="s-mail">Support email</label><input id="s-mail" type="email" maxLength={160} value={settings.supportEmail||''} onChange={e=>setSettings({...settings,supportEmail:e.target.value})}/></div></div>
          <button className="btn" type="submit">{busy==='settings'?'Saving…':'Save platform settings'}</button></fieldset></form>}
      </main>
    </div>

    {detail&&<div className="sx-backdrop" onClick={()=>setDetail(null)}><section className="sx-modal card" role="dialog" aria-modal="true" aria-label="Business details" onClick={e=>e.stopPropagation()}>
      <div className="sx-card-head"><h2>{detail.name}</h2><button className="btn s g" onClick={()=>setDetail(null)}>Close</button></div>
      <div className="sx-biz-title"><Pill s={detail.status}/>{detail.verified&&<span className="sx-chip ok">✓ Verified</span>}<span className={'sx-chip '+subscription(detail)[2]}>{subscription(detail)[0]} · {subscription(detail)[1]}</span></div>
      <div className="sx-sum">{summary?[['Bookings',summary.bookings],['Active',summary.active],['Paid revenue',money(summary.paidRevenue)],['Views (30d)',summary.views30],['Last booking',summary.lastBookingAt?day(summary.lastBookingAt):'—'],['Registered',day(detail.createdAt)]].map(([k,v])=><span key={k}>{k}<b>{v}</b></span>):<span>Loading stats…</span>}</div>
      <div className="sx-fields"><div><label>Business name</label><input value={detail.name||''} onChange={e=>setDetail({...detail,name:e.target.value})}/></div><div><label>Category</label><input value={detail.category||''} onChange={e=>setDetail({...detail,category:e.target.value})}/></div><div><label>Owner name</label><input value={detail.ownerName||''} onChange={e=>setDetail({...detail,ownerName:e.target.value})}/></div><div><label>Contact email</label><input value={detail.email||''} onChange={e=>setDetail({...detail,email:e.target.value})}/></div><div><label>Phone</label><input value={detail.phone||''} onChange={e=>setDetail({...detail,phone:e.target.value})}/></div><div><label>Address</label><input value={detail.address||''} onChange={e=>setDetail({...detail,address:e.target.value})}/></div><div className="full"><label>Description</label><textarea rows={3} value={detail.description||''} onChange={e=>setDetail({...detail,description:e.target.value})}/></div></div>
      <button className="btn s" disabled={!!busy} onClick={()=>action(detail.id,{name:detail.name,category:detail.category,ownerName:detail.ownerName,email:detail.email,phone:detail.phone,address:detail.address,description:detail.description})}>Save details</button>
      <div className="sx-actions"><button className="btn s" onClick={()=>action(detail.id,{approve:true})}>Approve & verify</button><button className="btn s g" onClick={()=>action(detail.id,{revokeVerification:true})}>Revoke verification</button><button className="btn s g" onClick={async()=>{const n=await ask('Number of trial days to add',{mode:'number',danger:false,limit:365});if(n)action(detail.id,{addTrialDays:Number(n)})}}>Extend trial</button><button className="btn s g" onClick={async()=>{const n=await ask('Number of paid months to add',{mode:'number',danger:false,limit:120});if(n)action(detail.id,{addMonths:Number(n)})}}>Extend subscription</button><a className="btn s g" href={'/b/'+detail.slug} target="_blank" rel="noreferrer"><Eye size={14}/>Public page</a><button className="btn s d" onClick={()=>removeBusiness(detail)}>Delete permanently</button></div>
    </section></div>}
  </div>;
}

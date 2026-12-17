import {useState,useEffect} from 'react';
import {CalendarDays, CalendarCheck, Users, Wallet, ArrowRight, CalendarClock, MessagesSquare, Sparkles, ChevronRight, MailOpen, Eye, Clock, CalendarPlus} from 'lucide-react';
import {useLang} from '@/components/i18n';
import {api,xaf} from '@/lib/client';
import {weekFrom} from '@/lib/agenda';
import ShareLink from './ShareLink';

function Agenda({stats,open}) {
  const {lang,t} = useLang();
  const [day,setDay] = useState(stats.today);
  const format = (key,options)=>new Date(key+'T00:00:00Z').toLocaleDateString(lang,{...options,timeZone:'UTC'});
  const rows = stats.agenda.filter(b=>b.date===day);
  return <section className="card agenda">
    <div className="panel-title">
      <h2>{t('Schedule')}</h2>
      <button className="inline-action" onClick={()=>open('Staff & Calendar',{date:day})}>
        {t('Open calendar')} <ArrowRight size={16}/>
      </button>
    </div>
    <div className="week-strip">
      {weekFrom(stats.today).map(key=><button key={key} aria-pressed={key===day}
        aria-label={format(key,{dateStyle:'full'})} onClick={()=>setDay(key)}>
        {format(key,{weekday:'short'})}
        <b>{Number(key.slice(-2))}</b>
        <i className={stats.agenda.some(b=>b.date===key)?'occupied':''}/>
      </button>)}
    </div>
    <div className="agenda-date">
      <strong>{day===stats.today && t('Today')+' · '}{format(day,{day:'numeric',month:'long'})}</strong>
      <span>{rows.length} {t(rows.length===1?'appointment':'appointments')}</span>
    </div>
    {rows.map(b=><div className="agenda-row" key={b.id}>
      <time>{b.time}</time>
      <div><b>{b.customerName}</b><small>{b.serviceName}</small></div>
      <span className={'pill '+b.status}>{t(b.status)}</span>
    </div>)}
    {!rows.length&&<div className="empty-day">
      <CalendarClock size={30}/><b>{t('No appointments.')}</b>
      <button className="inline-action" onClick={()=>open('Bookings',{add:true,date:day})}>
        <CalendarPlus size={16}/>{t('Add booking')}
      </button>
    </div>}
  </section>;
}

export default function Overview({open,biz,aiOnline}) {
  const {lang,t} = useLang();
  const [stats,setStats] = useState(null);
  const [error,setError] = useState(false);
  const [attempt,setAttempt] = useState(0);
  useEffect(()=>{
    let current=true;
    api('stats').then(data=>{if(current)setStats(data)}).catch(()=>{if(current)setError(true)});
    return ()=>{current=false};
  },[attempt]);

  if(error)return <div className="card" role="alert">{t('Could not load your overview.')} <button className="btn s g" onClick={()=>{setError(false);setAttempt(attempt+1)}}>{t('Try again')}</button></div>;
  if(!stats)return <div className="card" role="status">{t('Loading…')}</div>;
  const date = new Date(stats.today+'T00:00:00Z').toLocaleDateString(lang,{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
  const metrics = [
    [CalendarDays,'Total bookings',stats.bookings,stats.completed+' '+t('completed'),'Bookings'],
    [CalendarCheck,'Upcoming',stats.upcoming,stats.pending+' '+t('pending'),'Bookings'],
    [Wallet,'Booking value',xaf(stats.revenue),t('Confirmed & completed'),'Bookings'],
    [Users,'Customers',stats.customers,t('All customers'),'Customers']
  ];
  const actions = [
    [Clock,'Pending requests',stats.pending,'Bookings',{filter:'pending'}],
    [MessagesSquare,'Unread chats',stats.unreadMessages,'Messages'],
    [MailOpen,'Need attention',stats.needsAttention,'Messages']
  ];
  const assistant = biz.ai || {};
  return <>
    <div className="overview-title">
      <div><h1>{t('Overview')}</h1><p>{date}</p></div>
      <button className="btn" onClick={()=>open('Bookings',{add:true,date:stats.today})}>
        <CalendarPlus size={18}/>{t('Add booking')}
      </button>
    </div>
    <ShareLink biz={biz}/>
    <div className="metric-grid">
      {metrics.map(([Icon,name,value,note,destination])=><button key={name} className="card metric" onClick={()=>open(destination)}>
        <span><i><Icon size={18}/></i>{t(name)}</span>
        <b>{value}</b>
        <small>{note}</small>
      </button>)}
    </div>
    <div className="overview-grid">
      <Agenda stats={stats} open={open}/>
      <div className="overview-side">
        <section className="card ai-summary">
          <div className="panel-title">
            <h2><Sparkles size={19}/>{t('AI Assistant')}</h2>
            <span>{t(assistant.enabled===false?'Off':!aiOnline?'FAQ only':'Enabled')}</span>
          </div>
          <div className="ai-figures">
            <div><b>{stats.aiBookings}</b>{t('Booked by AI')}</div>
            <div><b>{assistant.faqs?.length||0}</b>{t('Saved replies')}</div>
          </div>
          <button className="inline-action" onClick={()=>open('AI Assistant')}>{t('Manage assistant')}<ArrowRight size={16}/></button>
        </section>
        <section className="card inbox-summary">
          <h2>{t('To review')}</h2>
          {actions.map(([Icon,label,count,tab,options])=><button key={label} onClick={()=>open(tab,options)}>
            <Icon size={17}/>{t(label)}<b className={count?'has-items':''}>{count}</b><ChevronRight size={15}/>
          </button>)}
        </section>
      </div>
    </div>
    <div className="overview-foot">
      <span><Eye size={16}/>{t('Page visits today')} <b>{stats.pageVisitsToday}</b></span>
      <button className="inline-action" onClick={()=>open('Bookings',{filter:'cancelled'})}>{t('Cancelled')} <b>{stats.cancelled}</b></button>
    </div>
  </>;
}

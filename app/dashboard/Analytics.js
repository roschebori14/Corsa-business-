import {useState,useEffect} from 'react';
import {Eye,Users,CalendarCheck,CalendarDays,Percent,Globe,Smartphone,Monitor} from 'lucide-react';
import {useLang} from '@/components/i18n';
import {api} from '@/lib/client';

const SOURCE_LABEL={direct:'Direct or link',google:'Search engines',facebook:'Facebook',instagram:'Instagram',whatsapp:'WhatsApp',tiktok:'TikTok',x:'X (Twitter)',linkedin:'LinkedIn',corsa_directory:'CORSA directory',other:'Other websites'};

function Chart({series,t,lang}){
  const W=640,H=200,pad={l:34,r:8,t:12,b:26};
  const max=Math.max(4,...series.map(d=>d.views));
  const nice=Math.ceil(max/4)*4;
  const bw=(W-pad.l-pad.r)/series.length;
  const x=i=>pad.l+i*bw+bw/2,y=v=>pad.t+(H-pad.t-pad.b)*(1-v/nice);
  const label=k=>new Date(k+'T00:00:00Z').toLocaleDateString(lang,{day:'numeric',month:'short',timeZone:'UTC'});
  const every=Math.ceil(series.length/6);
  const line=series.map((d,i)=>`${i?'L':'M'}${x(i).toFixed(1)} ${y(d.unique).toFixed(1)}`).join(' ');
  const total=series.reduce((n,d)=>n+d.views,0);
  return <figure className="an-chart"><svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t('Daily page views and unique visitors')+': '+total}>
    {[0,1,2,3,4].map(i=>{const v=nice/4*i;return <g key={i}><line x1={pad.l} x2={W-pad.r} y1={y(v)} y2={y(v)} stroke="#e3ecea"/><text x={pad.l-6} y={y(v)+4} textAnchor="end" fontSize="10" fill="#738588">{v}</text></g>})}
    {series.map((d,i)=><rect key={d.date} x={x(i)-Math.max(1.5,bw*.32)} width={Math.max(3,bw*.64)} y={y(d.views)} height={Math.max(0,H-pad.b-y(d.views))} rx="2" fill="#7ccdb8"><title>{label(d.date)}: {d.views} {t('views')}, {d.unique} {t('visitors')}</title></rect>)}
    <path d={line} fill="none" stroke="#08786a" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round"/>
    {series.map((d,i)=>i%every===0&&<text key={d.date} x={x(i)} y={H-8} textAnchor="middle" fontSize="10" fill="#738588">{label(d.date)}</text>)}
  </svg>
  <figcaption><span><i className="an-key bar"/>{t('Page views')}</span><span><i className="an-key line"/>{t('Unique visitors')}</span></figcaption></figure>;
}

export default function Analytics({biz}){
  const {lang,t}=useLang();
  const [days,setDays]=useState(30),[data,setData]=useState(null),[error,setError]=useState(false);
  useEffect(()=>{
    let live=true;setData(null);setError(false);
    api('analytics?days='+days).then(r=>{if(live)setData(r)}).catch(e=>{if(live)setError(String(e?.message||'error').slice(0,140))});
    return ()=>{live=false};
  },[days]);
  if(error)return <div className="card" role="alert">{t('Could not load your analytics.')} {typeof error==='string'&&<small className="mut">({error})</small>} <button className="btn s g" onClick={()=>{setError(false);setData(null);api('analytics?days='+days).then(setData).catch(e=>setError(String(e?.message||'error').slice(0,140)))}}>{t('Try again')}</button></div>;
  if(!data)return <div className="card" role="status">{t('Loading…')}</div>;
  const tot=data.totals,srcTotal=data.sources.reduce((n,s)=>n+s.count,0)||1,devTotal=(data.devices.mobile||0)+(data.devices.desktop||0)||1;
  const metrics=[[Eye,'Page views',tot.views],[Users,'Unique visitors',tot.unique],[CalendarDays,'Booking starts',tot.bookingStarts],[CalendarCheck,'Online bookings',tot.bookings],[Percent,'Visitors who booked',tot.conversion+'%']];
  return <div className="an">
    <div className="an-bar"><p className="mut">{t('Visits to your public page')}{biz?.slug&&<> · <a href={'/b/'+biz.slug} target="_blank" rel="noreferrer">/b/{biz.slug}</a></>}</p>
      <div className="an-range" role="group" aria-label={t('Time range')}>{[7,30,90].map(n=><button key={n} aria-pressed={days===n} className={days===n?'on':''} onClick={()=>setDays(n)}>{n} {t('days')}</button>)}</div></div>
    <div className="an-metrics">{metrics.map(([Icon,label,value])=><div className="card an-metric" key={label}><span><Icon size={16} aria-hidden="true"/>{t(label)}</span><b>{value}</b></div>)}</div>
    <section className="card"><div className="panel-title"><h2>{t('Traffic over time')}</h2></div>
      {tot.views===0?<p className="mut an-empty">{t('No visits recorded yet. Share your public link to start seeing traffic here.')}</p>:<Chart series={data.series} t={t} lang={lang}/>}</section>
    <div className="an-two">
      <section className="card"><div className="panel-title"><h2><Globe size={17} aria-hidden="true"/> {t('Where visitors come from')}</h2></div>
        {data.sources.length?<ul className="an-list">{data.sources.map(s=><li key={s.name}><span>{t(SOURCE_LABEL[s.name]||'Other websites')}</span><div><i style={{width:Math.max(4,Math.round(s.count/srcTotal*100))+'%'}}/></div><b>{s.count}</b></li>)}</ul>:<p className="mut">{t('No data yet.')}</p>}</section>
      <section className="card"><div className="panel-title"><h2>{t('Devices')}</h2></div>
        <ul className="an-list">{[['mobile',Smartphone,'Mobile'],['desktop',Monitor,'Desktop']].map(([k,Icon,label])=><li key={k}><span><Icon size={15} aria-hidden="true"/> {t(label)}</span><div><i style={{width:Math.max(tot.views?4:0,Math.round((data.devices[k]||0)/devTotal*100))+'%'}}/></div><b>{data.devices[k]||0}</b></li>)}</ul>
        <p className="mut an-foot">{t('Contact clicks')}: <b>{tot.contactClicks}</b></p></section>
    </div></div>;
}

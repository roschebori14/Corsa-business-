import {useEffect,useRef,useState} from 'react';
import {Bell,X} from 'lucide-react';
import {api} from '@/lib/client';
import {useLang} from '@/components/i18n';

// Polls for new notifications while the dashboard is open and surfaces them immediately:
// an in-page toast, a short chime, the tab title count and (when allowed) a system notification.
const POLL_MS=10000;
function chime(){
  try{
    const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)return;
    const ctx=new Ctx(),now=ctx.currentTime;
    [660,880].forEach((f,i)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=f;o.connect(g);g.connect(ctx.destination);
      g.gain.setValueAtTime(.0001,now+i*.16);g.gain.exponentialRampToValueAtTime(.15,now+i*.16+.02);g.gain.exponentialRampToValueAtTime(.0001,now+i*.16+.3);o.start(now+i*.16);o.stop(now+i*.16+.32)});
    setTimeout(()=>ctx.close().catch(()=>{}),900);
  }catch{}
}
export default function LiveAlerts({enabled,onUnread,onOpen}){
  const {t}=useLang();
  const seen=useRef(null),baseTitle=useRef(''),[toasts,setToasts]=useState([]);
  useEffect(()=>{
    if(!enabled)return;
    baseTitle.current=document.title.replace(/^\(\d+\)\s/,'');
    let live=true;
    const poll=async()=>{
      try{
        const rows=await api('notifications');if(!live)return;
        const unread=rows.filter(x=>!x.read);
        onUnread(unread.length);
        document.title=(unread.length?`(${unread.length}) `:'')+baseTitle.current;
        if(seen.current===null){seen.current=new Set(rows.map(x=>x.id));return} // first load: no toasts for old items
        const fresh=unread.filter(x=>!seen.current.has(x.id));
        rows.forEach(x=>seen.current.add(x.id));
        if(!fresh.length)return;
        chime();
        setToasts(cur=>[...fresh.slice(0,3).map(x=>({id:x.id,title:x.title,body:x.body})),...cur].slice(0,4));
        if(document.hidden&&'Notification' in window&&Notification.permission==='granted'){
          try{const n=new Notification(fresh[0].title,{body:fresh[0].body,tag:'corsa-live'});n.onclick=()=>{window.focus();onOpen();n.close()}}catch{}
        }
      }catch{}
    };
    poll();
    const timer=setInterval(poll,POLL_MS),vis=()=>{if(!document.hidden)poll()};
    document.addEventListener('visibilitychange',vis);window.addEventListener('focus',vis);
    return ()=>{live=false;clearInterval(timer);document.removeEventListener('visibilitychange',vis);window.removeEventListener('focus',vis);document.title=baseTitle.current};
  },[enabled]);
  useEffect(()=>{if(!toasts.length)return;const id=setTimeout(()=>setToasts(c=>c.slice(0,-1)),9000);return ()=>clearTimeout(id)},[toasts]);
  return <div className="live-toasts" aria-live="polite" aria-atomic="false">{toasts.map(x=><div className="live-toast" role="status" key={x.id}>
    <button type="button" className="live-toast-main" onClick={()=>{onOpen();setToasts(c=>c.filter(y=>y.id!==x.id))}}><Bell size={18} aria-hidden="true"/><span><b>{x.title}</b><small>{x.body}</small></span></button>
    <button type="button" className="live-toast-x" aria-label={t('Dismiss')} onClick={()=>setToasts(c=>c.filter(y=>y.id!==x.id))}><X size={16} aria-hidden="true"/></button></div>)}</div>;
}

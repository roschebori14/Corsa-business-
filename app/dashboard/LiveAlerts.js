import {useEffect,useRef} from 'react';
import {api} from '@/lib/client';
import {useFeedback} from '@/components/Feedback';

// Polls for new notifications while the dashboard is open and surfaces them immediately:
// Background device notifications are handled by the push service worker only.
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
  const {notify}=useFeedback();
  const seen=useRef(null),baseTitle=useRef('');
  useEffect(()=>{
    if(!enabled)return;
    baseTitle.current=document.title.replace(/^\(\d+\)\s/,'');
    let live=true,polling=false;
    const poll=async()=>{
      if(polling)return;
      polling=true;
      try{
        const rows=await api('notifications');if(!live)return;
        const unread=rows.filter(x=>!x.read);
        onUnread(unread.length);
        document.title=(unread.length?`(${unread.length}) `:'')+baseTitle.current;
        if(seen.current===null){seen.current=new Set(rows.map(x=>x.id));return} // first load: no toasts for old items
        const fresh=unread.filter(x=>!seen.current.has(x.id));
        seen.current=new Set(rows.map(x=>x.id));
        if(!fresh.length)return;
        if(!document.hidden)chime();
        for(const item of fresh.slice(0,3).reverse()){
          notify(item.body,'update',{title:item.title,open:onOpen});
        }
      }catch{/* Retry on the next poll. */}
      finally{polling=false}
    };
    poll();
    const timer=setInterval(poll,POLL_MS),vis=()=>{if(!document.hidden)poll()};
    document.addEventListener('visibilitychange',vis);window.addEventListener('focus',vis);
    return ()=>{live=false;clearInterval(timer);document.removeEventListener('visibilitychange',vis);window.removeEventListener('focus',vis);document.title=baseTitle.current};
  },[enabled,notify,onUnread]);
  return null;
}

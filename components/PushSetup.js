'use client';
import {useEffect,useState} from 'react';
import {api} from '@/lib/client';
import {useLang} from '@/components/i18n';
function decodeKey(value){
  const pad='='.repeat((4-value.length%4)%4),base=(value+pad).replace(/-/g,'+').replace(/_/g,'/');
  return Uint8Array.from(atob(base),c=>c.charCodeAt(0));
}
export default function PushSetup(){
  const {t}=useLang();
  const [status,setStatus]=useState({configured:false,subscriptions:0}),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
  async function refresh(){try{const r=await api('push/status');setStatus(r)}catch{}}
  const [iosHint,setIosHint]=useState(false);
  useEffect(()=>{refresh();const ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);const standalone=window.matchMedia?.('(display-mode: standalone)').matches||navigator.standalone;setIosHint(ios&&!standalone)},[]);
  async function enable(){
    setBusy(true);setMessage('');
    try{
      if(!('serviceWorker'in navigator)||!('PushManager'in window)||!('Notification'in window))throw new Error(t('This browser does not support Web Push notifications.'));
      const config=await api('push/vapid-public');if(!config.configured||!config.publicKey)throw new Error(t('Push notifications are not configured by CORSA yet.'));
      const permission=await Notification.requestPermission();if(permission!=='granted')throw new Error(t('Notification permission was not granted.'));
      const registration=await navigator.serviceWorker.register('/sw.js');
      let subscription=await registration.pushManager.getSubscription();
      if(!subscription)subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:decodeKey(config.publicKey)});
      await api('push/subscription','POST',{subscription:subscription.toJSON()});
      setMessage(t('This device is subscribed to business alerts.'));await refresh();
    }catch(e){setMessage(e.message||t('Could not enable notifications.'))}
    finally{setBusy(false)}
  }
  async function disable(){
    setBusy(true);setMessage('');
    try{
      const registration=await navigator.serviceWorker.getRegistration('/sw.js'),subscription=await registration?.pushManager.getSubscription();
      if(subscription){await api('push/subscription','DELETE',{endpoint:subscription.endpoint});await subscription.unsubscribe();}
      setMessage(t('This device has been unsubscribed.'));await refresh();
    }catch(e){setMessage(e.message||t('Could not disable notifications.'))}
    finally{setBusy(false)}
  }
  return <section className="card" style={{marginBottom:16}}>
    <div className="row" style={{justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:12}}>
      <div><h3 style={{margin:'0 0 5px'}}>{t('Browser notifications')}</h3><p className="mut" style={{margin:0}}>{t('Get booking, message and account alerts on this device, even when CORSA is not open.')}</p></div>
      <div className="row" style={{flexWrap:'wrap'}}><button className="btn s" disabled={busy||!status.configured} onClick={enable}>{busy?t('Please wait…'):t('Enable on this device')}</button><button className="btn s g" disabled={busy} onClick={disable}>{t('Disable')}</button></div>
    </div>
    {!status.configured&&<p className="mut" role="status">{t('VAPID keys still need to be configured in the deployment environment.')}</p>}
    {status.configured&&<p className="mut">{status.subscriptions||0} {t('device subscription(s) registered.')}</p>}
    {iosHint&&<p className="mut" role="note">{t('On iPhone and iPad, alerts only work after you add CORSA to your Home Screen (Share, then Add to Home Screen) and open it from the new icon. Requires iOS 16.4 or newer.')}</p>}
    {message&&<p role="status" className="mut">{message}</p>}
  </section>;
}

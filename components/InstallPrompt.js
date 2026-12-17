'use client';
import {useEffect,useState} from 'react';
import {usePathname} from 'next/navigation';
import {Share2,Plus,Download,X} from 'lucide-react';
import {useLang} from '@/components/i18n';

// "Add to Home Screen" helper. iOS Safari has no install API, so we show clear steps;
// Chrome/Android gets a one-tap install button via beforeinstallprompt.
const KEY='corsa-install-dismissed',SNOOZE=14*86400000,SHOW_ON=['/','/fr','/dashboard','/account'];
const isStandalone=()=>window.matchMedia?.('(display-mode: standalone)').matches||navigator.standalone===true;
export default function InstallPrompt(){
  const {t}=useLang(),path=usePathname();
  const [mode,setMode]=useState(''),[deferred,setDeferred]=useState(null);
  useEffect(()=>{
    if(!SHOW_ON.includes(path)||isStandalone())return setMode('');
    try{if(Date.now()-Number(localStorage.getItem(KEY)||0)<SNOOZE)return}catch{}
    const ua=navigator.userAgent,ios=/iphone|ipad|ipod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
    const inApp=/FBAN|FBAV|Instagram|Line\/|MicroMessenger|TikTok|Snapchat|; wv\)/i.test(ua);
    let timer;
    if(ios)timer=setTimeout(()=>setMode(inApp?'ios-inapp':'ios'),4000);
    const onPrompt=e=>{e.preventDefault();setDeferred(e);timer=setTimeout(()=>setMode('android'),4000)};
    const onInstalled=()=>{setMode('');setDeferred(null)};
    window.addEventListener('beforeinstallprompt',onPrompt);window.addEventListener('appinstalled',onInstalled);
    return ()=>{clearTimeout(timer);window.removeEventListener('beforeinstallprompt',onPrompt);window.removeEventListener('appinstalled',onInstalled)};
  },[path]);
  if(!mode)return null;
  const close=()=>{try{localStorage.setItem(KEY,String(Date.now()))}catch{}setMode('')};
  async function install(){
    if(!deferred)return;
    deferred.prompt();await deferred.userChoice.catch(()=>{});setDeferred(null);close();
  }
  return <aside className="install-sheet only-browser" role="dialog" aria-labelledby="install-title">
    <button className="install-x" aria-label={t('Dismiss')} onClick={close}><X size={18}/></button>
    <div className="install-head"><img src="/apple-touch-icon.png" alt="" width="48" height="48"/><div><b id="install-title">{t('Add CORSA to your Home Screen')}</b><small>{t('Open it like an app, full screen and one tap away.')}</small></div></div>
    {mode==='android'&&<button className="btn" onClick={install}><Download size={17}/>{t('Install app')}</button>}
    {mode==='ios'&&<ol className="install-steps"><li><span><Share2 size={16}/></span>{t('Tap the Share button in Safari.')}</li><li><span><Plus size={16}/></span>{t('Choose “Add to Home Screen”, then tap Add.')}</li></ol>}
    {mode==='ios-inapp'&&<p className="install-note">{t('Open this page in Safari first: tap the menu (… or the compass icon) and choose “Open in Safari”. Then use Share, Add to Home Screen.')}</p>}
  </aside>;
}

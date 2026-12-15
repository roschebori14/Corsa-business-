'use client';
import {useEffect} from 'react';
import {usePathname} from 'next/navigation';

export default function TawkSupport(){
  const pathname=usePathname();
  useEffect(()=>{
    const allowed=pathname==='/'||pathname==='/fr';
    if(!allowed){
      if(window.Tawk_API&&typeof window.Tawk_API.hideWidget==='function')window.Tawk_API.hideWidget();
      return;
    }
    if(window.Tawk_API&&typeof window.Tawk_API.showWidget==='function')window.Tawk_API.showWidget();
    if(document.getElementById('corsa-tawk-widget'))return;
    window.Tawk_API=window.Tawk_API||{};
    window.Tawk_LoadStart=new Date();
    const script=document.createElement('script');
    script.id='corsa-tawk-widget';
    script.async=true;
    script.src='https://embed.tawk.to/6b21802ca176bc43c45d2225/default';
    script.charset='UTF-8';
    script.setAttribute('crossorigin','*');
    document.body.appendChild(script);
  },[pathname]);
  return null;
}

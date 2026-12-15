'use client';
import {useEffect} from 'react';
import {usePathname} from 'next/navigation';

export default function TawkSupport(){
  const pathname=usePathname();
  useEffect(()=>{
    // CORSA support is only for the public landing/general pages, never business profiles or dashboards.
    if(pathname!=='/'&&pathname!=='/fr')return;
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
    return ()=>{};
  },[pathname]);
  return null;
}

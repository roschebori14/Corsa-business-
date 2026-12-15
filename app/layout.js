import './globals.css';
import Script from 'next/script';
import {LanguageProvider} from '@/components/i18n';
const siteUrl=process.env.APP_URL||'https://corsa-business.vercel.app';
export const metadata={
 metadataBase:new URL(siteUrl),
 title:{default:'CORSA Business | Discover services and book local businesses',template:'%s | CORSA Business'},
 description:'Discover trusted local businesses, explore services and book appointments online with CORSA Business. Find salons, restaurants, wellness services and more.',
 applicationName:'CORSA Business',
 keywords:['business directory Cameroon','book appointments online','local businesses','salons','restaurants','service providers','CORSA Business'],
 alternates:{canonical:'/',languages:{'en':'/','fr':'/fr'}},
 openGraph:{type:'website',url:'/',siteName:'CORSA Business',title:'Discover local businesses and book services | CORSA Business',description:'Explore businesses, compare services and book appointments online.'},
 twitter:{card:'summary_large_image',title:'CORSA Business | Discover and book local services',description:'Find businesses, explore services and book appointments online.'},
 manifest:'/manifest.json',
 appleWebApp:{capable:true,title:'CORSA'}
};
export const viewport={themeColor:'#0f766e',width:'device-width',initialScale:1};
export default function L({children}){return <html lang="en"><body><LanguageProvider>{children}<script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify({'@context':'https://schema.org','@type':'Organization',name:'CORSA Business',url:siteUrl,description:'Discover local businesses and book services online.',areaServed:{'@type':'Country',name:'Cameroon'},availableLanguage:['English','French']})}}/></LanguageProvider>
<Script id="sw" strategy="afterInteractive">{`if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js')`}</Script></LanguageProvider></body></html>}

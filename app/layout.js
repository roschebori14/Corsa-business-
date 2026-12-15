import './globals.css';
import Script from 'next/script';
export const metadata={title:'CORSA Business',description:'One platform. Thousands of independent businesses.',manifest:'/manifest.json',appleWebApp:{capable:true,title:'CORSA'}};
export const viewport={themeColor:'#0f766e',width:'device-width',initialScale:1};
export default function L({children}){return <html lang="en"><body>{children}
<Script id="sw" strategy="afterInteractive">{`if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js')`}</Script></body></html>}

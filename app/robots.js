import {NextResponse} from 'next/server';
export default function robots(){
 const base=process.env.APP_URL||'https://corsa-business.vercel.app';
 return NextResponse.json({rules:[{userAgent:'*',allow:'/',disallow:['/dashboard','/super','/login','/api/']}],sitemap:base+'/sitemap.xml',host:base});
}

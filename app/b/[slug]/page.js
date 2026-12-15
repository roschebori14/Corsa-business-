import {list} from '@/lib/fb';
import BizClient from './client';
export async function generateMetadata({params}){
 const base=process.env.APP_URL||'https://corsa-business.vercel.app';
 try{
  const businesses=await list('businesses');
  const b=businesses.find(x=>x.slug===params.slug&&x.status==='active');
  if(!b)return {title:'Business not found',robots:{index:false,follow:false}};
  const title=b.name+' | '+(b.category||'Local business')+' on CORSA Business';
  const description=String(b.description||'Explore services and book directly with '+b.name+'.').slice(0,155);
  const url=base+'/b/'+encodeURIComponent(b.slug);
  return {title,description,alternates:{canonical:url,languages:{en:url,fr:base+'/fr/b/'+encodeURIComponent(b.slug)}},openGraph:{type:'website',url,title,description,images:b.cover||b.logo?[{url:b.cover||b.logo}]:[]},twitter:{card:'summary_large_image',title,description,images:b.cover||b.logo?[b.cover||b.logo]:[]}};
 }catch{return {title:'Local business | CORSA Business'}}
}
export default function BusinessPage({params}){return <BizClient slug={params.slug}/>}

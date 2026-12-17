import {get,list} from '@/lib/fb';
import {redirect} from 'next/navigation';
import BizClient from './client';
const base=()=>process.env.APP_URL||'https://corsa-business.vercel.app';
async function findBusiness(slug){try{const id=await get('slugs/'+String(slug).toLowerCase());if(id){const b=await get('businesses/'+id);return b&&b.status==='active'?b:null}const all=await list('businesses');return all.find(x=>x.slug===slug&&x.status==='active')||null}catch{return null}}
export async function generateMetadata({params}){
 try{const {slug}=await params;const b=await findBusiness(slug);if(!b)return {title:'Business not found',robots:{index:false,follow:false}};
  const title=b.name+' | '+(b.category||'Local business')+' on CORSA Business';
  const description=String(b.description||'Explore services and book directly with '+b.name+'.').slice(0,155);
  const url=base()+'/b/'+encodeURIComponent(b.slug);
  return {title,description,alternates:{canonical:url,languages:{en:url,fr:base()+'/fr/b/'+encodeURIComponent(b.slug)}},openGraph:{type:'website',url,title,description,images:b.cover||b.logo?[{url:b.cover||b.logo}]:[]},twitter:{card:'summary_large_image',title,description,images:b.cover||b.logo?[b.cover||b.logo]:[]}};
 }catch{return {title:'Local business | CORSA Business',robots:{index:false,follow:false}}}
}
export default async function BusinessPage({params}){
 const {slug}=await params;
 const current=await findBusiness(slug);
 if(current&&current.slug!==slug)redirect('/b/'+encodeURIComponent(current.slug));
 let schema=null;
 try{const b=await findBusiness(slug);if(b){const services=await list('services/'+b.id);schema={'@context':'https://schema.org','@type':'LocalBusiness',name:b.name,description:b.description||undefined,url:base()+'/b/'+encodeURIComponent(b.slug),image:b.cover||b.logo||undefined,telephone:b.phone||undefined,email:b.email||undefined,address:b.address?{'@type':'PostalAddress',streetAddress:b.address,addressCountry:'CM'}:undefined,priceRange:services.length?'XAF':'',sameAs:[b.website,b.socials?.instagram,b.socials?.facebook].filter(Boolean),openingHoursSpecification:Object.entries(b.hours||{}).filter(([,h])=>h&&!h.closed).map(([day,h])=>({'@type':'OpeningHoursSpecification',dayOfWeek:({'mon':'Monday','tue':'Tuesday','wed':'Wednesday','thu':'Thursday','fri':'Friday','sat':'Saturday','sun':'Sunday'})[day],opens:h.open,closes:h.close})),hasOfferCatalog:{'@type':'OfferCatalog',name:'Services',itemListElement:services.filter(s=>s.active!==false).map(s=>({'@type':'Offer','itemOffered':{'@type':'Service',name:s.name,description:s.description||undefined},price:s.price,priceCurrency:'XAF'}))}}}}catch{}
 return <>{schema&&<script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replace(/</g,'\\u003c')}}/>}<BizClient slug={slug}/></>
}

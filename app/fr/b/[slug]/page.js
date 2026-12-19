import {offerCatalogue} from '@/lib/catalogue';
import {get,list} from '@/lib/fb';
import BizClient from '../../../b/[slug]/client';
const base=()=>process.env.APP_URL||'https://corsa-business.vercel.app';
async function findBusiness(slug){try{const id=await get('slugs/'+String(slug).toLowerCase());if(id){const b=await get('businesses/'+id);return b&&b.status==='active'?b:null}const all=await list('businesses');return all.find(x=>x.slug===slug&&x.status==='active')||null}catch{return null}}
export async function generateMetadata({params}){
 try{const {slug}=await params;const b=await findBusiness(slug);if(!b)return {title:'Entreprise introuvable',robots:{index:false,follow:false}};
  const title=b.name+' | '+(b.category||'Entreprise locale')+' sur CORSA Business';
  const description=String(b.description||'Découvrez les services et prenez rendez-vous avec '+b.name+'.').slice(0,155);
  const url=base()+'/fr/b/'+encodeURIComponent(b.slug);
  return {title,description,alternates:{canonical:url,languages:{fr:url,en:base()+'/b/'+encodeURIComponent(b.slug)}},openGraph:{type:'website',locale:'fr_CM',url,title,description,images:b.cover||b.logo?[{url:b.cover||b.logo}]:[]},twitter:{card:'summary_large_image',title,description}};
 }catch{return {title:'Entreprise locale | CORSA Business',robots:{index:false,follow:false}}}
}
export default async function FrenchBusinessPage({params}){
 const {slug:routeSlug}=await params;
 let schema=null;
 try{const {slug}=await params;const b=await findBusiness(slug);if(b){const offers=await offerCatalogue(b.id,'fr',b.description);schema={'@context':'https://schema.org','@type':'LocalBusiness',name:b.name,description:b.description||undefined,url:base()+'/fr/b/'+encodeURIComponent(b.slug),image:b.cover||b.logo||undefined,telephone:b.phone||undefined,email:b.email||undefined,address:b.address?{'@type':'PostalAddress',streetAddress:b.address,addressCountry:'CM'}:undefined,priceRange:offers.itemListElement.some(o=>o.price!=null)?'XAF':'',sameAs:[b.website,b.socials?.instagram,b.socials?.facebook].filter(Boolean),openingHoursSpecification:Object.entries(b.hours||{}).filter(([,h])=>h&&!h.closed).map(([day,h])=>({'@type':'OpeningHoursSpecification',dayOfWeek:({'mon':'Monday','tue':'Tuesday','wed':'Wednesday','thu':'Thursday','fri':'Friday','sat':'Saturday','sun':'Sunday'})[day],opens:h.open,closes:h.close})),hasOfferCatalog:offers}}}catch{}
 return <>{schema&&<script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replace(/</g,'\\u003c')}}/>}<BizClient slug={routeSlug}/></>
}

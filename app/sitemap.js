import {list} from '@/lib/fb';

const categories=['beauty-salon','barber','restaurant-food','hotel-accommodation','health-clinic','fitness-wellness','education','automotive-repair','photography-events','professional-services','retail-shopping','other'];
const legalPages=['terms','privacy','cancellation','cookies'];

export default async function sitemap(){
 const base=(process.env.APP_URL||'https://corsa-business.vercel.app').replace(/\\/+$/,'');
 const staticPages=[
  {url:base,changeFrequency:'weekly',priority:1},
  {url:base+'/fr',changeFrequency:'weekly',priority:.95},
  ...legalPages.map(slug=>({url:base+'/legal/'+slug,changeFrequency:'yearly',priority:.3})),
  ...categories.flatMap(slug=>[
   {url:base+'/categories/'+slug,changeFrequency:'weekly',priority:.7},
   {url:base+'/fr/categories/'+slug,changeFrequency:'weekly',priority:.7}
  ])
 ];
 let businesses=[];
 try{
  const records=await list('businesses');
  businesses=(Array.isArray(records)?records:[]).filter(b=>b?.status==='active'&&b?.slug).flatMap(b=>{
   const path='/b/'+encodeURIComponent(b.slug);
   const updatedValue=b.updatedAt||b.createdAt;
   const updated=updatedValue?new Date(updatedValue):null;
   const lastModified=updated&&Number.isFinite(updated.getTime())?updated:undefined;
   return [
    {url:base+path,...(lastModified?{lastModified}:{}),changeFrequency:'weekly',priority:.75},
    {url:base+'/fr'+path,...(lastModified?{lastModified}:{}),changeFrequency:'weekly',priority:.75}
   ];
  });
 }catch{}
 return [...staticPages,...businesses];
}

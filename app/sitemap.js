import {list} from '@/lib/fb';
const categories=['beauty-salon','barber','restaurant-food','hotel-accommodation','health-clinic','fitness-wellness','education','automotive-repair','photography-events','professional-services','retail-shopping','other'];
export default async function sitemap(){
 const base=process.env.APP_URL||'https://corsa-business.vercel.app',now=new Date();
 const staticPages=[{url:base,lastModified:now,changeFrequency:'daily',priority:1},{url:base+'/fr',lastModified:now,changeFrequency:'daily',priority:.95},...categories.flatMap(slug=>[{url:base+'/categories/'+slug,lastModified:now,changeFrequency:'weekly',priority:.7},{url:base+'/fr/categories/'+slug,lastModified:now,changeFrequency:'weekly',priority:.7}])];
 let businesses=[];
 try{businesses=(await list('businesses')).filter(b=>b.status==='active'&&b.slug).flatMap(b=>{const path='/b/'+encodeURIComponent(b.slug),updated=new Date(b.updatedAt||b.createdAt||Date.now());return [{url:base+path,lastModified:updated,changeFrequency:'weekly',priority:.75},{url:base+'/fr'+path,lastModified:updated,changeFrequency:'weekly',priority:.75}]})}catch{}
 return [...staticPages,...businesses];
}

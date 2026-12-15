import {list} from '@/lib/fb';
export default async function sitemap(){
 const base=process.env.APP_URL||'https://corsa-business.vercel.app';
 const staticPages=[{url:base,lastModified:new Date(),changeFrequency:'daily',priority:1}];
 let businesses=[];
 try{businesses=(await list('businesses')).filter(b=>b.status==='active'&&b.slug).map(b=>({url:base+'/b/'+encodeURIComponent(b.slug),lastModified:new Date(b.updatedAt||b.createdAt||Date.now()),changeFrequency:'weekly',priority:.7}))}catch{}
 return [...staticPages,...businesses];
}

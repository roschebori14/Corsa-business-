import {list} from '@/lib/fb';
export default async function sitemap(){
 const base=process.env.APP_URL||'https://corsa-business.vercel.app';
 const staticPages=['','/login'].map(path=>({url:base+path,lastModified:new Date(),changeFrequency:'weekly',priority:path===''?1:.3}));
 let businesses=[];
 try{businesses=(await list('businesses')).filter(b=>b.status==='active').map(b=>({url:base+'/b/'+b.slug,lastModified:new Date(b.updatedAt||b.createdAt||Date.now()),changeFrequency:'weekly',priority:.7}))}catch{}
 return [...staticPages,...businesses];
}

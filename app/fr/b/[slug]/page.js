import {list} from '@/lib/fb';
import BizClient from '../../../b/[slug]/client';
export async function generateMetadata({params}){
 const base=process.env.APP_URL||'https://corsa-business.vercel.app';
 try{const bs=await list('businesses'),b=bs.find(x=>x.slug===params.slug&&x.status==='active');if(!b)return {title:'Entreprise introuvable',robots:{index:false,follow:false}};const title=b.name+' | '+(b.category||'Entreprise locale')+' sur CORSA Business';const description=String(b.description||'Découvrez les services et prenez rendez-vous avec '+b.name+'.').slice(0,155);const url=base+'/fr/b/'+encodeURIComponent(b.slug);return {title,description,alternates:{canonical:url,languages:{fr:url,en:base+'/b/'+encodeURIComponent(b.slug)}},openGraph:{type:'website',locale:'fr_CM',url,title,description,images:b.cover||b.logo?[{url:b.cover||b.logo}]:[]},twitter:{card:'summary_large_image',title,description}}}catch{return {title:'Entreprise locale | CORSA Business'}}
}
export default function FrenchBusinessPage({params}){return <BizClient slug={params.slug}/>}

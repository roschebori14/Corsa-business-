import {list} from '@/lib/fb';
import {publicLink} from './public-links.js';

export function catalogueImage(value){
  const url=publicLink(value);
  if(!url)return '';
  const {origin,pathname}=new URL(url);
  const cloud=process.env.CLOUDINARY_CLOUD_NAME;
  return cloud && origin==='https://res.cloudinary.com' && pathname.startsWith('/'+cloud+'/image/upload/') ? url : '';
}
async function publishedItems(kind,bizId){
  return (await list(`${kind}/${bizId}`)).filter(item=>item.active!==false)
    .map(item=>({...item,image:catalogueImage(item.image)}));
}

export async function publicCatalogue(bizId){
  const [services,products]=await Promise.all([
    publishedItems('services',bizId),publishedItems('products',bizId)
  ]);
  return {services,products};
}

export async function offerCatalogue(bizId,lang){
  const {services,products}=await publicCatalogue(bizId);
  const offers=(items,type)=>items.map(item=>({
    '@type':'Offer',price:item.price,priceCurrency:'XAF',
    itemOffered:{'@type':type,name:item.name,description:item.description||undefined,image:item.image||undefined}
  }));
  return {
    '@type':'OfferCatalog',name:lang==='fr'?'Produits et services':'Products and services',
    itemListElement:[...offers(services,'Service'),...offers(products,'Product')]
  };
}

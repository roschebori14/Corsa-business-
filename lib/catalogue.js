import {profileServiceNames} from './profile-services.js';
import {list} from '@/lib/fb';
import {publicLink} from './public-links.js';

export function catalogueImage(value){
  const url=publicLink(value);
  if(!url)return '';
  const {origin,pathname}=new URL(url);
  const cloud=process.env.CLOUDINARY_CLOUD_NAME;
  return cloud && origin==='https://res.cloudinary.com' && pathname.startsWith('/'+cloud+'/image/upload/') ? url : '';
}
function publishedItems(rows){
  return rows.filter(item=>item.active!==false)
    .map(item=>({...item,image:catalogueImage(item.image)}));
}

export async function serviceDirectory(bizId,description){
  const rows=await list('services/'+bizId);
  // Even one hidden service means the owner controls what appears via the catalogue.
  const profileServices=rows.length?[]:profileServiceNames(description);
  const profileOverview=!rows.length&&!profileServices.length&&typeof description==='string'&&!!description.trim();
  return {services:publishedItems(rows),profileServices,profileOverview};
}

export async function publicCatalogue(bizId,description){
  const [directory,products]=await Promise.all([
    serviceDirectory(bizId,description),list('products/'+bizId)
  ]);
  return {...directory,products:publishedItems(products)};
}

export async function offerCatalogue(bizId,lang,description){
  const {services,products,profileServices}=await publicCatalogue(bizId,description);
  const offers=(items,type)=>items.map(item=>({
    '@type':'Offer',...(item.price!=null?{price:item.price,priceCurrency:'XAF'}:{}),
    itemOffered:{'@type':type,name:item.name,description:item.description||undefined,image:item.image||undefined}
  }));
  return {
    '@type':'OfferCatalog',name:lang==='fr'?'Produits et services':'Products and services',
    itemListElement:[...offers(services,'Service'),...offers(profileServices.map(name=>({name})),'Service'),...offers(products,'Product')]
  };
}

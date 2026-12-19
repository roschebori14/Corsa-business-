import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {reset,get,set} from './fake-db';
import {call,jar,tokenFor} from './helpers';
import {offerCatalogue} from '@/lib/catalogue';
import * as routes from '../app/api/[...path]/route.js';

const image='https://res.cloudinary.com/demo/image/upload/v1/corsa/studio/images/portrait.jpg';
const item={name:'Portrait',description:'Studio portrait',price:5000,image};
const request=(method,path,body)=>call(routes,method,path,{body,origin:'https://corsa.test'});
const profile=async()=> (await request('GET','public/studio')).json;
beforeEach(async()=>{
  reset();
  vi.stubEnv('CLOUDINARY_CLOUD_NAME','demo');
  jar.corsa=await tokenFor('owner');
  await set('users/owner',{id:'owner',role:'owner',bizId:'studio',status:'active'});
  await set('businesses/studio',{id:'studio',slug:'studio',name:'Studio',status:'active',trialEndsAt:Date.now()+86400000});
  await set('slugs/studio','studio');
});
afterEach(()=>vi.unstubAllEnvs());

it('publishes products separately from services and their appointment slots',async()=>{
  const {json:{item:product}}=await request('POST','products',{...item,duration:30,bizId:'another'});
  expect(product).toMatchObject({...item,active:true});
  expect(product).not.toHaveProperty('duration');
  expect(await get('products/another')).toBeNull();
  expect((await request('GET','products')).json).toEqual([product]);
  expect(await profile()).toMatchObject({products:[product],services:[]});
  const {json}=await call(routes,'GET','public/studio/slots',{query:'?service='+product.id+'&date=2027-01-04'});
  expect(json.slots).toEqual([]);
});

it('edits a legacy service in place and keeps its photo until explicitly removed',async()=>{
  const legacy={name:'Photo session',price:4500,duration:30,id:'session'};
  await set('services/studio/session',legacy);
  expect((await request('POST','services',{...legacy,image})).status).toBe(200);
  await request('POST','services',{...legacy,price:5000});
  expect((await profile()).services).toMatchObject([{...legacy,image,price:5000}]);
  await request('POST','services',{...legacy,image:''});
  expect((await profile()).services[0].image).toBe('');
});

it.each(['products','services'])('hides, republishes and deletes %s',async kind=>{
  const result=await request('POST',kind,{...item,duration:30,active:false});
  expect(result.status).toBe(200);
  const entry=result.json.item;
  expect((await profile())[kind]).toEqual([]);
  expect((await request('GET',kind)).json).toEqual([entry]);
  await request('POST',kind,{...entry,active:true});
  expect((await profile())[kind]).toMatchObject([{...entry,active:true}]);
  expect((await request('DELETE',kind+'/'+entry.id)).status).toBe(200);
  expect((await profile())[kind]).toEqual([]);
});

it('restricts changes to the signed-in, active business',async()=>{
  await set('products/other/theirs',item);
  expect((await request('POST','products',{...item,id:'theirs'})).status).toBe(404);
  await request('DELETE','products/theirs');
  expect(await get('products/other/theirs')).toEqual(item);
  await set('businesses/studio/status','pending');
  expect((await request('POST','products',item)).status).toBe(403);
  delete jar.corsa;
  expect((await request('GET','products')).status).toBe(401);
  expect((await request('POST','products',item)).status).toBe(401);
});

it.each([{price:-1},{price:''},{name:' '},{id:'bad/path'},{image:'javascript:bad'},
  {image:'https://example.com/image.jpg'},{image:image.replace('/demo/','/other/')}])
('rejects invalid listings (%#)',async changes=>{
  expect((await request('POST','products',{...item,...changes})).status).toBe(400);
  expect((await profile()).products).toEqual([]);
});
it('requires a service duration and accepts products without images',async()=>{
  expect((await request('POST','services',item)).status).toBe(400);
  expect((await request('POST','products',{name:'Print',price:0})).status).toBe(200);
  expect((await profile()).products).toMatchObject([{name:'Print',image:''}]);
});

it('exposes only published offers and trusted images in page metadata',async()=>{
  await set('products/studio/print',item);
  await set('products/studio/hidden',{...item,active:false});
  await set('services/studio/event',{...item,name:'Event',image:'https://invalid.example/deleted.png'});
  const catalogue=await offerCatalogue('studio','fr');
  expect(catalogue.itemListElement.map(x=>x.itemOffered)).toMatchObject([
    {'@type':'Service',name:'Event',image:undefined},
    {'@type':'Product',name:'Portrait',image}
  ]);
});

it('shows a clear profile service list separately from online appointments',async()=>{
  const description='I do hair installs , sew ins , press on nails and cluster lashes';
  await set('businesses/studio/description',description);
  await set('businesses/studio/ai',{info:'Private assistant knowledge',rules:'Other instructions'});
  const page=await profile();
  expect(page.services).toEqual([]);
  expect(page.profileServices).toEqual(['Hair installs','Sew ins','Press on nails','Cluster lashes']);
  const schema=await offerCatalogue('studio','en',description);
  expect(schema.itemListElement.map(offer=>offer.itemOffered.name)).toEqual(page.profileServices);
  for(const offer of schema.itemListElement)expect(offer).not.toHaveProperty('price');
  expect(await get('services/studio')).toBeNull();
});

it('respects the owner catalogue, even if every service is hidden',async()=>{
  await set('businesses/studio/description','We offer cuts, braids and blowouts');
  await set('services/studio/a',{...item,id:'a',duration:30,active:false});
  expect(await profile()).toMatchObject({services:[],profileServices:[]});
  await set('services/studio/a/active',true);
  expect(await profile()).toMatchObject({services:[{name:item.name,price:item.price}],profileServices:[]});
});

it('uses French lists and excludes generic descriptions, prices and negative claims',async()=>{
  await set('businesses/studio/description','Nous proposons tresses, pédicures et soins du visage.');
  expect((await profile()).profileServices).toEqual(['Tresses','Pédicures','Soins du visage']);
  for(const description of ['Beauty salon','We do not offer cuts and braids','I do cuts and braids for 5000 XAF','Call for hours, prices and dates.']){
    await set('businesses/studio/description',description);
    expect((await profile()).profileServices).toEqual([]);
  }
});

it('shows the original public description when there is no clear list and no owner listings',async()=>{
  const description='A family business serving our local community since 2010.';
  await set('businesses/studio/description',description);
  await set('businesses/studio/ai',{info:'Internal notes',faqs:[{q:'Services?',a:'Private draft'}]});
  const result=await profile();
  expect(result).toMatchObject({description,profileOverview:true,profileServices:[],services:[]});
  expect(JSON.stringify(result)).not.toContain('Internal notes');
  expect(JSON.stringify(result)).not.toContain('Private draft');
  expect((await offerCatalogue('studio','en',description)).itemListElement).toEqual([]);
  await set('services/studio/hidden',{id:'hidden',name:'Secret',active:false});
  expect(await profile()).toMatchObject({profileOverview:false,profileServices:[],services:[]});
});

it('updates enquiry names on profile edits and gives published services priority',async()=>{
  await set('businesses/studio/description','We specialize in phone repairs and printing.');
  expect((await profile()).profileServices).toEqual(['Phone repairs','Printing']);
  await set('businesses/studio/description','We provide catering');
  expect((await profile()).profileServices).toEqual(['Catering']);
  await set('services/studio/real',{id:'real',name:'Consultation',price:3000,duration:30});
  expect(await profile()).toMatchObject({profileOverview:false,profileServices:[],services:[{id:'real'}]});
});

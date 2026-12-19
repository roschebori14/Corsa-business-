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

import {describe,it,expect,beforeEach,vi} from 'vitest';
import {reset,set,get,store,fakeDb} from './fake-db.js';
import {call} from './helpers.js';
const pending=[];const flush=()=>Promise.all(pending.splice(0).map(f=>f())); // like Next's after(): runs only once the response is out
vi.mock('next/server',async o=>({...(await o()),after:fn=>{pending.push(fn)}}));
vi.mock('@/lib/monitoring.js',()=>({captureError:()=>{},default:{}}),{});
const H=await import('../app/api/[...path]/route.js');
const biz=(i,extra={})=>({id:'b'+i,slug:'shop-'+i,name:'Shop '+i,description:'Great hair and nails salon number '+i,category:'Beauty & Salon',address:'Akwa, Douala',status:'active',createdAt:1000+i,socials:{instagram:'@shop'+i},...extra});
beforeEach(async()=>{reset();pending.length=0;for(let i=1;i<=30;i++)await set('businesses/b'+i,biz(i));await set('businesses/pend',biz(99,{id:'pend',status:'pending',slug:'pend'}))});
describe('GET public/directory',()=>{
  it('answers immediately from the businesses list while the search index is not built yet (no inline rebuild)',async()=>{
    const r=await call(H,'GET','public/directory',{query:'?limit=24'});
    expect(r.status).toBe(200);expect(r.json.items).toHaveLength(24);expect(r.json.hasMore).toBe(true);
    expect(r.json.items.every(x=>x.slug!=='pend')).toBe(true);          // pending businesses are never listed
    expect(await get('directory')).toBeNull();                           // nothing was rebuilt inside the request
  });
  it('rebuilds the index in the background, then serves from it',async()=>{
    await call(H,'GET','public/directory',{query:'?limit=24'});await flush();
    expect(Number(await get('directoryMeta/indexVersion'))).toBe(2);
    expect(Object.keys((await get('directory'))||{})).toHaveLength(30);
    const r=await call(H,'GET','public/directory',{query:'?limit=24'});
    expect(r.status).toBe(200);expect(r.json.items).toHaveLength(24);
  });
  it('paginates without duplicates and supports search',async()=>{
    const a=await call(H,'GET','public/directory',{query:'?limit=24'});
    const b=await call(H,'GET','public/directory',{query:'?limit=24&cursor='+encodeURIComponent(a.json.nextCursor)});
    const slugs=[...a.json.items,...b.json.items].map(x=>x.slug);expect(new Set(slugs).size).toBe(30);
    const s=await call(H,'GET','public/directory',{query:'?q=nails&location=douala&limit=24'});
    expect(s.json.items.length).toBe(24);
    const none=await call(H,'GET','public/directory',{query:'?q=zzzz'});expect(none.json.items).toEqual([]);
  });
  it('still answers (never the error banner) when the index itself is broken',async()=>{
    await call(H,'GET','public/directory',{query:'?limit=24'});await flush();
    const orig=fakeDb.ref;fakeDb.ref=(p)=>{const r=orig(p);if(p==='directory')r.orderByChild=()=>{throw new Error('index query failed')};return r};
    try{const r=await call(H,'GET','public/directory',{query:'?limit=24'});expect(r.status).toBe(200);expect(r.json.items.length).toBe(24)}finally{fakeDb.ref=orig}
  });
  it('a business that fails to index does not block the others or the response',async()=>{
    await set('businesses/bad',biz(77,{id:'bad',socials:{x:{toString(){throw new Error('boom')}}},name:null}));
    const r=await call(H,'GET','public/directory',{query:'?limit=24'});await flush();expect(r.status).toBe(200);
  });
});

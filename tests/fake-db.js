// Minimal in-memory stand-in for the Firebase Realtime Database (same call shapes the app uses).
// transaction() runs its updater synchronously, so like the real thing it is atomic per node.
const clone=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
export const store={};
const parts=p=>String(p).split('/').filter(Boolean);
const getAt=p=>parts(p).reduce((o,k)=>(o==null?undefined:o[k]),store);
function setAt(p,v){
  const a=parts(p);let o=store;
  for(const k of a.slice(0,-1)){if(typeof o[k]!=='object'||o[k]===null)o[k]={};o=o[k]}
  const last=a[a.length-1];if(v==null)delete o[last];else o[last]=clone(v);
}
const snap=(key,v)=>({key,val:()=>(v===undefined?null:clone(v)),forEach:cb=>Object.entries(v||{}).forEach(([k,x])=>cb({key:k,val:()=>x}))});
let n=0;
export const reset=()=>{for(const k of Object.keys(store))delete store[k];n=0};
export const fakeDb={ref:(path='')=>({
  get:async()=>snap(parts(path).pop(),getAt(path)),
  set:async v=>setAt(path,v),
  update:async o=>{for(const[k,v]of Object.entries(o))setAt(path+'/'+k,v)},
  remove:async()=>setAt(path,null),
  push:()=>({key:'id'+(++n).toString(36).padStart(6,'0')}),
  orderByChild:child=>{const q={lo:null,n:null,
    endBefore(v,k){q.lo=[v,k];return q},limitToLast(n){q.n=n;return q},
    async get(){let rows=Object.entries(getAt(path)||{}).map(([k,v])=>[k,v,v?.[child]]).sort((a,b)=>(a[2]>b[2]?1:a[2]<b[2]?-1:(a[0]>b[0]?1:-1)));
      if(q.lo)rows=rows.filter(r=>r[2]<q.lo[0]||(r[2]===q.lo[0]&&(q.lo[1]==null||r[0]<q.lo[1])));
      if(q.n)rows=rows.slice(-q.n);const o={};rows.forEach(r=>{o[r[0]]=r[1]});return snap(parts(path).pop(),o)}};return q},
  transaction:async fn=>{const actual=getAt(path)===undefined?null:clone(getAt(path));
    // Real Firebase first calls the updater with null when nothing is cached; undefined there aborts the transaction.
    let next=fn(null);
    if(next===undefined)return {committed:false,snapshot:snap(parts(path).pop(),null)};
    if(JSON.stringify(next)===JSON.stringify(actual)||actual!==null){const cur=actual;next=fn(cur);}
    if(next===undefined)return {committed:false,snapshot:snap(parts(path).pop(),actual)};
    setAt(path,next);return {committed:true,snapshot:snap(parts(path).pop(),next)};},
})};
export const get=async p=>{const v=getAt(p);return v===undefined?null:clone(v)};
export const set=(p,v)=>fakeDb.ref(p).set(v);
export const upd=(p,v)=>fakeDb.ref(p).update(v);
export const del=p=>fakeDb.ref(p).remove();
export const newId=()=>fakeDb.ref().push().key;
export const list=async p=>Object.values((await get(p))||{});
export const db=()=>fakeDb;

export const firebaseConfigReport=()=>({});export const firebaseEnv=()=>({});

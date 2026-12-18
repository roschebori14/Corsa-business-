import {SignJWT} from 'jose';
import {vi} from 'vitest';
export const jar={};
vi.mock('next/headers',()=>({cookies:async()=>({get:n=>jar[n]?{value:jar[n]}:undefined,set:(n,v)=>{jar[n]=v},delete:n=>{delete jar[n]}})}));
export const tokenFor=(uid,iat)=>new SignJWT({uid,kind:'business',revision:0}).setProtectedHeader({alg:'HS256'}).setIssuedAt(iat).setExpirationTime('7d').sign(new TextEncoder().encode('test-secret'));
export const call=async(H,method,path,{body,origin,query=''}={})=>{
  const headers={'content-type':'application/json',host:'corsa.test'};if(origin)headers.origin=origin;
  const req=new Request('https://corsa.test/api/'+path+query,{method,headers,body:body?JSON.stringify(body):undefined});
  const res=await H[method](req,{params:Promise.resolve({path:path.split('/')})});
  return {status:res.status,json:await res.json().catch(()=>null)};
};

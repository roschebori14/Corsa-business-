const base=()=>process.env.FAPSHI_BASE_URL||'https://live.fapshi.com';
const h=()=>({'Content-Type':'application/json',apiuser:process.env.FAPSHI_API_USER,apikey:process.env.FAPSHI_API_KEY});
export const fapshiReady=()=>!!(process.env.FAPSHI_API_USER&&process.env.FAPSHI_API_KEY);
async function callAt(url,headers,path,opt){const r=await fetch(url+path,{...opt,headers:{...headers,...(opt?.headers||{})}});const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.message||'Fapshi error '+r.status);return j}
async function call(path,opt){return callAt(base(),h(),path,opt)}
export const initiate=b=>call('/initiate-pay',{method:'POST',body:JSON.stringify(b)});
export const payStatus=id=>call('/payment-status/'+encodeURIComponent(id));
export function validFapshiBase(value){return ['https://sandbox.fapshi.com','https://live.fapshi.com'].includes(String(value||''));}
export async function initiateWithCredentials(credentials,payload){
  if(!credentials?.apiUser||!credentials?.apiKey||!validFapshiBase(credentials.baseUrl))throw new Error('Business payment credentials are incomplete.');
  return callAt(credentials.baseUrl,{ 'Content-Type':'application/json',apiuser:credentials.apiUser,apikey:credentials.apiKey},'/initiate-pay',{method:'POST',body:JSON.stringify(payload)});
}
export async function payStatusWithCredentials(credentials,transId){
  if(!credentials?.apiUser||!credentials?.apiKey||!validFapshiBase(credentials.baseUrl))throw new Error('Business payment credentials are incomplete.');
  return callAt(credentials.baseUrl,{ 'Content-Type':'application/json',apiuser:credentials.apiUser,apikey:credentials.apiKey},'/payment-status/'+encodeURIComponent(transId));
}

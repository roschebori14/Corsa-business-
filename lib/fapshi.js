const base=()=>process.env.FAPSHI_BASE_URL||'https://live.fapshi.com'; // sandbox: https://sandbox.fapshi.com
const h=()=>({'Content-Type':'application/json',apiuser:process.env.FAPSHI_API_USER,apikey:process.env.FAPSHI_API_KEY});
export const fapshiReady=()=>!!(process.env.FAPSHI_API_USER&&process.env.FAPSHI_API_KEY);
async function call(path,opt){const r=await fetch(base()+path,opt);const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.message||'Fapshi error '+r.status);return j}
export const initiate=b=>call('/initiate-pay',{method:'POST',headers:h(),body:JSON.stringify(b)});
export const payStatus=id=>call('/payment-status/'+encodeURIComponent(id),{headers:h()});

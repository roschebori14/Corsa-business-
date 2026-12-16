import crypto from 'crypto';
import {db} from './fb';

// Shared, atomic rate limiting. Firebase transactions coordinate across Vercel instances.
export async function limited(key,max=20,windowMs=60000){
  const safe=crypto.createHash('sha256').update(String(key)).digest('hex');
  const now=Date.now();
  try{
    const ref=db().ref('rateLimits/'+safe);
    const result=await ref.transaction(current=>{
      if(!current||!Number.isFinite(current.startedAt)||now-current.startedAt>=windowMs){
        return {startedAt:now,count:1,expiresAt:now+windowMs};
      }
      return {...current,count:(Number(current.count)||0)+1};
    });
    const value=result.snapshot.val();
    return !result.committed||Number(value?.count)>max;
  }catch(error){
    // Fail closed if the shared limiter is unavailable; do not silently disable abuse protection.
    console.error('Shared rate limiter unavailable:',error);
    const e=new Error('Rate limiter database unavailable');e.code='DB_UNAVAILABLE';throw e;
  }
}

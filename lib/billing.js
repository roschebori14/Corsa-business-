import {get,upd,db} from './fb';
import {payStatus} from './fapshi';
import {notify} from './notify';
// Never trusts a webhook/redirect payload: status is always re-read from Fapshi, and applied exactly once.
export async function applyPayment(transId,bizId){
  const p=await get(`payments/${transId}`); if(!p||(bizId&&p.bizId!==bizId))return {status:'UNKNOWN'};
  if(p.applied)return {status:'SUCCESSFUL'};
  const s=await payStatus(transId),st=s.status;
  if(st==='SUCCESSFUL'){
    if(s.amount!=null&&Number(s.amount)<p.amount)return {status:'AMOUNT_MISMATCH'};
    const r=await db().ref(`payments/${transId}/applied`).transaction(c=>c?undefined:Date.now());
    if(r.committed){
      const biz=await get(`businesses/${p.bizId}`);
      await upd(`businesses/${p.bizId}`,{paidUntil:Math.max(Date.now(),biz.paidUntil||0)+p.months*30*86400000});
      await upd(`payments/${transId}`,{status:st});
      await notify(biz,'billing','Subscription payment received',`${p.months} month(s) added. Thank you!`);
    }
    return {status:st};
  }
  if(['FAILED','EXPIRED'].includes(st))await upd(`payments/${transId}`,{status:st});
  return {status:st};
}

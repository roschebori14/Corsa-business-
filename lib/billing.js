import {get,upd,db} from './fb';
import {payStatus} from './fapshi';
import {notify} from './notify';
// Never trusts a webhook/redirect payload: status is always re-read from Fapshi, and applied exactly once.
export async function applyPayment(transId,bizId){
  const p=await get(`payments/${transId}`); if(!p||(bizId&&p.bizId!==bizId))return {status:'UNKNOWN'};
  if(p.applied)return {status:'SUCCESSFUL'};
  const s=await payStatus(transId),st=s.status;
  if(st==='SUCCESSFUL'){
    if(s.amount==null||Number(s.amount)!==Number(p.amount))return {status:'AMOUNT_MISMATCH'};
    const biz=await get(`businesses/${p.bizId}`);if(!biz||p.businessDeleted)return {status:'BUSINESS_DELETED'};
    const paidAt=Date.now(),receiptId='CORSA-'+String(transId).replace(/[^a-zA-Z0-9]/g,'').slice(-12).toUpperCase();
    const r=await db().ref(`payments/${transId}/applied`).transaction(c=>c?undefined:paidAt);
    if(r.committed){
      await upd(`businesses/${p.bizId}`,{paidUntil:Math.max(paidAt,biz.paidUntil||0)+p.months*30*86400000});
      await upd(`payments/${transId}`,{status:st,paidAt,receiptId,receiptIssuedAt:paidAt});
      await notify(biz,'payment','Subscription payment received',`Receipt ${receiptId}. ${p.months} month(s) added to your CORSA Business subscription. Amount: ${Number(p.amount).toLocaleString('en-US')} XAF. Thank you!`);
      console.info('CORSA subscription payment applied:',{transId,receiptId,bizId:p.bizId,amount:p.amount});
    }
    return {status:st};
  }
  if(['FAILED','EXPIRED'].includes(st))await upd(`payments/${transId}`,{status:st});
  return {status:st};
}

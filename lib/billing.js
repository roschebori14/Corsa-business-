import {get,upd,db} from './fb.js';
import {payStatus} from './fapshi.js';
import {notify} from './notify.js';

// Fapshi status is always re-read server-side. A redirect or webhook alone never
// activates a subscription. The business-node transaction is the idempotency gate.
export async function applyPayment(transId,bizId){
  const payment=await get(`payments/${transId}`);
  if(!payment||(bizId&&payment.bizId!==bizId))return {status:'UNKNOWN'};
  const biz=await get(`businesses/${payment.bizId}`);
  if(!biz||payment.businessDeleted)return {status:'BUSINESS_DELETED'};
  const already=biz.paymentApplications?.[transId];
  if(already){
    if(!payment.receiptId)await upd(`payments/${transId}`,{status:'SUCCESSFUL',paidAt:already.paidAt,receiptId:already.receiptId,receiptIssuedAt:already.paidAt,applied:true});
    return {status:'SUCCESSFUL',receiptId:already.receiptId};
  }
  const statusResponse=await payStatus(transId),status=String(statusResponse.status||'').toUpperCase();
  if(status==='SUCCESSFUL'){
    if(statusResponse.amount==null||Number(statusResponse.amount)!==Number(payment.amount))return {status:'AMOUNT_MISMATCH'};
    if(statusResponse.externalId&&!String(statusResponse.externalId).startsWith(payment.bizId+'-'))return {status:'REFERENCE_MISMATCH'};
    const paidAt=Date.now();
    const receiptId='CORSA-'+String(transId).replace(/[^a-zA-Z0-9]/g,'').slice(-12).toUpperCase();
    const result=await db().ref(`businesses/${payment.bizId}`).transaction(current=>{
      if(current===null)return null;
      if(current.paymentApplications?.[transId])return;
      const apps={...(current.paymentApplications||{}),[transId]:{paidAt,receiptId,amount:Number(payment.amount),months:Number(payment.months)||1}};
      return {...current,paidUntil:Math.max(paidAt,Number(current.paidUntil)||0)+(Number(payment.months)||1)*30*86400000,paymentApplications:apps};
    });
    const latest=result.snapshot.val();
    const applied=latest?.paymentApplications?.[transId];
    if(!applied)return {status:'RETRY'};
    await upd(`payments/${transId}`,{status:'SUCCESSFUL',paidAt:applied.paidAt,receiptId:applied.receiptId,receiptIssuedAt:applied.paidAt,applied:true});
    if(result.committed){
      await notify({...latest,id:payment.bizId},'payment','Subscription payment received',`Receipt ${receiptId}. ${payment.months} month(s) added to your CORSA Business subscription. Amount: ${Number(payment.amount).toLocaleString('en-US')} XAF. Thank you!`);
      console.info('CORSA subscription payment applied:',{transId,receiptId,bizId:payment.bizId,amount:payment.amount});
    }
    return {status:'SUCCESSFUL',receiptId:applied.receiptId};
  }
  if(['FAILED','EXPIRED'].includes(status))await upd(`payments/${transId}`,{status});
  return {status:status||'UNKNOWN'};
}

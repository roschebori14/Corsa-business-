import {get,upd,db} from './fb.js';
import {decryptSecret} from './payment-secrets.js';
import {payStatusWithCredentials} from './fapshi.js';
import {notify} from './notify.js';

export async function applyBusinessPayment(transId){
  const index=await get('businessPaymentIndex/'+transId);
  if(!index?.bizId||!index?.bookingId)return {status:'UNKNOWN'};
  const path='businessPayments/'+index.bizId+'/'+transId,payment=await get(path);
  if(!payment||payment.bookingId!==index.bookingId)return {status:'UNKNOWN'};
  const bookingPath='bookings/'+index.bizId+'/'+index.bookingId;
  const booking=await get(bookingPath);
  if(!booking)return {status:'BOOKING_NOT_FOUND'};
  if(booking.paymentApplications?.[transId])return {status:'SUCCESSFUL',applied:true};
  const biz=await get('businesses/'+index.bizId),stored=biz?.paymentGateway;
  if(!stored?.apiUser||!stored?.apiKey)return {status:'PAYMENT_NOT_CONFIGURED'};
  const credentials={apiUser:decryptSecret(stored.apiUser),apiKey:decryptSecret(stored.apiKey),baseUrl:stored.baseUrl};
  const response=await payStatusWithCredentials(credentials,transId),status=String(response.status||'').toUpperCase();
  if(status==='SUCCESSFUL'){
    if(response.amount==null||Number(response.amount)!==Number(payment.amount))return {status:'AMOUNT_MISMATCH'};
    if(response.externalId&&response.externalId!=='booking-'+index.bookingId)return {status:'REFERENCE_MISMATCH'};
    const paidAt=Date.now(),receiptId='BIZ-'+String(transId).replace(/[^a-zA-Z0-9]/g,'').slice(-14).toUpperCase();
    const result=await db().ref(bookingPath).transaction(current=>{
      if(current===null)return null;
      if(current.paymentApplications?.[transId])return;
      return {...current,paymentStatus:'paid',paidAt,paymentApplications:{...(current.paymentApplications||{}),[transId]:{paidAt,receiptId,amount:Number(payment.amount)}}};
    });
    const latest=result.snapshot.val(),applied=latest?.paymentApplications?.[transId];
    if(!applied)return {status:'RETRY'};
    await upd(path,{status:'SUCCESSFUL',applied:true,paidAt:applied.paidAt,receiptId:applied.receiptId});
    if(result.committed)await notify({...biz,id:index.bizId},'payment','Customer payment received',booking.serviceName+' · '+Number(payment.amount).toLocaleString('en-US')+' XAF · Receipt '+receiptId);
    return {status:'SUCCESSFUL',applied:true,receiptId:applied.receiptId};
  }
  if(['FAILED','EXPIRED'].includes(status))await upd(path,{status});
  return {status:status||'UNKNOWN'};
}

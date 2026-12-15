export function applySubscriptionApplication(current,transId,payment,paidAt){
  if(!current||current.paymentApplications?.[transId])return null;
  const months=Number(payment.months)||1,receiptId='CORSA-'+String(transId).replace(/[^a-zA-Z0-9]/g,'').slice(-12).toUpperCase();
  return {...current,paidUntil:Math.max(paidAt,Number(current.paidUntil)||0)+months*30*86400000,paymentApplications:{...(current.paymentApplications||{}),[transId]:{paidAt,receiptId,amount:Number(payment.amount),months}}};
}
export function applyBookingPaymentApplication(current,transId,amount,receiptId,paidAt){
  if(!current||current.paymentApplications?.[transId])return null;
  return {...current,paymentStatus:'paid',paidAt,paymentApplications:{...(current.paymentApplications||{}),[transId]:{paidAt,receiptId,amount:Number(amount)}}};
}

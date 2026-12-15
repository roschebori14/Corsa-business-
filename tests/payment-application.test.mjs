import test from 'node:test';
import assert from 'node:assert/strict';
import {applySubscriptionApplication,applyBookingPaymentApplication} from '../lib/payment-application.js';
test('subscription transaction application is idempotent for a transaction ID',()=>{
  const first=applySubscriptionApplication({paidUntil:0},'tx-123',{amount:5000,months:1},1000);
  assert.equal(first.paidUntil,1000+30*86400000);
  assert.equal(applySubscriptionApplication(first,'tx-123',{amount:5000,months:1},2000),null);
  assert.equal(first.paidUntil,1000+30*86400000);
});
test('booking payment transaction application is idempotent',()=>{
  const first=applyBookingPaymentApplication({status:'confirmed'},'tx-456',2500,'BIZ-456',1000);
  assert.equal(first.paymentStatus,'paid');
  assert.equal(first.paymentApplications['tx-456'].amount,2500);
  assert.equal(applyBookingPaymentApplication(first,'tx-456',2500,'BIZ-456',2000),null);
});

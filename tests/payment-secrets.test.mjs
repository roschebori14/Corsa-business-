import test from 'node:test';
import assert from 'node:assert/strict';
import {encryptSecret,decryptSecret} from '../lib/payment-secrets.js';
test('business payment credentials encrypt and decrypt with a 256-bit key',()=>{
  const previous=process.env.BUSINESS_PAYMENT_ENCRYPTION_KEY;
  process.env.BUSINESS_PAYMENT_ENCRYPTION_KEY=Buffer.alloc(32,7).toString('base64url');
  try{const encrypted=encryptSecret('private-fapshi-api-key');assert.notEqual(encrypted,'private-fapshi-api-key');assert.equal(decryptSecret(encrypted),'private-fapshi-api-key');}
  finally{if(previous===undefined)delete process.env.BUSINESS_PAYMENT_ENCRYPTION_KEY;else process.env.BUSINESS_PAYMENT_ENCRYPTION_KEY=previous;}
});
test('tampered encrypted payment credentials are rejected',()=>{
  const previous=process.env.BUSINESS_PAYMENT_ENCRYPTION_KEY;
  process.env.BUSINESS_PAYMENT_ENCRYPTION_KEY=Buffer.alloc(32,9).toString('base64url');
  try{const encrypted=encryptSecret('secret-value'),bytes=Buffer.from(encrypted,'base64url');bytes[bytes.length-1]^=1;const tampered=bytes.toString('base64url');assert.throws(()=>decryptSecret(tampered));}
  finally{if(previous===undefined)delete process.env.BUSINESS_PAYMENT_ENCRYPTION_KEY;else process.env.BUSINESS_PAYMENT_ENCRYPTION_KEY=previous;}
});

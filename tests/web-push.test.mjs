import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {encryptPushPayload,createVapidToken} from '../lib/web-push.js';
test('Web Push payload uses the aes128gcm record framing',()=>{
  const ua=crypto.createECDH('prime256v1');ua.generateKeys();
  const subscription={keys:{p256dh:ua.getPublicKey().toString('base64url'),auth:crypto.randomBytes(16).toString('base64url')}};
  const body=encryptPushPayload(subscription,'test message');
  assert.ok(body.length>86);
  assert.equal(body[20],65);
  assert.equal(body.readUInt32BE(16),4096);
});
test('VAPID authorization token is ES256 signed for the push origin',()=>{
  const pair=crypto.generateKeyPairSync('ec',{namedCurve:'prime256v1'});
  const privatePem=pair.privateKey.export({type:'pkcs8',format:'pem'});
  const publicJwk=pair.publicKey.export({format:'jwk'});
  const publicRaw=Buffer.concat([Buffer.from([4]),Buffer.from(publicJwk.x,'base64url'),Buffer.from(publicJwk.y,'base64url')]);
  const oldPrivate=process.env.VAPID_PRIVATE_KEY,oldPublic=process.env.VAPID_PUBLIC_KEY;
  process.env.VAPID_PRIVATE_KEY=privatePem;process.env.VAPID_PUBLIC_KEY=publicRaw.toString('base64url');
  try{
    const token=createVapidToken('https://push.example.test/send/123'),parts=token.split('.');
    assert.equal(parts.length,3);
    const input=parts[0]+'.'+parts[1];
    assert.equal(crypto.verify('sha256',Buffer.from(input),{key:pair.publicKey,dsaEncoding:'ieee-p1363'},Buffer.from(parts[2],'base64url')),true);
    assert.equal(JSON.parse(Buffer.from(parts[1],'base64url').toString()).aud,'https://push.example.test');
  }finally{
    if(oldPrivate===undefined)delete process.env.VAPID_PRIVATE_KEY;else process.env.VAPID_PRIVATE_KEY=oldPrivate;
    if(oldPublic===undefined)delete process.env.VAPID_PUBLIC_KEY;else process.env.VAPID_PUBLIC_KEY=oldPublic;
  }
});

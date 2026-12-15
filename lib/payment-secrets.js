import crypto from 'node:crypto';
function key(){
  const value=process.env.BUSINESS_PAYMENT_ENCRYPTION_KEY||'';
  if(!value)throw new Error('BUSINESS_PAYMENT_ENCRYPTION_KEY is not configured.');
  const raw=/^[a-f0-9]{64}$/i.test(value)?Buffer.from(value,'hex'):Buffer.from(value,'base64url');
  if(raw.length!==32)throw new Error('BUSINESS_PAYMENT_ENCRYPTION_KEY must decode to exactly 32 bytes.');
  return raw;
}
export function encryptSecret(value){
  const iv=crypto.randomBytes(12),cipher=crypto.createCipheriv('aes-256-gcm',key(),iv);
  const encrypted=Buffer.concat([cipher.update(String(value),'utf8'),cipher.final()]);
  return Buffer.concat([iv,cipher.getAuthTag(),encrypted]).toString('base64url');
}
export function decryptSecret(value){
  const data=Buffer.from(String(value||''),'base64url');
  if(data.length<29)throw new Error('Encrypted payment credential is invalid.');
  const decipher=crypto.createDecipheriv('aes-256-gcm',key(),data.subarray(0,12));
  decipher.setAuthTag(data.subarray(12,28));
  return Buffer.concat([decipher.update(data.subarray(28)),decipher.final()]).toString('utf8');
}
export const paymentEncryptionReady=()=>{try{key();return true}catch{return false}};

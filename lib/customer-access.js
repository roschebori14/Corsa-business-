import crypto from 'node:crypto';

export function hashAccessToken(token){
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

export function isValidBookingId(id){
  return typeof id==='string' && /^[\w-]{1,60}$/.test(id);
}

export function verifyAccessToken(token,expectedHash){
  if(typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token)||typeof expectedHash!=='string'||!/^[a-f0-9]{64}$/.test(expectedHash))return false;
  const actual=Buffer.from(hashAccessToken(token),'hex');
  const expected=Buffer.from(expectedHash,'hex');
  return crypto.timingSafeEqual(actual,expected);
}

// Receipt links in status e-mails use a deterministic signed token, because the random
// booking-access token is only ever stored as a hash and cannot be re-sent.
export function receiptToken(bizId,bookingId){
  const secret=process.env.JWT_SECRET||'';
  if(!secret)return '';
  return crypto.createHmac('sha256',secret).update(`receipt:${bizId}:${bookingId}`).digest('hex');
}
export function verifyReceiptToken(token,bizId,bookingId){
  const expected=receiptToken(bizId,bookingId);
  if(!expected||typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token))return false;
  return crypto.timingSafeEqual(Buffer.from(token,'hex'),Buffer.from(expected,'hex'));
}

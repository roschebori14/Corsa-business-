import crypto from 'node:crypto';

export function hashAccessToken(token){
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

export function isValidBookingId(id){
  return typeof id==='string' && /^[\\w-]{1,60}$/.test(id);
}

export function verifyAccessToken(token,expectedHash){
  if(typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token)||typeof expectedHash!=='string'||!/^[a-f0-9]{64}$/.test(expectedHash))return false;
  const actual=Buffer.from(hashAccessToken(token),'hex');
  const expected=Buffer.from(expectedHash,'hex');
  return crypto.timingSafeEqual(actual,expected);
}

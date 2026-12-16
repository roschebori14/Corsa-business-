import crypto from 'node:crypto';
export const SOURCES=['direct','google','facebook','instagram','whatsapp','tiktok','x','linkedin','corsa_directory','other'];

// Turns a raw document.referrer into one of a few safe, Firebase-key-friendly buckets.
export function normalizeSource(raw,ownHost=''){
  const value=String(raw||'').trim();
  if(!value||value==='direct')return 'direct';
  let host='';
  try{host=new URL(value).hostname.toLowerCase()}catch{return 'other'}
  if(ownHost&&host===ownHost.toLowerCase())return 'corsa_directory';
  if(/(^|\.)google\.|(^|\.)bing\.com$|duckduckgo\.com$/.test(host))return 'google';
  if(/facebook\.com$|(^|\.)fb\.com$|(^|\.)fb\.me$|l\.messenger\.com$/.test(host))return 'facebook';
  if(/instagram\.com$/.test(host))return 'instagram';
  if(/whatsapp\.com$|(^|\.)wa\.me$/.test(host))return 'whatsapp';
  if(/tiktok\.com$/.test(host))return 'tiktok';
  if(/(^|\.)t\.co$|twitter\.com$|(^|\.)x\.com$/.test(host))return 'x';
  if(/linkedin\.com$|lnkd\.in$/.test(host))return 'linkedin';
  return 'other';
}
export const normalizeDevice=v=>v==='mobile'?'mobile':'desktop';
export const sessionKey=s=>crypto.createHash('sha256').update(String(s||'')).digest('hex').slice(0,24);


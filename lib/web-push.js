import crypto from 'node:crypto';
import {db} from './fb.js';

const b64=value=>Buffer.from(String(value||''),'base64url');
const b64u=value=>Buffer.from(value).toString('base64url');
const vapidPublic=()=>process.env.VAPID_PUBLIC_KEY||'';
const privateKey=()=>{
  const value=process.env.VAPID_PRIVATE_KEY||'';
  if(!value)throw new Error('VAPID_PRIVATE_KEY is not configured.');
  return value.includes('BEGIN PRIVATE KEY')?crypto.createPrivateKey(value):crypto.createPrivateKey({key:b64(value),format:'der',type:'pkcs8'});
};
const expand=(prk,info,length)=>{
  const blocks=[];let previous=Buffer.alloc(0),size=0,counter=1;
  while(size<length){previous=crypto.createHmac('sha256',prk).update(Buffer.concat([previous,info,Buffer.from([counter++])])).digest();blocks.push(previous);size+=previous.length;}
  return Buffer.concat(blocks).subarray(0,length);
};
export function encryptPushPayload(subscription,payload){
  const ua=b64(subscription.keys.p256dh),auth=b64(subscription.keys.auth);
  if(ua.length!==65||auth.length<16)throw new Error('Invalid push subscription keys.');
  const pair=crypto.generateKeyPairSync('ec',{namedCurve:'prime256v1'});
  const jwk=pair.privateKey.export({format:'jwk'});
  const ecdh=crypto.createECDH('prime256v1');ecdh.setPrivateKey(b64(jwk.d));
  const as=Buffer.concat([Buffer.from([4]),b64(jwk.x),b64(jwk.y)]);
  const shared=ecdh.computeSecret(ua);
  const keyPrk=crypto.createHmac('sha256',auth).update(shared).digest();
  const keyInfo=Buffer.concat([Buffer.from('WebPush: info\0'),ua,as]);
  const ikm=expand(keyPrk,keyInfo,32),salt=crypto.randomBytes(16);
  const prk=crypto.createHmac('sha256',salt).update(ikm).digest();
  const cek=expand(prk,Buffer.from('Content-Encoding: aes128gcm\0'),16);
  const nonce=expand(prk,Buffer.from('Content-Encoding: nonce\0'),12);
  const cipher=crypto.createCipheriv('aes-128-gcm',cek,nonce);
  const body=Buffer.concat([cipher.update(Buffer.concat([Buffer.from(payload),Buffer.from([2])])),cipher.final(),cipher.getAuthTag()]);
  const header=Buffer.alloc(21);salt.copy(header,0);header.writeUInt32BE(4096,16);header[20]=as.length;
  return Buffer.concat([header,as,body]);
}
export function createVapidToken(endpoint){
  const origin=new URL(endpoint).origin,now=Math.floor(Date.now()/1000);
  const header=b64u(JSON.stringify({typ:'JWT',alg:'ES256'})),payload=b64u(JSON.stringify({aud:origin,exp:now+12*60*60,sub:process.env.VAPID_SUBJECT||'mailto:support@corsa-business.com'}));
  const input=header+'.'+payload,signature=crypto.sign('sha256',Buffer.from(input),{key:privateKey(),dsaEncoding:'ieee-p1363'});
  return input+'.'+b64u(signature);
}
export const webPushReady=()=>!!(vapidPublic()&&process.env.VAPID_PRIVATE_KEY);
export const webPushPublicKey=()=>vapidPublic();
export const subscriptionId=endpoint=>crypto.createHash('sha256').update(String(endpoint)).digest('hex');
export async function sendPush(subscription,message){
  if(!webPushReady())return {ok:false,reason:'VAPID is not configured'};
  const endpoint=String(subscription?.endpoint||'');
  if(!endpoint.startsWith('https://'))return {ok:false,reason:'Invalid push endpoint'};
  const body=encryptPushPayload(subscription,JSON.stringify(message));
  const response=await fetch(endpoint,{method:'POST',headers:{
    'Authorization':'vapid t='+createVapidToken(endpoint)+', k='+vapidPublic(),
    'Content-Encoding':'aes128gcm','Content-Type':'application/octet-stream','TTL':'86400','Urgency':'normal'
  },body});
  return {ok:response.ok,status:response.status};
}
export async function sendBusinessPush(bizId,title,body){
  if(!webPushReady())return;
  const rows=(await db().ref('pushSubscriptions/'+bizId).get()).val()||{};
  await Promise.all(Object.entries(rows).map(async([id,subscription])=>{
    try{const result=await sendPush(subscription,{title,body,url:'/dashboard'});
      if(result.status===404||result.status===410)await db().ref('pushSubscriptions/'+bizId+'/'+id).remove();
    }catch(error){console.error('CORSA web push delivery failed:',error?.message||error);}
  }));
}

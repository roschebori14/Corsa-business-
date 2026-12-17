import {newId,set,db} from './fb.js';
import {sendMail,emailConfigured} from './mailer.js';
import {sendBusinessPush} from './web-push.js';
import {ownerAlertEmail,appUrl} from './email-templates.js';
const EMAIL_EVENT_TYPES=new Set(['booking','cancellation','escalation','payment','message']);
const THROTTLED_MS={message:10*60*1000};
async function emailAllowed(bizId,type){
  const ms=THROTTLED_MS[type]; if(!ms)return true;
  try{const r=await db().ref(`emailThrottle/${bizId}/${type}`).transaction(v=>(v&&Date.now()-Number(v)<ms)?undefined:Date.now());return !!r.committed}catch{return true}
}
async function recordEmailError(result,context){
  console.error('CORSA email failed:',context,(result.errors||[]).join(' | ')||result.error);
  try{await set('system/lastEmailError',{at:Date.now(),context,message:String((result.errors||[]).join(' | ')||result.error||'').slice(0,400)})}catch{}
}
export async function notify(biz,type,title,body){
  const id=newId();
  await set(`notifications/${biz.id}/${id}`,{id,type,title,body,read:false,createdAt:Date.now()});
  try{await sendBusinessPush(biz.id,title,body)}catch(error){console.error('CORSA push notification error:',error?.message||error)}
  if(!EMAIL_EVENT_TYPES.has(type))return {stored:true,emailSent:false,reason:'In-dashboard only event'};
  if(biz.notifyEmail===false)return {stored:true,emailSent:false,reason:'Email alerts disabled'};
  if(!biz.email)return {stored:true,emailSent:false,reason:'Business email missing'};
  if(!emailConfigured())return {stored:true,emailSent:false,reason:'No e-mail provider configured'};
  if(!(await emailAllowed(biz.id,type)))return {stored:true,emailSent:false,reason:'Throttled'};
  const m=ownerAlertEmail({title,body,dashboardUrl:appUrl()+'/dashboard'});
  const result=await sendMail({to:biz.email,subject:m.subject,text:m.text,html:m.html});
  if(!result.ok){await recordEmailError(result,'notify:'+type);return {stored:true,emailSent:false,reason:result.error}}
  return {stored:true,emailSent:true,provider:result.provider};
}
export async function sendEmail(to,subject,text,html){
  const result=await sendMail({to,subject,text,html});
  if(!result.ok){await recordEmailError(result,'transactional');return {ok:false,reason:result.error,detail:result.errors}}
  return {ok:true,provider:result.provider};
}

export const emailReady=()=>emailConfigured();

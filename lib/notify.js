import {newId,set} from './fb.js';
import {sendBusinessPush} from './web-push.js';
import {ownerAlertEmail,appUrl} from './email-templates.js';
const EMAIL_EVENT_TYPES=new Set(['booking','cancellation','escalation','payment']);
export async function notify(biz,type,title,body){
  const id=newId();
  await set(`notifications/${biz.id}/${id}`,{id,type,title,body,read:false,createdAt:Date.now()});
  try{await sendBusinessPush(biz.id,title,body)}catch(error){console.error('CORSA push notification error:',error?.message||error)}
  if(EMAIL_EVENT_TYPES.has(type)&&process.env.RESEND_API_KEY&&process.env.EMAIL_FROM&&biz.email&&biz.notifyEmail!==false){
    try{
      const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${process.env.RESEND_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({from:process.env.EMAIL_FROM,to:[biz.email],...(()=>{const m=ownerAlertEmail({title,body,dashboardUrl:appUrl()+'/dashboard'});return {subject:m.subject,text:m.text,html:m.html}})()})});
      if(!response.ok){const detail=await response.text();console.error('CORSA notification email failed:',response.status,detail.slice(0,500));return {stored:true,emailSent:false,status:response.status};}
      return {stored:true,emailSent:true};
    }catch(error){console.error('CORSA notification email error:',error);return {stored:true,emailSent:false};}
  }
  return {stored:true,emailSent:false,reason:!EMAIL_EVENT_TYPES.has(type)?'In-dashboard only event':!process.env.RESEND_API_KEY?'RESEND_API_KEY missing':!process.env.EMAIL_FROM?'EMAIL_FROM missing':!biz.email?'Business email missing':'Email alerts disabled'};
}
export async function sendEmail(to,subject,text,html){
  if(!process.env.RESEND_API_KEY||!process.env.EMAIL_FROM||!to)return {ok:false,reason:'Email configuration or recipient missing'};
  try{
    const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${process.env.RESEND_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({from:process.env.EMAIL_FROM,to:[to],subject,text,...(html?{html}:{})})});
    const detail=await response.json().catch(()=>({}));
    if(!response.ok){console.error('CORSA transactional email failed:',response.status,detail);return {ok:false,status:response.status,detail};}
    return {ok:true,id:detail.id||null};
  }catch(error){console.error('CORSA transactional email error:',error);return {ok:false,reason:String(error)}}
}

export const emailReady=()=>!!(process.env.RESEND_API_KEY&&process.env.EMAIL_FROM);

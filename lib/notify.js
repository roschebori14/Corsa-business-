import {newId,set,get} from './fb';
export async function notify(biz,type,title,body){
  const id=newId(); await set(`notifications/${biz.id}/${id}`,{id,type,title,body,read:false,createdAt:Date.now()});
  if(process.env.RESEND_API_KEY&&biz.email&&biz.notifyEmail!==false){
    try{await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${process.env.RESEND_API_KEY}`,'Content-Type':'application/json'},
      body:JSON.stringify({from:process.env.EMAIL_FROM,to:[biz.email],subject:`[CORSA] ${title}`,text:body})})}catch{}
  }
}
export async function sendEmail(to,subject,text){
  if(!process.env.RESEND_API_KEY||!to)return false;
  try{await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${process.env.RESEND_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({from:process.env.EMAIL_FROM,to:[to],subject,text})});return true}catch{return false}
}

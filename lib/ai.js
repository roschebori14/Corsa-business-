import {slots,createBooking,nowLocal,dayOf} from './booking';
import {validateAssistantAction} from './ai-guardrails.js';
import {callGemini} from './gemini.js';
import {fallbackProviders,callFallbackProviders} from './llm-fallback.js';
import {ruleBasedReply,isFrench} from './ai-fallback.js';
import {set} from './fb.js';
const toOut=r=>(r.json&&typeof r.json==='object')?r.json:{reply:String(r.text||'').slice(0,1000),action:null};
// Provider chain: Gemini (several models) -> optional Groq/OpenRouter -> caller falls back to rule-based answers.
async function gemini(system,contents){
  let primary=null;
  if(process.env.GEMINI_API_KEY){
    try{return toOut(await callGemini({system,contents,apiKey:process.env.GEMINI_API_KEY}))}
    catch(e){primary=e;console.error('Gemini failed, trying fallbacks:',String(e?.message||e).slice(0,200))}
  }
  const providers=fallbackProviders();
  if(providers.length){
    try{return toOut(await callFallbackProviders({system,contents,providers}))}
    catch(e){throw primary||e}
  }
  throw primary||new Error('No AI provider is configured');
}
function systemPrompt(biz,services){
  const a=biz.ai||{}, n=nowLocal(biz);
  return `You are ${a.name||'the assistant'}, the customer assistant of "${biz.name}" (${biz.category||'business'}). Reply language: ${a.language||'same language as the customer'}. Style: ${a.style||'friendly, concise, professional'}.
Today is ${n.date} (${dayOf(n.date)}). Currency: XAF.
BOOKING RECEPTIONIST MODE: Your job is to complete appointments inside this chat, not tell customers to visit a booking page or explain how they can book. When a customer expresses booking intent without naming a service, list the available business services and their published prices, then ask which one they want. Guide them through the booking conversationally. Ask for the service if unclear, then preferred date, then check real availability using action "check", offer only returned available times, ask for customer name and phone (email is optional), summarize the exact service/date/time/customer details and ask for explicit confirmation. Ask only for the next missing detail; do not repeat details already supplied in conversation history. If a requested time is unavailable, offer real alternatives from the calendar. Never claim a slot is available unless action "check" returned it. Never claim a booking is created until action "book" succeeds. If booking fails because a slot was taken, apologize and check availability again. Do not merely say "you can book" or send them to another booking flow.
Only entries in SERVICES have online booking and confirmed catalogue prices. If SERVICES is empty, direct customers to the business for appointments and prices.
STRICT RULES: Use ONLY the facts below. Never invent prices, services, availability, or policies. If you do not know, use action "escalate". Never say a booking is confirmed yourself: use action "book" and the system will confirm. To know availability you MUST use action "check".
BUSINESS INFO: ${biz.description||''} Address: ${biz.address||'n/a'} Phone: ${biz.phone||'n/a'} Email: ${biz.email||'n/a'}
HOURS: ${JSON.stringify(biz.hours||{})} BREAKS: ${JSON.stringify(biz.breaks||[])}
SERVICES: ${JSON.stringify(services.map(s=>({id:s.id,name:s.name,price:s.price,minutes:s.duration,description:s.description||''})))}
PAYMENT DETAILS (businesses collect payment themselves; never claim a payment was received): ${JSON.stringify(biz.paymentMethods||{})} ${biz.paymentInfo||''}. When asked how to pay, clearly show only enabled methods with their exact number and account-holder name. Do not invent or alter payment details, and explain that payment is made directly to the business; CORSA has not verified or received it.
POLICIES: ${biz.policies||''} ${a.rules||''}
EXTRA INFO: ${String(a.info||'').slice(0,2500)}
FAQ: ${JSON.stringify((a.faqs||[]).slice(0,20).map(f=>({q:f.q,a:f.a})))}
Questions to ask when booking: ${a.questions||'name and phone number'}
Respond ONLY as JSON: {"reply":"text to customer","action":null | {"type":"check","serviceId":"..","date":"YYYY-MM-DD"} | {"type":"book","serviceId":"..","date":"YYYY-MM-DD","time":"HH:MM","name":"..","phone":"..","email":"optional"} | {"type":"escalate","reason":".."}}
Use "book" only after the customer clearly confirmed the summarized appointment details. A short "yes" counts only when the immediately preceding assistant message explicitly asked the customer to confirm this appointment.`;
}
const questionKey = text => String(text || '').trim().toLowerCase().replace(/[?.!\s]+$/u, '');
export async function runAssistant(biz,services,history,message){
  const a=biz.ai||{}; const low=message.toLowerCase();
  const bookingPattern=/\b(book|booking|reserve|reservation|appointment|rendez-?vous|r[ée]server|r[ée]servation|rdv)\b/i;
  const bookingIntent=bookingPattern.test(message)||history.slice(-4).some(m=>m.from==='customer'&&bookingPattern.test(m.text||''));
  const paymentQuestion=/\b(pay|payment|payments|momo|mobile money|orange money|how can i pay|how do i pay|payer|paiement|paiements|comment payer|comment puis-je payer|moyen de paiement)\b/i.test(message);
  if(paymentQuestion){
    const methods=biz.paymentMethods||{};
    const details=[];
    if(methods.momo?.enabled&&methods.momo.number&&methods.momo.accountName)details.push(`MTN Mobile Money: ${methods.momo.number} (Account name: ${methods.momo.accountName})`);
    if(methods.orange?.enabled&&methods.orange.number&&methods.orange.accountName)details.push(`Orange Money: ${methods.orange.number} (Account name: ${methods.orange.accountName})`);
    if(details.length)return {reply:`You can pay the business directly using:\n${details.join('\n')}\nPlease confirm the recipient name before sending. CORSA does not verify manual transfers.`,manual:true,fast:true};
  }
  if(!services.length&&biz.profileServices?.length){
    if(/\b(services?|offer|menu|prestations?|propos(?:ez)?|tarifs?|prices?|prix)\b/i.test(message)){
      return {reply:ruleBasedReply({biz,services,message}),manual:true,fast:true};
    }
    if(bookingPattern.test(message)){
      return {reply:isFrench(message,biz)?'Contactez directement l’entreprise pour fixer un rendez-vous.':'Please contact the business directly to arrange an appointment.',manual:true,fast:true};
    }
  }
  const question = questionKey(message);
  const match = !bookingIntent&&question&&a.faqs?.find(f=>f.a&&questionKey(f.q)===question);
  if(match)return {reply:match.a,manual:true};
  if(!bookingIntent){
    for(const f of a.faqs||[]){
      const kws=(f.keywords||'').split(',').map(k=>k.trim().toLowerCase()).filter(Boolean);
      if(f.a&&kws.some(k=>low.includes(k)))return {reply:f.a,manual:true};
    }
    // Answer common, data-backed questions locally before paying the model latency.
    // Booking intent deliberately bypasses this path so the receptionist can complete the appointment.
    const fastReply=ruleBasedReply({biz,services,message});
    if(fastReply)return {reply:fastReply,manual:true,fast:true};
  }
  if(!process.env.GEMINI_API_KEY&&!fallbackProviders().length){
    if(bookingIntent)return {reply:"I can't safely check or create an appointment right now because the booking assistant is temporarily unavailable. I've sent your request to the business team.",escalate:'Booking assistant provider unavailable'};
    const fb=ruleBasedReply({biz,services,message});return fb?{reply:fb,fallback:true}:{reply:"Thanks, I've passed your message to the team. They'll reply soon.",escalate:'AI not configured'}
  }
  const contents=history.slice(-6).map(m=>({role:m.from==='customer'?'user':'model',parts:[{text:String(m.text||'').slice(0,700)}]}));
  contents.push({role:'user',parts:[{text:message}]});
  const sys=systemPrompt(biz,services);
  try{
    for(let i=0;i<3;i++){
      const out=await gemini(sys,contents); const act=out.action;
      if(!act||!act.type)return {reply:(typeof out.reply==='string'&&out.reply.trim())?out.reply.trim():"Sorry, could you rephrase?"};
      if(!validateAssistantAction(act,services,history,message))return {reply:act.type==='book'?'Before I create this booking, please explicitly confirm that you want me to book this appointment.':'I could not safely verify that request. I will ask the business team to help.',escalate:act.type==='book'?undefined:'Invalid AI action'};
      if(act.type==='escalate')return {reply:out.reply||"I'll ask the team to help you with this.",escalate:act.reason||'Needs human'};
      if(act.type==='check'){
        const svc=services.find(s=>s.id===act.serviceId);
        const free=svc?await slots(biz,svc,act.date):null;
        contents.push({role:'model',parts:[{text:JSON.stringify(out)}]});
        contents.push({role:'user',parts:[{text:`SYSTEM RESULT (real calendar): ${svc?JSON.stringify({date:act.date,availableTimes:free}):'unknown serviceId'}. Now answer the customer using only this.`}]});
        continue;
      }
      if(act.type==='book'){
        const r=await createBooking(biz,{...act,source:'ai'});
        if(r.ok){const b=r.booking;return {booking:b,reply:`${b.status==='confirmed'?'✅ Your appointment is booked':'🕓 Your booking request has been received and is awaiting business approval'}: ${b.serviceName} on ${b.date} at ${b.time} for ${b.customerName}. Price: ${b.price} XAF. Reference: ${b.id.slice(-6).toUpperCase()}.`}}
        return {reply:`Sorry, I could not complete the booking: ${r.error}. Would you like to choose another time?`};
      }
    }
  }catch(e){const msg=String(e?.message||e).slice(0,300);console.error('AI assistant failed:',msg);try{await set('system/aiLastError',{at:Date.now(),status:e?.status||0,message:msg})}catch{}if(bookingIntent)return {reply:"I'm having trouble accessing the live booking assistant right now. I haven't created an appointment. I've sent your request to the business team so they can help.",escalate:'Booking assistant error: '+msg.slice(0,120)};const fb=ruleBasedReply({biz,services,message});if(fb)return {reply:fb,fallback:true};return {reply:"Thanks, I've passed your message to the team. They'll reply soon.",escalate:'AI error: '+msg.slice(0,140)}}
  return {reply:"Let me get the team to help you with this.",escalate:'Loop'};
}

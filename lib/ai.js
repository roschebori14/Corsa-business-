import {slots,createBooking,nowLocal,dayOf} from './booking';
import {validateAssistantAction} from './ai-guardrails.js';
async function gemini(system,contents){
  const m=process.env.GEMINI_MODEL||'gemini-2.0-flash';
  const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':process.env.GEMINI_API_KEY},
    body:JSON.stringify({systemInstruction:{parts:[{text:system}]},contents,generationConfig:{temperature:0.3,responseMimeType:'application/json'}})});
  if(!r.ok)throw new Error('AI '+r.status);
  const j=await r.json(); const t=j.candidates?.[0]?.content?.parts?.[0]?.text||'{}';
  try{return JSON.parse(t.replace(/```json|```/g,'').trim())}catch{return {reply:t,action:null}}
}
function systemPrompt(biz,services){
  const a=biz.ai||{}, n=nowLocal();
  return `You are ${a.name||'the assistant'}, the customer assistant of "${biz.name}" (${biz.category||'business'}). Reply language: ${a.language||'same language as the customer'}. Style: ${a.style||'friendly, concise, professional'}.
Today is ${n.date} (${dayOf(n.date)}). Currency: XAF.
STRICT RULES: Use ONLY the facts below. Never invent prices, services, availability, or policies. If you do not know, use action "escalate". Never say a booking is confirmed yourself: use action "book" and the system will confirm. To know availability you MUST use action "check".
BUSINESS INFO: ${biz.description||''} Address: ${biz.address||'n/a'} Phone: ${biz.phone||'n/a'} Email: ${biz.email||'n/a'}
HOURS: ${JSON.stringify(biz.hours||{})} BREAKS: ${JSON.stringify(biz.breaks||[])}
SERVICES: ${JSON.stringify(services.map(s=>({id:s.id,name:s.name,price:s.price,minutes:s.duration,description:s.description||''})))}
PAYMENT DETAILS (businesses collect payment themselves; never claim a payment was received): ${biz.paymentInfo||'not provided'}
POLICIES: ${biz.policies||''} ${a.rules||''}
EXTRA INFO: ${a.info||''}
FAQ: ${JSON.stringify((a.faqs||[]).map(f=>({q:f.q,a:f.a})))}
Questions to ask when booking: ${a.questions||'name and phone number'}
Respond ONLY as JSON: {"reply":"text to customer","action":null | {"type":"check","serviceId":"..","date":"YYYY-MM-DD"} | {"type":"book","serviceId":"..","date":"YYYY-MM-DD","time":"HH:MM","name":"..","phone":".."} | {"type":"escalate","reason":".."}}
Use "book" only after the customer clearly confirmed service, date, time and gave name and phone.`;
}
export async function runAssistant(biz,services,history,message){
  const a=biz.ai||{}; const low=message.toLowerCase();
  for(const f of a.faqs||[]){
    const kws=(f.keywords||'').split(',').map(k=>k.trim().toLowerCase()).filter(Boolean);
    if(f.a&&kws.some(k=>low.includes(k)))return {reply:f.a,manual:true};
  }
  if(!process.env.GEMINI_API_KEY)return {reply:"Thanks, I've passed your message to the team. They'll reply soon.",escalate:'AI not configured'};
  const contents=history.slice(-12).map(m=>({role:m.from==='customer'?'user':'model',parts:[{text:m.text}]}));
  contents.push({role:'user',parts:[{text:message}]});
  const sys=systemPrompt(biz,services);
  try{
    for(let i=0;i<3;i++){
      const out=await gemini(sys,contents); const act=out.action;
      if(!act||!act.type)return {reply:out.reply||"Sorry, could you rephrase?"};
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
        if(r.ok){const b=r.booking;return {reply:`${b.status==='confirmed'?'✅ Booking confirmed':'🕓 Booking request received (awaiting approval)'}: ${b.serviceName} on ${b.date} at ${b.time} for ${b.customerName}. Reference: ${b.id.slice(-6).toUpperCase()}.`}}
        return {reply:`Sorry, I could not complete the booking: ${r.error}. Would you like to choose another time?`};
      }
    }
  }catch(e){return {reply:"Thanks, I've passed your message to the team. They'll reply soon.",escalate:'AI error'}}
  return {reply:"Let me get the team to help you with this.",escalate:'Loop'};
}

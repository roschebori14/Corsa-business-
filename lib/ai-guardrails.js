const CONFIRM=/\b(?:confirm(?:ed)?|book it|reserve it|go ahead|proceed|that's fine|that works|je confirme|confirmez|réserve(?:z)?|d'accord[, ]+(?:réservez|confirmez))\b/i;
const SHORT_YES=/^(?:yes|yes please|ok|okay|oui|d'accord|confirm|confirmed|go ahead)[.! ]*$/i;
const ASKED=/\b(?:shall i book|would you like me to book|confirm (?:the )?booking|should i reserve|do you want me to book|je confirme|confirmez-vous)\b/i;
export function hasExplicitBookingConfirmation(history,message){
  const current=String(message||'').trim();
  if(/\\b(?:no|nope|don't|do not|not|never|cancel|stop|non|annule|n'annulez pas)\\b/i.test(current))return false;
  if(CONFIRM.test(current))return true;
  if(!SHORT_YES.test(current))return false;
  const lastAssistant=[...(history||[])].reverse().find(m=>m?.from!=='customer'&&m?.from!=='user');
  return ASKED.test(String(lastAssistant?.text||''));
}
export function validateAssistantAction(action,services,history,message){
  if(!action||typeof action!=='object'||!['check','book','escalate'].includes(action.type))return false;
  if(action.type==='escalate')return true;
  const service=services.find(s=>s.id===action.serviceId);
  if(!service)return false;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(String(action.date||'')))return false;
  if(action.type==='check')return true;
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(String(action.time||''))&&
    typeof action.name==='string'&&action.name.trim().length>0&&action.name.length<=100&&
    typeof action.phone==='string'&&action.phone.trim().length>0&&action.phone.length<=40&&
    (action.email===undefined||(typeof action.email==='string'&&action.email.length<=160&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(action.email)))&&
    hasExplicitBookingConfirmation(history,message);
}

export function normalizeCustomerEmail(value){return String(value||'').trim().toLowerCase();}
export function validCustomerRegistration({email,password,name,phone}={}){
 const normalized=normalizeCustomerEmail(email);
 return /^[^\\s@\\\\]+@[^\\s@\\\\.]+(?:\\.[^\\s@\\\\.]+)+$/.test(normalized)&&String(password||'').length>=10&&String(password||'').length<=128&&!!String(name||'').trim()&&String(name||'').trim().length<=100&&String(phone||'').trim().length<=40;
}
export function matchesVerifiedCustomerEmail(booking,email){const verified=normalizeCustomerEmail(email);return !!verified&&normalizeCustomerEmail(booking?.email)===verified;}

export async function reportError(error,context={}){
  const endpoint=process.env.ERROR_MONITORING_WEBHOOK||'';
  if(!endpoint)return;
  let url;try{url=new URL(endpoint);if(url.protocol!=='https:')return;}catch{return;}
  const payload={
    source:'corsa-business',
    errorType:String(error?.name||'Error').slice(0,80),
    message:String(error?.message||'Unhandled server error').replace(/[\\w-]{24,}/g,'[redacted]').slice(0,240),
    route:String(context.route||'').slice(0,120),
    method:String(context.method||'').slice(0,10),
    at:new Date().toISOString()
  };
  try{await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(2500)});}
  catch(e){console.error('CORSA error-monitor delivery failed:',e?.name||'Error');}
}

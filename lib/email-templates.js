// Branded, table-based HTML e-mails (safe for Gmail/Outlook) with plain-text fallbacks.
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const appUrl=()=>(process.env.APP_URL||'https://corsa-business.vercel.app').replace(/\/$/,'');
const money=n=>new Intl.NumberFormat('fr-FR').format(Math.round(Number(n)||0)).replace(/[\u202f\u00a0]/g,' ')+' XAF';

function layout({preheader,title,intro,rows=[],buttons=[],footer}){
  const rowHtml=rows.map(([k,v])=>`<tr><td style="padding:9px 0;color:#596e75;font-size:13px;border-bottom:1px solid #e6efed">${esc(k)}</td><td style="padding:9px 0;text-align:right;font-weight:700;color:#102f32;font-size:14px;border-bottom:1px solid #e6efed">${esc(v)}</td></tr>`).join('');
  const btnHtml=buttons.map((b,i)=>`<a href="${esc(b.href)}" style="display:inline-block;margin:6px 8px 0 0;padding:12px 20px;border-radius:10px;font-weight:700;font-size:14px;text-decoration:none;${i===0?'background:#08786a;color:#ffffff;':'background:#eef6f4;color:#075e55;'}">${esc(b.label)}</a>`).join('');
  return `<!doctype html><html><body style="margin:0;background:#f1f6f5;font-family:'DM Sans',Segoe UI,Roboto,Arial,sans-serif"><span style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(preheader||'')}</span>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:28px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border-radius:18px;overflow:hidden;border:1px solid #dce6e4">
<tr><td style="background:#092f32;padding:22px 28px"><span style="display:inline-block;width:30px;height:30px;line-height:30px;text-align:center;border-radius:9px;background:#8ae4c2;color:#083f3c;font-weight:900;font-size:17px;vertical-align:middle">C</span><span style="color:#ffffff;font-weight:800;font-size:18px;letter-spacing:-.03em;vertical-align:middle;margin-left:10px">CORSA <span style="font-weight:400;color:#9ef0c9">Business</span></span></td></tr>
<tr><td style="padding:30px 28px 8px"><h1 style="margin:0 0 10px;font-size:24px;line-height:1.2;color:#102f32;letter-spacing:-.03em">${esc(title)}</h1><p style="margin:0 0 20px;color:#3f5a5f;font-size:15px;line-height:1.6">${esc(intro)}</p>
${rows.length?`<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom:22px">${rowHtml}</table>`:''}${btnHtml}</td></tr>
<tr><td style="padding:22px 28px 28px;color:#738588;font-size:12px;line-height:1.6">${esc(footer||'You are receiving this e-mail because of activity on CORSA Business.')}</td></tr>
</table></td></tr></table></body></html>`;
}
const textOf=({title,intro,rows=[],buttons=[]})=>[title,'',intro,'',...rows.map(([k,v])=>`${k}: ${v}`),'',...buttons.map(b=>`${b.label}: ${b.href}`)].join('\n');

export function bookingEmail({biz,booking,kind='created',manageUrl='',receiptUrl=''}){
  const ref=String(booking.id||'').slice(-6).toUpperCase();
  const copy={
    created:booking.status==='confirmed'?['Booking confirmed','Your appointment is confirmed. Your receipt is ready to download.']:['Booking request received',`${biz.name} will review your request and confirm it shortly. You will get another e-mail.`],
    confirmed:['Your booking is confirmed',`${biz.name} confirmed your appointment. See you soon.`],
    cancelled:['Your booking was cancelled',`${biz.name} cancelled this appointment. You can book another time on their page.`],
    rejected:['Your booking could not be accepted',`${biz.name} could not accept this request. Please choose another time.`],
    reminder:['Reminder: your appointment is tomorrow',`A friendly reminder of your appointment at ${biz.name}.`],
    completed:['Thank you for your visit',`Your appointment at ${biz.name} is complete. Your receipt is attached below for your records.`]
  }[kind]||['Booking update',`There is an update on your booking with ${biz.name}.`];
  const rows=[['Business',biz.name],['Service',booking.serviceName],['Date',booking.date],['Time',booking.time],['Amount',money(booking.price)],['Reference',ref]];
  const buttons=[];
  if(receiptUrl&&!['cancelled','rejected'].includes(kind))buttons.push({label:'Download receipt (PDF)',href:receiptUrl});
  if(manageUrl&&['created','confirmed','reminder'].includes(kind))buttons.push({label:'Manage booking',href:manageUrl});
  const parts={title:copy[0],intro:copy[1],rows,buttons};
  return {subject:`${copy[0]} - ${biz.name}`,text:textOf(parts),html:layout({preheader:copy[1],...parts,footer:`Booking reference ${ref}. Questions? Contact ${biz.name}${biz.phone?' on '+biz.phone:''}.`})};
}
export function ownerAlertEmail({title,body,dashboardUrl}){
  const parts={title,intro:body,rows:[],buttons:dashboardUrl?[{label:'Open dashboard',href:dashboardUrl}]:[]};
  return {subject:`[CORSA] ${title}`,text:textOf(parts),html:layout({preheader:body,...parts,footer:'You can turn e-mail alerts off in Settings in your CORSA dashboard.'})};
}
export function trafficDigestEmail({biz,summary,dashboardUrl}){
  const rows=[['Page views (7 days)',String(summary.views7)],['Unique visitors (7 days)',String(summary.unique7)],['Booking starts (7 days)',String(summary.bookingStarts7)],['Top source',summary.topSource||'-']];
  const parts={title:'Your public page this week',intro:`Here is how ${biz.name} performed on CORSA over the last 7 days.`,rows,buttons:dashboardUrl?[{label:'See full analytics',href:dashboardUrl}]:[]};
  return {subject:`Weekly page report - ${biz.name}`,text:textOf(parts),html:layout({preheader:parts.intro,...parts})};
}

export function actionEmail({kind='verify',link,ttl='24 hours'}){
  const verify=kind==='verify';
  const title=verify?'Verify your email address':'Reset your password';
  const intro=verify?'Welcome to CORSA Business. Confirm your email address to activate your account and start receiving booking alerts.':'We received a request to reset your CORSA Business password. Choose a new password using the button below.';
  const parts={title,intro,rows:[],buttons:[{label:verify?'Verify my email':'Reset my password',href:link}]};
  const footer=`This link expires in ${ttl} and can be opened again if the page did not finish loading. If the button does not work, copy this address into your browser: ${link} \u2014 If you did not request this, you can safely ignore this e-mail.`;
  return {subject:verify?'Verify your CORSA Business email':'Reset your CORSA Business password',text:`${title}\n\n${intro}\n\n${link}\n\nThis link expires in ${ttl}. If you did not request this, ignore this e-mail.`,html:layout({preheader:intro,...parts,footer})};
}

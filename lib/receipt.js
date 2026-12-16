// Dependency-free PDF receipt generator (A4, built-in Helvetica fonts).
// Used by GET /api/public/:slug/booking/:id/receipt so clients can download a receipt after booking.

const W_REG=[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
const W_BOLD=[278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584];
export const _widthTables={W_REG,W_BOLD};

const MAP={'’':"'",'‘':"'",'“':'"','”':'"','–':'-','—':'-','…':'...','\u00a0':' ','\u202f':' '};
// Keep Latin-1 (covers French accents); replace anything else so the PDF never breaks.
export const clean=s=>String(s??'').replace(/[’‘“”–—…\u00a0\u202f]/g,c=>MAP[c]).replace(/[\r\n\t]+/g,' ').replace(/[^\x20-\x7e\u00a1-\u00ff]/g,'?');
export function textWidth(s,size,bold=false){
  const t=bold?W_BOLD:W_REG;let w=0;
  for(const ch of clean(s)){const c=ch.charCodeAt(0);w+=(c>=32&&c<=126?t[c-32]:556)}
  return w*size/1000;
}
export function wrap(s,size,maxW,bold=false){
  const words=clean(s).split(' ').filter(Boolean),lines=[];let line='';
  for(const word of words){
    let w=word;
    while(textWidth(w,size,bold)>maxW&&w.length>1){ // hard-break very long tokens
      let i=w.length;while(i>1&&textWidth(w.slice(0,i),size,bold)>maxW)i--;
      if(line){lines.push(line);line=''}
      lines.push(w.slice(0,i));w=w.slice(i);
    }
    const next=line?line+' '+w:w;
    if(textWidth(next,size,bold)<=maxW)line=next;else{if(line)lines.push(line);line=w}
  }
  if(line)lines.push(line);
  return lines.length?lines:[''];
}
const hex=h=>{const n=parseInt(h.replace('#',''),16);return [(n>>16)&255,(n>>8)&255,n&255].map(v=>(v/255).toFixed(3)).join(' ')};
const esc=s=>clean(s).replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)');

class Page{
  constructor(w=595.28,h=841.89){this.w=w;this.h=h;this.ops=[]}
  y(top){return this.h-top} // convert top-based y to PDF coordinates
  rect(x,top,w,h,fill,radius=0){
    const y=this.y(top+h);this.ops.push(`${hex(fill)} rg`);
    if(!radius){this.ops.push(`${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);return}
    const r=Math.min(radius,w/2,h/2),k=r*0.5523;
    const p=[`${(x+r).toFixed(2)} ${y.toFixed(2)} m`,`${(x+w-r).toFixed(2)} ${y.toFixed(2)} l`,
      `${(x+w-r+k).toFixed(2)} ${y.toFixed(2)} ${(x+w).toFixed(2)} ${(y+r-k).toFixed(2)} ${(x+w).toFixed(2)} ${(y+r).toFixed(2)} c`,
      `${(x+w).toFixed(2)} ${(y+h-r).toFixed(2)} l`,
      `${(x+w).toFixed(2)} ${(y+h-r+k).toFixed(2)} ${(x+w-r+k).toFixed(2)} ${(y+h).toFixed(2)} ${(x+w-r).toFixed(2)} ${(y+h).toFixed(2)} c`,
      `${(x+r).toFixed(2)} ${(y+h).toFixed(2)} l`,
      `${(x+r-k).toFixed(2)} ${(y+h).toFixed(2)} ${x.toFixed(2)} ${(y+h-r+k).toFixed(2)} ${x.toFixed(2)} ${(y+h-r).toFixed(2)} c`,
      `${x.toFixed(2)} ${(y+r).toFixed(2)} l`,
      `${x.toFixed(2)} ${(y+r-k).toFixed(2)} ${(x+r-k).toFixed(2)} ${y.toFixed(2)} ${(x+r).toFixed(2)} ${y.toFixed(2)} c f`];
    this.ops.push(p.join('\n'));
  }
  line(x1,top1,x2,top2,color='#dce6e4',width=.8){
    this.ops.push(`${hex(color).replace(/ /g,' ')} RG ${width} w ${x1.toFixed(2)} ${this.y(top1).toFixed(2)} m ${x2.toFixed(2)} ${this.y(top2).toFixed(2)} l S`);
  }
  text(s,x,top,{size=10,bold=false,color='#102f32',align='left',width=0}={}){
    const tw=textWidth(s,size,bold);
    let px=x;if(align==='right')px=x-tw;else if(align==='center')px=x-tw/2;
    this.ops.push(`BT ${hex(color)} rg /${bold?'F2':'F1'} ${size} Tf ${px.toFixed(2)} ${this.y(top+size*.8).toFixed(2)} Td (${esc(s)}) Tj ET`);
    return tw;
  }
}

function buildPdf(page,meta={}){
  const objects=[];
  const add=body=>{objects.push(body);return objects.length};
  const catalog=add('');const pages=add('');
  const f1=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  const f2=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  const stream=Buffer.from(page.ops.join('\n'),'latin1');
  const content=add(`<< /Length ${stream.length} >>\nstream\n${stream.toString('latin1')}\nendstream`);
  const pageObj=add(`<< /Type /Page /Parent ${pages} 0 R /MediaBox [0 0 ${page.w.toFixed(2)} ${page.h.toFixed(2)}] /Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R >> >> /Contents ${content} 0 R >>`);
  const info=add(`<< /Title (${esc(meta.title||'Receipt')}) /Producer (CORSA Business) /Creator (CORSA Business) >>`);
  objects[catalog-1]=`<< /Type /Catalog /Pages ${pages} 0 R >>`;
  objects[pages-1]=`<< /Type /Pages /Kids [${pageObj} 0 R] /Count 1 >>`;
  let out='%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n';const offsets=[];
  objects.forEach((body,i)=>{offsets.push(Buffer.byteLength(out,'latin1'));out+=`${i+1} 0 obj\n${body}\nendobj\n`});
  const xref=Buffer.byteLength(out,'latin1');
  out+=`xref\n0 ${objects.length+1}\n0000000000 65535 f \n`+offsets.map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('');
  out+=`trailer\n<< /Size ${objects.length+1} /Root ${catalog} 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(out,'latin1');
}

export const receiptNumber=id=>'RC-'+String(id||'').slice(-6).toUpperCase();
const money=n=>new Intl.NumberFormat('fr-FR').format(Math.round(Number(n)||0)).replace(/[\u202f\u00a0]/g,' ')+' XAF';
const prettyDate=(d,lang)=>{try{return new Date(d+'T00:00:00Z').toLocaleDateString(lang==='fr'?'fr-FR':'en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})}catch{return d}};

const COPY={
  en:{receipt:'RECEIPT',number:'Receipt no.',issued:'Issued',from:'From',billed:'Billed to',service:'Service',when:'Date & time',duration:'Duration',amount:'Amount',total:'Total',paid:'PAID',unpaid:'PAY AT THE BUSINESS',pending:'AWAITING CONFIRMATION',cancelled:'CANCELLED',status:'Booking status',ref:'Booking reference',payment:'Payment',thanks:'Thank you for your booking.',note:'This receipt confirms your booking with the business above. Keep your private booking link to reschedule or cancel.',min:'min',generated:'Generated by CORSA Business',phone:'Phone',email:'Email',notes:'Notes'},
  fr:{receipt:'REÇU',number:'Reçu n°',issued:'Émis le',from:'De',billed:'Facturé à',service:'Prestation',when:'Date et heure',duration:'Durée',amount:'Montant',total:'Total',paid:'PAYÉ',unpaid:'À RÉGLER SUR PLACE',pending:'EN ATTENTE DE CONFIRMATION',cancelled:'ANNULÉ',status:'Statut',ref:'Référence',payment:'Paiement',thanks:'Merci pour votre réservation.',note:'Ce reçu confirme votre réservation auprès de l’entreprise ci-dessus. Conservez votre lien privé pour modifier ou annuler.',min:'min',generated:'Généré par CORSA Business',phone:'Téléphone',email:'E-mail',notes:'Notes'}
};

export function renderReceipt({biz,booking,lang='en'}){
  const c=COPY[lang==='fr'?'fr':'en'],p=new Page(),L=48,R=p.w-48,CW=R-L;
  const status=booking.status,paid=booking.paymentStatus==='paid';
  // header band
  p.rect(0,0,p.w,128,'#092f32');
  p.rect(L,34,34,34,'#8ae4c2',10);
  p.text('C',L+17,40,{size:21,bold:true,color:'#083f3c',align:'center'});
  p.text('CORSA',L+46,38,{size:17,bold:true,color:'#ffffff'});
  p.text('Business',L+46,58,{size:10,color:'#9ef0c9'});
  p.text(c.receipt,R,34,{size:26,bold:true,color:'#ffffff',align:'right'});
  p.text(receiptNumber(booking.id),R,68,{size:11,bold:true,color:'#8ae4c2',align:'right'});
  p.text(c.issued+' '+new Date().toLocaleDateString(lang==='fr'?'fr-FR':'en-GB',{day:'numeric',month:'long',year:'numeric'}),R,86,{size:9,color:'#c1e0d7',align:'right'});
  // status pill
  const label=status==='cancelled'||status==='rejected'?c.cancelled:paid?c.paid:status==='pending'?c.pending:c.unpaid;
  const pillBg=status==='cancelled'||status==='rejected'?'#fde2e2':paid?'#d9f5e8':status==='pending'?'#fff0d0':'#e1f7ed';
  const pillFg=status==='cancelled'||status==='rejected'?'#a51f1f':paid?'#08754c':status==='pending'?'#98600b':'#075e55';
  const pw=textWidth(label,9,true)+26;
  p.rect(L,102,pw,18,pillBg,9);p.text(label,L+13,106,{size:9,bold:true,color:pillFg});
  // from / billed to
  let top=160;const colW=CW/2-14;
  p.text(c.from,L,top,{size:8.5,bold:true,color:'#596e75'});
  p.text(c.billed,L+CW/2+14,top,{size:8.5,bold:true,color:'#596e75'});
  top+=16;
  let leftTop=top,rightTop=top;
  p.text(biz.name||'Business',L,leftTop,{size:14,bold:true});leftTop+=22;
  const bizLines=[biz.address,biz.phone&&`${c.phone}: ${biz.phone}`,biz.email&&`${c.email}: ${biz.email}`].filter(Boolean).flatMap(x=>wrap(x,10,colW));
  for(const l of bizLines){p.text(l,L,leftTop,{size:10,color:'#596e75'});leftTop+=14}
  p.text(booking.customerName||'-',L+CW/2+14,rightTop,{size:14,bold:true});rightTop+=22;
  const custLines=[booking.phone&&`${c.phone}: ${booking.phone}`,booking.email&&`${c.email}: ${booking.email}`].filter(Boolean).flatMap(x=>wrap(x,10,colW));
  for(const l of custLines){p.text(l,L+CW/2+14,rightTop,{size:10,color:'#596e75'});rightTop+=14}
  top=Math.max(leftTop,rightTop)+22;
  // line items table
  p.rect(L,top,CW,28,'#eef6f4',8);
  p.text(c.service,L+14,top+9,{size:9,bold:true,color:'#27464a'});
  p.text(c.amount,R-14,top+9,{size:9,bold:true,color:'#27464a',align:'right'});
  top+=28;
  const svcLines=wrap(booking.serviceName||'Service',12,CW-170,true);
  let rowTop=top+16;
  for(const l of svcLines){p.text(l,L+14,rowTop,{size:12,bold:true});rowTop+=16}
  p.text(prettyDate(booking.date,lang)+' - '+booking.time,L+14,rowTop,{size:10,color:'#596e75'});rowTop+=14;
  if(booking.duration)p.text(`${c.duration}: ${booking.duration} ${c.min}`,L+14,rowTop,{size:10,color:'#596e75'});
  if(booking.duration)rowTop+=14;
  p.text(money(booking.price),R-14,top+16,{size:12,bold:true,align:'right'});
  top=rowTop+14;
  p.line(L,top,R,top);
  // totals box
  top+=18;
  const boxW=250,bx=R-boxW;
  p.rect(bx,top,boxW,62,'#092f32',12);
  p.text(c.total,bx+18,top+14,{size:10,bold:true,color:'#9ef0c9'});
  p.text(money(booking.price),R-18,top+13,{size:18,bold:true,color:'#ffffff',align:'right'});
  p.text(paid?c.paid:c.unpaid,bx+18,top+40,{size:8.5,bold:true,color:paid?'#8ae4c2':'#c1e0d7'});
  // details block (left of totals)
  let dTop=top;
  const detail=(k,v)=>{p.text(k,L,dTop,{size:9,color:'#596e75'});p.text(v,L+110,dTop,{size:10,bold:true});dTop+=18};
  detail(c.ref,String(booking.id||'').slice(-6).toUpperCase());
  detail(c.status,String(status||'').replace(/^./,x=>x.toUpperCase()));
  detail(c.payment,paid?c.paid:c.unpaid);
  top=Math.max(top+62,dTop)+30;
  if(booking.notes){
    p.text(c.notes,L,top,{size:9,bold:true,color:'#596e75'});top+=15;
    for(const l of wrap(booking.notes,10,CW).slice(0,4)){p.text(l,L,top,{size:10,color:'#27464a'});top+=14}
    top+=12;
  }
  // thanks
  p.rect(L,top,CW,56+Math.max(0,wrap(c.note,9,CW-36).length-2)*12,'#f4f9f8',12);
  p.text(c.thanks,L+18,top+14,{size:12,bold:true,color:'#075e55'});
  let nTop=top+34;for(const l of wrap(c.note,9,CW-36)){p.text(l,L+18,nTop,{size:9,color:'#596e75'});nTop+=12}
  // footer
  p.line(L,p.h-66,R,p.h-66);
  p.text(c.generated,L,p.h-52,{size:8.5,color:'#738588'});
  p.text(receiptNumber(booking.id),R,p.h-52,{size:8.5,bold:true,color:'#738588',align:'right'});
  return buildPdf(p,{title:`${c.receipt} ${receiptNumber(booking.id)} - ${biz.name||''}`});
}

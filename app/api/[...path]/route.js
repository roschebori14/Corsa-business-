import {catalogueImage,publicCatalogue,serviceDirectory} from '@/lib/catalogue';
import {publicLink} from '@/lib/public-links.js';
import {NextResponse,after} from 'next/server';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import {get,set,upd,del,list,newId,db} from '@/lib/fb';
import {issue,logout,me,issueCustomer,logoutCustomer,customerMe} from '@/lib/auth';
import {slots,createBooking,setStatus,reschedule,isActive,nowLocal} from '@/lib/booking';
import {notify,sendEmail,emailReady} from '@/lib/notify';
import {emailConfigured,emailProviders} from '@/lib/mailer.js';
import {ownerAlertEmail,appUrl as emailAppUrl} from '@/lib/email-templates.js';
import {actionEmail} from '@/lib/email-templates.js';
import {bookingSummary} from '@/lib/agenda';
import {initialAssistant} from '@/lib/registration';
import {runAssistant} from '@/lib/ai';
import {limited} from '@/lib/rate';
import {initiate,fapshiReady,initiateWithCredentials,validFapshiBase} from '@/lib/fapshi';
import {encryptSecret,decryptSecret,paymentEncryptionReady} from '@/lib/payment-secrets.js';
import {applyBusinessPayment} from '@/lib/business-billing.js';
import {applyPayment} from '@/lib/billing';
import {hashAccessToken,isValidBookingId,verifyAccessToken,receiptToken,verifyReceiptToken} from '@/lib/customer-access.js';
import {slugifyBusinessName as slugify} from '@/lib/slug.js';
import {dayOf,validClock,validWeekly} from '@/lib/staff.js';
import {directoryTokens as indexWords,directoryIndexKey as indexKey,isAfterDirectoryCursor} from '@/lib/directory-index.js';
import {webPushReady,webPushPublicKey,subscriptionId,sendBusinessPush} from '@/lib/web-push.js';
import {matchesVerifiedCustomerEmail,validCustomerRegistration,normalizeCustomerEmail} from '@/lib/customer-accounts.js';
import {reportError} from '@/lib/monitoring.js';
import {renderReceipt,receiptNumber} from '@/lib/receipt.js';
import {bookingEmail,trafficDigestEmail,appUrl} from '@/lib/email-templates.js';
import {recordVisit,recordEvent,getAnalytics,weeklySummary} from '@/lib/analytics.js';

export const dynamic='force-dynamic';
export const maxDuration=30;
const J=(d,s=200)=>NextResponse.json(d,{status:s,headers:{'Cache-Control':'private, no-store'}});
const ERR=(m,s=400)=>J({error:m},s);
const DAY=86400000;
// Legacy email index keys are lossy. Always compare the stored address before
// granting a session or delivering an account action link.
const matchesEmail=(row,email)=>!!email&&typeof row?.email==='string'&&row.email.trim().toLowerCase()===email;
const emailKey=e=>e.toLowerCase().replace(/[.#$\[\]\/]/g,'_');
async function issueEmailToken(uid,type,ttl=86400000){
  const token=crypto.randomBytes(32).toString('hex'),hash=crypto.createHash('sha256').update(token).digest('hex');
  await set('emailActionTokens/'+hash,{uid,type,createdAt:Date.now(),expiresAt:Date.now()+ttl,usedAt:0});
  return token;
}
async function sendActionLink(email,uid,type){
  const token=await issueEmailToken(uid,type),base=(process.env.APP_URL||'https://corsa-business.vercel.app').replace(/\/$/,'');
  const path=type.includes('verify')?'verify-email':'reset-password';
  const m=actionEmail({kind:type.includes('verify')?'verify':'reset',link:base+'/'+path+'?token='+token});
  return sendEmail(email,m.subject,m.text,m.html);
}
const defaultHours=()=>Object.fromEntries(['mon','tue','wed','thu','fri','sat','sun'].map(d=>[d,{open:'08:00',close:'18:00',closed:d==='sun'}]));
async function audit(u,action,detail){
  const ref=db().ref('audit');
  const record={at:Date.now(),by:u?.email||'anon',action,detail:detail||''};
  await ref.transaction(current=>{
    const rows=current&&typeof current==='object'?current:{};
    rows[newId()]=record;
    const cutoff=Date.now()-90*DAY;
    const kept=Object.entries(rows).filter(([,v])=>Number(v?.at)>=cutoff).sort((a,b)=>Number(b[1]?.at)-Number(a[1]?.at)).slice(0,1000);
    return Object.fromEntries(kept);
  });
}
// Keeps the search index of ONE business in sync with a single multi-location write
// (the old version awaited every token delete/write one by one: hundreds of round trips).
async function syncDirectory(biz){
  if(!biz?.id)return;
  const previous=(await get('directory/'+biz.id))||{},w={};
  for(const t of previous.searchTokens||[])w['directorySearch/'+t+'/'+biz.id]=null;
  for(const t of previous.locationTokens||[])w['directoryLocation/'+t+'/'+biz.id]=null;
  if(previous.categoryKey)w['directoryCategory/'+previous.categoryKey+'/'+biz.id]=null;
  if(biz.status!=='active'||!biz.slug||!biz.name){w['directory/'+biz.id]=null;await upd('',w);return;}
  const searchTokens=indexWords([biz.name,biz.description,biz.category,...Object.values(biz.socials||{}).filter(x=>typeof x==='string')].join(' '));
  const locationTokens=indexWords(biz.address),categoryKey=indexKey(biz.category||'Other');
  w['directory/'+biz.id]={id:biz.id,name:biz.name,slug:biz.slug,logo:biz.logo||'',cover:biz.cover||'',description:String(biz.description||'').slice(0,500),category:biz.category||'Other',address:biz.address||'',verified:biz.verified===true,createdAt:biz.createdAt||Date.now(),searchText:[biz.name,biz.description,biz.category,biz.address].join(' ').toLowerCase(),searchTokens,locationTokens,categoryKey};
  for(const t of searchTokens)w['directorySearch/'+t+'/'+biz.id]=true;     // later assignments win over the nulls above
  for(const t of locationTokens)w['directoryLocation/'+t+'/'+biz.id]=true;
  w['directoryCategory/'+categoryKey+'/'+biz.id]=true;
  await upd('',w);
}
// Builds the index for every business. NEVER runs inside a visitor's request: it is started after
// the response is sent, guarded by a lock so concurrent visitors do not start it twice.
async function backfillDirectory(){
  const lock=await db().ref('directoryMeta/backfillLock').transaction(c=>(c&&Date.now()-c<300000)?undefined:Date.now());
  if(!lock.committed)return;
  try{
    let failed=0;
    for(const biz of await list('businesses')){try{await syncDirectory(biz)}catch(e){failed++;console.error('directory backfill failed for',biz?.id,e?.message)}}
    if(!failed){await set('directoryMeta/indexVersion',2);await set('directoryMeta/backfilledAt',Date.now())}
  }finally{await del('directoryMeta/backfillLock').catch(()=>{})}
}
async function bizBySlug(slug){const id=await get(`slugs/${String(slug).toLowerCase()}`);return id?get(`businesses/${id}`):null}
const publicBiz=async b=>({name:b.name,slug:b.slug,logo:b.logo||'',cover:b.cover||'',description:b.description||'',category:b.category||'',address:b.address||'',phone:b.phone||'',email:b.email||'',website:publicLink(b.website),socials:{instagram:publicLink(b.socials?.instagram,'instagram'),facebook:publicLink(b.socials?.facebook,'facebook')},hours:b.hours,policies:b.policies||'',paymentInfo:b.paymentInfo||'',paymentMethods:b.paymentMethods||{},onlinePayments:!!b.paymentGateway?.enabled,
  open:isActive(b),aiEnabled:b.ai?.enabled!==false,aiName:b.ai?.name||'Assistant',...await publicCatalogue(b.id,b.description),reviews:(await list(`reviews/${b.id}`)).filter(r=>r.status==='approved').sort((x,y)=>(y.createdAt||0)-(x.createdAt||0)).slice(0,30)});



const receiptLink=(b,id,token)=>`${appUrl()}/api/public/${encodeURIComponent(b.slug)}/booking/${encodeURIComponent(id)}/receipt?token=${token}`;
async function emailCustomer(biz,booking,kind,extra={}){
  if(!booking?.email)return {ok:false,reason:'No customer email'};
  const token=extra.token||receiptToken(biz.id,booking.id);
  const m=bookingEmail({biz,booking,kind,manageUrl:extra.manageUrl||'',receiptUrl:token?receiptLink(biz,booking.id,token):''});
  return sendEmail(booking.email,m.subject,m.text,m.html);
}

const routes=[];
const R=(m,p,auth,fn)=>routes.push({m,p:p.split('/'),auth,fn});
R('GET','push/vapid-public',null,async()=>J({configured:webPushReady(),publicKey:webPushPublicKey()||null}));
R('POST','upload-sign-public',null,async({ip})=>{
  if(await limited('uploadreg'+ip,8,600000))return ERR('Too many uploads. Try again later.',429);
  const {CLOUDINARY_CLOUD_NAME:c,CLOUDINARY_API_KEY:k,CLOUDINARY_API_SECRET:s,CLOUDINARY_UPLOAD_PRESET:p}=process.env;
  if(!c||!k||!s||!p)return ERR('Secure image uploads are not configured. Contact CORSA support.',501);
  const folder='corsa/business-logos',ts=Math.floor(Date.now()/1000),params=`folder=${folder}&timestamp=${ts}&upload_preset=${p}`,sig=crypto.createHash('sha1').update(params+s).digest('hex');
  return J({cloud:c,key:k,ts,folder,preset:p,sig,resourceType:'image'});
});

// ---------- auth
R('POST','auth/register',null,async({body,ip})=>{
  if(await limited('reg'+ip,5,600000))return ERR('Too many attempts',429);
  const platformSettings=(await get('platformSettings'))||{};if(platformSettings.publicRegistration===false)return ERR('New business applications are temporarily closed.',403);
  const email=String(body.email||'').trim().toLowerCase(),password=String(body.password||''),businessName=String(body.businessName||'').trim(),category=String(body.category||'').trim();
  const ai=initialAssistant(body.assistant);
  const paymentMethods=body.paymentMethods&&typeof body.paymentMethods==='object'?body.paymentMethods:{};
  const cleanMethod=key=>{const x=paymentMethods[key]||{};if(!x.enabled)return {enabled:false,number:'',accountName:''};return {enabled:true,number:String(x.number||'').trim().slice(0,24),accountName:String(x.accountName||'').trim().slice(0,100)}};
  const momo=cleanMethod('momo'),orange=cleanMethod('orange');
  if(!momo.enabled&&!orange.enabled)return ERR('Enable at least one customer payment method.');
  for(const method of [momo,orange])if(method.enabled&&(!/^[+0-9 ()-]{7,24}$/.test(method.number)||method.number.replace(/\D/g,'').length<7||!method.accountName))return ERR('Enter a valid payment number and account holder name for each enabled method.');
  if(email.length>254||typeof body.password!=='string'||bcrypt.truncates(password))return ERR('Check your email and use a password of at most 72 bytes.');
  if(!ai)return ERR('Complete the business knowledge, booking rules and three customer replies.');
  if(!/^\S+@\S+\.\S+$/.test(email)||password.length<8||!category||!businessName||!String(body.description||'').trim()||!String(body.address||'').trim()||!String(body.phone||'').trim()||!String(body.ownerName||'').trim())return ERR('Complete all required business details and use a valid email and password (8+ characters).');
  if(category.length>100||String(body.ownerName).length>160||businessName.length>100||String(body.description).length>1500||String(body.address).length>240||String(body.phone).length>40)return ERR('Some business details are too long.');
  const logo=publicLink(body.logo);
  if(body.logo!=null && (typeof body.logo!=='string'||(body.logo.trim()&&!logo.startsWith('https://'))))return ERR('Please upload a valid business logo.');
  if(process.env.NODE_ENV==='production'&&!emailReady())return ERR('Email verification is temporarily unavailable. Please try again later.',503);
  if(email===process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase())return ERR('Email already registered',409);
  if(body.website&&!publicLink(body.website))return ERR('Enter a valid website URL including https://.');
  for(const network of ['facebook','instagram']){
    if(body[network]&&!publicLink(body[network],network))return ERR('Enter a valid social profile link or handle.');
  }
  if(await get(`userByEmail/${emailKey(email)}`))return ERR('Email already registered',409);
  let slug=slugify(businessName); if(await get(`slugs/${slug}`))slug+='-'+Math.random().toString(36).slice(2,6);
  const uid=newId(),bid=newId();
  const claim=await db().ref('userByEmail/'+emailKey(email)).transaction(current=>current||uid);
  if(!claim.committed||claim.snapshot.val()!==uid)return ERR('Email already registered',409);
  const biz={id:bid,slug,name:businessName,category,description:String(body.description).trim(),address:String(body.address).trim(),phone:String(body.phone).trim(),ownerName:String(body.ownerName).trim(),logo,website:publicLink(body.website),socials:{instagram:publicLink(body.instagram,'instagram'),facebook:publicLink(body.facebook,'facebook')},paymentMethods:{momo,orange},ownerId:uid,status:'pending',verified:false,approvalRequestedAt:Date.now(),createdAt:Date.now(),trialEndsAt:Date.now()+Number(platformSettings.defaultTrialDays??process.env.TRIAL_DAYS??7)*DAY,paidUntil:0,hours:defaultHours(),breaks:[],closedDates:[],slotStep:30,autoApprove:true,email:email.toLowerCase(),notifyEmail:true,ai};
  await set(`businesses/${bid}`,biz); await set(`slugs/${slug}`,bid);
  await set(`users/${uid}`,{id:uid,email:email.toLowerCase(),passHash:await bcrypt.hash(password,10),role:'owner',bizId:bid,status:'active',emailVerified:!emailReady(),createdAt:Date.now()});
  await db().ref('platformCounters/businesses').transaction(v=>(Number(v)||0)+1);await db().ref('platformCounters/users').transaction(v=>(Number(v)||0)+1); await audit({email},'register',bid);
  const delivery=emailReady()?await sendActionLink(email,uid,'verify'):{ok:false};
  return J({ok:true,pendingApproval:true,verificationRequired:emailReady(),emailSent:!!delivery.ok});
});
R('POST','auth/login',null,async({body,ip})=>{
  if(await limited('login'+ip,10,600000))return ERR('Too many attempts, try later',429);
  const email=String(body.email||'').trim().toLowerCase(); let uid=await get(`userByEmail/${emailKey(email)}`);
  if(!uid&&process.env.SUPER_ADMIN_PASSWORD&&process.env.SUPER_ADMIN_EMAIL&&email===process.env.SUPER_ADMIN_EMAIL.toLowerCase()&&body.password===process.env.SUPER_ADMIN_PASSWORD){
    uid=newId(); await set(`users/${uid}`,{id:uid,email,passHash:await bcrypt.hash(body.password,10),role:'super',status:'active',createdAt:Date.now()}); await set(`userByEmail/${emailKey(email)}`,uid);
  }
  const u=uid&&await get(`users/${uid}`);
  if(!matchesEmail(u,email)||typeof body.password!=='string'||!(await bcrypt.compare(body.password,u.passHash))){await audit({email},'login_failed');return ERR('Invalid email or password',401)}
  if(u.status==='suspended')return ERR('Account suspended',403);
  if(u.role==='owner'&&u.emailVerified===false)return ERR('Please verify your email before signing in. Request a new verification link if needed.',403);
  await issue(u); await audit(u,'login'); return J({ok:true,role:u.role});
});
R('POST','auth/resend-verification',null,async({body,ip})=>{
  if(await limited('verify-resend:'+ip,5,3600000))return ERR('Too many requests. Try again later.',429);
  const email=String(body.email||'').trim().toLowerCase();
  if(!email||email.length>254)return J({ok:true});
  if(await limited('verify-resend-email:'+email,3,3600000))return J({ok:true}); // silent: never reveal whether the address exists
  const uid=await get(`userByEmail/${emailKey(email)}`),u=uid&&await get(`users/${uid}`);
  if(matchesEmail(u,email)&&u.role==='owner'&&u.emailVerified!==true)await sendActionLink(email,uid,'verify');
  return J({ok:true});
});
R('POST','auth/verify-email',null,async({body,ip})=>{
  if(await limited('verify-token:'+ip,20,3600000))return ERR('Too many attempts',429);
  const token=String(body.token||'');if(!/^[a-f0-9]{64}$/.test(token))return ERR('Invalid or expired verification link',400);
  const hash=crypto.createHash('sha256').update(token).digest('hex'),ref=db().ref('emailActionTokens/'+hash);
  const claim=await ref.transaction(v=>v===null?null:(['verify','customer-verify'].includes(v.type)&&!v.usedAt&&v.expiresAt>Date.now()?{...v,usedAt:Date.now()}:undefined));
  const record=claim.snapshot.val();
  if(!claim.committed){
    // Repeat visit (reload, Gmail in-app browser, link prefetch): succeed if this link already verified the account.
    if(record?.uid&&record.usedAt&&record.expiresAt>Date.now()-DAY){
      const again=record.type==='customer-verify'?await get('customerUsers/'+record.uid):await get('users/'+record.uid);
      if(again&&(again.emailVerified===true||Date.now()-record.usedAt<30000))return J({ok:true,customer:record.type==='customer-verify',alreadyVerified:true});
    }
    return ERR('This verification link is invalid, expired or already used.',400);
  }
  if(!record?.uid)return ERR('This verification link is invalid, expired or already used.',400);
  if(record.type==='customer-verify'){
    const customer=await get('customerUsers/'+record.uid);if(!customer)return ERR('Customer account not found',404);
    await upd('customerUsers/'+record.uid,{emailVerified:true,emailVerifiedAt:Date.now()});
    await audit(customer,'customer_email_verified');return J({ok:true,customer:true});
  }
  const u=await get('users/'+record.uid);if(!u)return ERR('Account not found',404);
  await upd('users/'+record.uid,{emailVerified:true,emailVerifiedAt:Date.now()});
  if(u.bizId)await upd('businesses/'+u.bizId,{emailVerified:true,emailVerifiedAt:Date.now()});
  await audit(u,'email_verified');return J({ok:true});
});
R('POST','auth/forgot-password',null,async({body,ip})=>{
  if(await limited('forgot:'+ip,5,3600000))return ERR('Too many requests. Try again later.',429);
  const email=String(body.email||'').trim().toLowerCase();
  if(email.length>254||await limited('forgot-email:'+email,3,3600000))return J({ok:true,message:'If an account exists for that email, a reset link will be sent.'});
  const uid=await get(`userByEmail/${emailKey(email)}`),u=uid&&await get(`users/${uid}`);
  if(matchesEmail(u,email)&&u.status!=='suspended'){const token=await issueEmailToken(uid,'reset',3600000),base=(process.env.APP_URL||'https://corsa-business.vercel.app').replace(/\/$/,'');{const m=actionEmail({kind:'reset',link:base+'/reset-password?token='+token,ttl:'1 hour'});await sendEmail(email,m.subject,m.text,m.html);}}
  return J({ok:true,message:'If an account exists for that email, a reset link will be sent.'});
});
R('POST','auth/reset-password',null,async({body,ip})=>{
  if(await limited('reset:'+ip,8,3600000))return ERR('Too many attempts. Try again later.',429);
  const token=String(body.token||''),password=String(body.password||'');if(!/^[a-f0-9]{64}$/.test(token)||password.length<10||bcrypt.truncates(password))return ERR('Use a valid reset link and a password of at least 10 characters.');
  const hash=crypto.createHash('sha256').update(token).digest('hex'),ref=db().ref('emailActionTokens/'+hash);
  const claim=await ref.transaction(v=>v===null?null:(v.type==='reset'&&!v.usedAt&&v.expiresAt>Date.now()?{...v,usedAt:Date.now()}:undefined));
  const record=claim.snapshot.val();if(!claim.committed||!record?.uid)return ERR('This reset link is invalid, expired or already used.',400);
  await upd('users/'+record.uid,{passHash:await bcrypt.hash(password,12),passwordChangedAt:Date.now()});
  await del('emailActionTokens/'+hash);await audit({id:record.uid},'password_reset');return J({ok:true});
});
R('POST','auth/change-password',null,async({body,user,ip})=>{
  if(!user)return ERR('Unauthorized',401);if(await limited('password-change:'+user.id,5,3600000))return ERR('Too many attempts.',429);
  const current=String(body.currentPassword||''),next=String(body.newPassword||'');
  if(next.length<10||bcrypt.truncates(next))return ERR('Use at least 10 characters and at most 72 bytes.');
  const fresh=await get('users/'+user.id);if(!fresh||!(await bcrypt.compare(current,fresh.passHash)))return ERR('Current password is incorrect.',403);
  await upd('users/'+user.id,{passHash:await bcrypt.hash(next,12),passwordChangedAt:Date.now()});
  await logout();await audit(fresh,'password_changed');return J({ok:true});
});

R('POST','customer/register',null,async({body,ip})=>{
  if(await limited('customer-register:'+ip,5,3600000))return ERR('Too many attempts. Try again later.',429);
  const email=normalizeCustomerEmail(body.email),password=String(body.password||''),name=String(body.name||'').trim(),phone=String(body.phone||'').trim();
  if(!emailReady())return ERR('Email verification is temporarily unavailable. Please try again later.',503);
  if(email.length>254||typeof body.password!=='string'||bcrypt.truncates(password))return ERR('Check your email and use a password of at most 72 bytes.');
  if(!validCustomerRegistration({email,password,name,phone}))return ERR('Enter your name, a valid email and a password of at least 10 characters.');
  const emailId=emailKey(email),id=newId();
  const claim=await db().ref('customerByEmail/'+emailId).transaction(v=>v||id);
  if(!claim.committed||claim.snapshot.val()!==id)return ERR('A customer account already exists for this email. Sign in instead.',409);
  const row={id,email,name,phone,passHash:await bcrypt.hash(password,12),status:'active',emailVerified:false,createdAt:Date.now()};
  await set('customerUsers/'+id,row);
  const needsVerification=true,delivery=await sendActionLink(email,id,'customer-verify');
  await audit({email},'customer_registered',id);
  return J({ok:true,verificationRequired:needsVerification,emailSent:!!delivery.ok});
});
R('POST','customer/resend-verification',null,async({body,ip})=>{
  if(await limited('customer-verify-resend:'+ip,5,3600000))return ERR('Too many requests. Try again later.',429);
  const email=String(body.email||'').trim().toLowerCase();
  if(!email||email.length>254||await limited('customer-verify-email:'+email,3,3600000))return J({ok:true});
  const id=await get('customerByEmail/'+emailKey(email)),u=id&&await get('customerUsers/'+id);
  if(matchesEmail(u,email)&&(u.emailVerified!==true||!u.emailVerifiedAt))await sendActionLink(email,id,'customer-verify');
  return J({ok:true});
});
R('POST','customer/login',null,async({body,ip})=>{
  if(await limited('customer-login:'+ip,10,600000))return ERR('Too many attempts. Try again later.',429);
  const email=String(body.email||'').trim().toLowerCase(),id=await get('customerByEmail/'+emailKey(email)),u=id&&await get('customerUsers/'+id);
  if(!matchesEmail(u,email)||u.status==='suspended'||!(await bcrypt.compare(String(body.password||''),u.passHash||'')))return ERR('Invalid email or password.',401);
  if(u.emailVerified!==true||!u.emailVerifiedAt)return ERR('Please verify your email before signing in. Request a new verification link.',403);
  await issueCustomer(u);await audit({email},'customer_login',id);
  return J({ok:true,customer:{id:u.id,name:u.name,email:u.email,phone:u.phone||''}});
});
R('POST','customer/logout',null,async()=>{await logoutCustomer();return J({ok:true})});
R('GET','customer/me','customer',async({user})=>J({customer:{id:user.id,name:user.name,email:user.email,phone:user.phone||''}}));
R('GET','customer/bookings','customer',async({user})=>{
  if(user.emailVerified!==true||!user.emailVerifiedAt)return ERR('Please verify your email first.',403);
  const businesses=await list('businesses'),matches=[];
  const email=String(user.email||'').toLowerCase();
  for(const biz of businesses)for(const booking of await list('bookings/'+biz.id)){
    if(matchesVerifiedCustomerEmail(booking,email))matches.push({id:booking.id,businessName:biz.name,businessSlug:biz.slug,serviceName:booking.serviceName,date:booking.date,time:booking.time,status:booking.status,price:booking.price,createdAt:booking.createdAt,receiptUrl:(['cancelled','rejected'].includes(booking.status)||!receiptToken(biz.id,booking.id))?'':`/api/public/${encodeURIComponent(biz.slug)}/booking/${encodeURIComponent(booking.id)}/receipt?token=${receiptToken(biz.id,booking.id)}`});
  }
  matches.sort((x,y)=>(Number(y.createdAt)||0)-(Number(x.createdAt)||0));
  return J({bookings:matches.slice(0,200),total:matches.length});
});

R('POST','auth/logout',null,async()=>{await logout();return J({ok:true})});
R('GET','me',null,async({user})=>{
  if(!user)return J({user:null});
  const business=user.bizId?await get(`businesses/${user.bizId}`):null;
  const biz=business?{...business}:null;
  if(biz)delete biz.paymentGateway;
  return J({user:{email:user.email,role:user.role,createdAt:user.createdAt||0},biz,billing:biz?{active:isActive(biz),trialEndsAt:biz.trialEndsAt,paidUntil:biz.paidUntil||0,price:Number((await get('platformSettings'))?.monthlyPriceXaf??process.env.PLAN_PRICE_XAF??5000),instructions:process.env.PAYMENT_INSTRUCTIONS||''}:null,
    integrations:{fapshi:fapshiReady(),ai:!!process.env.GEMINI_API_KEY,cloudinary:!!process.env.CLOUDINARY_CLOUD_NAME,email:!!process.env.RESEND_API_KEY}});
});

// ---------- public business directory
R('GET','public/plan',null,async()=>{
  const settings=(await cachedSettings())||{};
  return J({price:Number(settings.monthlyPriceXaf??process.env.PLAN_PRICE_XAF??5000),trialDays:Number(settings.defaultTrialDays??process.env.TRIAL_DAYS??7)});
});
R('GET','public/directory',null,async({q})=>{
  const query=String(q.get('q')||'').trim().toLowerCase().slice(0,100),category=String(q.get('category')||'').trim().toLowerCase().slice(0,80),location=String(q.get('location')||'').trim().toLowerCase().slice(0,100);
  const limit=Math.max(1,Math.min(24,Number(q.get('limit')||12)||12));
  const indexReady=Number(await get('directoryMeta/indexVersion')||0)>=2;
  if(!indexReady)after(()=>backfillDirectory().catch(e=>console.error('directory backfill',e?.message)));
  const toItem=b=>({name:b.name,slug:b.slug,logo:b.logo||'',cover:b.cover||'',description:String(b.description||'').slice(0,240),category:b.category||'Other',address:b.address||'',verified:b.verified===true,serviceCount:0});
  const byRank=(a,b)=>(Number(b.verified===true)-Number(a.verified===true))||(Number(b.createdAt)||0)-(Number(a.createdAt)||0)||String(b.id).localeCompare(String(a.id));
  // Plain scan of the businesses list: slower for huge catalogues but always correct. It is the
  // fallback while the index is being built, or if the index query ever fails.
  const viaScan=async()=>{
    const categoryKey=category?indexKey(category):'';
    const rows=(await list('businesses')).filter(b=>b&&b.status==='active'&&b.slug&&b.name).filter(b=>{
      const hay=[b.name,b.description,b.category,...Object.values(b.socials||{}).filter(x=>typeof x==='string')].join(' ').toLowerCase();
      return (!query||hay.includes(query))&&(!location||String(b.address||'').toLowerCase().includes(location))&&(!categoryKey||indexKey(b.category||'Other')===categoryKey);
    }).sort(byRank);
    const cursor=String(q.get('cursor')||''),remaining=cursor?rows.filter(b=>isAfterDirectoryCursor(b,cursor)):rows;
    const items=remaining.slice(0,limit),last=items[items.length-1],hasMore=remaining.length>limit;
    return J({items:items.map(toItem),total:rows.length,limit,hasMore,nextCursor:hasMore&&last?String(Number(last.verified===true))+'~'+String(last.createdAt||0)+'~'+last.id:null});
  };
  const viaIndex=async()=>{
  if(!query&&!category&&!location){
    const cursor=String(q.get('cursor')||''),parts=cursor.split('~');
    let ref=db().ref('directory').orderByChild('createdAt');
    if(cursor&&parts.length===2&&/^\d+$/.test(parts[0])&&parts[1])ref=ref.endBefore(Number(parts[0]),parts[1]);
    const snap=await ref.limitToLast(limit+1).get();
    const rows=Object.entries(snap.val()||{}).map(([id,v])=>({...v,id})).sort((a,b)=>(Number(b.createdAt)||0)-(Number(a.createdAt)||0)||String(b.id).localeCompare(String(a.id)));
    const hasMore=rows.length>limit,items=rows.slice(0,limit),last=items[items.length-1];
    return J({items:items.map(toItem),total:null,limit,hasMore,nextCursor:hasMore&&last?String(last.createdAt)+'~'+last.id:null});
  }
  const queryTokens=indexWords(query),locationTokens=indexWords(location),categoryKey=category?indexKey(category):'';
  const indexPaths=[...queryTokens.map(t=>'directorySearch/'+t),...locationTokens.map(t=>'directoryLocation/'+t),...(categoryKey?['directoryCategory/'+categoryKey]:[])];
  let candidateIds=null;
  for(const path of indexPaths){
    const ids=Object.keys((await get(path))||{});
    candidateIds=candidateIds===null?new Set(ids):new Set(ids.filter(id=>candidateIds.has(id)));
    if(!candidateIds.size)break;
  }
  if(candidateIds===null)candidateIds=new Set();
  const businesses=[];
  for(const id of candidateIds){const b=await get('directory/'+id);if(b&&(!categoryKey||b.categoryKey===categoryKey)&&queryTokens.every(t=>(b.searchTokens||[]).includes(t))&&locationTokens.every(t=>(b.locationTokens||[]).includes(t)))businesses.push(b);}
  businesses.sort((a,b)=>(Number(b.verified)-Number(a.verified))||(Number(b.createdAt)||0)-(Number(a.createdAt)||0)||String(b.id).localeCompare(String(a.id)));
  const cursor=String(q.get('cursor')||'');
  const remaining=cursor?businesses.filter(b=>isAfterDirectoryCursor(b,cursor)):businesses;
  const items=remaining.slice(0,limit),last=items[items.length-1],hasMore=remaining.length>limit;
  return J({items:items.map(toItem),total:null,limit,hasMore,nextCursor:hasMore&&last?String(Number(last.verified===true))+'~'+String(last.createdAt)+'~'+last.id:null});
  };
  if(indexReady){try{return await viaIndex()}catch(e){console.error('directory index query failed, using scan:',e?.message)}}
  return viaScan();
});

// ---------- public (customer)
R('GET','public/:slug',null,async({p})=>{const b=await bizBySlug(p.slug);return b&&b.status==='active'?J({...await publicBiz(b),verified:b.verified===true}):ERR('Business not available',404)});
R('POST','public/:slug/visit',null,async({req,p,body,ip})=>{
  if(await limited('visit:'+ip+':'+String(p.slug).slice(0,60),30,3600000))return J({ok:true,limited:true});
  const b=await bizBySlug(p.slug);if(!b||b.status!=='active')return ERR('Business not found',404);
  const day=nowLocal(b).date,host=(req.headers.get('x-forwarded-host')||req.headers.get('host')||'').split(',')[0].trim().split(':')[0];
  const result=await recordVisit(b,day,{session:String(body?.session||''),source:String(body?.source||'direct').slice(0,300),device:body?.device,ownHost:host});
  if(!result.committed)return ERR('Could not record visit',503);
  const noticeRef=db().ref('pageVisitDailyNotices/'+b.id+'/'+day);
  const notice=await noticeRef.transaction(v=>v||{createdAt:Date.now()});
  if(notice.committed&&!notice.snapshot.val()?.sent){
    await noticeRef.update({sent:true});
    const id='visits-'+day;
    await set('notifications/'+b.id+'/'+id,{id,type:'page_visits',title:'Your public page is getting visitors',body:'Your daily visitor count is available in your dashboard overview.',read:false,createdAt:Date.now()});
  }
  return J({ok:true,count:result.count});
});
R('POST','public/:slug/event',null,async({p,body,ip})=>{
  if(await limited('event:'+ip+':'+String(p.slug).slice(0,60),40,3600000))return J({ok:true,limited:true});
  const b=await bizBySlug(p.slug);if(!b||b.status!=='active')return ERR('Business not found',404);
  await recordEvent(b,nowLocal(b).date,String(body?.type||''));
  return J({ok:true});
});
R('GET','public/:slug/booking/:id/receipt',null,async({p,q})=>{
  const b=await bizBySlug(p.slug);if(!b||b.status!=='active')return ERR('Business not found',404);
  const token=q.get('token')||'';
  const booking=await get(`bookings/${b.id}/${p.id}`);
  if(!booking||!isValidBookingId(p.id))return ERR('Receipt not found',404);
  let allowed=verifyReceiptToken(token,b.id,p.id);
  if(!allowed)allowed=!!(await customerBooking(b.id,p.id,token));
  if(!allowed)return ERR('Receipt link is invalid or expired.',403);
  if(['cancelled','rejected'].includes(booking.status))return ERR('No receipt is available for a cancelled booking.',409);
  const pdf=renderReceipt({biz:b,booking,lang:q.get('lang')==='fr'?'fr':'en'});
  return new NextResponse(pdf,{status:200,headers:{'Content-Type':'application/pdf','Content-Disposition':`attachment; filename="${receiptNumber(p.id)}.pdf"`,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
});
R('POST','public/:slug/reviews',null,async({p,body,ip})=>{
 if(await limited('review'+ip,3,3600000))return ERR('Too many reviews from this connection. Try again later.',429);
 const b=await bizBySlug(p.slug);if(!b||b.status!=='active')return ERR('Business not found',404);
 const name=String(body.name||'').trim().slice(0,80),comment=String(body.comment||'').trim().slice(0,1200),rating=Number(body.rating);
 if(!name||comment.length<10||!Number.isInteger(rating)||rating<1||rating>5)return ERR('Enter your name, a rating and a review of at least 10 characters.');
 const id=newId();await set('reviews/'+b.id+'/'+id,{id,bizId:b.id,businessName:b.name,name,rating,comment,status:'pending',createdAt:Date.now()});
 return J({ok:true,pending:true});
});
R('GET','public/:slug/slots',null,async({p,q})=>{
  const b=await bizBySlug(p.slug); if(!b||b.status!=='active'||!isActive(b))return J({slots:[]});
  const s=await get(`services/${b.id}/${q.get('service')}`); return J({slots:s&&s.active!==false?await slots(b,s,q.get('date')):[]});
});
R('POST','public/:slug/book',null,async({p,body,ip})=>{
  if(await limited('book'+ip,10))return ERR('Too many requests',429);
  const b=await bizBySlug(p.slug); if(!b||b.status!=='active')return ERR('Business is not approved for public bookings',404);
  const r=await createBooking(b,{...body,source:'web'}); if(!r.ok)return ERR(r.error,409);
  const accessToken=crypto.randomBytes(32).toString('hex'),tokenHash=hashAccessToken(accessToken);
  await set(`bookingAccess/${b.id}/${r.booking.id}`,{tokenHash,createdAt:Date.now(),expiresAt:Date.now()+180*DAY});
  const manageUrl=`${(process.env.APP_URL||'https://corsa-business.vercel.app').replace(/\/$/,'')}/booking/manage?slug=${encodeURIComponent(b.slug)}&id=${encodeURIComponent(r.booking.id)}&token=${accessToken}`;
  await emailCustomer(b,r.booking,'created',{manageUrl,token:accessToken}).catch(e=>console.error('Customer booking email failed:',e));
  return J({ok:true,booking:{ref:r.booking.id.slice(-6).toUpperCase(),id:r.booking.id,status:r.booking.status,date:r.booking.date,time:r.booking.time,serviceName:r.booking.serviceName,price:r.booking.price},manageUrl,receiptUrl:'/api/public/'+encodeURIComponent(b.slug)+'/booking/'+encodeURIComponent(r.booking.id)+'/receipt?token='+accessToken});
});
const customerBooking=async(bizId,id,token)=>{
  if(!isValidBookingId(id)||typeof token!=='string')return null;
  const record=await get(`bookingAccess/${bizId}/${id}`);
  if(!record||record.expiresAt<Date.now())return null;
  return verifyAccessToken(token,record.tokenHash)?await get(`bookings/${bizId}/${id}`):null;
};
R('POST','public/:slug/booking/:id/pay',null,async({p,body,ip})=>{
  if(await limited('business-pay:'+ip,8,3600000))return ERR('Too many payment attempts. Try again later.',429);
  const b=await bizBySlug(p.slug);if(!b||b.status!=='active')return ERR('Business not found',404);
  const booking=await customerBooking(b.id,p.id,body.token);if(!booking)return ERR('Booking access link is invalid or expired.',403);
  if(booking.paymentStatus==='paid')return ERR('This booking has already been paid.',409);
  if(['cancelled','rejected','completed'].includes(booking.status))return ERR('This booking can no longer be paid online.',409);
  const stored=b.paymentGateway;if(!stored?.enabled||!stored.apiUser||!stored.apiKey)return ERR('Online payments are not configured by this business.',501);
  const amount=Math.round(Number(booking.price));if(!Number.isSafeInteger(amount)||amount<100)return ERR('This booking amount is not eligible for online payment.',400);
  const credentials={apiUser:decryptSecret(stored.apiUser),apiKey:decryptSecret(stored.apiKey),baseUrl:stored.baseUrl};
  const manageUrl=(process.env.APP_URL||'https://corsa-business.vercel.app')+'/booking/manage?slug='+encodeURIComponent(b.slug)+'&id='+encodeURIComponent(p.id)+'&token='+encodeURIComponent(body.token);
  const payment=await initiateWithCredentials(credentials,{amount,email:booking.email||undefined,redirectUrl:manageUrl+'&paid=1',userId:b.id,externalId:'booking-'+p.id,message:'Payment for '+booking.serviceName+' at '+b.name});
  if(!payment.transId||!payment.link)return ERR('The payment provider did not return a checkout link.',502);
  await set('businessPayments/'+b.id+'/'+payment.transId,{transId:payment.transId,bizId:b.id,bookingId:p.id,amount,status:'CREATED',createdAt:Date.now()});
  await set('businessPaymentIndex/'+payment.transId,{bizId:b.id,bookingId:p.id,createdAt:Date.now()});
  await upd('bookings/'+b.id+'/'+p.id,{lastBusinessPaymentTransId:payment.transId});
  return J({ok:true,link:payment.link,transId:payment.transId});
});
R('POST','public/:slug/booking/:id/verify-payment',null,async({p,body,ip})=>{
  if(await limited('business-pay-verify:'+ip,20,3600000))return ERR('Too many requests.',429);
  const b=await bizBySlug(p.slug);if(!b)return ERR('Business not found',404);
  const booking=await customerBooking(b.id,p.id,body.token);if(!booking)return ERR('Booking access link is invalid or expired.',403);
  const transId=String(body.transId||booking.lastBusinessPaymentTransId||'');
  const index=transId&&await get('businessPaymentIndex/'+transId);
  if(!index||index.bizId!==b.id||index.bookingId!==p.id)return ERR('Payment transaction not found.',404);
  try{return J(await applyBusinessPayment(transId))}catch(error){console.error('Business payment verification failed:',error);return J({status:'PENDING'})}
});
R('GET','public/:slug/booking/:id',null,async({p,q})=>{
  const b=await bizBySlug(p.slug);if(!b||b.status!=='active')return ERR('Business not found',404);
  const booking=await customerBooking(b.id,p.id,q.get('token'));
  if(!booking)return ERR('Booking access link is invalid or expired.',403);
  return J({booking:{id:booking.id,serviceId:booking.serviceId,serviceName:booking.serviceName,date:booking.date,time:booking.time,status:booking.status,customerName:booking.customerName,price:booking.price,paymentStatus:booking.paymentStatus||'unpaid',onlinePayments:!!b.paymentGateway?.enabled}});
});
R('POST','public/:slug/booking/:id/cancel',null,async({p,body,ip})=>{
  if(await limited('customer-cancel:'+ip,8,3600000))return ERR('Too many requests.',429);
  const b=await bizBySlug(p.slug);if(!b||b.status!=='active')return ERR('Business not found',404);
  const booking=await customerBooking(b.id,p.id,body.token);if(!booking)return ERR('Booking access link is invalid or expired.',403);
  if(!['pending','confirmed'].includes(booking.status))return ERR('This booking can no longer be cancelled.',409);
  await upd(`bookings/${b.id}/${p.id}`,{status:'cancelled',cancelledAt:Date.now(),cancelledBy:'customer'});
  await del(`locks/${b.id}/${booking.date}/${p.id}`);
  await notify(b,'booking',`Booking cancelled by customer: ${booking.customerName}`,`${booking.serviceName} on ${booking.date} at ${booking.time}`);
  return J({ok:true});
});
R('POST','public/:slug/booking/:id/reschedule',null,async({p,body,ip})=>{
  if(await limited('customer-reschedule:'+ip,8,3600000))return ERR('Too many requests.',429);
  const b=await bizBySlug(p.slug);if(!b||b.status!=='active')return ERR('Business not found',404);
  const booking=await customerBooking(b.id,p.id,body.token);if(!booking)return ERR('Booking access link is invalid or expired.',403);
  if(!['pending','confirmed'].includes(booking.status))return ERR('This booking can no longer be rescheduled.',409);
  const result=await reschedule(b,p.id,String(body.date||''),String(body.time||''));
  if(!result.ok)return ERR(result.error,409);
  await upd(`bookings/${b.id}/${p.id}`,{rescheduledBy:'customer',rescheduledAt:Date.now()});
  await notify(b,'booking',`Booking rescheduled: ${booking.customerName}`,`New time: ${body.date} at ${body.time}`);
  return J({ok:true});
});
R('GET','public/:slug/chat',null,async({p,q})=>{
  const b=await bizBySlug(p.slug),c=q.get('conv'),token=q.get('token'); if(!b||!c||!token)return J({messages:[]});
  const conv=await get(`conversations/${b.id}/${c}`),tokenHash=crypto.createHash('sha256').update(token).digest('hex');
  if(!conv?.tokenHash||conv.tokenHash!==tokenHash)return ERR('Conversation not found',404);
  return J({messages:(await list(`messages/${b.id}/${c}`)).sort((x,y)=>x.at-y.at).map(m=>({from:m.from,text:m.text,at:m.at,responseMs:m.responseMs,fast:m.fast}))});
});
R('POST','public/:slug/chat',null,async({p,body,ip})=>{
  const requestStarted=Date.now();
  if(await limited('chat'+ip,15))return ERR('Slow down',429);
  const b=await bizBySlug(p.slug); if(!b||b.status!=='active')return ERR('Not found',404);
  const text=String(body.message||'').slice(0,1000).trim(); if(!text)return ERR('Empty');
  let cid=body.convId,conv=cid&&await get(`conversations/${b.id}/${cid}`),token=String(body.token||'');
  if(conv){const hash=crypto.createHash('sha256').update(token).digest('hex');if(!token||!conv.tokenHash||hash!==conv.tokenHash)return ERR('Conversation access expired. Start a new chat.',403)}
  if(!conv){cid=newId();token=crypto.randomBytes(32).toString('hex');const tokenHash=crypto.createHash('sha256').update(token).digest('hex');conv={id:cid,tokenHash,customerName:String(body.name||'Visitor').slice(0,80),mode:'ai',needsAttention:false,unread:0,createdAt:Date.now()}}
  const hist=(await list(`messages/${b.id}/${cid}`)).sort((x,y)=>x.at-y.at);
  const add=(from,t,extra={})=>{const id=newId();return set(`messages/${b.id}/${cid}/${id}`,{id,from,text:t,at:Date.now(),...extra})};
  await add('customer',text);
  conv={...conv,updatedAt:Date.now(),unread:(conv.unread||0)+1,lastText:text};
  let reply=null,fastReply=false;
  if(conv.mode==='human'||b.ai?.enabled===false||!isActive(b)){
    if(!conv.needsAttention)await notify(b,'message',`New message from ${conv.customerName}`,text); conv.needsAttention=true;
  }else{
    if(await limited('ai-business-day:'+b.id,100,DAY)||await limited('ai-ip-business-day:'+ip+':'+b.id,20,DAY)){
      conv.mode='human';conv.needsAttention=true;reply='The automated assistant is unavailable right now. Your message has been saved for the business team.';
      if(!conv.limitNoticeSent){await notify(b,'escalation','Daily AI limit reached',`The daily automated assistant limit was reached. Latest message: ${text.slice(0,300)}`);conv.limitNoticeSent=true;}
    }else{
    const {services,profileServices}=await serviceDirectory(b.id,b.description);
    const asksForAnotherBooking=/\b(another|additional|one more|new appointment|second appointment|autre rendez-vous|un autre rendez-vous)\b/i.test(text);
    if(conv.bookingId&&/\b(book|booking|reserve|reservation|appointment|rendez-?vous|réserver|réservation|rdv)\b/i.test(text)&&!asksForAnotherBooking){
      const existing=await get(`bookings/${b.id}/${conv.bookingId}`);
      if(existing){
        reply=`This conversation already has a booking: ${existing.serviceName} on ${existing.date} at ${existing.time}. Reference: ${existing.id.slice(-6).toUpperCase()}.`;
        fastReply=true;
      }
    }
    if(!reply){
      const out=await runAssistant({...b,profileServices},services,hist,text); reply=out.reply; fastReply=!!out.fast;
      if(out.booking){
        const booked=out.booking;
        conv.bookingId=booked.id;
        const accessToken=crypto.randomBytes(32).toString('hex');
        await set(`bookingAccess/${b.id}/${booked.id}`,{tokenHash:hashAccessToken(accessToken),createdAt:Date.now(),expiresAt:Date.now()+180*DAY});
        const manageUrl=`${(process.env.APP_URL||'https://corsa-business.vercel.app').replace(/\/$/,'')}/booking/manage?slug=${encodeURIComponent(b.slug)}&id=${encodeURIComponent(booked.id)}&token=${accessToken}`;
        const receiptUrl='/api/public/'+encodeURIComponent(b.slug)+'/booking/'+encodeURIComponent(booked.id)+'/receipt?token='+accessToken;
        if(booked.email)await emailCustomer(b,booked,'created',{manageUrl,token:accessToken}).catch(e=>console.error('AI booking customer email failed:',e));
        reply += `\nManage your appointment: ${manageUrl}\nReceipt: ${receiptUrl}`;
      }
      const responseMs=Date.now()-requestStarted;
      await add('ai',reply,{responseMs,fast:!!out.fast});
      if(out.escalate){conv.needsAttention=true;await notify(b,'escalation',`AI needs help: ${conv.customerName}`,`${out.escalate} — "${text}"`)}
      else await notify(b,'message',`New chat from ${conv.customerName}`,text);
    }else{
      await add('ai',reply,{responseMs:Date.now()-requestStarted,fast:true});
    }
    }
  }
  await set(`conversations/${b.id}/${cid}`,conv); return J({convId:cid,convToken:token,reply,responseMs:reply?Date.now()-requestStarted:null,fast:fastReply});
});

// ---------- owner
const owner=(m,p,fn)=>R(m,p,'owner',async c=>{const biz=await get(`businesses/${c.user.bizId}`);if(!biz)return ERR('No business',404);if(biz.status!=='active'&&!(m==='GET'&&['stats','notifications','billing/history'].includes(p)))return ERR(biz.status==='pending'?'Your business is awaiting approval. Management actions are disabled until approval.':'This business account is suspended. Management actions are disabled.',403);return fn({...c,biz})});
owner('GET','push/status',async({biz})=>{
  const rows=(await get('pushSubscriptions/'+biz.id))||{};
  return J({configured:webPushReady(),subscriptions:Object.keys(rows).length});
});
owner('POST','push/subscription',async({biz,body,user})=>{
  if(!webPushReady())return ERR('Web Push is not configured by CORSA yet.',501);
  const sub=body.subscription,endpoint=String(sub?.endpoint||'');
  if(!endpoint.startsWith('https://')||!sub?.keys?.p256dh||!sub?.keys?.auth||String(sub.keys.p256dh).length>200||String(sub.keys.auth).length>100)return ERR('Invalid browser push subscription.');
  const id=subscriptionId(endpoint);
  await set('pushSubscriptions/'+biz.id+'/'+id,{endpoint,keys:{p256dh:sub.keys.p256dh,auth:sub.keys.auth},userId:user.id,createdAt:Date.now()});
  await audit(user,'push_subscription_created',id);return J({ok:true});
});
owner('DELETE','push/subscription',async({biz,body,user})=>{
  const endpoint=String(body.endpoint||'');if(!endpoint.startsWith('https://'))return ERR('Invalid push endpoint.');
  const id=subscriptionId(endpoint);await del('pushSubscriptions/'+biz.id+'/'+id);await audit(user,'push_subscription_removed',id);return J({ok:true});
});
owner('GET','payment-gateway',async({biz})=>J({configured:!!(biz.paymentGateway?.apiUser&&biz.paymentGateway?.apiKey),enabled:biz.paymentGateway?.enabled===true,baseUrl:biz.paymentGateway?.baseUrl||'https://sandbox.fapshi.com',encryptionReady:paymentEncryptionReady()}));
owner('PUT','payment-gateway',async({biz,body,user})=>{
  if(!paymentEncryptionReady())return ERR('Business payment encryption is not configured by CORSA.',501);
  const apiUser=String(body.apiUser||'').trim(),apiKey=String(body.apiKey||'').trim(),baseUrl=String(body.baseUrl||'');
  if(apiUser.length<3||apiUser.length>160||apiKey.length<8||apiKey.length>300||!validFapshiBase(baseUrl))return ERR('Enter valid Fapshi credentials and choose the sandbox or live environment.');
  await upd('businesses/'+biz.id,{paymentGateway:{apiUser:encryptSecret(apiUser),apiKey:encryptSecret(apiKey),baseUrl,enabled:true,updatedAt:Date.now()}});
  await audit(user,'business_payment_gateway_updated',baseUrl);return J({ok:true,configured:true,enabled:true});
});
owner('DELETE','payment-gateway',async({biz,user})=>{
  await upd('businesses/'+biz.id+'/paymentGateway',{enabled:false,disabledAt:Date.now()});await audit(user,'business_payment_gateway_disabled');return J({ok:true});
});
owner('GET','stats',async({biz})=>{
  const bs=await list(`bookings/${biz.id}`),n=nowLocal(biz),cs=await list(`customers/${biz.id}`),cv=await list(`conversations/${biz.id}`);
  const pageVisitsToday=Number((await get(`pageVisitDaily/${biz.id}/${n.date}`))?.count||0);
  return J({...bookingSummary(bs,n),pageVisitsToday,customers:cs.length,
    unreadMessages:cv.filter(x=>x.unread>0).length,needsAttention:cv.filter(x=>x.needsAttention).length});
});
owner('PUT','biz',async({biz,body,user})=>{
  const ok=['name','logo','cover','description','category','address','phone','email','hours','breaks','closedDates','slotStep','autoApprove','policies','paymentInfo','paymentMethods','notifyEmail','notifyDigest','notifyClientEmails','ai','timezoneOffsetMin'];
  for(const field of ['cover','logo']){
    if(body[field]&&!publicLink(body[field]).startsWith('https://'))return ERR('Use a secure image URL.');
  }
  if('paymentMethods' in body){
    const pm=body.paymentMethods&&typeof body.paymentMethods==='object'?body.paymentMethods:{},clean={};
    for(const key of ['momo','orange']){const x=pm[key]||{};clean[key]=x.enabled?{enabled:true,number:String(x.number||'').trim(),accountName:String(x.accountName||'').trim()}:{enabled:false,number:'',accountName:''};if(clean[key].enabled&&(!/^[+0-9 ()-]{7,24}$/.test(clean[key].number)||clean[key].number.replace(/\D/g,'').length<7||!clean[key].accountName||clean[key].accountName.length>100))return ERR('Enter a valid payment number and account holder name.');}
    body.paymentMethods=clean;
  }
  if('slotStep' in body&&![5,10,15,20,30,60].includes(Number(body.slotStep)))return ERR('Slot interval must be 5, 10, 15, 20, 30 or 60 minutes.');
  if('timezoneOffsetMin' in body&&(!Number.isInteger(Number(body.timezoneOffsetMin))||Number(body.timezoneOffsetMin)<-720||Number(body.timezoneOffsetMin)>840))return ERR('Timezone offset must be between -720 and 840 minutes.');
  if('hours' in body){for(const [day,h] of Object.entries(body.hours||{})){if(!['mon','tue','wed','thu','fri','sat','sun'].includes(day)||(!h.closed&&(!/^([01]\d|2[0-3]):[0-5]\d$/.test(h.open||'')||!/^([01]\d|2[0-3]):[0-5]\d$/.test(h.close||'')||h.open>=h.close)))return ERR('Check the opening and closing hours.');}}
  if('breaks' in body&&(!Array.isArray(body.breaks)||body.breaks.some(x=>!/^([01]\d|2[0-3]):[0-5]\d$/.test(x.start||'')||!/^([01]\d|2[0-3]):[0-5]\d$/.test(x.end||'')||x.start>=x.end)))return ERR('Check your break times.');
  if('closedDates' in body&&(!Array.isArray(body.closedDates)||body.closedDates.some(x=>!/^\d{4}-\d{2}-\d{2}$/.test(x)||Number.isNaN(Date.parse(x+'T00:00:00Z'))||new Date(x+'T00:00:00Z').toISOString().slice(0,10)!==x)))return ERR('Unavailable dates must use YYYY-MM-DD.');
  const patch={}; for(const k of ok)if(k in body)patch[k]=body[k];
  if(patch.ai){const a=patch.ai;patch.ai={enabled:a.enabled!==false,name:String(a.name||'Assistant').slice(0,40),style:String(a.style||'').slice(0,500),language:String(a.language||'').slice(0,40),info:String(a.info||'').slice(0,6000),rules:String(a.rules||'').slice(0,3000),questions:String(a.questions||'').slice(0,500),faqs:(a.faqs||[]).slice(0,60).map(f=>({q:String(f.q||'').slice(0,300),a:String(f.a||'').slice(0,1500),keywords:String(f.keywords||'').slice(0,300)}))}}
  await upd(`businesses/${biz.id}`,patch);await syncDirectory({...biz,...patch}); await audit(user,'biz_update',biz.id); return J({ok:true});
});
owner('PUT','business-url',async({biz,body,user})=>{
  const raw=String(body.slug||'').trim();
  const slug=slugify(raw);
  if(raw.length>80||slug.length<3||slug==='business')return ERR('Choose a public URL name with at least 3 letters or numbers.');
  const occupied=await get('slugs/'+slug);
  if(occupied&&occupied!==biz.id)return ERR('That public URL is already in use. Try a more distinctive name.',409);
  if(slug===biz.slug)return J({ok:true,slug,url:(process.env.APP_URL||'https://corsa-business.vercel.app')+'/b/'+slug});
  await set('slugs/'+slug,biz.id);
  await upd('businesses/'+biz.id,{slug,slugUpdatedAt:Date.now()});
  await syncDirectory({...biz,slug});
  await audit(user,'business_public_url_changed',biz.slug+' -> '+slug);
  return J({ok:true,slug,url:(process.env.APP_URL||'https://corsa-business.vercel.app')+'/b/'+slug});
});
// Products have their own collection so slot lookup and booking only see services.
const itemId=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(id);
for(const kind of ['services','products']){
  owner('GET',kind,async({biz})=>J(await list(`${kind}/${biz.id}`)));
  owner('POST',kind,async({biz,body})=>{
    const name=typeof body.name==='string'?body.name.trim():'';
    const description=String(body.description||'').trim();
    const price=Number(body.price),duration=Number(body.duration);
    if(!name||name.length>100||description.length>1200||!['string','number'].includes(typeof body.price)||
      !String(body.price).trim()||!Number.isFinite(price)||price<0)return ERR('Enter a name, a non-negative price and a short description.');
    if(kind==='services'&&(!Number.isInteger(duration)||duration<5||duration>720))return ERR('Enter a duration from 5 to 720 minutes.');
    if(body.id!==undefined&&!itemId(body.id))return ERR('Invalid item ID.');
    const id=body.id||newId(),path=`${kind}/${biz.id}/${id}`;
    const previous=body.id?await get(path):null;
    if(body.id&&!previous)return ERR('Item not found.',404);
    const photo=body.image===undefined?previous?.image||'':body.image;
    const image=catalogueImage(photo);
    if(photo!==''&&!image)return ERR('Please upload a valid photo.');
    const item={id,name,price,description,image,active:body.active===undefined?previous?.active!==false:body.active!==false};
    if(kind==='services')item.duration=duration;
    await set(path,item);
    return J({ok:true,item});
  });
  owner('DELETE',kind+'/:id',async({biz,p})=>{
    if(!itemId(p.id))return ERR('Invalid item ID.');
    await del(`${kind}/${biz.id}/${p.id}`);
    return J({ok:true});
  });
}
owner('GET','bookings',async({biz,q})=>{
  const status=q.get('status')||'all', key=q.get('key'), before=Number(q.get('before'));
  if(!['all','confirmed','pending','completed','cancelled','rejected'].includes(status))return ERR('Invalid status');
  if(key&&(!/^[\w-]{1,60}$/.test(key)||!Number.isSafeInteger(before)))return ERR('Invalid cursor');
  let query=db().ref('bookings/'+biz.id).orderByChild('createdAt');
  if(key)query=query.endBefore(before,key);
  // For a status search filter before limiting, so older pending requests remain reachable.
  if(status==='all')query=query.limitToLast(100);
  let raw;
  try{raw=(await query.get()).val()}
  catch(e){console.error('Ordered bookings query failed, using unindexed read:',e);raw=await get('bookings/'+biz.id)}
  const rows=Object.values(raw||{}).filter(b=>b&&typeof b==='object');
  return J(rows.filter(b=>status==='all'||b.status===status)
    .sort((a,b)=>(Number(b.createdAt)||0)-(Number(a.createdAt)||0)||(a.id<b.id?1:a.id>b.id?-1:0)).slice(0,100));
});
owner('POST','bookings',async({biz,body})=>{const r=await createBooking(biz,{...body,source:'manual'});if(!r.ok)return ERR(r.error,409);if(biz.notifyClientEmails!==false)await emailCustomer(biz,r.booking,'created').catch(e=>console.error('Customer booking email failed:',e));return J(r)});
owner('POST','bookings/:id/status',async({biz,p,body})=>{
  if(!['confirmed','rejected','cancelled','completed','pending'].includes(body.status))return ERR('Bad status');
  const before=await get(`bookings/${biz.id}/${p.id}`);
  const r=await setStatus(biz,p.id,body.status); if(!r.ok)return ERR(r.error,404);
  if(before&&before.status!==body.status&&body.status!=='pending'&&biz.notifyClientEmails!==false){
    await emailCustomer(biz,{...before,status:body.status},body.status).catch(e=>console.error('Customer status email failed:',e));
  }
  return J(r);
});
owner('GET','analytics',async({biz,q})=>J(await getAnalytics(biz,Number(q.get('days'))||30,Number(biz.timezoneOffsetMin??process.env.TZ_OFFSET_MIN??60))));
owner('POST','bookings/:id/reschedule',async({biz,p,body})=>{const r=await reschedule(biz,p.id,body.date,body.time);return r.ok?J(r):ERR(r.error,409)});
owner('GET','slots',async({biz,q})=>{const s=await get(`services/${biz.id}/${q.get('service')}`);return J({slots:s?await slots(biz,s,q.get('date')):[]})});
owner('GET','customers',async({biz})=>{
  let rows;
  try{rows=(await db().ref(`customers/${biz.id}`).orderByChild('lastBooking').limitToLast(100).get()).val()||{}}
  catch(e){console.error('Ordered customers query failed (missing .indexOn rule?), using unindexed read:',e?.message);rows=(await get(`customers/${biz.id}`))||{}}
  return J(Object.values(rows).filter(c=>c&&typeof c==='object').sort((a,b)=>(b.lastBooking||0)-(a.lastBooking||0)).slice(0,100));
});
owner('PUT','customers/:key',async({biz,p,body})=>{await upd(`customers/${biz.id}/${p.key}`,{notes:String(body.notes||'').slice(0,2000),status:String(body.status||'').slice(0,30)});return J({ok:true})});
owner('GET','conversations',async({biz})=>J((await list(`conversations/${biz.id}`)).sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0))));
owner('GET','conversations/:id',async({biz,p})=>{
  await upd(`conversations/${biz.id}/${p.id}`,{unread:0});
  return J((await list(`messages/${biz.id}/${p.id}`)).sort((a,b)=>a.at-b.at));
});
owner('POST','conversations/:id/reply',async({biz,p,body})=>{
  const t=String(body.text||'').slice(0,1000).trim(); if(!t)return ERR('Empty'); const id=newId();
  await set(`messages/${biz.id}/${p.id}/${id}`,{id,from:'owner',text:t,at:Date.now()});
  await upd(`conversations/${biz.id}/${p.id}`,{mode:'human',needsAttention:false,updatedAt:Date.now()}); return J({ok:true});
});
owner('POST','conversations/:id/mode',async({biz,p,body})=>{await upd(`conversations/${biz.id}/${p.id}`,{mode:body.mode==='ai'?'ai':'human',needsAttention:false});return J({ok:true})});
owner('GET','notifications/email-status',async({biz})=>J({configured:emailConfigured(),providers:emailProviders(),enabled:biz.notifyEmail!==false,to:biz.email||''}));
owner('POST','notifications/email-test',async({biz})=>{
  if(await limited('emailtest'+biz.id,5,600000))return ERR('Too many test e-mails. Try again in a few minutes.',429);
  if(!biz.email)return ERR('Add a business e-mail address in your profile first.');
  if(!emailConfigured())return ERR('E-mail delivery is not configured on the platform yet.',501);
  const m=ownerAlertEmail({title:'Test e-mail from CORSA',body:'Your e-mail alerts are working. You will receive new bookings, cancellations, customer messages and payments here.',dashboardUrl:emailAppUrl()+'/dashboard'});
  const r=await sendEmail(biz.email,m.subject,m.text,m.html);
  return r.ok?J({ok:true,provider:r.provider,to:biz.email}):ERR('Delivery failed: '+String(r.reason||'unknown').slice(0,200),502);
});
owner('GET','notifications',async({biz})=>J((await list(`notifications/${biz.id}`)).sort((a,b)=>b.createdAt-a.createdAt).slice(0,100)));
owner('POST','notifications/read',async({biz})=>{
  const ns=await list(`notifications/${biz.id}`); const u={}; ns.filter(n=>!n.read).forEach(n=>u[n.id+'/read']=true);
  if(Object.keys(u).length)await upd(`notifications/${biz.id}`,u); return J({ok:true});
});
owner('POST','upload-sign',async({biz,ip})=>{
  if(await limited('owner-upload:'+ip+':'+biz.id,20,600000))return ERR('Too many uploads. Try again later.',429);
  const {CLOUDINARY_CLOUD_NAME:c,CLOUDINARY_API_KEY:k,CLOUDINARY_API_SECRET:s,CLOUDINARY_UPLOAD_PRESET:p}=process.env;
  if(!c||!k||!s||!p)return ERR('Secure image uploads are not configured.',501);
  const folder='corsa/'+biz.id+'/images',ts=Math.floor(Date.now()/1000),params=`folder=${folder}&timestamp=${ts}&upload_preset=${p}`,sig=crypto.createHash('sha1').update(params+s).digest('hex');
  return J({cloud:c,key:k,ts,folder,preset:p,sig,resourceType:'image'});
});

// ---------- staff and team scheduling
owner('GET','staff',async({biz})=>J((await list('staff/'+biz.id)).sort((a,b)=>(a.name||'').localeCompare(b.name||''))));
owner('POST','staff',async({biz,body,user})=>{
  const name=String(body.name||'').trim(),email=String(body.email||'').trim().toLowerCase(),phone=String(body.phone||'').trim(),role=String(body.role||'staff').trim();
  if(!name||name.length>100||email.length>160||phone.length>40||!['staff','manager'].includes(role))return ERR('Enter a valid staff name, contact details and role.');
  const availability=body.availability||biz.hours||{};
  if(!validWeekly(availability))return ERR('Check the staff member weekly availability.');
  const id=newId(),row={id,bizId:biz.id,name,email,phone,role,active:body.active!==false,availability,createdAt:Date.now(),updatedAt:Date.now()};
  await set('staff/'+biz.id+'/'+id,row);await audit(user,'staff_created',id);return J({ok:true,staff:row});
});
owner('PUT','staff/:id',async({biz,p,body,user})=>{
  const old=await get('staff/'+biz.id+'/'+p.id);if(!old)return ERR('Staff member not found.',404);
  const patch={updatedAt:Date.now()};
  if(typeof body.name==='string'){const v=body.name.trim();if(!v||v.length>100)return ERR('Staff name must be 1 to 100 characters.');patch.name=v;}
  if(typeof body.email==='string'){const v=body.email.trim().toLowerCase();if(v.length>160)return ERR('Email is too long.');patch.email=v;}
  if(typeof body.phone==='string'){const v=body.phone.trim();if(v.length>40)return ERR('Phone is too long.');patch.phone=v;}
  if(body.role!==undefined){if(!['staff','manager'].includes(body.role))return ERR('Invalid staff role.');patch.role=body.role;}
  if(body.active!==undefined)patch.active=!!body.active;
  if(body.availability!==undefined){if(!validWeekly(body.availability))return ERR('Check the staff member weekly availability.');patch.availability=body.availability;}
  await upd('staff/'+biz.id+'/'+p.id,patch);await audit(user,'staff_updated',p.id);return J({ok:true});
});
owner('DELETE','staff/:id',async({biz,p,user})=>{
  const member=await get('staff/'+biz.id+'/'+p.id);if(!member)return ERR('Staff member not found.',404);
  const active=(await list('bookings/'+biz.id)).some(b=>b.staffId===p.id&&['pending','confirmed'].includes(b.status));
  if(active)return ERR('Reassign or complete this staff member’s upcoming bookings before removing them.',409);
  await del('staff/'+biz.id+'/'+p.id);await audit(user,'staff_deleted',p.id);return J({ok:true});
});
owner('GET','calendar',async({biz,q})=>{
  const date=String(q.get('date')||nowLocal(biz).date),range=Math.max(1,Math.min(31,Number(q.get('days')||7)));
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return ERR('Use a valid start date (YYYY-MM-DD).');
  const start=Date.parse(date+'T00:00:00Z');if(!Number.isFinite(start))return ERR('Invalid date.');
  const end=new Date(start+range*DAY).toISOString().slice(0,10);
  const staff=await list('staff/'+biz.id),rows=await list('bookings/'+biz.id);
  return J({start:date,end,days:range,staff,bookings:rows.filter(b=>b.date>=date&&b.date<end).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))});
});
owner('POST','bookings/:id/assign',async({biz,p,body,user})=>{
  const booking=await get('bookings/'+biz.id+'/'+p.id);if(!booking)return ERR('Booking not found.',404);
  const staffId=String(body.staffId||'');
  let member=null;
  if(staffId){
    member=await get('staff/'+biz.id+'/'+staffId);if(!member||member.active===false)return ERR('Choose an active staff member.',400);
    const weekday=dayOf(booking.date),hours=member.availability?.[weekday];
    const start=Number(String(booking.time).slice(0,2))*60+Number(String(booking.time).slice(3,5)),end=start+Number(booking.duration||30);
    const toMinutes=v=>Number(String(v).slice(0,2))*60+Number(String(v).slice(3,5));
    if(!hours||hours.closed===true||!validClock(hours.open)||!validClock(hours.close)||start<toMinutes(hours.open)||end>toMinutes(hours.close))return ERR('This appointment falls outside the staff member’s working hours.',409);
    const conflict=(await list('bookings/'+biz.id)).some(other=>other.id!==booking.id&&other.staffId===staffId&&other.date===booking.date&&['pending','confirmed'].includes(other.status)&&start<toMinutes(other.time)+Number(other.duration||30)&&end>toMinutes(other.time));
    if(conflict)return ERR('This staff member already has an overlapping appointment.',409);
  }
  await upd('bookings/'+biz.id+'/'+p.id,{staffId:staffId||null,staffName:member?.name||null,assignedAt:Date.now()});
  await audit(user,'booking_staff_assignment',p.id+' -> '+(staffId||'unassigned'));return J({ok:true});
});
owner('GET','customers/:key/bookings',async({biz,p})=>{
  const customer=await get('customers/'+biz.id+'/'+p.key);if(!customer)return ERR('Customer not found.',404);
  const rows=(await list('bookings/'+biz.id)).filter(b=>String(b.phone||'').replace(/\D/g,'')===String(customer.phone||'').replace(/\D/g,''));
  return J({customer,bookings:rows.sort((a,b)=>(b.createdAt||0)-(a.createdAt||0)).slice(0,100)});
});

// ---------- super admin
const sup=(m,p,fn)=>R(m,p,'super',fn);
sup('GET','super/overview',async()=>{
  const bs=await list('businesses'),us=await list('users'),au=(await list('audit')).sort((a,b)=>b.at-a.at);
  let counters=await get('platformCounters');
  if(!counters?.initializedAt){
    const bk=(await get('bookings'))||{},cu=(await get('customers'))||{};let bookings=0,customers=0;
    Object.values(bk).forEach(o=>bookings+=Object.keys(o||{}).length);Object.values(cu).forEach(o=>customers+=Object.keys(o||{}).length);
    counters={...(counters||{}),businesses:bs.length,users:us.length,bookings,customers,initializedAt:Date.now()};await set('platformCounters',counters);
  }
  return J({users:Number(counters.users??us.length),businesses:Number(counters.businesses??bs.length),active:bs.filter(b=>isActive(b)).length,suspended:bs.filter(b=>b.status==='suspended').length,paying:bs.filter(b=>Date.now()<(b.paidUntil||0)).length,trial:bs.filter(b=>Date.now()<b.trialEndsAt&&!(b.paidUntil>Date.now())).length,bookings:Number(counters.bookings||0),customers:Number(counters.customers||0),failedLogins:au.filter(a=>a.action==='login_failed').length,audit:au.slice(0,50)});
});
sup('GET','super/businesses',async()=>J((await list('businesses')).map(b=>({id:b.id,name:b.name,slug:b.slug,email:b.email,phone:b.phone,ownerName:b.ownerName,category:b.category,description:b.description,address:b.address,logo:b.logo,website:b.website,socials:b.socials,status:b.status,verified:b.verified===true,approvalRequestedAt:b.approvalRequestedAt,createdAt:b.createdAt,trialEndsAt:b.trialEndsAt,paidUntil:b.paidUntil||0,active:isActive(b)})).sort((a,b)=>b.createdAt-a.createdAt)));
sup('POST','super/businesses/:id',async({p,body,user})=>{
  const b=await get(`businesses/${p.id}`); if(!b)return ERR('Not found',404); const patch={};
  if(body.status&&['active','suspended','pending'].includes(body.status)){
    if(body.status==='active'&&b.ownerId){const ownerUser=await get('users/'+b.ownerId);if(ownerUser?.status==='suspended')return ERR('Reactivate the owner account before restoring this business.',409);}
    patch.status=body.status;
  }
  if(body.approve===true){patch.status='active';patch.verified=true;patch.verifiedAt=Date.now();patch.verifiedBy=user.email;}
  if(body.revokeVerification===true){patch.verified=false;patch.verifiedAt=null;patch.verifiedBy=null;}
  if(body.addMonths!==undefined){const months=Number(body.addMonths);if(!Number.isInteger(months)||months<1||months>120)return ERR('Paid months must be between 1 and 120.');patch.paidUntil=Math.max(Date.now(),b.paidUntil||0)+months*30*DAY;}
  if(body.addTrialDays!==undefined){const days=Number(body.addTrialDays);if(!Number.isInteger(days)||days<1||days>365)return ERR('Trial extension must be between 1 and 365 days.');patch.trialEndsAt=Math.max(Date.now(),b.trialEndsAt||Date.now())+days*DAY;}
  for(const k of ['name','category','description','address','phone','email','ownerName']){
    if(body[k]===undefined)continue;
    if(typeof body[k]!=='string'||body[k].length>(k==='description'?1500:k==='address'?240:160))return ERR('Check the '+k+' field and try again.');
    patch[k]=body[k].trim();
  }
  if(body.setPaidUntil!==undefined&&Number.isFinite(Number(body.setPaidUntil)))patch.paidUntil=Math.max(0,Number(body.setPaidUntil));
  await upd(`businesses/${p.id}`,patch);await syncDirectory({...b,...patch}); await audit(user,body.approve?'business_approved':body.revokeVerification?'verification_revoked':'super_biz_update',p.id+' '+JSON.stringify(patch)); return J({ok:true});
});

// ---------- super admin: users, bookings, payments, settings and destructive actions
sup('GET','super/users',async()=>{
 const users=await list('users'),businesses=await list('businesses');
 return J(users.map(u=>{const b=businesses.find(x=>x.id===u.bizId);return {id:u.id,email:u.email,role:u.role,status:u.status||'active',createdAt:u.createdAt||0,bizId:u.bizId||'',businessName:b?.name||'',businessStatus:b?.status||''}}).sort((a,b)=>b.createdAt-a.createdAt));
});
sup('POST','super/users/:id',async({p,body,user})=>{
 const target=await get('users/'+p.id);if(!target)return ERR('User not found',404);
 if(target.role==='super')return ERR('Super Admin accounts cannot be modified here.',403);
 if(body.status&&!['active','suspended'].includes(body.status))return ERR('Invalid account status');
 const patch={};if(body.status)patch.status=body.status;
 if(body.resetOwnerAccess===true&&target.bizId){const b=await get('businesses/'+target.bizId);if(b)await upd('businesses/'+target.bizId,{status:'suspended'});}
 await upd('users/'+p.id,patch);if(patch.status==='suspended'&&target.bizId){const b=await get('businesses/'+target.bizId);if(b&&b.status!=='suspended')await upd('businesses/'+target.bizId,{status:'suspended'});}await audit(user,'user_update',p.id+' '+JSON.stringify(patch));return J({ok:true});
});
sup('DELETE','super/users/:id',async({p,body,user})=>{
 const target=await get('users/'+p.id);if(!target)return ERR('User not found',404);
 if(target.role==='super')return ERR('Super Admin accounts cannot be deleted here.',403);
 if(body.confirmation!=='DELETE')return ERR('Type DELETE to confirm permanent account deletion.');
 if(target.bizId){const b=await get('businesses/'+target.bizId);if(b&&b.status!=='suspended')await upd('businesses/'+target.bizId,{status:'suspended'});}
 await del('users/'+p.id);if(target.email)await del('userByEmail/'+emailKey(target.email));await db().ref('platformCounters/users').transaction(v=>Math.max(0,(Number(v)||0)-1));
 await audit(user,'user_permanently_deleted',p.id+' '+target.email);return J({ok:true});
});
sup('GET','super/bookings',async()=>{
 const tree=(await get('bookings'))||{},businesses=await list('businesses'),rows=[];
 for(const [bizId,items] of Object.entries(tree))for(const [id,b] of Object.entries(items||{})){const biz=businesses.find(x=>x.id===bizId);rows.push({...b,id:b.id||id,bizId,businessName:biz?.name||'Unknown business'});}
 return J(rows.sort((a,b)=>(b.createdAt||0)-(a.createdAt||0)).slice(0,2000));
});
sup('POST','super/bookings/:id/status',async({p,body,user})=>{
 const tree=(await get('bookings'))||{};let found=null,bizId='';for(const [bid,items] of Object.entries(tree)){if(items?.[p.id]){found=items[p.id];bizId=bid;break}}
 if(!found)return ERR('Booking not found',404);if(!['confirmed','cancelled','rejected','completed','pending'].includes(body.status))return ERR('Invalid booking status');
 await upd('bookings/'+bizId+'/'+p.id,{status:body.status,adminUpdatedAt:Date.now()});if(['cancelled','rejected','completed'].includes(body.status))await del('locks/'+bizId+'/'+found.date+'/'+p.id);
 await audit(user,'admin_booking_status',p.id+' -> '+body.status);return J({ok:true});
});
sup('GET','super/reviews',async()=>{
 const businesses=await list('businesses'),rows=[];
 for(const b of businesses)for(const r of await list('reviews/'+b.id))rows.push({...r,businessName:b.name||'Unknown business'});
 return J(rows.sort((x,y)=>(y.createdAt||0)-(x.createdAt||0)).slice(0,2000));
});
sup('POST','super/reviews/:id/status',async({p,body,user})=>{
 const bizId=String(body.bizId||'');if(!bizId)return ERR('Business ID required.');
 const r=await get('reviews/'+bizId+'/'+p.id);if(!r)return ERR('Review not found',404);
 if(!['approved','rejected','pending'].includes(body.status))return ERR('Invalid review status.');
 await upd('reviews/'+bizId+'/'+p.id,{status:body.status,moderatedAt:Date.now(),moderatedBy:user.email});
 await audit(user,'review_moderated',p.id+' -> '+body.status);return J({ok:true});
});
sup('GET','super/payments',async()=>J((await list('payments')).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0)).slice(0,1000).map(p=>({...p,businessName:undefined}))));
async function platformConfig(){
  const saved=await get('platformSettings');
  return {
    maintenance:saved?.maintenance===true,
    publicRegistration:saved?.publicRegistration!==false,
    defaultTrialDays:saved?.defaultTrialDays??Number(process.env.TRIAL_DAYS||7),
    monthlyPriceXaf:saved?.monthlyPriceXaf??Number(process.env.PLAN_PRICE_XAF||5000),
    supportEmail:saved?.supportEmail??process.env.SUPPORT_EMAIL??''
  };
}
sup('GET','super/settings',async()=>J(await platformConfig()));
sup('POST','super/settings',async({body,user})=>{
  const next=await platformConfig();
  for(const key of ['maintenance','publicRegistration']){
    if(body[key]===undefined)continue;
    if(typeof body[key]!=='boolean')return ERR('Invalid platform switch.');
    next[key]=body[key];
  }
  for(const [key,max,label] of [['defaultTrialDays',90,'Trial days'],['monthlyPriceXaf',10000000,'Monthly price']]){
    const value=body[key];
    if(value===undefined)continue;
    if(!['string','number'].includes(typeof value)||!String(value).trim()||!Number.isInteger(Number(value))||Number(value)<0||Number(value)>max){
      return ERR(label+' must be a whole number between 0 and '+max+'.');
    }
    next[key]=Number(value);
  }
  if(body.supportEmail!==undefined){
    if(typeof body.supportEmail!=='string'||body.supportEmail.length>160)return ERR('Enter a valid support email.');
    next.supportEmail=body.supportEmail.trim();
    if(next.supportEmail&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(next.supportEmail))return ERR('Enter a valid support email.');
  }
  // Persist the settings and their audit entry together. A failed audit cannot
  // turn a completed settings write into an ambiguous error for the operator.
  const record={at:Date.now(),by:user.email||'super',action:'platform_settings_updated',detail:JSON.stringify(next)};
  const updates={};
  for(const key of Object.keys(next)){
    if(Object.hasOwn(body,key))updates['platformSettings/'+key]=next[key];
  }
  if(!Object.keys(updates).length)return ERR('Provide at least one platform setting.');
  await db().ref().update({...updates,['audit/'+newId()]:record});
  settingsCache={at:Date.now(),v:next};
  return J(next);
});

// ---------- super admin: growth analytics, announcements, system status
const dayKeyOf=ms=>new Date(ms).toISOString().slice(0,10);
const inNextDays=(t,n)=>Number(t)>Date.now()&&Number(t)<Date.now()+n*DAY;
async function inChunks(items,size,fn){const out=[];for(let i=0;i<items.length;i+=size)out.push(...await Promise.all(items.slice(i,i+size).map(fn)));return out}
sup('GET','super/analytics',async({q})=>{
  const days=[7,30,90].includes(Number(q.get('days')))?Number(q.get('days')):30,now=Date.now(),since=now-days*DAY;
  const keys=[];for(let i=days-1;i>=0;i--)keys.push(dayKeyOf(now-i*DAY));
  const idx=Object.fromEntries(keys.map((k,i)=>[k,i])),series=keys.map(date=>({date,signups:0,bookings:0,revenue:0,views:0}));
  const [bs,pays,settings]=await Promise.all([list('businesses'),list('payments'),get('platformSettings')]);
  for(const b of bs){const k=dayKeyOf(b.createdAt||0);if((b.createdAt||0)>=since&&k in idx)series[idx[k]].signups++}
  let revenue=0;
  for(const pay of pays){if(pay.status!=='SUCCESSFUL')continue;const at=pay.paidAt||pay.createdAt||0,k=dayKeyOf(at);if(at>=since&&k in idx){series[idx[k]].revenue+=Number(pay.amount)||0;revenue+=Number(pay.amount)||0}}
  const stats=await inChunks(bs,20,async b=>{
    let bookings=0,views=0;
    try{
      const rows=Object.values((await db().ref('bookings/'+b.id).orderByChild('createdAt').startAt(since).get()).val()||{});
      for(const r of rows){if(!r||['cancelled','rejected'].includes(r.status))continue;bookings++;const k=dayKeyOf(r.createdAt||0);if(k in idx)series[idx[k]].bookings++}
    }catch{}
    try{
      const v=(await db().ref('pageVisitDaily/'+b.id).orderByKey().startAt(keys[0]).get()).val()||{};
      for(const [k,row] of Object.entries(v)){const n=Number(row?.count)||0;views+=n;if(k in idx)series[idx[k]].views+=n}
    }catch{}
    return {id:b.id,name:b.name,slug:b.slug,bookings,views};
  });
  const sum=f=>series.reduce((n,d)=>n+d[f],0),now2=Date.now();
  const price=Number(settings?.monthlyPriceXaf??process.env.PLAN_PRICE_XAF??5000);
  const paying=bs.filter(b=>(b.paidUntil||0)>now2),trialing=bs.filter(b=>now2<(b.trialEndsAt||0)&&!((b.paidUntil||0)>now2));
  const lapsed=bs.filter(b=>b.status==='active'&&!((b.paidUntil||0)>now2)&&!(now2<(b.trialEndsAt||0)));
  const expiring=bs.filter(b=>b.status!=='suspended'&&((inNextDays(b.paidUntil,7))||(inNextDays(b.trialEndsAt,7)&&!((b.paidUntil||0)>now2)))).map(b=>({id:b.id,name:b.name,email:b.email,kind:inNextDays(b.paidUntil,7)?'subscription':'trial',endsAt:inNextDays(b.paidUntil,7)?b.paidUntil:b.trialEndsAt})).sort((a,b)=>a.endsAt-b.endsAt);
  return J({days,series,totals:{signups:sum('signups'),bookings:sum('bookings'),revenue,views:sum('views'),mrr:paying.length*price,price},funnel:{total:bs.length,trialing:trialing.length,paying:paying.length,lapsed:lapsed.length},top:stats.filter(x=>x.bookings||x.views).sort((a,b)=>b.bookings-a.bookings||b.views-a.views).slice(0,8),expiring});
});
sup('GET','super/businesses/:id/summary',async({p})=>{
  const b=await get('businesses/'+p.id);if(!b)return ERR('Not found',404);
  const rows=Object.values((await get('bookings/'+p.id))||{}).filter(Boolean),live=rows.filter(r=>!['cancelled','rejected'].includes(r.status));
  const since=dayKeyOf(Date.now()-30*DAY),v=(await db().ref('pageVisitDaily/'+p.id).orderByKey().startAt(since).get().catch(()=>null))?.val()||{};
  return J({bookings:rows.length,active:live.length,paidRevenue:live.filter(r=>r.paymentStatus==='paid').reduce((n,r)=>n+(Number(r.price)||0),0),lastBookingAt:rows.reduce((m,r)=>Math.max(m,Number(r.createdAt)||0),0),views30:Object.values(v).reduce((n,r)=>n+(Number(r?.count)||0),0)});
});
sup('POST','super/broadcast',async({body,user})=>{
  const title=String(body.title||'').trim().slice(0,100),text=String(body.body||'').trim().slice(0,1000);
  const audience=['all','active','trial','paying','expiring','pending'].includes(body.audience)?body.audience:'active';
  if(title.length<3||text.length<5)return ERR('Add a title (3+ characters) and a message (5+ characters).');
  const now=Date.now(),pick={all:()=>true,active:b=>isActive(b),pending:b=>b.status==='pending',trial:b=>now<(b.trialEndsAt||0)&&!((b.paidUntil||0)>now),paying:b=>(b.paidUntil||0)>now,expiring:b=>inNextDays(b.paidUntil,7)||(inNextDays(b.trialEndsAt,7)&&!((b.paidUntil||0)>now))}[audience];
  const targets=(await list('businesses')).filter(b=>b.status!=='suspended'&&pick(b)).slice(0,500),id='bc-'+now.toString(36);
  let emailed=0;
  for(const b of targets){
    await set('notifications/'+b.id+'/'+id,{id,type:'announcement',title,body:text,read:false,createdAt:now});
    if(body.email===true&&b.email&&b.notifyEmail!==false&&emailReady()){
      const m=ownerAlertEmail({title,body:text,dashboardUrl:appUrl()+'/dashboard'});
      const d=await sendEmail(b.email,m.subject,m.text,m.html).catch(()=>({ok:false}));if(d.ok)emailed++;
    }
  }
  await set('broadcasts/'+id,{id,title,body:text,audience,email:body.email===true,recipients:targets.length,emailed,by:user.email,createdAt:now});
  await audit(user,'broadcast_sent',`${audience}: ${title} (${targets.length} businesses)`);
  return J({ok:true,recipients:targets.length,emailed});
});
sup('GET','super/broadcasts',async()=>J((await list('broadcasts')).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0)).slice(0,50)));
sup('GET','super/system',async()=>{
  const t0=Date.now();let dbOk=true,dbMs=0;
  try{await get('healthcheck/ping');dbMs=Date.now()-t0}catch{dbOk=false}
  const env=Object.fromEntries(['JWT_SECRET','APP_URL','CRON_SECRET','GEMINI_API_KEY','CLOUDINARY_CLOUD_NAME','CLOUDINARY_API_KEY','CLOUDINARY_API_SECRET','CLOUDINARY_UPLOAD_PRESET','FAPSHI_API_USER','FAPSHI_API_KEY','VAPID_PUBLIC_KEY','VAPID_PRIVATE_KEY','BUSINESS_PAYMENT_ENCRYPTION_KEY'].map(k=>[k,!!process.env[k]]));
  const [lastApiError,lastEmailError,lastAiError,lastCron]=await Promise.all([get('system/lastApiError'),get('system/lastEmailError'),get('system/aiLastError'),get('system/lastCron')]);
  return J({db:{ok:dbOk,ms:dbMs},env,jwtOk:(process.env.JWT_SECRET||'').length>=32,emailConfigured:emailReady(),appUrl:appUrl(),lastApiError:lastApiError||null,lastEmailError:lastEmailError||null,lastAiError:lastAiError||null,lastCron:lastCron||null});
});
sup('POST','super/test-email',async({user})=>{
  if(!emailReady())return ERR('No email provider is configured. Add Resend, Brevo or SMTP settings in Vercel.',409);
  const m=ownerAlertEmail({title:'CORSA test email',body:'If you can read this, email delivery from CORSA Business is working.',dashboardUrl:appUrl()+'/super'});
  const d=await sendEmail(user.email,m.subject,m.text,m.html);
  await audit(user,'test_email',d.ok?'sent':String(d.reason||'failed').slice(0,120));
  return d.ok?J({ok:true,to:user.email,provider:d.provider}):ERR('Sending failed: '+String(d.reason||'unknown error').slice(0,200),502);
});

sup('DELETE','super/businesses/:id',async({p,body,user})=>{
 if(body.confirmation!=='DELETE')return ERR('Type DELETE in the confirmation field to permanently remove this business.');
 const b=await get('businesses/'+p.id);if(!b)return ERR('Business not found',404);
 const uid=b.ownerId;
 const bizBookingCount=(await list('bookings/'+p.id)).length,bizCustomerCount=(await list('customers/'+p.id)).length;
 for(const path of ['services','products','bookings','customers','conversations','notifications','locks','messages','reviews','pageVisits','pageVisitDaily','pageVisitDailyNotices','pageVisitSessions','analyticsDigest','directory'])await del(path+'/'+p.id);
 const paymentTree=(await get('payments'))||{};for(const [transId,payment] of Object.entries(paymentTree))if(payment?.bizId===p.id)await upd('payments/'+transId,{businessDeleted:true,deletedBusinessName:b.name,businessDeletedAt:Date.now()});
 await db().ref('platformCounters/bookings').transaction(v=>Math.max(0,(Number(v)||0)-bizBookingCount));await db().ref('platformCounters/customers').transaction(v=>Math.max(0,(Number(v)||0)-bizCustomerCount));await db().ref('platformCounters/businesses').transaction(v=>Math.max(0,(Number(v)||0)-1));
 await del('businesses/'+p.id);if(b.slug)await del('slugs/'+b.slug);
 if(uid){const ownerUser=await get('users/'+uid);if(ownerUser){await del('users/'+uid);if(ownerUser.email)await del('userByEmail/'+emailKey(ownerUser.email));await db().ref('platformCounters/users').transaction(v=>Math.max(0,(Number(v)||0)-1));}}
 await audit(user,'business_permanently_deleted',p.id+' '+b.name);return J({ok:true});
});

// ---------- subscription billing via Fapshi
owner('GET','billing/history',async({biz})=>{
  const payments=(await list('payments')).filter(p=>p.bizId===biz.id).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0)).slice(0,20).map(p=>({transId:p.transId,months:p.months,amount:p.amount,status:p.status||'CREATED',createdAt:p.createdAt,applied:!!p.applied,receiptId:p.receiptId||null,paidAt:p.paidAt||null}));
  return J({payments});
});
owner('POST','billing/checkout',async({biz,body,user})=>{
  if(await limited('checkout:'+biz.id,12,600000))return ERR('Too many payment attempts.',429);
  if(!fapshiReady())return ERR('Online payment is not configured yet',501);
  const months=[1,3,6,12].includes(Number(body.months))?Number(body.months):1, settings=(await get('platformSettings'))||{}, amount=Number(settings.monthlyPriceXaf??process.env.PLAN_PRICE_XAF??5000)*months;
  const app=process.env.APP_URL||'';
  const r=await initiate({amount,email:user.email,redirectUrl:`${app}/dashboard?paid=1`,userId:biz.id,externalId:`${biz.id}-${Date.now()}`,message:`CORSA Business ${months} month(s)`});
  if(!r.transId||!r.link)return ERR('Could not start payment',502);
  await set(`payments/${r.transId}`,{transId:r.transId,bizId:biz.id,months,amount,status:'CREATED',createdAt:Date.now()});
  await upd(`businesses/${biz.id}`,{lastTransId:r.transId}); await audit(user,'billing_checkout',r.transId);
  return J({link:r.link});
});
owner('POST','billing/verify',async({biz,body})=>{
  if(await limited('check-payment:'+biz.id,30,600000))return ERR('Too many requests.',429);
  const transId=typeof body.transId==='string'&&body.transId.length<=160?body.transId:biz.lastTransId;
  if(!transId)return J({status:'NONE'});
  try{return J(await applyPayment(transId,biz.id))}catch{return J({status:'PENDING'})}
});
const fapshiHook=async({body,ip})=>{
  const id=body?.transId; if(!id||typeof id!=='string'||!/^[\w-]{4,160}$/.test(id))return J({ok:true});
  if(await limited('fapshi-hook:'+ip,120,60000))return J({ok:true});
  try{await applyPayment(id)}catch(e){console.error(e)}
  try{await applyBusinessPayment(id)}catch(e){console.error('Business payment webhook verification failed:',e)} return J({ok:true});
};
R('POST','fapshi/webhook',null,fapshiHook);R('POST','fapshi-webhook',null,fapshiHook);
// Daily housekeeping: tomorrow's booking reminders, Monday traffic digests, cleanup. Called by Vercel Cron or by the super admin.
async function runDailyJob(){
  let sent=0;
  const warnings=[];
  // Housekeeping is optional: a missing .indexOn rule must never stop reminders and digests.
  try{
    const expired=await db().ref('rateLimits').orderByChild('expiresAt').endAt(Date.now()).limitToFirst(500).get();
    if(expired.exists()){const remove={};expired.forEach(x=>{remove[x.key]=null});await db().ref('rateLimits').update(remove)}
  }catch(e){warnings.push('rateLimits cleanup skipped: '+String(e?.message||e).slice(0,140));console.error('Cron: rateLimits cleanup skipped:',e?.message)}
  for(const b of await list('businesses')){ if(!isActive(b))continue;
    const local=nowLocal(b),tm=new Date(Date.parse(local.date+'T00:00:00Z')+DAY).toISOString().slice(0,10);
    for(const bk of await list(`bookings/${b.id}`)){ if(bk.date===tm&&bk.status==='confirmed'&&!bk.reminded&&bk.email){
      const delivery=await emailCustomer(b,bk,'reminder'); if(delivery.ok){await upd(`bookings/${b.id}/${bk.id}`,{reminded:true,remindedAt:Date.now()});sent++;}else{console.error('Booking reminder not marked sent because email delivery failed:',bk.id,delivery.reason||delivery.status||'unknown');} }}}
  // Housekeeping: per-day visitor session markers are only needed for same-day de-duplication.
  for(const b of await list('businesses')){
    try{
      const cutoff=new Date(Date.now()-3*DAY).toISOString().slice(0,10);
      const old=await db().ref('pageVisitSessions/'+b.id).orderByKey().endAt(cutoff).get();
      if(old.exists()){const rm={};old.forEach(x=>{rm['pageVisitSessions/'+b.id+'/'+x.key]=null});await upd('',rm)}
    }catch(e){console.error('Session cleanup failed for',b.id,e?.message)}
  }
  let digests=0;
  for(const b of await list('businesses')){
    if(b.status!=='active'||!b.email||b.notifyEmail===false||b.notifyDigest===false||!emailReady())continue;
    const local=nowLocal(b);if(new Date(local.date+'T00:00:00Z').getUTCDay()!==1)continue; // Mondays
    const flag=await db().ref('analyticsDigest/'+b.id+'/'+local.date).transaction(v=>v?undefined:Date.now());if(!flag.committed)continue;
    try{
      const summary=await weeklySummary(b,Number(b.timezoneOffsetMin??process.env.TZ_OFFSET_MIN??60));
      if(!summary.views7)continue;
      const m=trafficDigestEmail({biz:b,summary,dashboardUrl:appUrl()+'/dashboard'});
      const d=await sendEmail(b.email,m.subject,m.text,m.html);if(d.ok)digests++;
    }catch(e){console.error('Weekly digest failed for',b.id,e?.message)}
  }
  await set('system/lastCron',{at:Date.now(),sent,digests,warnings}).catch(()=>{});
  return {sent,digests,warnings};
}
// Minute-level owner reminders are isolated from daily housekeeping. The scheduler
// may invoke this more than once, so each channel uses a per-booking idempotency claim.
async function runAppointmentReminderJob(){
  const now=Date.now(),summary={checked:0,reminders:0,emails:0,pushes:0,skipped:0,failed:0};
  for(const biz of await list('businesses')){
    if(biz.status!=='active')continue;
    const local=nowLocal(biz);
    const bookings=await list('bookings/'+biz.id);
    for(const booking of bookings){
      if(!booking||booking.status!=='confirmed'||!/^\d{4}-\d{2}-\d{2}$/.test(booking.date||'')||!/^\d{2}:\d{2}$/.test(booking.time||''))continue;
      summary.checked++;
      const dayDelta=Math.round((Date.parse(booking.date+'T00:00:00Z')-Date.parse(local.date+'T00:00:00Z'))/DAY);
      const minutesUntil=dayDelta*1440+Number(booking.time.slice(0,2))*60+Number(booking.time.slice(3,5))-local.min;
      const reminder=minutesUntil>0&&minutesUntil<=10?10:minutesUntil>10&&minutesUntil<=30?30:0;
      if(!reminder)continue;
      const statusPath='appointmentReminderStatus/'+biz.id+'/'+booking.id+'/'+reminder;
      const claim=await db().ref(statusPath).transaction(current=>{
        if(current?.sentAt||(current?.claimedAt&&now-Number(current.claimedAt)<120000))return;
        return {...(current||{}),claimedAt:now,attempts:(Number(current?.attempts)||0)+1};
      });
      if(!claim.committed)continue;
      try{
        const latest=await get('bookings/'+biz.id+'/'+booking.id);
        if(!latest||latest.status!=='confirmed'||latest.date!==booking.date||latest.time!==booking.time){
          await db().ref(statusPath).remove();
          summary.skipped++;
          continue;
        }
        const title=reminder===30?'Appointment in 30 minutes':'Appointment in 10 minutes';
        const body=[latest.customerName||'A customer',latest.serviceName||'Appointment',latest.date+' at '+latest.time].join(' · ');
        const prior=claim.snapshot.val()||{};
        let emailSent=!!prior.emailSentAt,pushSent=!!prior.pushSentAt;
        if(!emailSent&&biz.notifyEmail!==false&&biz.email&&emailReady()){
          const mail=ownerAlertEmail({title,body,dashboardUrl:appUrl()+'/dashboard'});
          const result=await sendEmail(biz.email,mail.subject,mail.text,mail.html).catch(error=>({ok:false,reason:String(error?.message||error)}));
          emailSent=!!result.ok;
          if(emailSent)await db().ref(statusPath).update({emailSentAt:Date.now()});
          else console.error('Appointment reminder email failed:',biz.id,booking.id,result.reason||'unknown');
        }
        if(!pushSent&&webPushReady()){
          try{await sendBusinessPush(biz.id,title,body);pushSent=true;await db().ref(statusPath).update({pushSentAt:Date.now()})}
          catch(error){console.error('Appointment reminder push failed:',biz.id,booking.id,error?.message||error)}
        }
        if(emailSent||pushSent){
          const notificationId='appointment-'+booking.id+'-'+reminder;
          await set('notifications/'+biz.id+'/'+notificationId,{id:notificationId,type:'booking',title,body,read:false,createdAt:now,bookingId:booking.id});
          await db().ref(statusPath).update({sentAt:Date.now(),emailSent,pushSent,claimedAt:null,lastError:null});
          summary.reminders++;
          if(emailSent)summary.emails++;
          if(pushSent)summary.pushes++;
        }else{
          await db().ref(statusPath).update({claimedAt:null,lastError:'No reminder channel delivered',lastAttemptAt:Date.now()});
          summary.failed++;
        }
      }catch(error){
        await db().ref(statusPath).update({claimedAt:null,lastError:String(error?.message||error).slice(0,240),lastAttemptAt:Date.now()}).catch(()=>{});
        summary.failed++;
        console.error('Appointment reminder processing failed:',biz.id,booking.id,error?.message||error);
      }
    }
  }
  await set('system/lastAppointmentReminderCron',{at:Date.now(),...summary}).catch(()=>{});
  return summary;
}
R('GET','cron/appointment-reminders',null,async({req})=>{
  if(!process.env.CRON_SECRET?.trim()||req.headers.get('authorization')!==`Bearer ${process.env.CRON_SECRET}`)return ERR('Forbidden',403);
  return J(await runAppointmentReminderJob());
});
R('GET','cron/reminders',null,async({req})=>{
  if(!process.env.CRON_SECRET?.trim()||req.headers.get('authorization')!==`Bearer ${process.env.CRON_SECRET}`)return ERR('Forbidden',403);
  return J(await runDailyJob());
});
sup('POST','super/run-daily-job',async({user})=>{
  const result=await runDailyJob();
  await audit(user,'run_daily_job',`sent=${result.sent} digests=${result.digests}`);
  return J(result);
});

let settingsCache={at:0,v:{}};
async function cachedSettings(){
  if(Date.now()-settingsCache.at<10000)return settingsCache.v;
  try{settingsCache={at:Date.now(),v:(await get('platformSettings'))||{}}}catch(e){console.error('platformSettings unavailable',e?.message)}
  return settingsCache.v;
}
let lastErrAt=0;
function remember(route,e){const n=Date.now();if(n-lastErrAt<5000)return;lastErrAt=n;Promise.resolve(set('system/lastApiError',{at:n,route:String(route).slice(0,80),code:String(e?.code||e?.name||'').slice(0,60),message:String(e?.message||e).slice(0,300)})).catch(()=>{})}
function failure(e,route){
  console.error('API error on',route,e);remember(route,e);
  const msg=String(e?.message||'');
  if(e?.code==='DB_UNAVAILABLE'||e?.code==='FIREBASE_CONFIG'||/firebase|database|credential|private key|ENOTFOUND|ETIMEDOUT|PERMISSION_DENIED|UNAUTHENTICATED|DECODER/i.test(msg))
    return ERR('The database is temporarily unreachable. Please try again shortly.',503);
  return ERR('Server error',500);
}
async function handle(req,context,method){try{return await handleInner(req,context,method)}catch(e){return failure(e,'dispatch')}}
async function handleInner(req,context,method){
  const params=await context.params; // Next 15/16: route params are a Promise
  const seg=params?.path||[],q=new URL(req.url).searchParams,ip=(req.headers.get('x-forwarded-for')||'x').split(',')[0];
  let body={};
  if(method!=='GET' && req.body){
    if(Number(req.headers.get('content-length'))>262144)return ERR('Request too large',413);
    try{
      const reader=req.body.getReader(),chunks=[];
      let size=0;
      while(true){
        const {value,done}=await reader.read();
        if(done)break;
        size+=value.byteLength;
        if(size>262144){await reader.cancel();return ERR('Request too large',413)}
        chunks.push(value);
      }
      const raw=Buffer.concat(chunks).toString('utf8');
      body=raw?JSON.parse(raw):{};
    }catch{return ERR('Invalid JSON',400)}
    if(!body||typeof body!=='object'||Array.isArray(body))return ERR('Expected a JSON object',400);
  }
  for(const r of routes){
    if(r.m!==method||r.p.length!==seg.length)continue; const p={};
    if(!r.p.every((s,i)=>s.startsWith(':')?(p[s.slice(1)]=decodeURIComponent(seg[i]),true):s===seg[i]))continue;
    if(Object.values(p).some(v=>typeof v!=='string'||! /^[\w-]{1,60}$/.test(v)))return ERR('Invalid route parameter',400);
    const user=r.auth==='customer'?await customerMe():await me();
    if(r.auth==='owner'&&(!user||user.role!=='owner'||!user.bizId))return ERR('Unauthorized',401);
    if(r.auth==='customer'&&!user)return ERR('Unauthorized',401);
    if(r.auth==='super'&&(!user||user.role!=='super'))return ERR('Forbidden',403);
    if(method!=='GET'&&!['fapshi/webhook','fapshi-webhook'].includes(seg.join('/'))){
      const origin=req.headers.get('origin');
      const requestOrigin=new URL(req.url).origin;
      let originOk=!origin;
      if(origin){try{const o=new URL(origin);originOk=o.origin===requestOrigin||(!!process.env.APP_URL&&o.origin===new URL(process.env.APP_URL).origin)}catch{originOk=false}}
      if(!originOk)return ERR('Cross-origin request blocked',403);
      if(!origin&&user&&(r.auth||seg.join('/')==='auth/change-password'))return ERR('Origin header required',403);
    }
    const platformSettings=await cachedSettings();if(platformSettings.maintenance===true&&user?.role!=='super'&&!['me','auth/login','auth/logout'].includes(seg.join('/')))return ERR('Platform is temporarily under maintenance. Please try again shortly.',503);
    try{return await r.fn({req,p,q,body,user,ip})}catch(e){void reportError(e,{route:seg.join('/'),method}).catch(()=>{});return failure(e,seg.join('/'))}
  }
  return ERR('Not found',404);
}
export const GET=(r,c)=>handle(r,c,'GET'),POST=(r,c)=>handle(r,c,'POST'),PUT=(r,c)=>handle(r,c,'PUT'),DELETE=(r,c)=>handle(r,c,'DELETE');

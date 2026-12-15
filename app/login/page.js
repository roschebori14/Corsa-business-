'use client';
import {useState,useEffect} from 'react';
import {api} from '@/lib/client';
import {useLang,LanguageSwitch} from '@/components/i18n';
export default function Login(){
 const {t}=useLang();
 const [reg,setReg]=useState(false),[f,setF]=useState({}),[logo,setLogo]=useState(null),[preview,setPreview]=useState(''),[err,setErr]=useState(''),[busy,setBusy]=useState(false),[done,setDone]=useState(false);
 useEffect(()=>{setReg(new URLSearchParams(location.search).get('mode')==='register')},[]);
 const s=k=>e=>setF({...f,[k]:e.target.value});
 async function go(e){e.preventDefault();setErr('');setBusy(true);try{
  let logoUrl='';if(reg&&logo){const sig=await api('upload-sign-public','POST',{});const fd=new FormData();fd.append('file',logo);fd.append('api_key',sig.key);fd.append('timestamp',sig.ts);fd.append('signature',sig.sig);fd.append('folder',sig.folder);const up=await fetch('https://api.cloudinary.com/v1_1/'+sig.cloud+'/image/upload',{method:'POST',body:fd});const data=await up.json();if(!data.secure_url)throw new Error('Logo upload failed.');logoUrl=data.secure_url}
  const r=await api(reg?'auth/register':'auth/login','POST',{...f,logo:logoUrl});if(reg){setDone(true);return}location.href=r.role==='super'?'/super':'/dashboard';
 }catch(x){setErr(x.message);setBusy(false)}}
 if(done)return <main className="wrap" style={{maxWidth:650,paddingTop:80}}><div className="card"><div className="row" style={{justifyContent:'space-between'}}><span></span><LanguageSwitch/></div><h1>{t('Application submitted')}</h1><p>{t('Your business account is pending review. It will become publicly visible after a Super Admin approves it.')}</p><a className="btn" href="/login">{t('Continue to sign in')}</a></div></main>;
 return <main style={{minHeight:'100vh',display:'grid',gridTemplateColumns:'minmax(0,1fr) minmax(340px,600px)',background:'#fff'}}>
 <section style={{padding:'clamp(28px,6vw,80px)',background:'linear-gradient(145deg,#0d2d5d,#145bc0 65%,#132d51)',color:'#fff',display:'flex',flexDirection:'column',justifyContent:'space-between',minHeight:'100vh'}}><a href="/" style={{color:'#fff',fontSize:20,fontWeight:850}}>CORSA Business</a><div><h1 style={{fontSize:48}}>{t('Your business, in control.')}</h1><p>{t('Appointments, customer conversations and your digital front desk in one workspace.')}</p></div><small>{t('Secure business access · Powered by CORSA')}</small></section>
 <section style={{display:'flex',alignItems:'center',justifyContent:'center',padding:24,background:'#f7f9fc'}}><form onSubmit={go} className="card" style={{width:'100%',maxWidth:540,padding:26}}>
 <div className="row" style={{justifyContent:'space-between'}}><a href="/" className="mut">{t('Back to home')}</a><LanguageSwitch/></div><h2 style={{marginTop:22}}>{reg?t('Register your business'):t('Sign in to CORSA')}</h2><p className="mut">{reg?t('Complete your business application for review.'):t('Continue managing your business.')}</p>
 {reg&&<>
 <label>{t('Business logo')}</label><div className="row"><input type="file" accept="image/*" required onChange={e=>{const file=e.target.files?.[0];if(file&&file.size<=5*1024*1024&&file.type.startsWith('image/')){setLogo(file);setPreview(URL.createObjectURL(file));setErr('')}else setErr('Choose an image smaller than 5 MB.')}}/>{preview&&<img src={preview} alt="Logo preview" width="64" height="64" style={{objectFit:'cover',borderRadius:12}}/>}</div>
 <label>{t('Business name')} *</label><input required maxLength={100} value={f.businessName||''} onChange={s('businessName')} placeholder={t('Business name')}/>
 <label>Category *</label><select required value={f.category||''} onChange={s('category')}><option value="">{t('Choose category')}</option>{['Beauty & Salon','Barber','Restaurant & Food','Hotel & Accommodation','Health & Clinic','Fitness & Wellness','Education','Automotive & Repair','Photography & Events','Professional Services','Retail & Shopping','Other'].map(x=><option key={x}>{x}</option>)}</select>
 <label>{t('Business description')} *</label><textarea required maxLength={1500} value={f.description||''} onChange={s('description')} placeholder="What does your business offer?"/>
 <div className="grid"><div><label>{t('Full address')} *</label><input required value={f.address||''} onChange={s('address')} placeholder="Street, town, city"/></div><div><label>{t('Business phone')} *</label><input required value={f.phone||''} onChange={s('phone')} placeholder="+237…"/></div></div>
 <label>{t('Owner / contact person')} *</label><input required value={f.ownerName||''} onChange={s('ownerName')} placeholder="Full name"/>
 <label>{t('Website (optional)')}</label><input type="url" value={f.website||''} onChange={s('website')} placeholder="https://"/>
 <div className="grid"><div><label>Instagram</label><input value={f.instagram||''} onChange={s('instagram')} placeholder="@business"/></div><div><label>Facebook</label><input value={f.facebook||''} onChange={s('facebook')} placeholder="Page URL"/></div></div>
 <div className="card" style={{background:'#fff8e8',fontSize:13}}>New businesses remain <b>Pending review</b>. They are not listed publicly until approved. Only CORSA Super Admin can award the verified badge.</div>
 </>}
 <label>{t('Email address')} *</label><input type="email" required value={f.email||''} onChange={s('email')} placeholder="you@example.com"/>
 <label>Password {reg?'(minimum 8 characters)':''} *</label><input type="password" required minLength={reg?8:1} value={f.password||''} onChange={s('password')}/>
 {err&&<p role="alert" className="err">{err}</p>}<button className="btn" style={{width:'100%',marginTop:18}} disabled={busy}>{busy?t('Please wait…'):reg?t('Submit for approval'):t('Sign in')} →</button>
 <p style={{textAlign:'center',fontSize:13}}>{reg?t('Already registered?'):t('New to CORSA?')} <button type="button" onClick={()=>{setReg(!reg);setErr('')}} style={{border:0,background:'none',color:'var(--pri)',fontWeight:800}}>{reg?t('Sign in'):t('Register a business')}</button></p>
 </form></section><style jsx>{`@media(max-width:760px){main{grid-template-columns:1fr!important}main>section:first-child{display:none!important}main>section:last-child{min-height:100vh;padding:18px!important}}`}</style></main>;
}
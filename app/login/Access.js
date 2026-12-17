'use client';

import {useEffect, useRef, useState} from 'react';
import {ArrowLeft, ArrowRight, Check, CircleCheck, Eye, EyeOff, ImagePlus, ShieldCheck} from 'lucide-react';
import OwnerBrand from '@/components/OwnerBrand';
import {useLang, LanguageSwitch} from '@/components/i18n';
import {api, uploadImage} from '@/lib/client';
import {starterQuestions, tones} from '@/lib/registration';
import './access.css';

const categories = ['Beauty & Salon','Barber','Restaurant & Food','Hotel & Accommodation','Health & Clinic','Fitness & Wellness','Education','Automotive & Repair','Photography & Events','Professional Services','Retail & Shopping','Other'];

function Credentials({register, email, setEmail, password, setPassword}) {
  const {t} = useLang();
  const [visible, show] = useState(false);
  return <>
    <label>{t('Email address')}
      <input type="email" required autoComplete="username" pattern=".+@.+[.].+" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/>
    </label>
    <div className="access-password">
      <label htmlFor="password">{t('Password')}</label>
      <input id="password" required type={visible?'text':'password'} autoComplete={register?'new-password':'current-password'}
        minLength={register?8:1} placeholder={register?t('At least 8 characters'):'••••••••'} value={password} onChange={e=>setPassword(e.target.value)}/>
      <button type="button" aria-label={t(visible?'Hide password':'Show password')} onClick={()=>show(!visible)}>
        {visible?<EyeOff size={19}/>:<Eye size={19}/>}
      </button>
    </div>
  </>;
}

export default function Access({register}) {
  const {lang, t} = useLang();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({style:tones[0]});
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [uploaded, setUploaded] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const title = useRef(null);
  const steps = ['Business details','Contact & account'];
  const last = step === steps.length-1;
  const questions = starterQuestions[lang];
  const field = key => ({value:form[key]||'', onChange:e=>setForm({...form,[key]:e.target.value})});
  const headings = ['Let’s start with your business','Create your owner account'];
  const hints = [
    'Tell us what your business is and what it offers. You can add a logo and improve the details later.',
    'Add the best way to reach you and create the account you will use to manage your business.'
  ];
  useEffect(()=>{
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return ()=>URL.revokeObjectURL(url);
  },[file]);

  function goTo(next) {
    setStep(next);
    setError('');
    requestAnimationFrame(()=>{
      title.current?.focus({preventScroll:true});
      window.scrollTo({top:0,behavior:'instant'});
    });
  }

  function chooseFile(e) {
    const image = e.target.files[0];
    if (!image) return;
    e.target.value = '';
    if (!['image/jpeg','image/png','image/webp'].includes(image.type) || image.size>5*1024*1024) {
      setError(t('Choose a JPG, PNG or WebP up to 5 MB.'));
      return;
    }
    setFile(image);
    setUploaded('');
    setError('');
  }

  async function help(action) {
    setNotice(''); setError('');
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError(t('Enter your email address first.'));
    setBusy(true);
    try {
      const result = await api('auth/'+action,'POST',{email});
      setNotice(t(action==='forgot-password'?'If an account exists, we’ll email a reset link.':
        result.emailSent===false?'We could not send the verification email. Please try again later.':'If your account needs verification, check your inbox.'));
    } catch (err) {setError(err.message)}
    finally {setBusy(false)}
  }

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setError(''); setNotice('');
    if (register && !last) {
      
      for (const input of e.currentTarget.querySelectorAll('[required]')) {
        if (!input.value.trim()) {
          input.focus();
          return setError(t('Complete all required fields.'));
        }
      }
      goTo(step+1);
      return;
    }
    setBusy(true);
    try {
      if (!register) {
        const result = await api('auth/login','POST',{email,password});
        location.assign(result.role==='super'?'/super':'/dashboard');
        return;
      }
      const logo = uploaded || (file ? await uploadImage(file) : '');
      setUploaded(logo);
      const business = form;
      const result = await api('auth/register','POST',{
        ...business,email,password,logo
      });
      setPassword('');
      setDone(result);
      goTo(0);
    } catch (err) {setError(err.message)}
    finally {setBusy(false)}
  }

  const wizard = register && !done;
  return <main className="owner-ui access">
    <aside>
      <OwnerBrand/>
      <div className="access-guide">
        <h2>{t(wizard?'Register your business':'Your business, in control.')}</h2>
        {wizard?<ol>{steps.map((name,i)=><li key={name} aria-current={i===step?'step':undefined}>
          <button type="button" disabled={i>=step||busy} onClick={()=>goTo(i)}>
            <span>{i<step?<Check size={17}/>:i+1}</span>{t(name)}
          </button>
        </li>)}</ol>:<p>{t('Appointments, customer conversations and your digital front desk in one workspace.')}</p>}
      </div>
      <img src="/storefront.svg" alt=""/>
    </aside>
    <section>
      <header><OwnerBrand/><LanguageSwitch/>
        <span>{t(register?'Already registered?':'New to CORSA?')} <a href={register?'/login':'/login?mode=register'}>{t(register?'Sign in':'Register a business')}</a></span>
      </header>
      {done?<div className="access-form">
        <CircleCheck size={48} color="var(--pri)"/>
        <h1 tabIndex={-1} ref={title}>{t('Application submitted')}</h1>
        <p>{t('CORSA will review your business before it appears in the directory.')}</p>
        <p role="status">{t(!done.verificationRequired?'You can sign in now to check your application status.':
          done.emailSent?'Check your email and verify your address before signing in.':'Your application is saved. Select Resend verification on the sign-in page to request a new link.')}</p>
        <a className="btn" href="/login">{t('Continue to sign in')} <ArrowRight size={17}/></a>
      </div>:<form className="access-form" onSubmit={submit}>
        {register&&<div className="access-progress">
          <b>{t('Step')} {step+1} / {steps.length}</b>{t(steps[step])}
          <div>{steps.map((name,i)=><i key={name} className={i<=step?'filled':''}/>)}</div>
        </div>}
        <h1 tabIndex={-1} ref={title}>{t(register?headings[step]:'Sign in to CORSA')}</h1>
        <p>{t(register?hints[step]:'Continue managing your business.')}</p>
        <fieldset key={step} disabled={busy}>
          {register && step===0 && <>
            <label className="access-upload">
              <input type="file" className="sr-only" accept="image/jpeg,image/png,image/webp" onChange={chooseFile}/>
              {preview?<img alt="" src={preview}/>:<span><ImagePlus size={23}/></span>}
              <div>{t(file?'Change logo':'Add a business logo')} <small>{t('Optional · JPG, PNG or WebP up to 5 MB')}</small></div>
            </label>
            <label>{t('Business name')}<input required maxLength={100} autoComplete="organization" {...field('businessName')} placeholder={t('e.g. Studio Lumière')}/></label>
            <label>{t('Category')}<select required {...field('category')}><option value="">{t('Choose category')}</option>{categories.map(c=><option key={c} value={c}>{t(c)}</option>)}</select></label>
            <label>{t('Business description')}<textarea required maxLength={1500} {...field('description')} placeholder={t('Briefly describe your products or services and who you serve.')}/></label>
          </>}
          {register && step===1 && <>
            <label>{t('Owner / contact person')}<input required maxLength={160} autoComplete="name" {...field('ownerName')} placeholder={t('Your full name')}/></label>
            <label>{t('Business phone')}<input required type="tel" maxLength={40} placeholder="+237 …" autoComplete="tel" {...field('phone')}/></label>
            <label>{t('Full address')}<input required maxLength={240} autoComplete="street-address" placeholder={t('Street, area and city')} {...field('address')}/></label>
            <div className="grid">
              <label>{t('Website (optional)')}<input type="url" maxLength={200} placeholder="https://" {...field('website')}/></label>
              <label>Instagram {t('(optional)')}<input maxLength={200} {...field('instagram')}/></label>
              <label>Facebook {t('(optional)')}<input maxLength={200} {...field('facebook')}/></label>
            </div>
            <Credentials {...{register,email,setEmail,password,setPassword}}/>
          </>}
          {!register&&<Credentials {...{register,email,setEmail,password,setPassword}}/>}
          {!register&&<div className="access-help">
            <button type="button" onClick={()=>help('forgot-password')}>{t('Forgot password?')}</button>
            <button type="button" onClick={()=>help('resend-verification')}>{t('Resend verification')}</button>
          </div>}
        </fieldset>
        {error&&<p role="alert" className="err">{error}</p>}
        {notice&&<p role="status">{notice}</p>}
        <footer>
          {register&&step>0&&<button className="btn g" type="button" disabled={busy} onClick={()=>goTo(step-1)}><ArrowLeft size={17}/>{t('Back')}</button>}
          <button className="btn" type="submit" disabled={busy}>{t(busy?'Please wait…':!register?'Sign in':last?'Submit for approval':'Continue')}<ArrowRight size={18}/></button>
        </footer>
        {register&&last&&<small><ShieldCheck size={16}/>{t('Your application will be reviewed before your business page goes public. You can configure your assistant later.')}</small>}
      </form>}
    </section>
  </main>;
}

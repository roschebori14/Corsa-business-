'use client';

import {createContext,useCallback,useContext,useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {usePathname} from 'next/navigation';
import {Bell,CheckCircle2,CircleAlert,Clipboard,Info,TriangleAlert,X} from 'lucide-react';
import {useLang} from './i18n';
import './feedback.css';

const Feedback=createContext(null);
export const useFeedback=()=>useContext(Feedback);
const icons={success:CheckCircle2,error:CircleAlert,info:Info,update:Bell};

function Toast({item,dismiss}){
  const {t}=useLang();
  const Icon=icons[item.kind];
  const [hover,setHover]=useState(false),[focused,setFocused]=useState(false);
  const [hidden,setHidden]=useState(false);
  useEffect(()=>{
    const sync=()=>setHidden(document.hidden);
    sync();
    document.addEventListener('visibilitychange',sync);
    return ()=>document.removeEventListener('visibilitychange',sync);
  },[]);
  useEffect(()=>{
    if(hover||focused||hidden)return;
    const timer=setTimeout(()=>dismiss(item.id),item.kind==='success'?4500:9500);
    return ()=>clearTimeout(timer);
  },[hover,focused,hidden,item,dismiss]);
  return <div className={'corsa-toast is-'+item.kind} onMouseEnter={()=>setHover(true)} onMouseLeave={()=>setHover(false)}
    onFocus={()=>setFocused(true)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setFocused(false)}}>
    <span className="feedback-icon"><Icon size={20} aria-hidden="true"/></span>
    <div>
      <div role={item.kind==='error'?'alert':'status'} aria-atomic="true">
        {item.title&&<strong>{item.title}</strong>}
        <div className="toast-message">{item.message}</div>
      </div>
      {item.open&&<button className="toast-open" onClick={()=>{dismiss(item.id);item.open()}}>{t('View notifications')} →</button>}
    </div>
    <button type="button" className="toast-dismiss" aria-label={t('Dismiss')} onClick={()=>dismiss(item.id)}><X size={17}/></button>
  </div>;
}

function Decision({request,finish}){
  const {t}=useLang();
  const dialog=useRef(null),input=useRef(null);
  const [value,setValue]=useState('');
  const {message,mode='confirm',action,limit,danger=true}=request;
  const copy=mode==='copy',typed=mode==='delete',number=mode==='number';
  const Icon=copy?Clipboard:danger?TriangleAlert:Info;
  const valid=typed?value==='DELETE':number?Number.isInteger(Number(value))&&Number(value)>0&&Number(value)<=limit:true;
  useLayoutEffect(()=>{
    const node=dialog.current;
    node.showModal();
    if(copy){input.current.focus();input.current.select()}
    return ()=>node.close();
  },[copy]);
  return <dialog ref={dialog} className={'corsa-decision'+(danger&&!copy?' is-danger':'')} aria-labelledby="decision-title"
    aria-describedby="decision-message" onCancel={e=>{e.preventDefault();finish(null)}}>
    <form onSubmit={e=>{e.preventDefault();if(valid)finish(copy?null:typed||number?value:true)}}>
      <span className="feedback-icon"><Icon size={23} aria-hidden="true"/></span>
      <h2 id="decision-title">{t(copy?'Copy manually':typed?'Permanent deletion':number?'Extend access':'Confirm action')}</h2>
      <p id="decision-message">{copy?t('Select and copy the text below.'):message}</p>
      {copy&&<textarea ref={input} readOnly rows={4} aria-label={t('Text to copy')} value={message} onFocus={e=>e.target.select()}/>}
      {(typed||number)&&<label>{typed?t('Type DELETE to confirm'):t('Amount')+' (1–'+limit+')'}
        <input value={value} onChange={e=>setValue(e.target.value)} required type={number?'number':'text'}
          min={number?1:undefined} max={limit} step={number?1:undefined} autoComplete="off" spellCheck={false}/>
      </label>}
      <div className="decision-buttons">
        {!copy&&<button type="button" onClick={()=>finish(null)}>{t('Go back')}</button>}
        <button type="submit" disabled={!valid}>{t(copy?'Close':action||(typed?'Delete':'Confirm'))}</button>
      </div>
    </form>
  </dialog>;
}

export default function FeedbackProvider({children}){
  const {t}=useLang();
  const path=usePathname();
  const [items,setItems]=useState([]),[request,setRequest]=useState(null);
  const pending=useRef(null),serial=useRef(0);
  const dismiss=useCallback(id=>setItems(items=>items.filter(item=>item.id!==id)),[]);
  const notify=useCallback((message,kind='success',options={})=>{
    const item={id:++serial.current,message,kind,...options};
    setItems(items=>[item,...items].slice(0,3));
  },[]);
  const ask=useCallback((message,options={})=>new Promise(resolve=>{
    if(pending.current){resolve(null);return}
    pending.current=resolve;
    setRequest({message,...options});
  }),[]);
  const finish=useCallback(result=>{
    pending.current?.(result);
    pending.current=null;
    setRequest(null);
  },[]);
  useEffect(()=>{
    setItems([]);finish(null);
    return ()=>{pending.current?.(null);pending.current=null};
  },[path,finish]);
  const copyText=useCallback(async text=>{
    try{
      await navigator.clipboard.writeText(text);
      notify(t('Copied'));
      return true;
    }catch{
      await ask(text,{mode:'copy'});
      return false;
    }
  },[ask,notify,t]);
  const value=useMemo(()=>({ask,notify,copyText}),[ask,notify,copyText]);
  return <Feedback.Provider value={value}>
    {children}
    <div className="corsa-notices">{items.map(item=><Toast key={item.id} item={item} dismiss={dismiss}/>)}</div>
    {request&&<Decision request={request} finish={finish}/>}
  </Feedback.Provider>;
}

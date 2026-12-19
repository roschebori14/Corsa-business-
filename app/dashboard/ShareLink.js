import {useFeedback} from '@/components/Feedback';
import {useState,useEffect} from 'react';
import {Copy,Check,Share2,ExternalLink,MessageCircle} from 'lucide-react';
import {useLang} from '@/components/i18n';
import './share.css';

// Prominent, shareable public link + a ready-to-paste "away" message for WhatsApp/Messenger auto-replies.
export default function ShareLink({biz}){
  const {copyText}=useFeedback();
  const {lang,t}=useLang();
  const [origin,setOrigin]=useState(''),[copied,setCopied]=useState(''),[msg,setMsg]=useState('');
  useEffect(()=>setOrigin(location.origin),[]);
  const link=origin?origin+'/b/'+biz.slug:'';
  const away=name=>lang==='fr'
    ?`Bonjour et merci pour votre message ! Nous sommes momentanément indisponibles chez ${name}. Vous pouvez réserver à tout moment ici : ${link}`
    :`Hello and thanks for your message! ${name} is currently away. You can book an appointment anytime here: ${link}`;
  useEffect(()=>{if(link)setMsg(away(biz.name))},[link,lang,biz.name]);
  if(biz.status!=='active')return <section className="card share-card"><h2>{t('Your public link')}</h2><p className="mut">{t('Your link will be ready to share as soon as your business is approved.')}</p></section>;
  async function copy(text,key){
    if(!await copyText(text))return;
    setCopied(key);setTimeout(()=>setCopied(''),2000);
  }
  const share=()=>navigator.share?navigator.share({title:biz.name,text:away(biz.name),url:link}).catch(()=>{}):copy(link,'link');
  return <section className="card share-card" aria-labelledby="share-title">
    <div className="share-top"><div><h2 id="share-title">{t('Your public link')}</h2><p className="mut">{t('Share it on WhatsApp, Facebook, Instagram or your auto-reply so clients can book 24/7.')}</p></div></div>
    <div className="share-url"><a href={link} target="_blank" rel="noreferrer" aria-label={t('Open my public page')}>{link.replace(/^https?:\/\//,'')}</a></div>
    <div className="share-actions">
      <button className="btn" onClick={()=>copy(link,'link')}>{copied==='link'?<Check size={17}/>:<Copy size={17}/>}{copied==='link'?t('Copied'):t('Copy link')}</button>
      <button className="btn g" onClick={share}><Share2 size={17}/>{t('Share')}</button>
      <a className="btn g" href={'https://wa.me/?text='+encodeURIComponent(away(biz.name))} target="_blank" rel="noreferrer"><MessageCircle size={17}/>WhatsApp</a>
      <a className="btn g" href={link} target="_blank" rel="noreferrer"><ExternalLink size={17}/>{t('View my page')}</a>
    </div>
    <details className="share-away"><summary>{t('Away message for chats')}</summary>
      <label htmlFor="away-msg">{t('Paste this into your WhatsApp Business or Messenger away message.')}</label>
      <textarea id="away-msg" rows={4} value={msg} onChange={e=>setMsg(e.target.value)}/>
      <button className="btn s g" onClick={()=>copy(msg,'msg')}>{copied==='msg'?<Check size={16}/>:<Copy size={16}/>}{copied==='msg'?t('Copied'):t('Copy message')}</button>
    </details>
  </section>;
}

'use client';
import {useState,useEffect} from 'react';
import {api} from '@/lib/client';
import {useLang} from '@/components/i18n';
const FR={'E-mail notifications':'Notifications par e-mail','Get an e-mail for new bookings, cancellations, customer messages, payments and AI escalations.':'Recevez un e-mail pour les nouvelles réservations, annulations, messages clients, paiements et demandes de l’IA.','Send alerts to':'Envoyer les alertes à','Send me e-mail alerts':'M’envoyer des alertes par e-mail','Send test e-mail':'Envoyer un e-mail de test','Sending…':'Envoi…','Active':'Actif','Turned off':'Désactivé','Not configured':'Non configuré','E-mail delivery is not configured on the platform yet. In-dashboard and browser alerts still work.':'L’envoi d’e-mails n’est pas encore configuré sur la plateforme. Les alertes du tableau de bord et du navigateur fonctionnent toujours.','Add a business e-mail address in your profile to receive alerts.':'Ajoutez une adresse e-mail professionnelle dans votre profil pour recevoir les alertes.','Test e-mail sent to':'E-mail de test envoyé à','Check your inbox and spam folder.':'Vérifiez votre boîte de réception et vos courriers indésirables.','Could not update the setting.':'Impossible de modifier ce réglage.'};
export default function EmailNotifySetup(){
  const {lang}=useLang(),t=s=>lang==='fr'?(FR[s]||s):s;
  const [st,setSt]=useState(null),[busy,setBusy]=useState(false),[msg,setMsg]=useState(null);
  const load=()=>api('notifications/email-status').then(setSt).catch(()=>setSt({configured:false,enabled:true,to:''}));
  useEffect(()=>{load()},[]);
  if(!st)return null;
  const state=!st.configured?'Not configured':st.enabled?'Active':'Turned off';
  async function toggle(e){const enabled=e.target.checked;setSt({...st,enabled});try{await api('biz','PUT',{notifyEmail:enabled})}catch{setSt({...st,enabled:!enabled});setMsg({k:'err',m:t('Could not update the setting.')})}}
  async function test(){setBusy(true);setMsg(null);try{const r=await api('notifications/email-test','POST',{});setMsg({k:'ok',m:`${t('Test e-mail sent to')} ${r.to}. ${t('Check your inbox and spam folder.')}`})}catch(e){setMsg({k:'err',m:e.message})}finally{setBusy(false)}}
  return <section className="card" style={{marginBottom:16}} aria-labelledby="email-notify-title">
    <div className="row" style={{justifyContent:'space-between',alignItems:'center',gap:12,flexWrap:'wrap'}}>
      <div style={{flex:'1 1 260px'}}><h3 id="email-notify-title" style={{margin:'0 0 5px'}}>{t('E-mail notifications')}</h3><p className="mut" style={{margin:0}}>{t('Get an e-mail for new bookings, cancellations, customer messages, payments and AI escalations.')}</p></div>
      <span className="pill" style={{background:state==='Active'?'#e4f7ec':'#f1f3f5',color:state==='Active'?'#12805c':'#66758b',fontWeight:700}}>{t(state)}</span>
    </div>
    {st.to?<p style={{margin:'14px 0 8px'}}><span className="mut">{t('Send alerts to')}:</span> <b>{st.to}</b></p>:<p className="mut" role="status">{t('Add a business e-mail address in your profile to receive alerts.')}</p>}
    <label style={{display:'flex',alignItems:'center',gap:10,margin:'8px 0',cursor:'pointer'}}><input type="checkbox" style={{width:20,height:20,minHeight:0}} checked={st.enabled} onChange={toggle} disabled={!st.configured}/> {t('Send me e-mail alerts')}</label>
    {!st.configured&&<p className="mut" role="status">{t('E-mail delivery is not configured on the platform yet. In-dashboard and browser alerts still work.')}</p>}
    <button className="btn s" onClick={test} disabled={busy||!st.configured||!st.to}>{busy?t('Sending…'):t('Send test e-mail')}</button>
    {msg&&<p role="status" className={msg.k==='ok'?'ok':'err'} style={{marginTop:10}}>{msg.m}</p>}
  </section>;
}

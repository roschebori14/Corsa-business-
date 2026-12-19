'use client';
import {useEffect,useRef,useState} from 'react';
import {ArrowDown,ArrowRight,ArrowUp,Compass,X} from 'lucide-react';
import {useLang} from '@/components/i18n';
import './tour.css';

// A step may point at a particular panel within the same workspace.
export const steps = [
  ['Overview','.metric-grid',
    'Start your day here','Use the totals to open your bookings or customer list. Below them, select a day in Schedule to see appointments. On a phone, the menu at the top left opens every workspace.',
    'Commencez votre journée ici','Touchez un total pour voir les réservations ou les clients. Dans le planning, choisissez une date pour voir vos rendez-vous. Sur téléphone, ouvrez le menu en haut à gauche pour accéder aux rubriques.'],
  ['Profile & Hours','[data-guide="hours"]',
    'Set your opening hours','Check your contact details, then set each day’s hours. Mark closed days, add breaks and check your time zone. Choose automatic or manual approval and press Save at the bottom.',
    'Définissez vos horaires','Vérifiez vos coordonnées et vos horaires pour chaque jour. Indiquez les jours de fermeture, les pauses et le fuseau horaire. Choisissez la validation automatique ou manuelle, puis enregistrez en bas de page.'],
  ['Products & services','[data-guide="service"]',
    'Show what you offer','Choose Products or Services. Enter a name and price in XAF. For services, add the duration in minutes. Add a photo and description if you like, then save. Open View my page to check your listing.',
    'Présentez votre offre','Choisissez Produits ou Services. Indiquez le nom et le prix en FCFA. Pour une prestation, précisez la durée en minutes. Ajoutez une photo et une description si vous le souhaitez, puis enregistrez. Vérifiez le résultat dans Voir ma page.'],
  ['Staff & Calendar','[data-guide="team"]',
    'Plan the team’s week','Add a team member, then expand their name to set working hours. In Weekly calendar, choose the starting date and assign each appointment to an available person.',
    'Organisez la semaine','Ajoutez un membre de l’équipe, puis ouvrez sa fiche pour régler ses horaires. Choisissez le début de la semaine dans le calendrier et attribuez chaque rendez-vous à une personne disponible.'],
  ['AI Assistant','.assistant-editor .panel-title',
    'Teach your assistant','Set the language and tone, then add facts and booking rules that customers can see. Under Saved replies, choose Add reply, enter a question and answer, then save.',
    'Formez votre assistant','Réglez la langue et le ton. Précisez les informations publiques et les conditions de réservation. Dans les réponses enregistrées, ajoutez une question et sa réponse, puis enregistrez.'],
  ['Overview','.share-card',
    'Preview and share your link','Choose View my page to check prices and hours as a visitor. Use Copy link for your status, or open Away message for chats to personalise the text for WhatsApp Business.',
    'Vérifiez et partagez votre lien','Ouvrez votre page pour vérifier les tarifs et les horaires côté client. Copiez le lien pour votre statut ou personnalisez le message d’absence pour WhatsApp Business.'],
  ['Bookings','.booking-list .panel-title',
    'Manage appointments','Filter by Pending to accept or reject requests. For a confirmed appointment, choose Move to reschedule or Done after the visit. Use Add booking for phone requests.',
    'Gérez vos rendez-vous','Filtrez les demandes en attente pour les accepter ou les refuser. Déplacez un rendez-vous confirmé ou marquez-le comme terminé après la visite. Ajoutez ici les réservations reçues par téléphone.'],
  ['Customers','[data-guide="clients"]',
    'Find a returning customer','Search by name, phone or email, then select Booking history. Notes save when you leave the field. Only record details you need to provide the service.',
    'Retrouvez un client','Recherchez son nom, son téléphone ou son adresse e-mail et ouvrez son historique. Les notes sont enregistrées quand vous quittez le champ. Gardez uniquement les informations utiles à la prestation.'],
  ['Messages','[data-guide="chat"]',
    'Reply to a customer yourself','Open a conversation. Choose Take over to pause AI replies, write your message and press Send. Hand back to AI when you want automated replies to resume.',
    'Répondez vous-même','Ouvrez une conversation et prenez le relais pour suspendre les réponses de l’IA. Écrivez votre message et envoyez-le. Rendez la main à l’IA pour reprendre les réponses automatiques.'],
  ['Notifications','[data-guide="delivery"]',
    'Choose how to get alerts','Review recent updates below the delivery settings. Enable push on this device or check email delivery. This tour leaves unread alerts untouched.',
    'Choisissez vos alertes','Consultez les nouvelles sous les paramètres de notification. Activez les alertes sur cet appareil ou vérifiez les e-mails. La visite conserve le statut des alertes non lues.'],
  ['Page Analytics','.an-range',
    'See which links bring visitors','Choose 7, 30 or 90 days. Compare visitors, booking starts and online bookings, then check where visitors came from before deciding where to share again.',
    'Découvrez vos sources de visites','Choisissez 7, 30 ou 90 jours. Comparez les visiteurs, les réservations commencées et celles effectuées en ligne. Regardez ensuite les sources de visites pour choisir où repartager le lien.'],
  ['Billing','.billing-plan-card .billing-card-head',
    'Review your plan','Check the end date and monthly price. To renew, select a period and check the total before opening payment. If you already paid, check the status before paying again.',
    'Vérifiez votre abonnement','Consultez la date de fin et le tarif mensuel. Pour renouveler, choisissez une durée et vérifiez le total avant de payer. Si vous avez déjà payé, vérifiez le statut avant tout nouveau paiement.'],
  ['Overview','.inbox-summary',
    'Know what needs attention','Open Pending requests or Unread chats to follow up. Use the compass at the top to restart this guide. For help, select CORSA support at the bottom of the menu.',
    'Repérez les tâches en attente','Ouvrez les demandes en attente ou les messages non lus. La boussole en haut relance la visite. Pour obtenir de l’aide, choisissez l’assistance CORSA en bas du menu.']
];

export default function Tour({index,go,close,groups}){
  const {lang,t}=useLang(),fr=lang==='fr';
  const [tab,target,en,bodyEn,frTitle,bodyFr]=steps[index];
  const group=groups.find(([,tabs])=>tabs.some(([name])=>name===tab))[0];
  const [available,setAvailable]=useState(false);
  const title=useRef(null),panel=useRef(null),actions=useRef(null);
  const [compact,setCompact]=useState(false);
  const last=index===steps.length-1;
  const nextLabel=last?(fr?'Terminer':'Finish'):(fr?'Suite':'Next');
  const advance=()=>last?close():go(index+1);
  function instructions(){
    panel.current.scrollIntoView({block:'start',behavior:'instant'});
    title.current.focus({preventScroll:true});
  }
  useEffect(()=>{
    const root=panel.current.parentElement;
    const visibility=new IntersectionObserver(([entry])=>{
      setCompact(entry.boundingClientRect.top<0&&!entry.isIntersecting);
    });
    visibility.observe(actions.current);
    const sync=()=>setAvailable(!!root.querySelector(target));
    sync();
    const observer=new MutationObserver(sync);
    observer.observe(root,{childList:true,subtree:true});
    title.current.focus({preventScroll:true});
    const escape=e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]'))close()};
    document.addEventListener('keydown',escape);
    return ()=>{
      visibility.disconnect();
      observer.disconnect();
      const previous=root.querySelector('[data-tour-focus]');
      if(previous){
        if(previous.dataset.tourFocus==='added')previous.removeAttribute('tabindex');
        delete previous.dataset.tourFocus;
      }
      document.removeEventListener('keydown',escape);
    };
  },[index,close,target]);
  function show(){
    const el=panel.current.parentElement.querySelector(target);
    if(!el)return;
    if(!el.hasAttribute('tabindex')){
      el.tabIndex=-1;
      el.dataset.tourFocus='added';
    }
    el.focus({preventScroll:true});
    el.scrollIntoView({block:'start',behavior:'instant'});
  }
  return <><section className="owner-tour" ref={panel} aria-labelledby="owner-guide-title">
    <div className="tour-line">
      <Compass size={20} aria-hidden="true"/>
      <strong>{fr?'Visite':'Tour'} · {index+1}/{steps.length}</strong>
      <select aria-label={fr?'Choisir une étape':'Jump to step'} value={index} onChange={e=>go(Number(e.target.value))}>
        {steps.map((step,i)=><option key={i} value={i}>{i+1}. {step[fr?4:2]}</option>)}
      </select>
      <button type="button" aria-label={fr?'Quitter la visite':'Exit tour'} onClick={close}><X size={19}/></button>
    </div>
    <progress aria-label={fr?'Progression':'Tour progress'} value={index+1} max={steps.length}/>
    <div aria-live="polite" aria-atomic="true">
      <small>{t(group)} › {t(tab)}</small>
      <h2 id="owner-guide-title" ref={title} tabIndex={-1}>{fr?frTitle:en}</h2>
      <p>{fr?bodyFr:bodyEn}</p>
    </div>
    <div className="tour-line" ref={actions}>
      <button type="button" disabled={!available} onClick={show}>{fr?'Voir ici':'Show me'} <ArrowDown size={15}/></button>
      {index>0&&<button type="button" onClick={()=>go(index-1)}>{fr?'Retour':'Back'}</button>}
      <button className="tour-next" type="button" onClick={advance}>
        {nextLabel} <ArrowRight size={16}/>
      </button>
    </div>
  </section>
  {compact&&<nav className="tour-dock" aria-label={fr?'Navigation de la visite':'Tour navigation'}>
    <button type="button" onClick={instructions}><ArrowUp size={16}/>{fr?'Visite':'Tour'} {index+1}/{steps.length}</button>
    <button type="button" onClick={advance}>{nextLabel}<ArrowRight size={16}/></button>
    <button type="button" aria-label={fr?'Quitter la visite':'Exit tour'} onClick={close}><X size={18}/></button>
  </nav>}
  </>
}

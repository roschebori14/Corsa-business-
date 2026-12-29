'use client';
import {useEffect,useState} from 'react';
import {ArrowRight,Check,CalendarCheck,Bot,BellRing,LayoutDashboard,UserPlus,Clock,Share2,Store} from 'lucide-react';
import {useLang,LanguageSwitch} from '@/components/i18n';
import OwnerBrand from '@/components/OwnerBrand';
import TawkSupport from '@/components/TawkSupport';
import {api} from '@/lib/client';
import '../app/landing.css';

const FR={
'Log in':'Se connecter','Business log in':'Connexion entreprise','Create your business':'Créer votre entreprise',
'For salons, clinics, restaurants, hotels and more':'Pour salons, cliniques, restaurants, hôtels et plus encore',
'Get your business online':'Mettez votre entreprise en ligne','and taking bookings — today.':'et recevez des réservations — dès aujourd’hui.',
'Create your own booking page and an AI assistant that answers your customers. No technical skills needed.':'Créez votre page de réservation et un assistant IA qui répond à vos clients. Aucune compétence technique requise.',
'No payment needed to start':'Aucun paiement pour commencer','Booked with a business? View your bookings':'Vous avez réservé ? Voir vos réservations',
'Start in 3 simple steps':'Démarrez en 3 étapes simples','Create your account':'Créez votre compte',
'Add contact details, payment options and three customer replies. A logo is optional. Submit your profile for review.':'Ajoutez vos coordonnées, vos moyens de paiement et trois réponses. Le logo est facultatif. Envoyez votre demande.',
'Set your hours and teach the assistant':'Définissez vos horaires et formez l’assistant',
'After approval, use the dashboard tour to set Profile & Hours, add Services and check AI Assistant.':'Après validation, suivez la visite guidée pour régler vos horaires, ajouter vos prestations et vérifier votre assistant IA.',
'Share your link':'Partagez votre lien','Send your booking page on WhatsApp, Facebook or Instagram and start receiving bookings.':'Envoyez votre page de réservation sur WhatsApp, Facebook ou Instagram et recevez vos premières réservations.',
'We review each new business before its page goes live.':'Nous vérifions chaque nouvelle entreprise avant la mise en ligne de sa page.',
'What you get':'Ce que vous obtenez','Your own booking page':'Votre propre page de réservation','A simple link with your services, prices and opening hours.':'Un lien simple avec vos services, vos prix et vos horaires.',
'AI assistant, 24/7':'Assistant IA, 24h/24','Answers customer questions using only the information you provide.':'Répond aux questions des clients uniquement avec les informations que vous fournissez.',
'Reminders and receipts':'Rappels et reçus','Customers get confirmations and reminders by email, and you get an alert for every booking.':'Vos clients reçoivent confirmations et rappels par e-mail, et vous êtes alerté à chaque réservation.',
'Everything in one dashboard':'Tout dans un seul tableau de bord','Manage bookings, customers, staff and messages from your phone or computer.':'Gérez réservations, clients, équipe et messages depuis votre téléphone ou ordinateur.',
'Simple pricing':'Tarif simple','per month':'par mois','after your free trial':'après votre essai gratuit','All features included':'Toutes les fonctionnalités incluses',
'Pay month by month with Mobile Money':'Payez mois par mois avec Mobile Money','Start free trial':'Commencer l’essai gratuit',
'Ready to bring your business online?':'Prêt à mettre votre entreprise en ligne ?','Already registered?':'Déjà inscrit ?','Terms':'Conditions','Privacy':'Confidentialité',
'My bookings':'Mes réservations','Help on WhatsApp':'Aide sur WhatsApp','Online booking and AI assistant for businesses.':'Réservation en ligne et assistant IA pour les entreprises.','Main':'Principal'
};
const REGISTER='/login?mode=register';

export default function Landing(){
  const {lang}=useLang(),fr=lang==='fr',T=s=>fr?(FR[s]||s):s;
  const [plan,setPlan]=useState({price:5000,trialDays:7}),[ready,setReady]=useState(false),[scrolled,setScrolled]=useState(false);
  useEffect(()=>{setReady(true)},[]);
  useEffect(()=>{const on=()=>setScrolled(window.scrollY>10);on();window.addEventListener('scroll',on,{passive:true});return()=>window.removeEventListener('scroll',on)},[]);
  useEffect(()=>{ // scroll-reveal; everything stays visible without JS or with reduced motion
    const els=[...document.querySelectorAll('.lp [data-reveal]')];
    const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if(!('IntersectionObserver' in window)||reduce){els.forEach(e=>e.classList.add('in'));return}
    const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.14,rootMargin:'0px 0px -40px 0px'});
    els.forEach(e=>io.observe(e));return()=>io.disconnect();
  },[]);
  useEffect(()=>{let live=true;api('public/plan').then(p=>{if(live&&p&&Number.isFinite(Number(p.price)))setPlan({price:Number(p.price),trialDays:Number(p.trialDays)||7})}).catch(()=>{});return()=>{live=false}},[]);
  const price=new Intl.NumberFormat('fr-FR').format(plan.price).replace(/\s/g,'\u202f')+' XAF';
  const trial=fr?`Essai gratuit de ${plan.trialDays} jours`:`${plan.trialDays}-day free trial`;
  const steps=[[UserPlus,'Create your account','Add contact details, payment options and three customer replies. A logo is optional. Submit your profile for review.'],[Clock,'Set your hours and teach the assistant','After approval, use the dashboard tour to set Profile & Hours, add Services and check AI Assistant.'],[Share2,'Share your link','Send your booking page on WhatsApp, Facebook or Instagram and start receiving bookings.']];
  const feats=[[CalendarCheck,'Your own booking page','A simple link with your services, prices and opening hours.'],[Bot,'AI assistant, 24/7','Answers customer questions using only the information you provide.'],[BellRing,'Reminders and receipts','Customers get confirmations and reminders by email, and you get an alert for every booking.'],[LayoutDashboard,'Everything in one dashboard','Manage bookings, customers, staff and messages from your phone or computer.']];
  return <main className={'lp owner-ui'+(ready?' js':'')}><TawkSupport/>
    <header className={'lp-head'+(scrolled?' solid':'')}><div className="lp-head-in"><OwnerBrand/>
      <div className="lp-head-actions"><LanguageSwitch/><a className="lp-btn ghost" href="/login">{T('Log in')}</a><a className="lp-btn primary" href={REGISTER}>{T('Create your business')}</a></div></div></header>

    <section className="lp-hero"><span className="lp-orb o1" aria-hidden="true"/><span className="lp-orb o2" aria-hidden="true"/><div className="lp-hero-in">
      <div className="lp-hero-copy">
        <p className="lp-kicker rise" style={{'--d':'0ms'}}><Store size={15} aria-hidden="true"/> {T('For salons, clinics, restaurants, hotels and more')}</p>
        <h1><span className="rise" style={{'--d':'90ms'}}>{T('Get your business online')}</span> <span className="rise grad" style={{'--d':'210ms'}}>{T('and taking bookings — today.')}</span></h1>
        <p className="lp-sub rise" style={{'--d':'330ms'}}>{T('Create your own booking page and an AI assistant that answers your customers. No technical skills needed.')}</p>
        <div className="lp-cta rise" style={{'--d':'430ms'}}><a className="lp-btn primary big" href={REGISTER}>{T('Create your business')} <ArrowRight size={18} aria-hidden="true"/></a><a className="lp-btn ghost big" href="/login">{T('Business log in')}</a></div>
        <a className="lp-tour-start" href="#how">{fr?'Découvrir les étapes ↓':'See how it works ↓'}</a>
        <ul className="lp-points rise" style={{'--d':'520ms'}}><li><Check size={15} aria-hidden="true"/>{trial}</li><li><Check size={15} aria-hidden="true"/>{T('No payment needed to start')}</li></ul>
        <p className="lp-customer rise" style={{'--d':'600ms'}}><a href="/account">{T('Booked with a business? View your bookings')}</a></p>
      </div>
      <div className="lp-visual" aria-hidden="true"><div className="lp-card"><div className="lp-url"><i/><i/><i/><span>/b/your-business</span></div>
        <div className="lp-row"><b/><span/></div><div className="lp-row"><b/><span/></div><div className="lp-row"><b/><span/></div>
        <div className="lp-bubble"><Bot size={16}/> {fr?'Bonjour ! Comment puis-je vous aider ?':'Hi! How can I help you today?'}</div></div></div>
    </div></section>

    <section id="how" className="lp-section"><h2 data-reveal>{T('Start in 3 simple steps')}</h2>
      <ol className="lp-steps">{steps.map(([Icon,title,text],i)=><li key={title} data-reveal style={{'--i':i}}><span className="lp-num">{i+1}</span><Icon size={22} aria-hidden="true"/><h3>{T(title)}</h3><p>{T(text)}</p></li>)}</ol>
      <p className="lp-note" data-reveal>{T('We review each new business before its page goes live.')}</p>
      <p className="lp-center" data-reveal><a className="lp-btn primary big" href={REGISTER}>{T('Create your business')} <ArrowRight size={18} aria-hidden="true"/></a></p></section>

    <section id="features" className="lp-section alt"><h2 data-reveal>{T('What you get')}</h2>
      <ul className="lp-feats">{feats.map(([Icon,title,text],i)=><li key={title} data-reveal style={{'--i':i}}><span><Icon size={22} aria-hidden="true"/></span><h3>{T(title)}</h3><p>{T(text)}</p></li>)}</ul></section>

    <section id="pricing" className="lp-section"><div className="lp-price" data-reveal><p className="lp-price-label">{T('Simple pricing')}</p>
      <p className="lp-price-amt"><b>{price}</b> <span>{T('per month')}</span></p><p className="lp-price-sub">{trial} · {T('after your free trial')}</p>
      <ul><li><Check size={16} aria-hidden="true"/>{T('All features included')}</li><li><Check size={16} aria-hidden="true"/>{T('Pay month by month with Mobile Money')}</li></ul>
      <a className="lp-btn primary big" href={REGISTER}>{T('Start free trial')}</a></div></section>

    <section className="lp-final"><h2 data-reveal>{T('Ready to bring your business online?')}</h2>
      <p data-reveal style={{'--i':1}}><a className="lp-btn primary big" href={REGISTER}>{T('Create your business')} <ArrowRight size={18} aria-hidden="true"/></a></p>
      <p className="lp-final-login" data-reveal style={{'--i':2}}>{T('Already registered?')} <a href="/login">{T('Log in')}</a></p></section>

    <footer className="lp-foot"><div className="lp-foot-in"><div><a className="lp-foot-brand" href="/">CORSA <span>Business</span></a><p>{T('Online booking and AI assistant for businesses.')}</p></div>
      <div className="lp-foot-discover"><b>{fr?'Explorer les catégories':'Explore categories'}</b><nav aria-label={fr?'Catégories de services':'Service categories'}>{[['beauty-salon','Beauty & Salon','Beauté et salon'],['barber','Barber','Barbier'],['restaurant-food','Restaurant & Food','Restaurant et cuisine'],['hotel-accommodation','Hotel & Accommodation','Hôtel et hébergement'],['health-clinic','Health & Clinic','Santé et clinique'],['fitness-wellness','Fitness & Wellness','Fitness et bien-être'],['education','Education','Éducation'],['automotive-repair','Automotive & Repair','Automobile et réparation'],['photography-events','Photography & Events','Photographie et événements'],['professional-services','Professional Services','Services professionnels'],['retail-shopping','Retail & Shopping','Commerce et shopping'],['other','Other','Autre']].map(([slug,en,frLabel])=><a key={slug} href={(fr?'/fr':'')+'/categories/'+slug}>{fr?frLabel:en}</a>)}</nav></div>
      <nav aria-label={T('Main')}><a href="/login">{T('Log in')}</a><a href={REGISTER}>{T('Create your business')}</a><a href="/account">{T('My bookings')}</a><a href="/legal/terms">{T('Terms')}</a><a href="/legal/privacy">{T('Privacy')}</a><a href="/legal/cancellation">{fr?'Remboursements':'Refunds'}</a><a href="/legal/cookies">{fr?'Cookies':'Cookies'}</a><a href="https://wa.me/237690479077" target="_blank" rel="noreferrer">{T('Help on WhatsApp')}</a></nav></div></footer>
  </main>;
}

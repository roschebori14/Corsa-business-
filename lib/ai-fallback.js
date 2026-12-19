// Last-resort answers built ONLY from the business's own saved data (no invention). Used when every AI provider fails.
const ORDER = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const DAY = { en: { mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat', sun: 'Sun' }, fr: { mon: 'Lun', tue: 'Mar', wed: 'Mer', thu: 'Jeu', fri: 'Ven', sat: 'Sam', sun: 'Dim' } };

export function isFrench(message, biz) {
  if (/fran[cç]/i.test(biz?.ai?.language || '')) return true;
  return /[àâçéèêëîïôûùüÿœ]|\b(bonjour|bonsoir|salut|merci|comment|quand|prix|combien|rendez-vous|réserv|reserv(er|ation)|horaires?|prestations?|quels|proposez|ouvert|ferm[ée]|adresse|je (veux|voudrais)|puis-je|vous)\b/i.test(message || '');
}

export function hoursText(hours = {}, fr = false) {
  const names = fr ? DAY.fr : DAY.en, closed = fr ? 'fermé' : 'closed';
  const rows = ORDER.map(d => { const h = hours[d]; const label = !h || h.closed || !h.open || !h.close ? closed : `${h.open}–${h.close}`; return [d, label]; });
  const out = [];
  for (let i = 0; i < rows.length;) {
    let j = i; while (j + 1 < rows.length && rows[j + 1][1] === rows[i][1]) j++;
    out.push(`${i === j ? names[rows[i][0]] : names[rows[i][0]] + '–' + names[rows[j][0]]}: ${rows[i][1]}`); i = j + 1;
  }
  return out.join(', ');
}

const money = n => new Intl.NumberFormat('fr-FR').format(Number(n) || 0) + ' XAF';

export function ruleBasedReply({ biz = {}, services = [], message = '' }) {
  const m = String(message || '').toLowerCase().trim(); if (!m) return null;
  const fr = isFrench(m, biz), name = biz.ai?.name || 'Assistant';
  const active = (services || []).filter(s => s && s.active !== false && s.name);
  const T = (en, f) => (fr ? f : en);

  if (/\b(price|prices|cost|how much|rates?|tarifs?|prix|combien|co[uû]te)\b/.test(m) || /\b(services?|offer|menu|prestations?|propos(?:ez)?)\b/.test(m)) {
    if (!active.length) {
      if(!biz.profileServices?.length)return null;
      const names=biz.profileServices.map(name=>'• '+name).join('\n');
      return T(`Our profile lists these services\n${names}\nPlease contact us directly for prices and appointments. Online booking is not set up for these services.`,
        `Notre profil présente ces prestations\n${names}\nContactez-nous pour les tarifs et les rendez-vous. La réservation en ligne n’est pas disponible pour ces prestations.`);
    }
    const lines = active.slice(0, 8).map(s => `• ${s.name}: ${money(s.price)} (${s.duration} min)`).join('\n');
    return T(`Here are our services:\n${lines}\nYou can book any of them on this page.`, `Voici nos services :\n${lines}\nVous pouvez réserver sur cette page.`);
  }
  if (/\b(hours?|open|opening|close|closing|horaires?|ouvert|ouverture|ferm[ée]|fermeture)\b/.test(m)) {
    if (!biz.hours) return null;
    return T(`Our opening hours: ${hoursText(biz.hours, false)}.`, `Nos horaires : ${hoursText(biz.hours, true)}.`);
  }
  if (/\b(address|located|location|directions?|find you|adresse|situ[eé]e?|localisation)\b|where (are|is) (you|the)|o[uù] (êtes|etes|se trouve|est)/.test(m)) {
    if (!biz.address) return null;
    return T(`We are located at ${biz.address}.${biz.phone ? ' Phone: ' + biz.phone + '.' : ''}`, `Nous sommes situés à ${biz.address}.${biz.phone ? ' Téléphone : ' + biz.phone + '.' : ''}`);
  }
  if (/\b(book|booking|reserve|reservation|appointment|r[ée]server|r[ée]servation|rendez-?vous|rdv)\b/.test(m)) {
    return T('You can book right here on this page: choose a service, pick a date and an available time, then enter your name and phone number. Prefer to talk to someone? Leave a message here and the team will get back to you.',
      'Vous pouvez réserver directement sur cette page : choisissez un service, une date et un horaire disponible, puis indiquez votre nom et votre téléphone. Vous préférez parler à quelqu’un ? Laissez un message ici et l’équipe vous répondra.');
  }
  if (/\b(phone|call|contact|whatsapp|email|e-mail|number|t[ée]l[ée]phone|appeler|num[ée]ro|joindre)\b/.test(m)) {
    const bits = [biz.phone && (fr ? 'Téléphone : ' : 'Phone: ') + biz.phone, biz.email && 'Email: ' + biz.email].filter(Boolean);
    return bits.length ? bits.join(' · ') : null;
  }
  if (/\b(pay|payment|momo|mobile money|orange money|paiement|payer)\b/.test(m)) {
    return biz.paymentInfo ? T(`How to pay: ${biz.paymentInfo}`, `Comment payer : ${biz.paymentInfo}`) : null;
  }
  if (/\b(cancel|refund|policy|reschedule|annul|rembours|politique|reporter)\b/.test(m)) {
    const policy = (biz.policies || biz.ai?.rules || '').trim();
    return policy ? policy.slice(0, 600) : null;
  }
  if (/^(hi|hello|hey|good (morning|afternoon|evening)|bonjour|bonsoir|salut|coucou)\b/.test(m)) {
    return T(`Hello! I'm ${name}, the assistant of ${biz.name || 'this business'}. I can help with services, prices, opening hours, location and booking. What would you like to know?`,
      `Bonjour ! Je suis ${name}, l’assistant de ${biz.name || 'cette entreprise'}. Je peux vous renseigner sur les services, les prix, les horaires, l’adresse et les réservations. Que souhaitez-vous savoir ?`);
  }
  return null;
}

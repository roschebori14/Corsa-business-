// Only the public business description is eligible for automatic enquiry cards.
// If a passage isn't a clear list or offer, display the original copy instead.
const lead=/^(?:(?:i|we)\s+(?:do|offer|provide|sell|make|speciali[sz]e in|supply)|(?:we are|i am)\s+speciali[sz]ed in|(?:our )?(?:services|products|offerings)(?: include| offered| are)?|(?:we deal in|speciali[sz]ing in|offering)|je (?:propose|fais|vends)|nous (?:proposons|offrons|vendons|faisons)|(?:nous sommes |je suis )?spécialisé(?:e)?s? (?:en|dans)|(?:nos )?(?:services|prestations|produits)(?: comprennent)?)\s*(?:[:–-]\s*|\s+|$)/iu;
const bullet=/^(?:[-–—*•✓✔✅▪●]|\d{1,2}[.)])\s*/u;
const splitList=/\s*(?:[,;•|/]|\s[&+]\s)\s*(?:(?:and|et)\s+)?|\s+(?:and|et)\s+/iu;
const negative=/\b(?:not|no|never|except|without|pas|sauf|sans|plus|unavailable|closed|ferm[eé]s?|only|excluded|excluding|don['’]t|doesn['’]t)(?!\p{L})/iu;
const details=/\b(?:call|contact|contactez|tel|whatsapp|email|from|starting|price|prices|prix|tarif|xaf|fcfa|open|hours|located|based|adresse|horaires|situé|située|appelez|monday|tuesday|wednesday|thursday|friday|saturday|sunday|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|ouvert(?:e)?s?|serving|since|depuis|near|branches|locations in|desservons)(?!\p{L})|[@$€£]/iu;
const promotion=/^(?:fast|quick|friendly|professional|reliable|affordable|(?:high )?quality|low prices|rapide|fiable|abordable|de qualité)$/iu;
const prose=/^(?:i|we|my|our|the|you|welcome|bienvenue|je|nous|nos|vous|mon|notre|this|it|please|bonjour|hello|located|based|available)\b/iu;

export function profileServiceNames(description){
  if(typeof description!=='string'||!description.trim())return [];
  const names=new Map();
  const lines=description.trim().split(/\r?\n/).map(line=>line.trim()).filter(Boolean);
  const multiline=lines.length>1&&lines.every(line=>line.split(/\s+/).length<=5&&!/[.!?:]/.test(line));
  let inList=false;
  let excludedList=false;
  for(const line of lines){
    const marked=bullet.test(line);
    const parts=line.replace(bullet,'').split(/[.!?]+(?:\s+|$)/u).filter(Boolean);
    for(const part of parts){
      const explicit=lead.test(part);
      // Never turn a list of exceptions into advertised services.
      if(negative.test(part)&&part.endsWith(':')){
        excludedList=true;
        inList=false;
        continue;
      }
      if(explicit)excludedList=false;
      if(excludedList)continue;
      const text=part.replace(lead,'').trim();
      if(explicit&&!text){inList=true;continue}
      if(!text||negative.test(text)||details.test(text)||prose.test(text)){
        inList=false;
        continue;
      }
      const labels=text.split(splitList).map(s=>s.trim()).filter(Boolean);
      if(!explicit&&!marked&&!inList){
        if(!multiline&&labels.length<2)continue;
        if(/^(?:a|an|at|in|un|une|chez|à|au)\s/iu.test(text))continue;
      }
      if(labels.some(name=>name.length>70||name.split(/\s+/).length>8||
        !/^[\p{L}\p{N}][\p{L}\p{M}\p{N} ’'&()–-]*$/u.test(name)||
        !/\p{L}/u.test(name)||/\d{4}/.test(name)||prose.test(name)||promotion.test(name)))continue;
      for(const label of labels){
        const key=label.toLowerCase();
        if(!names.has(key))names.set(key,label[0].toUpperCase()+label.slice(1));
      }
    }
  }
  return names.size<=24?[...names.values()]:[];
}

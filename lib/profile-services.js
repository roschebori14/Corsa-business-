// A public profile can describe services before an owner sets prices and durations.
// Only accept an explicit, standalone list. Never parse chat, private notes or FAQs.
export function profileServiceNames(description){
  if(typeof description!=='string')return [];
  const match=description.trim().match(/^(?:(?:i|we) (?:do|offer|provide)\s+|je propose\s+|nous proposons\s+|(?:our |nos )?(?:services|prestations)\s*:)[ \t]*([^.!?\n]+)[.!]?$/iu);
  if(!match)return [];
  const text=match[1].trim();
  if(/\b(?:not|no|never|except|without|pas|sauf|sans|plus|unavailable|closed|only|call|contact|phone|from|starting|price|prices|xaf|fcfa)\b/iu.test(text))return [];
  const names=text.split(/\s*[,;•]\s*(?:(?:and|et)\s+)?|\s+(?:and|et)\s+/iu);
  if(names.length<2||names.length>12||names.some(name=>
    name.length>60||name.split(/\s+/).length>7||!/^\p{L}[\p{L}\p{M} ’'&-]*$/u.test(name)
  ))return [];
  const unique=new Set(names.map(name=>name[0].toUpperCase()+name.slice(1)));
  return [...unique];
}

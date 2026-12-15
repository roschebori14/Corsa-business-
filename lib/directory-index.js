export function directoryTokens(value){
  const words=String(value||'').toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').split(/[^a-z0-9]+/).filter(Boolean);
  return [...new Set(words.flatMap(word=>Array.from({length:Math.max(0,Math.min(word.length,20)-1)},(_,i)=>word.slice(0,i+2))))];
}
export function directoryIndexKey(value){
  return String(value||'').toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,80)||'other';
}
export function isAfterDirectoryCursor(row,cursor){
  const parts=String(cursor||'').split('~');
  if(parts.length!==3||! /^[01]$/.test(parts[0])||! /^\\d+$/.test(parts[1])||! /^[\\w-]{1,60}$/.test(parts[2]))return true;
  const verified=Number(row.verified===true),created=Number(row.createdAt)||0,cv=Number(parts[0]),cc=Number(parts[1]);
  return verified<cv||(verified===cv&&(created<cc||(created===cc&&String(row.id)<parts[2])));
}

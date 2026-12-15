export function reserveSlot(current,id,start,end){
  const locks=current&&typeof current==='object'?current:{};
  for(const [key,slot] of Object.entries(locks)){
    if(key!==id&&Number.isFinite(Number(slot?.s))&&Number.isFinite(Number(slot?.e))&&start<Number(slot.e)&&end>Number(slot.s))return null;
  }
  return {...locks,[id]:{s:start,e:end}};
}

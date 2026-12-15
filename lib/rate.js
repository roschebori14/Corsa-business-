const hits=new Map(); // best-effort per serverless instance
export function limited(key,max=20,windowMs=60000){
  const n=Date.now(),a=(hits.get(key)||[]).filter(t=>n-t<windowMs); a.push(n); hits.set(key,a); return a.length>max;
}

// Apply at both write and read time, including profiles saved before validation.
export function publicLink(value,network=''){
  const input=typeof value==='string'?value.trim():'';
  if(!input||input.length>2048)return '';
  if(network&&/^@?[a-z0-9_.-]+$/i.test(input)){
    return 'https://www.'+network+'.com/'+input.replace(/^@/,'');
  }
  try{
    const link=new URL(input);
    if(!['http:','https:'].includes(link.protocol)||link.username||link.password)return '';
    if(network&&link.hostname!==network+'.com'&&!link.hostname.endsWith('.'+network+'.com'))return '';
    return link.href;
  }catch{return ''}
}

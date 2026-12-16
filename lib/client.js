export async function api(path,method='GET',body){
  const r=await fetch('/api/'+path,{method,headers:{'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
  const j=await r.json().catch(()=>({})); if(!r.ok)throw new Error(j.error||('Request failed ('+r.status+'). Please try again.')); return j;
}
export async function uploadImage(file,folder){
  if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024)throw new Error('Choose a JPG, PNG or WebP image smaller than 5 MB.');
  const s=folder ? await api('upload-sign','POST',{folder}) : await api('upload-sign-public','POST',{}); const f=new FormData();
  f.append('file',file);f.append('api_key',s.key);f.append('timestamp',s.ts);f.append('signature',s.sig);f.append('folder',s.folder);f.append('upload_preset',s.preset);
  const r=await fetch(`https://api.cloudinary.com/v1_1/${s.cloud}/image/upload`,{method:'POST',body:f}); const j=await r.json();
  if(!j.secure_url)throw new Error('Upload failed'); return j.secure_url;
}
export const xaf=n=>new Intl.NumberFormat('fr-FR').format(n||0)+' XAF';
export const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};

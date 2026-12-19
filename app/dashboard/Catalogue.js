'use client';
import {useFeedback} from '@/components/Feedback';
import {useEffect,useRef,useState} from 'react';
import {ImagePlus,Package,CalendarDays,Pencil,Trash2} from 'lucide-react';
import {useLang} from '@/components/i18n';
import {api,uploadImage,xaf} from '@/lib/client';
import './catalogue.css';

const empty={name:'',price:'',duration:30,description:'',image:'',active:true};

async function optimizeListingPhoto(file){
  if(file.size<650*1024||typeof createImageBitmap!=='function')return file;
  let bitmap;
  try{
    bitmap=await createImageBitmap(file);
    const scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(bitmap.width*scale));
    canvas.height=Math.max(1,Math.round(bitmap.height*scale));
    const context=canvas.getContext('2d');
    if(!context)return file;
    context.drawImage(bitmap,0,0,canvas.width,canvas.height);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',0.82));
    if(!blob||blob.size>=file.size)return file;
    return new File([blob],file.name.replace(/\.[^.]+$/,'')+'.webp',{type:'image/webp',lastModified:Date.now()});
  }catch{
    return file;
  }finally{
    bitmap?.close?.();
  }
}

export default function Catalogue({bizId}){
  const {t}=useLang();
  const [kind,choose]=useState('services');
  return <>
    <div className="catalogue-tabs" data-guide="service">
      <button aria-pressed={kind==='services'} onClick={()=>choose('services')}><CalendarDays size={17}/>{t('Services')}</button>
      <button aria-pressed={kind==='products'} onClick={()=>choose('products')}><Package size={17}/>{t('Products')}</button>
    </div>
    {['services','products'].map(key=><div hidden={key!==kind} key={key}>
      <Collection kind={key} bizId={bizId}/>
    </div>)}
  </>;
}

function Collection({kind,bizId}){
  const {ask,notify}=useFeedback();
  const {t}=useLang();
  const service=kind==='services';
  const [items,setItems]=useState(null),[retry,reload]=useState(0);
  const [draft,setDraft]=useState(empty),[photo,setPhoto]=useState(null),[preview,setPreview]=useState('');
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[progress,setProgress]=useState('');
  const nameInput=useRef(null);
  useEffect(()=>{
    let current=true;
    setError('');
    api(kind).then(rows=>{if(current)setItems(rows)}).catch(e=>{if(current)setError(e.message)});
    return ()=>{current=false};
  },[kind,retry]);
  useEffect(()=>{
    if(!photo){setPreview('');return}
    const url=URL.createObjectURL(photo);
    setPreview(url);
    return ()=>URL.revokeObjectURL(url);
  },[photo]);
  function edit(item){
    setDraft({...empty,...item});
    setPhoto(null);setError('');setNotice('');
    nameInput.current?.focus();
  }
  function pick(e){
    const file=e.target.files[0];
    e.target.value='';
    if(!file)return;
    setNotice('');
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024){
      setError('Choose a JPG, PNG or WebP up to 5 MB.');return;
    }
    setError('');setPhoto(file);
  }
  async function save(e){
    e.preventDefault();
    if(busy)return;
    setBusy(true);setError('');setNotice('');
    try{
      let image=draft.image;
      if(photo){
        setProgress('Preparing photo…');
        const optimized=await optimizeListingPhoto(photo);
        setProgress('Uploading photo…');
        image=await uploadImage(optimized,bizId);
      }
      setProgress('Saving listing…');
      const {item}=await api(kind,'POST',{...draft,image});
      setItems(rows=>draft.id?rows.map(row=>row.id===item.id?item:row):[...rows,item]);
      setDraft(empty);setPhoto(null);
      notify(t(service?'Service saved successfully.':'Product saved successfully.'),'success',{title:t('Saved successfully')});
    }catch(e){setError(e.message)}
    finally{setBusy(false);setProgress('')}
  }
  async function remove(item){
    if(!await ask(t('Delete this listing?')+' '+item.name,{action:'Delete'}))return;
    setBusy(true);setError('');setNotice('');
    try{
      await api(kind+'/'+item.id,'DELETE');
      setItems(rows=>rows.filter(row=>row.id!==item.id));
      if(item.id===draft.id)edit(empty);
      setNotice('Listing deleted.');
    }catch(e){setError(e.message)}
    finally{setBusy(false)}
  }
  const field=k=>({value:draft[k],onChange:e=>setDraft({...draft,[k]:e.target.value})});
  const src=photo?preview:draft.image;
  if(!items)return error?<p role="alert">{t(error)} <button className="btn s" onClick={()=>reload(retry+1)}>{t('Try again')}</button></p>:<p>{t('Loading…')}</p>;
  return <div className="catalogue">
    <form className="card" onSubmit={save}>
      <h2>{t(draft.id?(service?'Edit service':'Edit product'):(service?'Add service':'Add product'))}</h2>
      <p className="mut">{t(service?'Customers can book these services on your page.':'Customers can browse these items on your page.')}</p>
      <fieldset disabled={busy}>
        <label>{t('Name')}<input ref={nameInput} required maxLength={100} {...field('name')}/></label>
        <div className="catalogue-fields">
          <label>{t('Price (XAF)')}<input type="number" required min="0" step="any" {...field('price')}/></label>
          {service&&<label>{t('Duration (minutes)')}<input type="number" required min="5" max="720" {...field('duration')}/></label>}
        </div>
        <label>{t('Description')}<textarea maxLength={1200} {...field('description')}/></label>
        <div className="catalogue-photo">
          {src&&<img alt={draft.name} src={src}/>}
          <div>
            <label className="btn s g"><ImagePlus size={16}/>{t(src?'Change photo':'Add photo (optional)')}
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={pick} className="sr-only"/>
            </label>
            {src&&<button type="button" className="catalogue-clear" onClick={()=>{setPhoto(null);setDraft({...draft,image:''});setError('')}}>{t('Remove photo')}</button>}
            <small className="mut">{t('JPG, PNG or WebP up to 5 MB')}</small>
          </div>
        </div>
        <label className="row"><input type="checkbox" checked={draft.active} onChange={e=>setDraft({...draft,active:e.target.checked})}/>{t('Show on public page')}</label>
        <div className="row">
          <button className="btn">{t(busy?(progress||'Saving…'):draft.id?'Save changes':service?'Save service':'Save product')}</button>
          {draft.id&&<button type="button" className="btn g" onClick={()=>edit(empty)}>{t('Cancel')}</button>}
        </div>
      </fieldset>
      {busy&&<p role="status" aria-live="polite" className="catalogue-progress">{t(progress||"Saving…")}</p>}
      {error&&<p role="alert" className="err">{t(error)}</p>}
      {notice&&<p role="status">{t(notice)}</p>}
    </form>
    <section className="card">
      <h2>{t(service?'Services':'Products')} · {items.length}</h2>
      {!items.length&&<p className="mut">{t(service?'No services yet.':'No products yet.')}</p>}
      {items.map(item=><article key={item.id}>
        {item.image&&<img src={item.image} alt="" loading="lazy"/>}
        <div>
          <h3>{item.name}</h3>
          <b>{xaf(item.price)}</b>{service&&' · '+item.duration+' min'}
          {item.description&&<p className="mut">{item.description}</p>}
          {!item.active&&<p>{t('Hidden')}</p>}
          <div className="row">
            <button className="btn g s" disabled={busy} onClick={()=>edit(item)}><Pencil size={14}/>{t('Edit')}</button>
            <button className="btn g s" disabled={busy} onClick={()=>remove(item)}><Trash2 size={14}/>{t('Delete')}</button>
          </div>
        </div>
      </article>)}
    </section>
  </div>;
}

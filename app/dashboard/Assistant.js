import {useState} from 'react';
import {MessageCircle,Plus,Save,Sparkles,Trash2} from 'lucide-react';
import {useLang} from '@/components/i18n';
import {api} from '@/lib/client';

export default function Assistant({biz,reload,on}) {
  const {t}=useLang();
  const [draft,setDraft]=useState({enabled:true,name:'',style:'',language:'',info:'',rules:'',questions:'',...biz.ai,faqs:biz.ai?.faqs||[]});
  const [state,setState]=useState('');
  const [error,setError]=useState('');
  const busy=state==='saving';
  const update=patch=>{
    setDraft({...draft,...patch});
    setState('dirty');
    setError('');
  };
  const field=(name,maxLength)=>({value:draft[name],maxLength,onChange:e=>update({[name]:e.target.value})});
  function replyField(i,name,maxLength) {
    return {value:draft.faqs[i][name]||'',maxLength,onChange:e=>update({
      faqs:draft.faqs.map((faq,j)=>j===i?{...faq,[name]:e.target.value}:faq)
    })};
  }
  async function save(e) {
    e.preventDefault();
    if(busy)return;
    if(draft.faqs.some(f=>!f.a?.trim()||(!f.q?.trim()&&!f.keywords?.trim()))) {
      setError(t('Each reply needs a question or keywords and an answer.'));
      return;
    }
    setError('');
    setState('saving');
    try {
      await api('biz','PUT',{ai:draft});
      setState('saved');
      await reload();
    }catch(e){setState('dirty');setError(e.message)}
  }
  return <form className="assistant-editor" onSubmit={save} onInvalid={e=>{
    const row=e.target.closest('details');
    if(row) row.open=true;
  }}>
    <fieldset disabled={busy}>
      <div>
        <section className="card">
          <div className="panel-title">
            <h2><Sparkles size={18}/>{t('Voice & behavior')}</h2>
            <label className="assistant-switch">
              <input type="checkbox" checked={draft.enabled} onChange={e=>update({enabled:e.target.checked})}/>
              {t(draft.enabled?'Enabled':'Off')}
            </label>
          </div>
          {!on&&<p className="subscription-alert">{t('AI is offline. Saved replies still work when the assistant is enabled.')}</p>}
          <div className="grid">
            <label>{t('Assistant name')}<input {...field('name',40)}/></label>
            <label>{t('Language')}<input {...field('language',40)} placeholder={t('Match the customer')}/></label>
          </div>
          <label>{t('Tone of voice')}<input {...field('style',500)}/></label>
        </section>
        <section className="card">
          <h2>{t('Business knowledge')}</h2>
          <p className="mut">{t('Only share information your assistant can give to customers.')}</p>
          <label>{t('Business facts')}<textarea {...field('info',6000)}/></label>
          <label>{t('Booking and cancellation policy')}<textarea {...field('rules',3000)}/></label>
          <label>{t('Questions to ask when booking')}<input {...field('questions',500)}/></label>
        </section>
      </div>
      <section className="card">
        <div className="panel-title">
          <h2><MessageCircle size={18}/>{t('Saved replies')}</h2>
          <span className="pill">{draft.faqs.length} / 60</span>
        </div>
        <p className="mut">{t('Exact questions and matching keywords use your saved reply before AI is called.')}</p>
        {draft.faqs.map((faq,i)=><details key={i} open={i===0||i>=(biz.ai?.faqs?.length||0)} className="faq-row">
          <summary>{faq.q||t('New reply')}</summary>
          <label>{t('Question')}<input {...replyField(i,'q',300)} required={!faq.keywords?.trim()}/></label>
          <label>{t('Answer')}<textarea required {...replyField(i,'a',1500)}/></label>
          <label>{t('Keywords (optional)')}<input placeholder={t('Separate with commas')} {...replyField(i,'keywords',300)}/></label>
          <button type="button" className="inline-action" onClick={()=>update({faqs:draft.faqs.filter((_,j)=>j!==i)})}>
            <Trash2 size={15}/>{t('Remove')}
          </button>
        </details>)}
        <button type="button" className="btn g s" disabled={draft.faqs.length>=60}
          onClick={()=>update({faqs:[...draft.faqs,{q:'',a:'',keywords:''}]})}><Plus size={16}/>{t('Add reply')}</button>
      </section>
    </fieldset>
    <footer>
      {error?<span role="alert" className="err">{error}</span>:<span role="status">{t(state==='saved'?'Saved':state==='dirty'?'Unsaved changes':'')}</span>}
      <button className="btn" disabled={busy}><Save size={16}/>{t(busy?'Please wait…':'Save')}</button>
    </footer>
  </form>;
}

'use client';
import {useState,useEffect} from 'react';
import {api} from '@/lib/client';
export default function Super(){
  const [o,setO]=useState(null),[bs,setBs]=useState([]),[q,setQ]=useState('');
  const load=async()=>{try{const m=await api('me');if(m.user?.role!=='super'){location.href='/login';return}setO(await api('super/overview'));setBs(await api('super/businesses'))}catch{location.href='/login'}};
  useEffect(()=>{load()},[]);if(!o)return <p className="wrap">Loading…</p>;
  const act=async(id,body)=>{await api('super/businesses/'+id,'POST',body);load()};
  const d=t=>t?new Date(t).toLocaleDateString():'—';
  const st=[['Users',o.users],['Businesses',o.businesses],['Active',o.active],['Paying',o.paying],['On trial',o.trial],['Suspended',o.suspended],['Customers',o.customers],['Bookings',o.bookings],['Failed logins',o.failedLogins]];
  return <div className="sup"><div className="row" style={{padding:'12px 16px',background:'#14213d',color:'#fff',justifyContent:'space-between'}}><b>CORSA Business · Super Admin</b>
    <button className="btn s g" onClick={async()=>{await api('auth/logout','POST');location.href='/login'}}>Log out</button></div>
    <div className="wrap"><div className="grid">{st.map(([k,v])=><div className="card stat" key={k}><b>{v}</b><span>{k}</span></div>)}</div>
    <div className="card"><h3>Businesses</h3><input placeholder="Search…" value={q} onChange={e=>setQ(e.target.value)}/><div style={{overflowX:'auto'}}><table><thead><tr><th>Business</th><th>Registered</th><th>Trial ends</th><th>Paid until</th><th>Status</th><th></th></tr></thead><tbody>
    {bs.filter(b=>(b.name+b.email+b.slug).toLowerCase().includes(q.toLowerCase())).map(b=><tr key={b.id}><td><b>{b.name}</b><br/><a href={'/b/'+b.slug} target="_blank">/b/{b.slug}</a><br/><span className="mut">{b.email}</span></td><td>{d(b.createdAt)}</td><td>{d(b.trialEndsAt)}</td><td>{d(b.paidUntil)}</td>
    <td><span className={'pill '+(b.active?'confirmed':'cancelled')}>{b.status==='suspended'?'suspended':b.active?'active':'expired'}</span></td>
    <td><div className="row"><button className="btn s" onClick={()=>act(b.id,{addMonths:1})}>+1 month paid</button>
    {b.status==='suspended'?<button className="btn s g" onClick={()=>act(b.id,{status:'active'})}>Reactivate</button>:<button className="btn s d" onClick={()=>confirm('Suspend?')&&act(b.id,{status:'suspended'})}>Suspend</button>}</div></td></tr>)}</tbody></table></div></div>
    <div className="card"><h3>Audit log</h3>{o.audit.map((a,i)=><div key={i} className="mut" style={{fontSize:13}}>{new Date(a.at).toLocaleString()} · {a.by} · <b>{a.action}</b> {a.detail}</div>)}</div></div></div>;
}

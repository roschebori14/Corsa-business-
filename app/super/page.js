'use client';
import {useState,useEffect} from 'react';
import {api} from '@/lib/client';
export default function Super(){
 const [o,setO]=useState(null),[bs,setBs]=useState([]),[q,setQ]=useState(''),[detail,setDetail]=useState(null),[busy,setBusy]=useState('');
 const load=async()=>{try{const m=await api('me');if(m.user?.role!=='super'){location.href='/login';return}setO(await api('super/overview'));setBs(await api('super/businesses'))}catch{location.href='/login'}};
 useEffect(()=>{load()},[]);
 const act=async(id,body)=>{setBusy(id);try{await api('super/businesses/'+id,'POST',body);await load();setDetail(null)}catch(e){alert(e.message)}finally{setBusy('')}};
 if(!o)return <p className="wrap">Loading…</p>;
 const d=t=>t?new Date(t).toLocaleDateString():'—',pending=bs.filter(b=>b.status==='pending');
 const st=[['Users',o.users],['Businesses',o.businesses],['Pending review',pending.length],['Active',o.active],['Paying',o.paying],['On trial',o.trial],['Suspended',o.suspended],['Customers',o.customers],['Bookings',o.bookings]];
 const shown=bs.filter(b=>(b.name+b.email+b.slug+b.category).toLowerCase().includes(q.toLowerCase()));
 return <div className="sup"><div className="row" style={{padding:'12px 16px',background:'#14213d',color:'#fff',justifyContent:'space-between'}}><b>CORSA Business · Super Admin</b><button className="btn s g" onClick={async()=>{await api('auth/logout','POST');location.href='/login'}}>Log out</button></div>
 <div className="wrap"><div className="grid">{st.map(([k,v])=><div className="card stat" key={k}><b>{v}</b><span>{k}</span></div>)}</div>
 <div className="card"><h3>Business applications · {pending.length} awaiting review</h3>{pending.map(b=><div key={b.id} className="card" style={{display:'flex',gap:14,alignItems:'center',flexWrap:'wrap',background:'#fffaf0',borderColor:'#f0dfb8'}}>
 {b.logo?<img src={b.logo} alt="" width="62" height="62" style={{objectFit:'cover',borderRadius:12}}/>:<div style={{width:62,height:62,borderRadius:12,background:'#eee',display:'grid',placeItems:'center'}}>No logo</div>}
 <div style={{flex:1,minWidth:190}}><b>{b.name}</b><div className="mut" style={{fontSize:13}}>{b.category} · {b.address}</div><div className="mut" style={{fontSize:12}}>{b.ownerName} · {b.email} · {b.phone}</div></div>
 <button className="btn s g" onClick={()=>setDetail(detail===b.id?null:b.id)}>Review details</button><button className="btn s" disabled={busy===b.id} onClick={()=>act(b.id,{approve:true})}>Approve & verify</button>
 {detail===b.id&&<div style={{flexBasis:'100%',fontSize:13}}><p>{b.description}</p><p>Website: {b.website||'Not supplied'} · Instagram: {b.socials?.instagram||'—'} · Facebook: {b.socials?.facebook||'—'}</p><p>Submitted: {new Date(b.approvalRequestedAt||b.createdAt).toLocaleString()}</p></div>}
 </div>)}{!pending.length&&<p className="mut">No applications waiting for review.</p>}</div>
 <div className="card"><h3>All businesses</h3><input placeholder="Search businesses…" value={q} onChange={e=>setQ(e.target.value)}/><div style={{overflowX:'auto'}}><table><thead><tr><th>Business</th><th>Registered</th><th>Paid until</th><th>Status</th><th>Verification</th><th>Actions</th></tr></thead><tbody>
 {shown.map(b=><tr key={b.id}><td><b>{b.name}</b><br/><span className="mut">{b.email}</span><br/><a href={'/b/'+b.slug} target="_blank">/{b.slug}</a></td><td>{d(b.createdAt)}</td><td>{d(b.paidUntil)}</td><td><span className="pill">{b.status}</span></td><td>{b.verified?<span className="pill confirmed">✓ Verified</span>:<span className="pill">Unverified</span>}</td><td><div className="row">
 {b.status==='pending'&&<button className="btn s" onClick={()=>act(b.id,{approve:true})}>Approve & verify</button>}
 {b.verified&&<button className="btn s g" onClick={()=>act(b.id,{revokeVerification:true})}>Revoke badge</button>}
 {b.status==='suspended'?<button className="btn s g" onClick={()=>act(b.id,{status:'active'})}>Reactivate</button>:<button className="btn s d" onClick={()=>confirm('Suspend this business?')&&act(b.id,{status:'suspended'})}>Suspend</button>}
 <button className="btn s g" onClick={()=>act(b.id,{addMonths:1})}>+1 month paid</button>
 </div></td></tr>)}</tbody></table></div></div>
 <div className="card"><h3>Audit log</h3>{o.audit.map((a,i)=><div key={i} className="mut" style={{fontSize:13}}>{new Date(a.at).toLocaleString()} · {a.by} · <b>{a.action}</b> {a.detail}</div>)}</div></div></div>;
}
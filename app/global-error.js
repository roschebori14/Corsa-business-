'use client';
export default function GlobalError({reset}){
  return <html lang="en"><body style={{margin:0,fontFamily:'system-ui,sans-serif',background:'#f4f9f8',color:'#102f32',display:'grid',placeItems:'center',minHeight:'100vh',padding:'20px',textAlign:'center'}}><div><h1>Something went wrong</h1><p>CORSA Business hit an unexpected problem. Please try again.</p><button onClick={()=>reset()} style={{background:'#08786a',color:'#fff',border:0,borderRadius:10,padding:'12px 20px',fontWeight:700,fontSize:16}}>Try again</button></div></body></html>;
}

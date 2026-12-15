const features=[
  ['01','Your own booking page','Publish your services, prices, opening hours and booking link.'],
  ['02','An assistant that knows your business','Answer common questions, check real availability and help customers book.'],
  ['03','Bookings without collisions','Availability is checked on the server and overlapping bookings are locked atomically.'],
  ['04','One place to run the day','Manage appointments, customers, conversations, notifications and subscriptions.']
];
export default function Home(){return <main>
  <header className="hero">
    <div style={{maxWidth:820,margin:'0 auto'}}>
      <div style={{display:'inline-flex',padding:'6px 12px',border:'1px solid #ffffff44',borderRadius:99,color:'#dbeafe',fontSize:12,fontWeight:750,letterSpacing:'.08em',marginBottom:18}}>BUSINESS OPERATIONS, SIMPLIFIED</div>
      <h1>Run your business.<br/>Make every booking count.</h1>
      <p>Give customers a simple way to discover your services, ask questions and book appointments, while you manage everything from one workspace.</p>
      <div className="row" style={{justifyContent:'center'}}>
        <a className="btn" href="/login?mode=register">Start your free trial <span aria-hidden="true">→</span></a>
        <a className="btn g" href="/login">Sign in</a>
      </div>
      <div style={{marginTop:24,fontSize:12,color:'#c7dafa'}}>7-day trial · 5,000 XAF/month after trial · Built for independent businesses</div>
    </div>
  </header>
  <section className="wrap" style={{paddingTop:48,paddingBottom:55}}>
    <div style={{maxWidth:680,margin:'0 auto 26px',textAlign:'center'}}>
      <div style={{color:'var(--pri)',fontSize:12,fontWeight:800,letterSpacing:'.1em'}}>ONE WORKSPACE</div>
      <h2 style={{fontSize:32}}>Everything connected to your customers</h2>
      <p className="mut">Less admin work, fewer missed messages, and a clearer view of what is happening in your business.</p>
    </div>
    <div className="grid">{features.map(([n,t,d])=><article className="card" key={n} style={{padding:22,minHeight:180}}>
      <div style={{fontSize:12,color:'var(--pri)',fontWeight:850,letterSpacing:'.08em',marginBottom:18}}>{n}</div>
      <h3 style={{fontSize:19}}>{t}</h3><p className="mut" style={{fontSize:14}}>{d}</p>
    </article>)}</div>
    <div className="card" style={{marginTop:16,background:'linear-gradient(120deg,#fff,#f0f6ff)',display:'flex',gap:18,alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',padding:24}}>
      <div><h3 style={{fontSize:21}}>A better front desk starts here.</h3><p className="mut" style={{marginBottom:0}}>Set up your business page and start receiving bookings.</p></div>
      <a className="btn" href="/login?mode=register">Create your business account →</a>
    </div>
  </section>
  <footer style={{borderTop:'1px solid var(--line)',padding:'22px',textAlign:'center',color:'var(--mut)',fontSize:12}}>© {new Date().getFullYear()} CORSA Business · Business tools for growing teams</footer>
</main>}

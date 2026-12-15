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
  <footer className="site-footer">
    <div className="site-footer-inner">
      <div className="site-footer-brand"><a href="/" className="site-brand">CORSA <span>Business</span></a><p>Business tools for growing teams.</p></div>
      <div className="site-footer-contact"><h3>Contact</h3><p>Need help with CORSA Business? Contact our support team.</p>
        <a className="whatsapp-link" href="https://wa.me/237690479077" target="_blank" rel="noreferrer" aria-label="Contact CORSA Business on WhatsApp at +237 690 479 077">
          <svg viewBox="0 0 32 32" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M16.02 3.2A12.7 12.7 0 0 0 5.1 22.36L3.4 28.6l6.4-1.68A12.7 12.7 0 1 0 16.02 3.2Zm0 23.1c-1.96 0-3.88-.52-5.56-1.5l-.4-.23-3.8 1 .99-3.7-.26-.42a10.35 10.35 0 1 1 9.03 4.85Zm5.68-7.75c-.31-.16-1.84-.91-2.13-1.01-.29-.1-.5-.16-.71.16-.21.31-.82 1.01-1 1.22-.18.21-.37.24-.68.08-.31-.16-1.31-.48-2.5-1.53-.92-.82-1.54-1.83-1.72-2.14-.18-.31-.02-.48.14-.64.14-.14.31-.37.47-.55.16-.18.21-.31.31-.52.1-.21.05-.39-.03-.55-.08-.16-.71-1.7-.97-2.33-.25-.61-.51-.52-.71-.53h-.61c-.21 0-.55.08-.84.39-.29.31-1.1 1.07-1.1 2.61s1.13 3.03 1.29 3.24c.16.21 2.22 3.39 5.38 4.75.75.32 1.33.51 1.79.65.75.24 1.43.2 1.97.12.6-.09 1.84-.75 2.1-1.48.26-.73.26-1.36.18-1.49-.08-.13-.29-.21-.6-.37Z"/></svg>
          <span>WhatsApp <b>+237 690 479 077</b></span>
        </a>
      </div>
      <div className="site-footer-legal"><h3>Legal</h3><a href="/legal/terms">Terms of Service</a><a href="/legal/privacy">Privacy Policy</a><a href="/legal/cancellation">Cancellation & Refunds</a><a href="/legal/cookies">Cookie Notice</a></div>
    </div>
    <div className="site-footer-bottom">© {new Date().getFullYear()} CORSA Business. All rights reserved. <span>Created by CORSA.</span></div>
  </footer>
</main>}

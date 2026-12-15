export default function Home(){return <div>
<div className="hero"><h1 style={{fontSize:34}}>CORSA Business</h1><p>Online booking + an AI assistant for your business. Your own link in minutes.</p>
<p><a className="btn" href="/login?mode=register">Start free trial</a> <a className="btn g" href="/login" style={{textDecoration:'none',display:'inline-block'}}>Sign in</a></p></div>
<div className="wrap"><div className="grid">
{[['Your own page','corsa-business.com/b/your-name with services, prices and booking.'],['AI assistant','Answers customers 24/7 using only your information, books real appointments.'],['No double bookings','Server-side locking guarantees one booking per time slot.'],['Simple pricing','5 000 XAF / month after your free trial.']].map(([t,d])=><div className="card" key={t}><h3>{t}</h3><p className="mut">{d}</p></div>)}
</div></div></div>}

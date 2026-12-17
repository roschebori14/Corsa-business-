import OwnerBrand from '@/components/OwnerBrand';
import './status.css';
export const metadata={title:'Page not found'};
export default function NotFound(){
  return <main className="owner-ui status"><div className="status-card"><OwnerBrand/><p className="status-code">404</p><h1>We can't find that page</h1><p>The link may be old or mistyped. Let's get you back to finding and booking local businesses.</p><div className="status-actions"><a className="btn" href="/">Back to home</a><a className="btn g" href="/account">My bookings</a></div></div></main>;
}

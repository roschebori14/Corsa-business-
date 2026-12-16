import '@fontsource-variable/dm-sans';
import './owner.css';

export default function OwnerBrand() {
  return <a className="owner-brand" href="/" aria-label="CORSA Business">
    <svg width="36" height="36" viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <rect width="36" height="36" rx="11" fill="#8ae4c2"/>
      <path d="M26 11a10 10 0 1 0 0 14" stroke="#083f3c" strokeWidth="4.5" strokeLinecap="round"/>
      <path d="m23 12 1.8 4.2L29 18l-4.2 1.8L23 24l-1.8-4.2L17 18l4.2-1.8z" fill="#083f3c"/>
    </svg>
    <span>CORSA <small>Business</small></span>
  </a>;
}

'use client';
import {useEffect} from 'react';
import OwnerBrand from '@/components/OwnerBrand';
import './status.css';
export default function ErrorPage({error,reset}){
  useEffect(()=>{console.error(error)},[error]);
  return <main className="owner-ui status"><div className="status-card" role="alert"><OwnerBrand/><p className="status-code">Oops</p><h1>Something went wrong</h1><p>We couldn't load this page. Please try again. If it keeps happening, contact support.</p><div className="status-actions"><button className="btn" onClick={()=>reset()}>Try again</button><a className="btn g" href="/">Back to home</a></div></div></main>;
}

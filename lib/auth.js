import {SignJWT,jwtVerify} from 'jose';
import {cookies} from 'next/headers';
import {get} from './fb.js';

const key=()=>{
  const secret=process.env.JWT_SECRET||'';
  if(process.env.NODE_ENV==='production'&&secret.length<32)throw new Error('JWT_SECRET must be at least 32 characters in production.');
  if(!secret)throw new Error('JWT_SECRET is not configured.');
  return new TextEncoder().encode(secret);
};

export async function issue(u){
  const t=await new SignJWT({uid:u.id,kind:'business',revision:u.passwordChangedAt||0}).setIssuedAt().setProtectedHeader({alg:'HS256'}).setExpirationTime('7d').sign(key());
  const jar=await cookies();
  jar.set('corsa',t,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:604800});
}

export async function logout(){
  const jar=await cookies();
  jar.delete('corsa');
}

export async function me(){
  const jar=await cookies();
  const t=jar.get('corsa')?.value;
  if(!t)return null;
  let payload;
  try{({payload}=await jwtVerify(t,key(),{algorithms:['HS256'],requiredClaims:['exp','iat']}))}catch{return null}
  if(payload.kind!=='business'||typeof payload.uid!=='string'||!(/^[\w-]{1,128}$/).test(payload.uid))return null;
  const u=await get(`users/${payload.uid}`);
  return u&&u.status!=='suspended'&&payload.revision===(u.passwordChangedAt||0)?u:null;
}


export async function issueCustomer(u){
  const t=await new SignJWT({uid:u.id,kind:'customer'}).setIssuedAt().setProtectedHeader({alg:'HS256'}).setExpirationTime('30d').sign(key());
  const jar=await cookies();
  jar.set('corsa_customer',t,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:2592000});
}
export async function logoutCustomer(){
  const jar=await cookies();
  jar.delete('corsa_customer');
}
export async function customerMe(){
  const jar=await cookies();
  const t=jar.get('corsa_customer')?.value;
  if(!t)return null;
  let payload;
  try{({payload}=await jwtVerify(t,key(),{algorithms:['HS256'],requiredClaims:['exp','iat']}))}catch{return null}
  if(payload.kind!=='customer'||typeof payload.uid!=='string'||!(/^[\w-]{1,128}$/).test(payload.uid))return null;
  const u=await get(`customerUsers/${payload.uid}`);
  return u&&u.status!=='suspended'?u:null;
}

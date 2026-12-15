import {SignJWT,jwtVerify} from 'jose';
import {cookies} from 'next/headers';
import {get} from './fb';
const key=()=>new TextEncoder().encode(process.env.JWT_SECRET||'dev-only-secret');
export async function issue(u){
  const t=await new SignJWT({uid:u.id}).setProtectedHeader({alg:'HS256'}).setExpirationTime('7d').sign(key());
  cookies().set('corsa',t,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:604800});
}
export const logout=()=>cookies().delete('corsa');
// Always reload the user from DB: role, bizId and status are never trusted from the token.
export async function me(){
  const t=cookies().get('corsa')?.value; if(!t)return null;
  try{const {payload}=await jwtVerify(t,key());const u=await get(`users/${payload.uid}`);
    return u&&u.status!=='suspended'?u:null}catch{return null}
}

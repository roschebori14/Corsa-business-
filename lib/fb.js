import admin from 'firebase-admin';
export function db(){
  if(!admin.apps.length){
    admin.initializeApp({credential:admin.credential.cert({projectId:process.env.FIREBASE_PROJECT_ID,clientEmail:process.env.FIREBASE_CLIENT_EMAIL,privateKey:(process.env.FIREBASE_PRIVATE_KEY||'').replace(/\\n/g,'\n')}),databaseURL:process.env.FIREBASE_DATABASE_URL});
  }
  return admin.database();
}
export const get=async p=>(await db().ref(p).get()).val();
export const set=(p,v)=>db().ref(p).set(v);
export const upd=(p,v)=>db().ref(p).update(v);
export const del=p=>db().ref(p).remove();
export const newId=()=>db().ref().push().key;
export const list=async p=>Object.values((await get(p))||{});

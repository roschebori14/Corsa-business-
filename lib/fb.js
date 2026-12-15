import admin from 'firebase-admin';

export function db() {
  if (!admin.apps.length) {
    const projectId = process.env.FIREBASE_PROJECT_ID;
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
    const privateKey = (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n');
    const databaseURL = process.env.FIREBASE_DATABASE_URL;

    if (!projectId || !clientEmail || !privateKey || !databaseURL) {
      throw new Error(
        'Firebase Admin configuration is incomplete. Check FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY, and FIREBASE_DATABASE_URL.'
      );
    }

    admin.initializeApp({
      credential: admin.credential.cert({
        project_id: projectId,
        client_email: clientEmail,
        private_key: privateKey
      }),
      databaseURL
    });
  }

  return admin.database();
}

export const get = async p => (await db().ref(p).get()).val();
export const set = (p, v) => db().ref(p).set(v);
export const upd = (p, v) => db().ref(p).update(v);
export const del = p => db().ref(p).remove();
export const newId = () => db().ref().push().key;
export const list = async p => Object.values((await get(p)) || {});

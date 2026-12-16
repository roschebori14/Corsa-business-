import {initializeApp, getApps, cert} from 'firebase-admin/app';
import {getDatabase} from 'firebase-admin/database';

const clean = v => {
  let s = String(v || '').trim();
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) s = s.slice(1, -1);
  return s.trim();
};
const URL_RE = /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)*\.(firebaseio\.com|firebasedatabase\.app)\/?$/i;

// Tolerates quotes around values and both literal "\n" and real newlines in the private key.
export function firebaseEnv() {
  const projectId = clean(process.env.FIREBASE_PROJECT_ID);
  const clientEmail = clean(process.env.FIREBASE_CLIENT_EMAIL);
  const privateKey = clean(process.env.FIREBASE_PRIVATE_KEY).replace(/\\n/g, '\n');
  let databaseURL = clean(process.env.FIREBASE_DATABASE_URL);
  if (!databaseURL && projectId) databaseURL = `https://${projectId}-default-rtdb.firebaseio.com`;
  return { projectId, clientEmail, privateKey, databaseURL };
}

export function firebaseConfigReport() {
  const c = firebaseEnv();
  return {
    projectIdSet: !!c.projectId,
    clientEmailSet: !!c.clientEmail,
    clientEmailMatchesProject: !!c.projectId && c.clientEmail.includes(c.projectId),
    privateKeySet: !!c.privateKey,
    privateKeyHasBeginHeader: c.privateKey.includes('-----BEGIN PRIVATE KEY-----'),
    privateKeyHasEndFooter: c.privateKey.includes('-----END PRIVATE KEY-----'),
    privateKeyLineCount: c.privateKey ? c.privateKey.split('\n').length : 0,
    databaseURL: c.databaseURL,
    databaseURLLooksValid: URL_RE.test(c.databaseURL)
  };
}

function configError(message) {
  const e = new Error(message);
  e.code = 'FIREBASE_CONFIG';
  return e;
}

export function db() {
  if (!getApps().length) {
    const c = firebaseEnv();
    const missing = [];
    if (!c.projectId) missing.push('FIREBASE_PROJECT_ID');
    if (!c.clientEmail) missing.push('FIREBASE_CLIENT_EMAIL');
    if (!c.privateKey) missing.push('FIREBASE_PRIVATE_KEY');
    if (missing.length) throw configError('Firebase Admin configuration is incomplete. Missing: ' + missing.join(', ') + '.');
    if (!URL_RE.test(c.databaseURL)) {
      throw configError('FIREBASE_DATABASE_URL must be the Realtime Database URL (https://<name>.firebaseio.com or https://<name>.<region>.firebasedatabase.app), copied from the Realtime Database page.');
    }
    try {
      initializeApp({
        credential: cert({ project_id: c.projectId, client_email: c.clientEmail, private_key: c.privateKey }),
        databaseURL: c.databaseURL
      });
    } catch (err) {
      throw configError('Firebase credentials could not be loaded (check FIREBASE_PRIVATE_KEY format): ' + String(err?.message || err).slice(0, 160));
    }
  }
  return getDatabase();
}

// An empty path means the database root (the SDK rejects ref('')).
const at = p => (p ? db().ref(p) : db().ref());
export const get = async p => (await at(p).get()).val();
export const set = (p, v) => at(p).set(v);
export const upd = (p, v) => at(p).update(v);
export const del = p => at(p).remove();
export const newId = () => db().ref().push().key;
export const list = async p => Object.values((await get(p)) || {});

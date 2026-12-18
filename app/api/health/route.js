import {NextResponse} from 'next/server';
import crypto from 'crypto';
import {db,get,firebaseConfigReport} from '@/lib/fb';
import {callGemini} from '@/lib/gemini.js';
import {emailProviders} from '@/lib/mailer.js';
import {sendEmail} from '@/lib/notify.js';

export const dynamic = 'force-dynamic';

const hintFor = msg => {
  if (/ENOTFOUND|getaddrinfo|EAI_AGAIN/i.test(msg)) return 'The database host cannot be reached. Copy FIREBASE_DATABASE_URL exactly from the Realtime Database page (the region may be europe-west1 or asia-southeast1, not firebaseio.com).';
  if (/PEM|DECODER|private key|asn1|Failed to parse/i.test(msg)) return 'FIREBASE_PRIVATE_KEY is malformed. Paste the full key from the service-account JSON including BEGIN/END lines; \\n sequences are fine.';
  if (/invalid_grant|UNAUTHENTICATED|credential|Permission denied|403|401/i.test(msg)) return 'Firebase rejected the service account. It may be revoked, belong to another project, or the Realtime Database may not be created. Generate a new key for this project.';
  if (/timeout/i.test(msg)) return 'The database did not answer in time. The URL region is probably wrong, or Realtime Database has not been created for this project.';
  if (/FIREBASE_|configuration/i.test(msg)) return msg;
  return 'See dbError.';
};

export async function GET(req) {
  const given = req.headers.get('authorization') || '';
  const expected = process.env.CRON_SECRET || '';
  const a = Buffer.from(given), b = Buffer.from('Bearer '+expected);
  const detailed = expected.trim().length > 0 && a.length === b.length && crypto.timingSafeEqual(a, b);

  let dbError = null;
  try {
    await Promise.race([
      db().ref('healthcheck/ping').get(),
      new Promise((_, rej) => setTimeout(() => rej(new Error('timeout after 8s')), 8000))
    ]);
  } catch (e) { dbError = String(e?.message || e).slice(0, 400); }

  const report = detailed ? firebaseConfigReport() : null;
  const ok = !dbError;
  const body = { ok, database: ok ? 'ok' : 'error' };
  if (detailed) {
    Object.assign(body, {
      dbError, hint: ok ? null : (!report.privateKeyHasBeginHeader ? 'FIREBASE_PRIVATE_KEY is missing or malformed. Paste the whole private_key value from the service-account JSON (BEGIN/END lines included).' : !report.clientEmailMatchesProject ? 'FIREBASE_CLIENT_EMAIL does not belong to FIREBASE_PROJECT_ID. Use values from the same service-account JSON.' : !report.databaseURLLooksValid ? 'FIREBASE_DATABASE_URL is not a valid Realtime Database URL. Copy it from the Realtime Database page.' : hintFor(dbError || '')),
      firebase: report,
      env: Object.fromEntries(['JWT_SECRET', 'SUPER_ADMIN_EMAIL', 'SUPER_ADMIN_PASSWORD', 'APP_URL', 'GEMINI_API_KEY', 'CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET', 'FAPSHI_API_USER', 'FAPSHI_API_KEY', 'RESEND_API_KEY', 'EMAIL_FROM', 'CRON_SECRET'].map(k => [k, !!process.env[k]])),
      jwtSecretLongEnough: (process.env.JWT_SECRET || '').length >= 32,
      emailVerificationActive: !!(process.env.RESEND_API_KEY && process.env.EMAIL_FROM)
    });
  }
  if (detailed && ok) {
    try {
      const [biz, ver, maint, lastErr, aiErr, mailErr] = await Promise.all([db().ref('businesses').get(), get('directoryMeta/indexVersion'), get('platformSettings/maintenance'), get('system/lastApiError'), get('system/aiLastError'), get('system/lastEmailError')]);
      const b = biz.val() || {};
      body.data = { businesses: Object.keys(b).length, activeBusinesses: Object.values(b).filter(x => x && x.status === 'active').length, indexVersion: ver || 0, maintenanceMode: maint === true, lastApiError: lastErr || null, aiLastError: aiErr || null, lastEmailError: mailErr || null };
    } catch (e) { body.data = { error: String(e?.message || e).slice(0, 200) }; }
  }
  if (detailed) body.emailProviders = emailProviders();
  if (detailed && new URL(req.url).searchParams.get('mail') === '1') {
    const to = process.env.SUPER_ADMIN_EMAIL || '';
    const r = await sendEmail(to, 'CORSA health check e-mail', 'E-mail delivery works.', '');
    body.mail = { to, ok: !!r.ok, provider: r.provider || null, error: r.ok ? null : String(r.reason || '').slice(0, 200), detail: r.ok ? [] : (r.detail || []) };
  }
  if (detailed && new URL(req.url).searchParams.get('ai') === '1') {
    try {
      const r = await callGemini({ system: 'Reply ONLY with JSON {"reply":"pong"}', contents: [{ role: 'user', parts: [{ text: 'ping' }] }], apiKey: process.env.GEMINI_API_KEY || '' });
      body.ai = { ok: true, model: r.model, answer: String(r.text).slice(0, 80) };
    } catch (e) { body.ai = { ok: false, status: e?.status || 0, error: String(e?.message || e).slice(0, 300) }; }
    try { body.aiLastError = (await get('system/aiLastError')) || null; } catch {}
  }
  return NextResponse.json(body, { status: ok ? 200 : 503, headers: { 'Cache-Control': 'no-store' } });
}

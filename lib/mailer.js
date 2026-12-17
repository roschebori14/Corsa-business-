// Multi-provider e-mail delivery with automatic fallback: Resend, Brevo (REST) and plain SMTP (e.g. Gmail app password).
const clean = v => String(v || '').trim();
const ORDER_DEFAULT = ['resend', 'brevo', 'smtp'];

export function parseFrom(value) {
  const m = clean(value).match(/^\s*(?:"?([^"<]*?)"?\s*)?<([^>]+)>\s*$/);
  return m ? { name: clean(m[1]) || 'CORSA Business', email: clean(m[2]) } : { name: 'CORSA Business', email: clean(value) };
}
export const fromAddress = (env = process.env) => clean(env.EMAIL_FROM) || clean(env.SMTP_USER);

export function emailProviders(env = process.env) {
  const from = fromAddress(env), has = {
    resend: !!(clean(env.RESEND_API_KEY) && clean(env.EMAIL_FROM)),
    brevo: !!(clean(env.BREVO_API_KEY) && from),
    smtp: !!(clean(env.SMTP_HOST) && clean(env.SMTP_USER) && clean(env.SMTP_PASS))
  };
  const wanted = clean(env.EMAIL_PROVIDER_ORDER).toLowerCase().split(/[\s,]+/).filter(x => ORDER_DEFAULT.includes(x));
  return [...new Set([...wanted, ...ORDER_DEFAULT])].filter(p => has[p]);
}
export const emailConfigured = (env = process.env) => emailProviders(env).length > 0;

async function viaResend({ to, subject, text, html }, env, fetchImpl) {
  const r = await fetchImpl('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${clean(env.RESEND_API_KEY)}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ from: clean(env.EMAIL_FROM), to: [to], subject, text, ...(html ? { html } : {}) }) });
  if (!r.ok) throw new Error(`resend HTTP ${r.status}: ${(await r.text().catch(() => '')).slice(0, 200)}`);
}
async function viaBrevo({ to, subject, text, html }, env, fetchImpl) {
  const sender = parseFrom(fromAddress(env));
  const r = await fetchImpl('https://api.brevo.com/v3/smtp/email', { method: 'POST', headers: { 'api-key': clean(env.BREVO_API_KEY), 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ sender, to: [{ email: to }], subject, textContent: text, ...(html ? { htmlContent: html } : {}) }) });
  if (!r.ok) throw new Error(`brevo HTTP ${r.status}: ${(await r.text().catch(() => '')).slice(0, 200)}`);
}
async function viaSmtp({ to, subject, text, html }, env, _f, transportFactory) {
  const port = Number(env.SMTP_PORT || 465);
  const make = transportFactory || (async o => (await import('nodemailer')).default.createTransport(o));
  const transport = await make({ host: clean(env.SMTP_HOST), port, secure: port === 465, auth: { user: clean(env.SMTP_USER), pass: clean(env.SMTP_PASS) }, connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 12000 });
  await transport.sendMail({ from: fromAddress(env), to, subject, text, ...(html ? { html } : {}) });
}
const SENDERS = { resend: viaResend, brevo: viaBrevo, smtp: viaSmtp };

export async function sendMail({ to, subject, text, html }, { env = process.env, fetchImpl = fetch, transportFactory } = {}) {
  const providers = emailProviders(env);
  if (!clean(to)) return { ok: false, error: 'Recipient address missing', errors: [] };
  if (!providers.length) return { ok: false, error: 'No e-mail provider is configured', errors: [] };
  const errors = [];
  for (const name of providers) {
    try { await SENDERS[name]({ to: clean(to), subject, text, html }, env, fetchImpl, transportFactory); return { ok: true, provider: name, errors }; }
    catch (e) { errors.push(`${name}: ${String(e?.message || e).slice(0, 240)}`); }
  }
  return { ok: false, error: errors[errors.length - 1], errors };
}

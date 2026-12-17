// Optional backup AI providers (OpenAI-compatible APIs with free tiers). Only used when Gemini fails.
import {normalizeContents,extractJson,GeminiError} from './gemini.js';

export function fallbackProviders(env = process.env) {
  const out = [];
  if (env.GROQ_API_KEY) out.push({ name: 'groq', url: 'https://api.groq.com/openai/v1/chat/completions', key: env.GROQ_API_KEY, model: env.GROQ_MODEL || 'llama-3.1-8b-instant' });
  if (env.OPENROUTER_API_KEY) out.push({ name: 'openrouter', url: 'https://openrouter.ai/api/v1/chat/completions', key: env.OPENROUTER_API_KEY, model: env.OPENROUTER_MODEL || 'meta-llama/llama-3.3-70b-instruct:free' });
  return out;
}

export async function callOpenAICompat({ provider, system, contents, fetchImpl = fetch, timeoutMs = 10000 }) {
  const messages = [{ role: 'system', content: system }, ...normalizeContents(contents).map(c => ({ role: c.role === 'model' ? 'assistant' : 'user', content: c.parts[0].text }))];
  const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetchImpl(provider.url, { method: 'POST', signal: ctrl.signal, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${provider.key}` }, body: JSON.stringify({ model: provider.model, messages, temperature: 0.3, response_format: { type: 'json_object' } }) });
    if (!r.ok) throw new GeminiError(`${provider.name} HTTP ${r.status}: ${(await r.text().catch(() => '')).slice(0, 200)}`, r.status);
    const j = await r.json(); const text = j.choices?.[0]?.message?.content || '';
    if (!text) throw new GeminiError(`${provider.name} returned no text`, 200);
    return { model: `${provider.name}:${provider.model}`, text, json: extractJson(text) };
  } catch (e) {
    if (e instanceof GeminiError) throw e;
    throw new GeminiError(`${provider.name} request failed: ${e?.name === 'AbortError' ? 'timeout' : e?.message || e}`, 0);
  } finally { clearTimeout(timer); }
}

export async function callFallbackProviders({ system, contents, providers = fallbackProviders(), fetchImpl }) {
  let last = new GeminiError('No fallback AI provider configured', 0);
  for (const provider of providers) { try { return await callOpenAICompat({ provider, system, contents, fetchImpl }); } catch (e) { last = e; } }
  throw last;
}

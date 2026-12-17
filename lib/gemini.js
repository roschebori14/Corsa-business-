// Gemini client: model fallback, retry on quota/5xx, robust JSON extraction. Pure and testable (fetch injectable).
// Prefer stable, currently supported Flash models. Ignore retired IDs left in deployment environment settings.
export const DEFAULT_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.8-flash'];
const RETIRED_MODELS = new Set(['gemini-2.0-flash', 'gemini-2.5-flash']);
export const modelList = (preferred = process.env.GEMINI_MODEL) => {
  const p = String(preferred || '').trim();
  const usablePreferred = p && !/latest/i.test(p) && !RETIRED_MODELS.has(p);
  return [...new Set([...(usablePreferred ? [p] : []), ...DEFAULT_MODELS])];
};

export class GeminiError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

// Gemini needs alternating turns that start with the user.
export function normalizeContents(items) {
  const out = [];
  for (const it of items || []) {
    const role = it.role === 'model' ? 'model' : 'user';
    const text = String((it.parts || []).map(p => p.text || '').join('')).trim();
    if (!text) continue;
    const last = out[out.length - 1];
    if (last && last.role === role) last.parts[0].text += '\n' + text;
    else out.push({ role, parts: [{ text }] });
  }
  while (out.length && out[0].role !== 'user') out.shift();
  return out;
}

export function extractJson(text) {
  const t = String(text || '').replace(/```json|```/gi, '').trim();
  try { return JSON.parse(t); } catch {}
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a >= 0 && b > a) { try { return JSON.parse(t.slice(a, b + 1)); } catch {} }
  return null;
}

export async function callGemini({ system, contents, apiKey, models = modelList(), fetchImpl = fetch, timeoutMs = 12000, retryDelayMs = 700, budgetMs = 24000 }) {
  const started = Date.now();
  const noThinking = new Set(); // models that rejected a thinkingConfig
  let lastErr = new GeminiError('No Gemini model was attempted', 0);
  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      if (Date.now() - started > budgetMs) throw lastErr;
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), timeoutMs);
      try {
        const r = await fetchImpl(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
          method: 'POST', signal: ctrl.signal,
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
          body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: normalizeContents(contents), generationConfig: { temperature: 0.3, responseMimeType: 'application/json' } } })
        });
        if (r.ok) {
          const j = await r.json();
          const cand = j.candidates?.[0];
          const text = (cand?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('');
          if (!text) { lastErr = new GeminiError(`${model} returned no text (${cand?.finishReason || j.promptFeedback?.blockReason || 'unknown'})`, 200); break; }
          return { model, text, json: extractJson(text) };
        }
        const body = (await r.text().catch(() => '')).slice(0, 300);
        lastErr = new GeminiError(`${model} HTTP ${r.status}: ${body}`, r.status);
        if (r.status === 429 || r.status >= 500) { if (attempt === 0) { await new Promise(x => setTimeout(x, retryDelayMs)); continue; } break; }
        if (r.status === 400 && /thinking/i.test(body) && !noThinking.has(model)) { noThinking.add(model); continue; }
        // A 400 may be specific to this model's supported request options.
        // Skip it and try the next configured model rather than stopping the chain.
        if (r.status === 400 || r.status === 404) break;
        // Credentials and permissions are shared across models.
        throw lastErr;
      } catch (e) {
        if (e instanceof GeminiError) throw e;
        lastErr = new GeminiError(`${model} request failed: ${e?.name === 'AbortError' ? 'timeout' : e?.message || e}`, 0);
      } finally { clearTimeout(timer); }
    }
  }
  throw lastErr;
}

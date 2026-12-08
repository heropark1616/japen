// Gemini 호출 도우미: 쓸 수 있는 모델을 ListModels로 찾아서 flash 계열 최신 것부터 시도해요.
let cache = { t: 0, list: [] };

async function models(key) {
  if (Date.now() - cache.t < 3600_000 && cache.list.length) return cache.list;
  const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", { headers: { "x-goog-api-key": key }, signal: AbortSignal.timeout(8000) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(((j.error && j.error.message) || "models_" + r.status).slice(0, 100));
  const all = (j.models || []).filter((m) => (m.supportedGenerationMethods || []).includes("generateContent")).map((m) => String(m.name).replace(/^models\//, ""));
  const ok = all.filter((n) => /^gemini-[\d.]+-flash(-lite)?(-\d+)?$/.test(n) || /^gemini-flash-(lite-)?latest$/.test(n));
  const ver = (n) => { const m = /gemini-(\d+(?:\.\d+)?)/.exec(n); return m ? parseFloat(m[1]) : 0; };
  ok.sort((a, b) => (ver(b) - ver(a)) || (/lite/.test(a) - /lite/.test(b)) || a.localeCompare(b));
  // 최신 모델은 몰려서 과부하가 잦아요: 안정적인 2.5 flash 계열을 먼저 쓰고, 나머지는 뒤에 둬요.
  const pref = ["gemini-2.5-flash", "gemini-2.5-flash-lite"].filter((n) => ok.includes(n));
  const list = [process.env.GEMINI_MODEL, ...pref, ...ok.filter((n) => !pref.includes(n))].filter(Boolean);
  if (list.length) cache = { t: Date.now(), list };
  return list;
}

async function gem(prompt, schema, temperature = 0.6, only) {
  const key = process.env.GEMINI_API_KEY;
  let err = "gemini_error";const trail = [];
  const list = only ? [only] : await models(key);
  if (!list.length) throw new Error("no_models");
  for (const m of list.slice(0, 4)) {
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 10000);
    let r;
    try { r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: Object.assign({ temperature }, schema ? { responseMimeType: "application/json", responseSchema: schema } : {}),
      }),
      signal: ctl.signal,
    }); } catch (e) { clearTimeout(to); err = "timeout_" + m; trail.push(m + ":timeout"); continue; }
    clearTimeout(to);
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { err = ((j.error && j.error.message) || "gemini_" + r.status).slice(0, 100); trail.push(m + ":" + r.status); if (r.status === 429) break; continue; }
    const parts = (((j.candidates || [])[0] || {}).content || {}).parts || [];
    const t = parts.map((p) => p.text || "").join("").trim();
    if (t) return t;
  }
  throw new Error(err.slice(0, 60) + " [" + trail.join(", ") + "]");
}
module.exports = { gem, models };

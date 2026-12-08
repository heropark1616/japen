// 모의시험 새 문제 만들기 (Google Gemini 무료 키). GEMINI_API_KEY는 Vercel 환경변수에만 두세요.
const { guard } = require("./_util");

const MODELS = () => [process.env.GEMINI_MODEL, "gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-2.0-flash"].filter(Boolean);
const SCHEMA = {
  type: "ARRAY",
  items: {
    type: "OBJECT",
    properties: {
      q: { type: "STRING" }, ko: { type: "STRING" },
      choices: { type: "ARRAY", items: { type: "STRING" } },
      answer: { type: "INTEGER" }, why: { type: "STRING" },
    },
    required: ["q", "ko", "choices", "answer", "why"],
  },
};

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(501).json({ error: "no_key" });
  if (!guard(req, res)) return;
  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  const seeds = (Array.isArray(body && body.seeds) ? body.seeds : []).slice(0, 24)
    .map((s) => ({ ja: String(s.ja || "").slice(0, 80), ko: String(s.ko || "").slice(0, 80) })).filter((s) => s.ja);
  const n = Math.max(1, Math.min(10, parseInt(body && body.n, 10) || 6));
  if (!seeds.length) return res.status(400).json({ error: "no_seeds" });

  const prompt = [
    "너는 한국 고등학교 '일본어 회화' 교과서(길벗) 기반 시험 문제 출제자야.",
    `아래 교과서 문장들을 바탕으로 객관식(4지선다) 문제 ${n}개를 만들어.`,
    "규칙:",
    "- 교과서 문장을 그대로 쓰지 말고 어휘·상황·조사·활용을 바꿔서 변형해. 단, 교과서에 나온 표현과 문법 범위를 벗어나지 마.",
    "- 유형을 섞어: 빈칸 채우기(조사·활용), 뜻 고르기, 상황에 맞는 말/대답 고르기, 활용형 고르기.",
    "- q는 문제 본문(일본어 또는 한국어 상황), ko는 한국어 지시문, choices는 정확히 4개(서로 달라야 함), answer는 정답의 0부터 시작하는 번호, why는 한국어로 한두 문장 해설.",
    "- 정답은 반드시 하나만 맞아야 하고, 일본어는 자연스럽고 문법적으로 정확해야 해. 확신이 없으면 만들지 마.",
    "- 빈칸은 ＿＿ 로 표시해.",
    "교과서 문장:",
    seeds.map((s) => `- ${s.ja} (${s.ko})`).join("\n"),
  ].join("\n");

  let lastErr = "gemini_error";
  for (const m of MODELS()) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json", responseSchema: SCHEMA, temperature: 0.8 },
        }),
      });
      const j = await r.json();
      if (r.status === 404 || r.status === 400 && /model/i.test(JSON.stringify(j.error || ""))) { lastErr = "model_" + m; continue; }
      if (!r.ok) { lastErr = (j.error && j.error.message) || "gemini_" + r.status; if (r.status === 429) break; continue; }
      const text = (((j.candidates || [])[0] || {}).content || {}).parts;
      const arr = JSON.parse((text || []).map((p) => p.text || "").join(""));
      const out = (Array.isArray(arr) ? arr : []).filter((x) =>
        x && x.q && Array.isArray(x.choices) && x.choices.length === 4 &&
        new Set(x.choices.map(String)).size === 4 && Number.isInteger(x.answer) && x.answer >= 0 && x.answer < 4 && x.why
      ).map((x) => ({ q: String(x.q), ko: String(x.ko || ""), choices: x.choices.map(String), answer: x.answer, why: String(x.why) }));
      return res.json({ questions: out, model: m });
    } catch (e) { lastErr = String(e.message || e).slice(0, 120); }
  }
  res.status(502).json({ error: lastErr });
};

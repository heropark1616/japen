// AI 도우미 (Google Gemini 무료 키). GEMINI_API_KEY는 Vercel 환경변수에만 두세요.
// mode: line(가사·문장 설명) · why(오답 해설) · chat(역할극 한 턴)
const { guard } = require("./_util");
const MODELS = () => [process.env.GEMINI_MODEL, "gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-2.0-flash"].filter(Boolean);
const S = (v, n) => String(v == null ? "" : v).slice(0, n);

async function gem(prompt, schema) {
  const key = process.env.GEMINI_API_KEY;
  let err = "gemini_error";
  for (const m of MODELS()) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: Object.assign({ temperature: 0.6 }, schema ? { responseMimeType: "application/json", responseSchema: schema } : {}),
      }),
    });
    const j = await r.json().catch(() => ({}));
    if (r.status === 404 || (r.status === 400 && /model/i.test(JSON.stringify(j.error || "")))) { err = "model_" + m; continue; }
    if (!r.ok) { err = (j.error && j.error.message) || "gemini_" + r.status; if (r.status === 429) break; continue; }
    const parts = (((j.candidates || [])[0] || {}).content || {}).parts || [];
    const t = parts.map((p) => p.text || "").join("").trim();
    if (t) return t;
  }
  throw new Error(err);
}

const RULE = "한국 고등학생이 보는 '일본어 회화' 교과서(길벗) 수준으로 쉽게 설명해. 한국어로 답하고 마크다운 기호(#, *, `)는 쓰지 마. 확실하지 않은 내용은 추측이라고 말해.";

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (!process.env.GEMINI_API_KEY) return res.status(501).json({ error: "no_key" });
  if (!guard(req, res)) return;
  let b = req.body;
  if (typeof b === "string") { try { b = JSON.parse(b); } catch (e) { b = {}; } }
  b = b || {};
  try {
    if (b.mode === "line") {
      const ja = S(b.ja, 200);
      if (!ja) return res.status(400).json({ error: "no_text" });
      const p = `${RULE}\n다음 일본어 문장(노래 가사 또는 교과서 문장)을 설명해 줘.\n문장: ${ja}\n한국어 뜻: ${S(b.ko, 200) || "(없음)"}\n형식(각 항목 한 줄~두 줄, 전체 6줄 이내):\n뜻:\n문법 포인트: (교과서에 나오는 문법·표현과 연결해서)\n비슷한 예문: 일본어 한 문장 + 한국어 뜻`;
      return res.json({ text: await gem(p) });
    }
    if (b.mode === "why") {
      const ch = (Array.isArray(b.choices) ? b.choices : []).slice(0, 6).map((c) => S(c, 80));
      const p = `${RULE}\n시험 문제 해설을 써 줘.\n문제: ${S(b.q, 300)}\n지시: ${S(b.ko, 100)}\n보기: ${ch.map((c, i) => `${i + 1}) ${c}`).join(" / ")}\n정답: ${S(b.answer, 80)}\n학생의 답: ${S(b.picked, 80) || "(무응답)"}\n형식(5줄 이내): 왜 정답이 맞는지 → 학생이 고른 보기가 왜 틀렸는지 → 기억하는 팁 한 줄.`;
      return res.json({ text: await gem(p) });
    }
    if (b.mode === "chat") {
      const hist = (Array.isArray(b.history) ? b.history : []).slice(-8).map((h) => `${h.r === "ai" ? "AI" : "학생"}: ${S(h.t, 200)}`).join("\n");
      const p = `너는 일본어 회화 연습 상대야. 한국 고등학생이 교과서 단원 상황을 연습해.\n상황: ${S(b.scene, 200)}\n단원 어휘·표현 예시: ${S(b.seed, 500)}\n규칙: 교과서 수준의 쉬운 일본어(です·ます체)로 한두 문장만 말해. 학생이 틀린 문장을 썼다면 fix에 자연스러운 문장으로 고쳐 주고 이유를 한국어로 짧게 써. 틀린 곳이 없으면 fix는 빈 문자열.\n대화:\n${hist}\n학생: ${S(b.user, 200) || "(시작)"}\n이제 AI의 다음 말을 만들어.`;
      const schema = { type: "OBJECT", properties: { reply: { type: "STRING" }, ko: { type: "STRING" }, fix: { type: "STRING" } }, required: ["reply", "ko", "fix"] };
      const o = JSON.parse(await gem(p, schema));
      return res.json({ reply: S(o.reply, 300), ko: S(o.ko, 300), fix: S(o.fix, 300) });
    }
    return res.status(400).json({ error: "bad_mode" });
  } catch (e) {
    return res.status(502).json({ error: S(e.message || e, 120) });
  }
};

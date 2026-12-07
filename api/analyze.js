// 가사 줄별 한글 해석
// - ANTHROPIC_API_KEY가 있으면: AI 번역 + 문법 메모
// - 없으면: 무료 번역(MyMemory)으로 대체 (품질이 낮고 메모 없음)
const { guard, claude, extractJSON } = require("./_util");

// DeepL (DEEPL_API_KEY가 있을 때만). 키는 Vercel 환경변수에만 두고 코드에는 넣지 않아요.
async function deeplTranslate(lines, title) {
  const key = process.env.DEEPL_API_KEY;
  const host = key.endsWith(":fx") ? "api-free.deepl.com" : "api.deepl.com";
  const out = new Array(lines.length).fill("");
  for (let s = 0; s < lines.length; s += 40) {
    const chunk = lines.slice(s, s + 40);
    const send = (extra) =>
      fetch(`https://${host}/v2/translate`, {
        method: "POST",
        headers: { Authorization: `DeepL-Auth-Key ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify(Object.assign({ text: chunk, source_lang: "JA", target_lang: "KO" }, extra)),
      });
    // 노래 가사 조각이라 앞뒤 문맥을 같이 줘야 뜻이 덜 틀려요 (문맥 자체는 번역되지 않아요)
    let r = await send({
      model_type: "quality_optimized",
      context: ("歌詞" + (title ? "「" + title + "」" : "") + ": " + lines.join(" / ")).slice(0, 900),
    });
    if (r.status === 400) r = await send({});
    if (r.status === 456) throw new Error("DeepL 이번 달 무료 한도를 다 썼어요.");
    if (!r.ok) throw new Error("DeepL 오류 " + r.status);
    const j = await r.json();
    (j.translations || []).forEach((t, k) => { out[s + k] = t.text || ""; });
  }
  return out;
}

async function gtxTranslate(lines) {
  const out = new Array(lines.length).fill("");
  for (let s = 0; s < lines.length; s += 6) {
    await Promise.all(
      lines.slice(s, s + 6).map(async (text, k) => {
        try {
          const r = await fetch(
            `https://translate.googleapis.com/translate_a/single?client=gtx&sl=ja&tl=ko&dt=t&q=${encodeURIComponent(text.slice(0, 400))}`
          );
          if (!r.ok) return;
          const j = await r.json();
          out[s + k] = ((j && j[0]) || []).map((x) => (x && x[0]) || "").join("").trim();
        } catch (e) { /* 이 줄은 건너뜀 */ }
      })
    );
  }
  return out;
}

async function freeTranslate(lines) {
  const g = await gtxTranslate(lines);
  if (g.some((x) => x)) return { out: g, quota: false };
  const email = process.env.MYMEMORY_EMAIL ? `&de=${encodeURIComponent(process.env.MYMEMORY_EMAIL)}` : "";
  const out = new Array(lines.length).fill("");
  let quota = false;
  for (let s = 0; s < lines.length; s += 5) {
    await Promise.all(
      lines.slice(s, s + 5).map(async (text, k) => {
        if (quota) return;
        try {
          const r = await fetch(
            `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text.slice(0, 400))}&langpair=ja|ko${email}`
          );
          const j = await r.json();
          const t = j?.responseData?.translatedText || "";
          if (j?.quotaFinished || /MYMEMORY WARNING/i.test(t)) { quota = true; return; }
          if (String(j?.responseStatus) === "200") out[s + k] = t;
        } catch (e) { /* 이 줄은 건너뜀 */ }
      })
    );
  }
  return { out, quota };
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "method" });
  if (!guard(req, res)) return;
  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
    const lines = Array.isArray(body.lines) ? body.lines.slice(0, 60).map((s) => String(s).slice(0, 200)) : [];
    if (!lines.length) return res.status(400).json({ error: "no_lines" });
    const title = String(body.title || "").slice(0, 100);

    if (!process.env.ANTHROPIC_API_KEY && process.env.DEEPL_API_KEY) {
      try {
        const out = await deeplTranslate(lines, title);
        return res.json({ engine: "deepl", t: out.map((ko, i) => ({ i, ko, n: "" })) });
      } catch (e) { /* 실패하면 아래 무료 번역으로 */ }
    }
    if (!process.env.ANTHROPIC_API_KEY) {
      const { out, quota } = await freeTranslate(lines);
      if (quota && out.every((x) => !x))
        return res.status(429).json({ error: "무료 번역 한도에 도달했어요. 내일 다시 해 보세요." });
      return res.json({ engine: "free", t: out.map((ko, i) => ({ i, ko, n: "" })) });
    }

    const system =
      "당신은 한국 고등학생에게 일본어를 가르치는 교사입니다. 주어진 일본어 노래 가사를 줄마다 자연스러운 한국어로 번역하고, 학습에 도움이 되는 아주 짧은 문법·표현 메모를 달아 주세요. 반드시 JSON만 출력합니다.";
    const user = `곡: ${title || "(제목 없음)"}
아래 줄 번호와 일본어 가사입니다.
${lines.map((s, i) => `${i}\t${s}`).join("\n")}

출력 형식(JSON만, 설명·코드펜스 금지):
{"t":[{"i":줄번호,"ko":"한국어 번역","n":"문법·표현 메모(없으면 빈 문자열, 한국어 40자 이내)"}]}
모든 줄을 빠짐없이 번역하세요. 의미 중심의 자연스러운 번역으로 하고, 영어 등 일본어가 아닌 줄은 그대로 뜻만 쓰세요.`;
    const text = await claude({ system, messages: [{ role: "user", content: user }], max_tokens: 4000 });
    res.json(Object.assign({ engine: "ai" }, extractJSON(text)));
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
};

// 가사 줄별 한글 해석 + 짧은 문법 메모
const { guard, claude, extractJSON } = require("./_util");

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "method" });
  if (!guard(req, res)) return;
  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
    const lines = Array.isArray(body.lines) ? body.lines.slice(0, 60).map((s) => String(s).slice(0, 200)) : [];
    if (!lines.length) return res.status(400).json({ error: "no_lines" });
    const title = String(body.title || "").slice(0, 100);
    const system =
      "당신은 한국 고등학생에게 일본어를 가르치는 교사입니다. 주어진 일본어 노래 가사를 줄마다 자연스러운 한국어로 번역하고, 학습에 도움이 되는 아주 짧은 문법·표현 메모를 달아 주세요. 반드시 JSON만 출력합니다.";
    const user = `곡: ${title || "(제목 없음)"}
아래 줄 번호와 일본어 가사입니다.
${lines.map((s, i) => `${i}\t${s}`).join("\n")}

출력 형식(JSON만, 설명·코드펜스 금지):
{"t":[{"i":줄번호,"ko":"한국어 번역","n":"문법·표현 메모(없으면 빈 문자열, 한국어 40자 이내)"}]}
모든 줄을 빠짐없이 번역하세요. 의미 중심의 자연스러운 번역으로 하고, 영어 등 일본어가 아닌 줄은 그대로 뜻만 쓰세요.`;
    const text = await claude({ system, messages: [{ role: "user", content: user }], max_tokens: 4000 });
    res.json(extractJSON(text));
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
};

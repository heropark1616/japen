// AI 튜터
const { guard, claude } = require("./_util");

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "method" });
  if (!guard(req, res)) return;
  if (!process.env.ANTHROPIC_API_KEY)
    return res.status(503).json({ error: "AI 튜터는 ANTHROPIC_API_KEY가 설정돼야 쓸 수 있어요." });
  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
    const msgs = (Array.isArray(body.messages) ? body.messages : [])
      .slice(-12)
      .map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: String(m.content || "").slice(0, 2000) }));
    if (!msgs.length || msgs[msgs.length - 1].role !== "user") return res.status(400).json({ error: "bad_messages" });
    const ctx = String(body.context || "").slice(0, 3000);
    const system =
      "당신은 한국 고등학생의 일본어 회화 선생님입니다. 교과서는 「고등학교 일본어 회화」(길벗)입니다. 한국어로 친절하고 짧게 설명하고, 예문은 일본어와 한국어 뜻을 함께 보여 주세요. 학생이 일본어로 말하면 자연스럽게 고쳐 주세요. 역할극을 요청하면 학생 수준에 맞는 쉬운 일본어로 한 번에 한두 문장씩 주고받으세요. 노래 가사를 길게 인용하거나 재현하지 말고, 표현이 어떻게 쓰이는지 설명하세요.\n" + ctx;
    const text = await claude({ system, messages: msgs, max_tokens: 1200 });
    res.json({ text });
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
};

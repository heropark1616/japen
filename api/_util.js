// 공통 도우미 (밑줄로 시작하는 파일은 API 주소로 노출되지 않아요)
const hits = new Map(); // 간이 속도 제한 (서버리스에서는 인스턴스마다 따로라 완벽하진 않아요)

function guard(req, res) {
  const code = process.env.ACCESS_CODE;
  if (code && req.headers["x-access-code"] !== code) {
    res.status(401).json({ error: "access_code_required" });
    return false;
  }
  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0] || "local";
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < 60_000);
  arr.push(now);
  hits.set(ip, arr);
  if (arr.length > 30) {
    res.status(429).json({ error: "rate_limited" });
    return false;
  }
  return true;
}

async function claude({ system, messages, max_tokens = 3000 }) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error("ANTHROPIC_API_KEY가 설정되지 않았어요.");
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5",
      max_tokens,
      system,
      messages,
    }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j?.error?.message || "Anthropic API 오류 " + r.status);
  return (j.content || []).map((b) => b.text || "").join("");
}

function extractJSON(text) {
  const a = text.indexOf("{"), b = text.lastIndexOf("}");
  if (a < 0 || b < a) throw new Error("AI 응답을 읽지 못했어요.");
  return JSON.parse(text.slice(a, b + 1));
}

module.exports = { guard, claude, extractJSON };

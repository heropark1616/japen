// 학습 기록 자동 동기화: Spotify 계정(같은 사람)으로 확인하고, 무료 Upstash Redis(Vercel 저장소)에 한 덩어리로 저장해요.
const crypto = require("crypto");

const URL_ = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "";
const TOK_ = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "";
const MAX = 900000; // 문자 수 (무료 저장소의 요청 크기 한도 안쪽)

async function redis(cmd) {
  const r = await fetch(URL_, {
    method: "POST",
    headers: { Authorization: "Bearer " + TOK_, "Content-Type": "application/json" },
    body: JSON.stringify(cmd),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(j.error || "store " + r.status);
  return j.result;
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (!URL_ || !TOK_) return res.status(501).json({ error: "no_store" });
  const auth = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!auth) return res.status(401).json({ error: "no_token" });
  let uid = "";
  try {
    const r = await fetch("https://api.spotify.com/v1/me", { headers: { Authorization: "Bearer " + auth } });
    if (r.status === 401 || r.status === 403) return res.status(401).json({ error: "bad_token" });
    if (!r.ok) return res.status(502).json({ error: "spotify " + r.status });
    uid = String((await r.json()).id || "");
  } catch (e) {
    return res.status(502).json({ error: "spotify_unreachable" });
  }
  if (!uid) return res.status(401).json({ error: "no_user" });
  const key = "sync:" + crypto.createHash("sha256").update(uid).digest("hex").slice(0, 40);
  try {
    if (req.method === "GET") {
      const v = await redis(["GET", key]);
      return res.status(200).json({ data: v || null });
    }
    if (req.method === "PUT" || req.method === "POST") {
      let b = req.body;
      if (typeof b === "string") { try { b = JSON.parse(b); } catch (e) { b = null; } }
      const d = b && typeof b.data === "string" ? b.data : "";
      if (!d) return res.status(400).json({ error: "bad_body" });
      if (d.length > MAX) return res.status(413).json({ error: "too_big" });
      await redis(["SET", key, d]);
      return res.status(200).json({ ok: true });
    }
    return res.status(405).json({ error: "method" });
  } catch (e) {
    return res.status(502).json({ error: "store_error" });
  }
};

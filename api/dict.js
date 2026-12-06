// 단어 사전 조회(Jisho 공개 API) — 교재에 없는 단어의 뜻을 영어로 가져와요. 서버에 저장하지 않아요.
module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "public, max-age=86400");
  const q = String((req.query && req.query.q) || "").slice(0, 40);
  if (!q) return res.status(400).json({ error: "no_query" });
  try {
    const r = await fetch("https://jisho.org/api/v1/search/words?keyword=" + encodeURIComponent(q), {
      headers: { "User-Agent": "uta-nihongo/0.1 (personal study tool)" },
    });
    if (!r.ok) return res.status(502).json({ error: "upstream_error" });
    const j = await r.json();
    const hit = (j.data || []).find((d) => (d.japanese || []).some((x) => x.word === q || x.reading === q)) || (j.data || [])[0];
    if (!hit) return res.json({ found: false });
    const jp = (hit.japanese || [])[0] || {};
    const en = [];
    (hit.senses || []).slice(0, 3).forEach((s) => (s.english_definitions || []).slice(0, 2).forEach((e) => en.push(e)));
    res.json({
      found: true,
      word: jp.word || jp.reading || q,
      reading: jp.reading || "",
      pos: ((hit.senses || [])[0] || {}).parts_of_speech || [],
      en: en.slice(0, 5),
    });
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
};

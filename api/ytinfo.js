// YouTube 영상 제목·채널명 조회 (공식 oEmbed). 가사나 영상 자체는 저장하지 않아요.
module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const id = String((req.query || {}).id || "");
  if (!/^[\w-]{11}$/.test(id)) return res.status(400).json({ error: "bad_id" });
  try {
    const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent("https://www.youtube.com/watch?v=" + id)}`);
    if (!r.ok) return res.status(404).json({ error: "not_found" });
    const j = await r.json();
    res.json({ title: j.title || "", author: j.author_name || "" });
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
};

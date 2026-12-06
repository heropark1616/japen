// 곡 제목으로 YouTube 영상을 자동으로 찾기 (선택 기능)
// YOUTUBE_API_KEY 가 있을 때만 작동해요. (Google Cloud의 YouTube Data API v3, 무료 할당량 하루 약 100회 검색)
module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) return res.status(501).json({ error: "no_key" });
  const q = String((req.query || {}).q || "").slice(0, 120);
  if (!q) return res.status(400).json({ error: "bad_query" });
  try {
    const u =
      "https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoEmbeddable=true&maxResults=3&q=" +
      encodeURIComponent(q) + "&key=" + encodeURIComponent(key);
    const r = await fetch(u);
    const j = await r.json();
    if (!r.ok) return res.status(502).json({ error: j?.error?.message || "youtube_error" });
    res.json({
      videos: (j.items || []).map((v) => ({ id: v.id.videoId, title: v.snippet.title, channel: v.snippet.channelTitle })),
    });
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
};

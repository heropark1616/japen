// YouTube 검색 (공식 YouTube Data API v3). YOUTUBE_API_KEY는 Vercel 환경변수에만 두세요.
module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) return res.status(501).json({ error: "no_key" });
  const q = String((req.query || {}).q || "").trim().slice(0, 120);
  if (!q) return res.status(400).json({ error: "no_query" });
  try {
    const u = "https://www.googleapis.com/youtube/v3/search?" + new URLSearchParams({
      part: "snippet", type: "video", maxResults: "6", q, key,
      videoEmbeddable: "true", videoCategoryId: "10", regionCode: "JP",
    });
    const r = await fetch(u);
    const j = await r.json();
    if (!r.ok) return res.status(r.status).json({ error: (j.error && j.error.message) || "yt_error" });
    const dec = (s) => String(s || "").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
    res.json({
      items: (j.items || []).map((x) => ({
        id: x.id && x.id.videoId,
        title: dec(x.snippet.title),
        channel: dec(x.snippet.channelTitle),
        thumb: x.snippet.thumbnails && (x.snippet.thumbnails.default || {}).url,
      })).filter((x) => x.id),
    });
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
};

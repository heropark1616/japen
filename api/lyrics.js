// 가사 검색: LRCLIB(커뮤니티 가사 DB)에서 요청 때마다 가져오고, 서버에 저장하지 않아요.
const UA = "uta-nihongo/0.1 (personal study tool)";

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  try {
    const { q, id } = req.query || {};
    if (id) {
      if (!/^\d+$/.test(String(id))) return res.status(400).json({ error: "bad_id" });
      const r = await fetch(`https://lrclib.net/api/get/${id}`, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(9000) });
      if (!r.ok) return res.status(404).json({ error: "not_found" });
      const j = await r.json();
      return res.json({
        id: j.id, title: j.trackName, artist: j.artistName, duration: j.duration,
        synced: j.syncedLyrics || "", plain: j.plainLyrics || "",
      });
    }
    if (!q || String(q).length > 120) return res.status(400).json({ error: "bad_query" });
    const r = await fetch(`https://lrclib.net/api/search?q=${encodeURIComponent(q)}`, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(9000) });
    if (!r.ok) return res.status(502).json({ error: "upstream_error" });
    const list = await r.json();
    res.json({
      results: (Array.isArray(list) ? list : [])
        .filter((x) => !x.instrumental && (x.syncedLyrics || x.plainLyrics))
        .slice(0, 8)
        .map((x) => ({ id: x.id, title: x.trackName, artist: x.artistName, duration: x.duration, hasSync: !!x.syncedLyrics, hasKanji: /[\u4e00-\u9fff]/.test(String(x.syncedLyrics || x.plainLyrics || "")) })),
    });
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
};

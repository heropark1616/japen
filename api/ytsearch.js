// YouTube 검색 (공식 YouTube Data API v3). YOUTUBE_API_KEY는 Vercel 환경변수에만 두세요.
// 검색 1번에 100포인트가 들어서(하루 1만) 같은 검색어는 6시간 동안 서버에서 재사용해요.
const dec = (s) => String(s || "").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const iso = (d) => { const m = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(d || ""); return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0; };

module.exports = async (req, res) => {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) { res.setHeader("Cache-Control", "no-store"); return res.status(501).json({ error: "no_key" }); }
  const q = String((req.query || {}).q || "").trim().slice(0, 120);
  const want = Math.max(0, parseInt((req.query || {}).dur, 10) || 0); // 알고 있는 곡 길이(초): 같은 버전을 위로
  if (!q) { res.setHeader("Cache-Control", "no-store"); return res.status(400).json({ error: "no_query" }); }
  try {
    const s = await fetch("https://www.googleapis.com/youtube/v3/search?" + new URLSearchParams({
      part: "snippet", type: "video", maxResults: "12", q, key,
      videoEmbeddable: "true", videoSyndicated: "true", videoCategoryId: "10", regionCode: "JP", relevanceLanguage: "ja",
    }));
    const sj = await s.json();
    if (!s.ok) { res.setHeader("Cache-Control", "no-store"); return res.status(s.status).json({ error: (sj.error && sj.error.message) || "yt_error" }); }
    const base = (sj.items || []).filter((x) => x.id && x.id.videoId);
    let det = {};
    if (base.length) {
      const v = await fetch("https://www.googleapis.com/youtube/v3/videos?" + new URLSearchParams({
        part: "contentDetails,statistics", id: base.map((x) => x.id.videoId).join(","), key,
      }));
      const vj = await v.json();
      (vj.items || []).forEach((x) => { det[x.id] = { dur: iso(x.contentDetails && x.contentDetails.duration), views: +((x.statistics || {}).viewCount || 0) }; });
    }
    let items = base.map((x) => {
      const d = det[x.id.videoId] || {};
      const title = dec(x.snippet.title), channel = dec(x.snippet.channelTitle);
      const topic = /- Topic$/.test(channel);
      const audio = topic || /official audio|\(audio\)|\[audio\]|オーディオ|full audio/i.test(title);
      const mv = /official (music )?video|\bMV\b|公式.*(MV|ミュージックビデオ)|music video/i.test(title);
      const bad = /cover|カバー|歌ってみた|弾いてみた|叩いてみた|reaction|リアクション|nightcore|slowed|sped up|8d|1 ?hour|loop|instrumental|karaoke|カラオケ|ピアノ|piano ver|live|ライブ|fancam|short|ASMR|remix|MAD|AMV/i.test(title);
      const lyricv = /lyric|歌詞|가사|kan\/rom|rom\/eng/i.test(title);
      const official = topic || audio || mv || /VEVO|Records|Music|公式|official/i.test(channel + " " + title);
      const kind = audio ? "audio" : mv ? "mv" : lyricv ? "lyric" : "video";
      return {
        id: x.id.videoId, title, channel: channel.replace(/ - Topic$/, ""), dur: d.dur || 0, views: d.views || 0, official, kind, bad, topic,
        thumb: x.snippet.thumbnails && ((x.snippet.thumbnails.medium || x.snippet.thumbnails.default) || {}).url,
      };
    }).filter((x) => x.dur === 0 || (x.dur >= 60 && x.dur <= 900)); // 쇼츠·1시간짜리 모음 제외
    const score = (x) => (want && x.dur ? -Math.min(Math.abs(x.dur - want), 60) * 3 : 0) + (x.topic ? 120 : 0) + (x.kind === "audio" ? 70 : x.kind === "mv" ? 55 : x.kind === "lyric" ? -15 : 0) + (x.official ? 25 : 0) + (x.bad ? -120 : 0) + Math.log10(1 + x.views) * 6;
    items.sort((a, b) => score(b) - score(a));
    res.setHeader("Cache-Control", "public, s-maxage=21600, stale-while-revalidate=86400");
    res.json({ items: items.slice(0, 8).map(({ bad, topic, ...r }) => r) });
  } catch (e) {
    res.setHeader("Cache-Control", "no-store");
    res.status(500).json({ error: String(e.message || e) });
  }
};

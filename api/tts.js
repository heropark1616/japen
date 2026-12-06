// VOICEVOX 무료 웹 API(tts.quest) 중계. 브라우저에서 직접 부르지 못할 때만 쓰는 예비 길이에요.
module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const speaker = parseInt(req.query.speaker, 10);
  const text = String(req.query.text || "").slice(0, 120);
  if (!text || !(speaker >= 0 && speaker < 100)) return res.status(400).json({ success: false, error: "bad request" });
  try {
    const r = await fetch("https://api.tts.quest/v3/voicevox/synthesis?speaker=" + speaker + "&text=" + encodeURIComponent(text));
    const j = await r.json().catch(() => ({}));
    res.status(r.ok ? 200 : r.status).json(j);
  } catch (e) {
    res.status(502).json({ success: false, error: e.message });
  }
};

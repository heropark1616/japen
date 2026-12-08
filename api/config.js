// 공개 설정(Spotify Client ID는 비밀이 아니에요). Vercel 환경변수에 넣어 두면 사이트에서 입력할 필요가 없어요.
module.exports = (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.json({
    spotifyClientId: process.env.SPOTIFY_CLIENT_ID || "",
    hasDeepL: !!process.env.DEEPL_API_KEY,
    hasGemini: !!process.env.GEMINI_API_KEY,
    hasAI: !!process.env.ANTHROPIC_API_KEY,
    myMemoryEmail: process.env.MYMEMORY_EMAIL || "",
  });
};

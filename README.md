# 노래로 배우는 일본어 회화

노래를 재생하며 가사를 따라가고, 한글 해석과 교과서(길벗 고등 일본어 회화) 표현을 함께 보는 사이트예요.

## 구성
- `public/index.html` : 화면 전체 (곡 / 단원별 / AI 튜터)
- `public/vocab.json` : 교과서 어휘 색인 503개 (단원별, 동사 1·2·3류 표시)
- `api/lyrics.js` : LRCLIB 가사 검색 (저장하지 않고 요청 때마다 가져옴)
- `api/analyze.js` : 가사 줄별 한글 해석 (Anthropic API)
- `api/chat.js` : AI 튜터 (Anthropic API)

## Vercel에 올리기 (무료)
1. 이 폴더를 GitHub 저장소로 올립니다.
2. https://vercel.com 에서 **Add New → Project** → 저장소를 고릅니다. (Framework: Other, 빌드 설정은 그대로)
3. **Environment Variables**에 아래를 넣고 Deploy 합니다.
   - `ANTHROPIC_API_KEY` : https://console.anthropic.com 에서 발급한 키 (필수)
   - `ACCESS_CODE` : 아무 비밀 문구 (권장. 넣으면 이 코드를 아는 사람만 AI를 쓸 수 있어 요금 폭탄을 막아요)
   - `ANTHROPIC_MODEL` : 비워 두면 claude-sonnet-5-5
4. 배포가 끝나면 `https://프로젝트이름.vercel.app` 주소로 어디서든 열려요.

## 내 컴퓨터에서 테스트
```
npm i -g vercel
vercel dev
```
(`.env.example`을 `.env`로 복사해서 키를 채워 두세요.)

## 주요 기능
- **곡으로 공부**: 곡 검색 → 노래 재생(YouTube)과 함께 Spotify처럼 가사가 따라오고, 한글 해석·교과서 표현·문형이 같이 나와요.
- **공부 범위(1~8과 선택)**: 선택한 단원의 어휘·문형만 가사에서 찾아요. 아직 안 배운 단원은 제외돼요.
- **교과서 노트**: 표현·단어 / 교과서 문형(단원 첫머리 의사소통 기본 표현) / 가사 빈칸 퀴즈 / 공부 팁·나만의 문장 만들기
- **단원 공부**: 단원별 기본 표현, 어휘 카드, 퀴즈, 진도 표시

## 재생 방법: YouTube 또는 Spotify
- **Spotify**: 곡 링크(open.spotify.com/track/…)를 붙여 넣고 「Spotify 연결」. Spotify 임베드 플레이어의 재생 위치로 가사가 따라와요. 전체 곡은 같은 브라우저에서 Spotify에 로그인했을 때 재생되고, 아니면 미리듣기예요. 속도 조절은 YouTube에서만 돼요. (Spotify에는 곡 검색 API 제한 때문에 검색 연동은 넣지 않았어요.)
- **YouTube**: 링크를 붙여 넣거나, 아래 `YOUTUBE_API_KEY`를 넣으면 자동으로 찾아요.

## 선택 설정: 노래 영상 자동 찾기 (무료)
`YOUTUBE_API_KEY`를 넣으면 곡을 고를 때 YouTube 영상을 자동으로 찾아 재생해요. 없으면 링크를 직접 붙여 넣으면 돼요.
Google Cloud Console → 프로젝트 만들기 → "YouTube Data API v3" 사용 설정 → 사용자 인증 정보에서 API 키 만들기. 무료 할당량으로 하루 약 100번 검색할 수 있어요. 키에 HTTP 리퍼러/API 제한을 걸어 두세요.

## 비용 없이 쓰기
- GitHub·Vercel(Hobby)·LRCLIB·YouTube 임베드는 무료예요. 환경변수 없이 배포하면 한글 해석은 무료 번역(MyMemory)을 써요(하루 한도 있음, `MYMEMORY_EMAIL`로 확대).
- AI 튜터 탭은 API 키가 있어야 작동해요. 키 없이는 "Claude 앱에 질문하기" 버튼으로 대신해요.

## 알아 둘 것
- API 키는 서버(`api/`)에만 있고 브라우저에는 노출되지 않아요. 키를 `public/`에 넣지 마세요.
- 가사는 LRCLIB(커뮤니티 DB)에서 가져오며 이 사이트는 저장하지 않아요. 가사 저작권은 각 권리자에게 있으니 **개인 학습용**으로만 쓰고, 불특정 다수에게 공개하는 서비스로 키울 때는 정식 라이선스(예: Musixmatch)를 검토하세요.
- 한글 해석은 AI 번역이라 틀릴 수 있어요.
- 노래 재생은 YouTube 링크를 붙여 넣는 방식이에요. LRC 싱크가 영상과 어긋나면 "싱크 보정" 버튼으로 맞추세요.
- 동사 1·2·3류 표시는 규칙 기반 간이 판별이에요.

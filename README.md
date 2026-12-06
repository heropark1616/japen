# 노래로 배우는 일본어 회화

노래를 재생하며 가사를 따라가고, 한글 해석과 교과서(길벗 고등 일본어 회화) 표현을 함께 보는 사이트예요.

## 구성
- `public/index.html` : 화면 전체 (곡 / 단원별 / 내 교과서)
- `public/vocab.json` : 교과서 어휘 색인 503개 (단원별, 동사 1·2·3류 표시)
- `api/config.js` : Spotify Client ID 전달
- `api/lyrics.js` : LRCLIB 가사 검색 (저장하지 않고 요청 때마다 가져옴)
- `api/analyze.js` : 가사 줄별 한글 해석 (Anthropic API)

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
- **내 교과서**: 교과서 PDF를 올리면 브라우저 안에서 단원·단어·문장을 분석해 기본 교재 대신 쓸 수 있어요(파일은 서버로 보내지 않고, 결과만 이 기기에 저장). 글자가 들어 있는 PDF에서 잘 되고, 결과는 직접 고칠 수 있어요.
- **곡으로 공부**: 곡 검색 → Spotify 재생과 함께 Spotify처럼 가사가 따라오고, 한글 해석·교과서 표현·문형이 같이 나와요.
- **공부 범위(1~8과 선택)**: 선택한 단원의 어휘·문형만 가사에서 찾아요. 아직 안 배운 단원은 제외돼요.
- **교과서 노트**: 표현·단어 / 교과서 문형(단원 첫머리 의사소통 기본 표현) / 가사 빈칸 퀴즈 / 공부 팁·나만의 문장 만들기
- **단원 공부**: 단원별 기본 표현, 어휘 카드, 퀴즈, 진도 표시

## YouTube / YouTube Music
곡 고르기 카드의 링크 칸에 YouTube 또는 YouTube Music 링크를 붙여 넣으면 영상이 재생되고, 제목으로 가사를 찾아 재생 시간에 맞춰 따라가요. 로그인·Premium이 필요 없고 모바일에서도 돼요.

## Spotify 연결 (무료 개발자 앱, 한 번만)
이 사이트는 Spotify로 곡을 검색·재생하고, 재생 위치에 맞춰 가사를 따라가요.
1. https://developer.spotify.com/dashboard 에서 **Create app**
2. **Redirect URI**에 배포 주소를 그대로 넣어요. 예: `https://프로젝트이름.vercel.app/` (끝의 `/` 포함), 사용 API는 **Web API**와 **Web Playback SDK**를 체크
3. 앱의 **Client ID**를 Vercel 환경변수 `SPOTIFY_CLIENT_ID`에 넣고 재배포 (또는 사이트 첫 화면에 붙여 넣기)
4. 사이트에서 「Spotify로 로그인」

- 곡 재생을 시작하려면 **Spotify Premium**이 필요해요(Spotify 웹 플레이어 규정). 무료 계정이나 모바일 브라우저는 Spotify 앱에서 직접 재생하면 가사가 자동으로 따라와요.
- 개발 모드 앱은 본인 포함 최대 5명까지 쓸 수 있어요(대시보드 User Management에 이메일 추가).
- 가사는 곡 제목·길이로 LRCLIB에서 찾아요. Spotify 자체 가사는 가져올 수 없어요.

## 사진·스캔 PDF 올리기 (OCR)
- 「내 교과서」 탭에서 jpg·png 사진(여러 장)이나 글자가 없는 스캔 PDF도 올릴 수 있어요.
- 브라우저 안에서 Tesseract.js(CDN)로 글자를 읽어요. 서버·비용 없음. 처음에 일본어·한국어 인식 데이터(몇 MB)를 내려받아요.
- 일본어와 한국어를 따로 읽어 합쳐서, 틀린 줄은 화면에서 고칠 수 있게 했어요.

## 가나 연습
- 「あ 가나 연습」 탭: 히라가나·가타카나 표(기본·탁음·요음), 눌러서 듣기, 퀴즈 3종(읽기/듣기/히라↔가타), 틀린 글자 복습.

## 발음 목소리 (VOICEVOX)
- 기본 목소리는 VOICEVOX 무료 웹 API(tts.quest)예요. 키·비용 없음. 상단 「목소리」에서 5명 중 고르거나 「이 기기 음성」으로 바꿀 수 있어요.
- 브라우저에서 직접 부르고, 안 되면 `/api/tts`로 중계해요. 둘 다 안 되면 기기 음성으로 읽어요.
- 사용 시 크레딧 표기가 필요해서 선택한 목소리를 화면에 `VOICEVOX:캐릭터명`으로 보여줘요. 공식 서비스가 아니라서 갑자기 느려지거나 끊길 수 있어요.

## 편의 기능
- 로그인 없이: 곡 이름으로 가사 검색(LRCLIB) → YouTube 링크(복사한 링크로 한 번에)로 재생. Spotify 연결은 선택.
- 번역은 각자의 브라우저에서 무료 번역(MyMemory)을 직접 불러요(한도가 사람마다 따로). Vercel에 `MYMEMORY_EMAIL`을 넣으면 한도가 늘어요.
- 복습(간격 반복)과 연속 학습일: 상단 「🔁 오늘 복습」.
- 백업·복원: 「내 교과서」 탭 맨 아래에서 내보내기/가져오기(기기 간 이동).
- 홈 화면에 설치(PWA): manifest + service worker.

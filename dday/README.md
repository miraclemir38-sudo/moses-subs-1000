# 시험 D-day 판

모세수학학원(청주) 원장님이 학교별 시험 일정을 넣고, 학부모·학생이 폰으로 보는 설치형 웹앱입니다. 주소는 `https://miraclemir38-sudo.github.io/moses-subs-1000/dday/` 입니다.

시험 날짜는 이 저장소에 들어 있지 않습니다. 처음 열면 빈 화면이고, 원장님 폰의 `localStorage`에만 저장됩니다. `?demo=1`은 연습 화면이라 학교 이름이 예시로 시작하고, 노란 배너에 예시라고 적혀 있습니다. 연습 화면은 저장되지 않습니다.

교습비는 어디에도 넣지 않습니다. 화면에 보이는 로고는 공식 로고 `https://i.ibb.co/FkKHd5BJ/logo.png` 만 씁니다. 그 주소가 이미지 저장용 캔버스 읽기를 막으면, 저장 파일에는 저장소에 있는 같은 공식 로고 `public/brand/logo.png`를 그립니다. 홈 화면 아이콘도 그 공식 로고를 남색 바탕에 올린 것입니다.

## 원장님이 할 일

1. `/dday/`를 열고 학교를 추가합니다. 시험 이름, 시작일·종료일, 날짜별 과목, 수학 범위, 메모를 넣습니다.
2. 공유할 학교를 고르고 링크를 복사하거나 QR을 전단·당근·네이버 플레이스에 붙입니다.
3. 쇼츠가 필요하면 학교 카드에서 D-day 쇼츠 만들기를 엽니다. 대본, Manim 파일, 게시 문구를 받습니다.

폰 홈 화면에는 안드로이드 크롬의 앱 설치, 아이폰 Safari의 홈 화면에 추가로 둡니다. 설치 범위는 `/dday/`라 구독자 계기판과 아이콘이 따로입니다.

## 파일 구조

| 경로 | 역할 |
| --- | --- |
| `dday/index.html`, `main.js`, `app.js`, `styles.css` | 화면 |
| `dday/dates.js` | 한국 시간 기준 D-day |
| `dday/model.js`, `storage.js` | 학교 일정. 키는 `moses-dday-v1` |
| `dday/share.js` | lz-string으로 고른 학교를 주소 hash에 넣기 |
| `dday/feedback.js` | `/today/` 집계를 읽기만 함 |
| `dday/tts.js` | `config/tts_rules.json`을 대본에 적용 |
| `dday/shorts.js` | 대본, 게시 문구, Manim 값 채우기 |
| `dday/card-image.js` | 카드 한 장을 9:16, 1:1 PNG로 저장 |
| `dday/manim/dday_short_template.py` | Manim 초벌. 앱이 이 파일의 값만 바꿉니다 |
| `dday/demo.js` | `?demo=1` 예시 |
| `public/dday/sw.js`, `manifest.webmanifest`, `icons/` | 이 판만의 설치 파일 |
| `config/tts_rules.json` | Fish TTS 표기 규칙 |
| `shared/feedback-schema.md` | `/today/`와 공유하는 집계 형식 |

계기판 소스는 `src/`에 그대로 있습니다. 계기판 서비스 워커는 `/moses-subs-1000/dday/` 요청을 처리하지 않고, 이 판은 `public/dday/sw.js`를 scope `/moses-subs-1000/dday/`로 등록합니다.

## 날짜

오늘 날짜는 `Asia/Seoul` 달력입니다. 시작일 전은 `D-12`처럼 보이고, 시작일부터 종료일까지는 `오늘 시험!`, 종료일 다음 날부터는 `시험 끝`입니다. 끝난 카드는 목록 뒤로 갑니다.

자정은 한국 시간 0시입니다. UTC 15:00이 한국 다음 날 0시입니다.

## 피드백 연동

형식은 `shared/feedback-schema.md`에 있습니다. `/today/`가 같은 출처의 `localStorage` 키 `moses_today_feedback_summary`에 단원별 어려움 비율, 정답률, 상·중·하를 저장합니다. 이 판은 그 키를 읽기만 합니다.

편집 화면에서 수학 범위 문장에 단원 이름이 들어 있으면 `어려움 62% · 정답률 48%` 배지를 붙입니다. 어려움 비율이 가장 큰 단원은 `시험 전 집중 단원`으로 적습니다. 집계가 없거나 범위와 이름이 안 맞으면 배지를 숨기고, 숫자를 만들지 않습니다.

쇼츠 대본의 `아이들이 제일 어려워한 단원 넣기`를 켜면 그 단원 문장을 넣습니다. 문장은 TTS 규칙을 거칩니다. 공유 링크와 보기 전용 화면에는 피드백 숫자를 넣지 않습니다.

`?demo=1`의 배지는 예시 집계이고, 예시라고 표시됩니다. 그 값은 `moses_today_feedback_summary`에 저장하지 않습니다.

## 설정 파일

`config/tts_rules.json`의 `steps`를 위에서부터 대본에 적용합니다.

- 비는 `2:3`이 아니라 `2대3`
- `4배`는 `네 배`
- 숫자 뒤의 단위에는 `~니까`. 이미 조사가 있으면 붙이지 않습니다. `12일 남았어`는 `12일이니까 남았어`가 되고, `15일에는`은 그대로입니다.
- 문장 끝 `~면?`은 `~면.`

규칙을 바꾸면 이 파일을 고치고 다시 배포합니다. 앱은 빌드할 때 이 JSON을 포함합니다.

## Manim 렌더

받은 `dday_short_youtube.py` 또는 `dday_short_promo.py`는 Manim Community 0.18 이상에서 그대로 렌더합니다. 파일 안이 1080×1920, 30프레임으로 세로 화면을 정합니다. 한글 폰트는 Noto Sans CJK KR, 수식은 LaTeX가 필요합니다. `-ql` 같은 화질 옵션은 가로 16:9로 덮어쓰므로 쓰지 않습니다.

```bash
pip install "manim>=0.18"
manim render dday_short_youtube.py DdayShort
```

저장소의 템플릿을 예시 값 그대로 보려면 같은 명령을 `dday/manim/dday_short_template.py`에 씁니다. 템플릿의 학교와 날짜는 예시이고, 장면 길이는 15초에서 19초입니다.

유튜브용 파일에는 학원 이름, 청주, 상담 링크가 없습니다. 오른쪽 위의 모세수학과 `길이 열리고, 꿈이 보인다!`는 채널 표시라 양쪽 모두 있습니다. 홍보용 파일만 아래에 `모세수학학원 · 청주`를 넣습니다.

장면은 학교·시험 이름, 큰 D-day, 과목, 수학 범위, 수식, 응원 순서로 15초에서 30초 정도입니다.

## 배포

`main`에 푸시하면 `.github/workflows/pages.yml`이 `npm run build`로 `dist/`를 만들고 GitHub Pages에 올립니다. D-day 판은 Vite 입력 `dday/index.html`이라 같은 `dist/`에 `dday/`로 들어갑니다. 워크플로를 따로 추가하지 않아도 됩니다.

```bash
npm test
npm run build
npm run preview
```

미리보기는 `http://127.0.0.1:4173/moses-subs-1000/dday/` 입니다.

`/today/`를 다른 작업이 같이 올릴 수 있습니다. push 전에 `git pull --rebase origin main`을 하고, 충돌이 나면 `/today/`는 그쪽 내용을 유지합니다.

## 하지 않을 것

- 실제 학교 시험 날짜를 저장소나 기본 화면에 넣지 않습니다.
- 학생 이름, API 키, 교습비를 넣지 않습니다.
- 유튜브 쇼츠 문구와 유튜브용 Manim에는 학원 이름, 청주, 상담 링크를 넣지 않습니다. 채널 이름 모세수학은 넣습니다.
- 공개 보기 화면에 피드백 수치를 넣지 않습니다.
- 유료 호스팅이나 유료 API를 쓰지 않습니다. 일정은 폰과 공유 링크 안에만 있습니다.

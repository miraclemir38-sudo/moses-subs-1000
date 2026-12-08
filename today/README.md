# 오늘의 한 문제

모세수학학원 중학생용 하루 한 문제 PWA입니다. 주소는 `https://miraclemir38-sudo.github.io/moses-subs-1000/today/` 입니다. 계기판 앱과는 폴더와 서비스워커가 분리되어 있습니다.

학생 이름, 점수, 반응은 그 폰의 `localStorage`에만 있습니다. 이 저장소에 넣지 않습니다.

## 파일 구조

```text
today/
  index.html              화면
  app.js                  학생 화면, 원장님 도구, 저장
  styles.css
  manifest.webmanifest    홈 화면 설치
  sw.js                   이 폴더만 담당하는 서비스워커
  logo.png                공식 로고
  icons/                  공식 로고로 만든 설치 아이콘
  config/
    tts_rules.json        나레이션 읽기 규칙
    academy.json          학원 문구, 채널 이름, 게시 템플릿
    feedback.json         수준 제안 기준, 빈 구글 폼
  lib/
    catalog.js            학년·단원·유형 목록
    daily.js              날짜별 문제. 같은 날·같은 단원·같은 수준이면 같은 문제
    units/*.js            단원별 문제 생성기
    tts.js                규칙 적용
    publish.js            대본, 쇼츠 구성안, 게시 문구
    feedback.js           코드, 집계, 폼
    record.js             출석, 정답률, 오답
    grade.js              채점
  vendor/                 lz-string, QR 생성, QR 읽기
shared/feedback-schema.md 다른 앱이 읽는 집계 형식
tests/today-*.test.js     생성기 200회, 읽기 규칙, 집계
```

빌드할 때 `today/`가 `dist/today/`로 복사됩니다. 계기판 서비스워커는 `/today/`와 `/dday/` 요청을 처리하지 않습니다.

## 학생 화면

- 오늘 문제: 객관식 또는 단답. 채점 후 짧은 해설.
- 틀리면 같은 유형의 쌍둥이 문제. 한 번 더 틀리면 마지막 한 문제.
- 맞힌 뒤 또는 해설 아래의 쉬움 / 보통 / 어려움 / 좋아요. 이름은 받지 않습니다.
- 기록: 연속 출석, 맞힌 수, 단원별 정답률, 틀린 문제.
- 학부모: 최근 30일 달력과 정답률. 이미지 저장, 텍스트 복사.
- 설정: 이 폰의 이름, 학년, 단원.

주소 예:

- `?unit=m2-pythagoras` 단원을 바꿉니다.
- `?unit=m2-pythagoras&lock=1` 이번 주 단원을 고정합니다.
- `?lv=m2-pythagoras/pyth-hyp:low` 그 유형만 하로 둡니다. `low` 하, `mid` 중, `high` 상.
- `?teacher=1` 원장님 도구.
- `?demo=1` 피드백 예시를 보여 줍니다. 화면에 예시라고 적히고, 집계 키에는 저장되지 않습니다.

## 문제 유형을 추가하는 방법

1. `today/lib/units/`에서 단원 파일을 엽니다. 새 단원이면 파일을 만들고 `today/lib/catalog.js`의 `units` 배열에 넣습니다.
2. 유형은 `generate(rng, level, ctx)` 함수입니다. `level`은 `low`, `mid`, `high`이고, 숫자 범위와 풀이 단계가 달라야 합니다.
3. `finish()`에 문제, 정답, 보기 또는 단답, 해설, `work`(검산식), `speech`(나레이션 문장)를 넘깁니다.
4. 정답은 정수나 기약분수가 되게 수를 고릅니다. 보기는 `finish`가 중복을 제거합니다.
5. 날짜 문제는 `날짜|단원|유형|시도|수준` 씨앗으로 고정됩니다. 유형을 가운데에 끼워 넣으면 그 단원의 오늘 문제가 바뀔 수 있으니, 새 유형은 배열 끝에 추가합니다.
6. `npm test`로 유형마다 200회를 확인합니다.

나레이션 문장에는 표식을 쓸 수 있습니다. 예: `[[cm:6]]`, `[[ratio:2:3]]`, `[[pow:3:2]]`, `[[powExpr:8:x+1]]`, `[[coef:3:x]]`, `[[dim:가로:2]]`, `[[times:4]]`, `[[tri:right-isosceles]]`.

중1·중3은 `catalog.js`의 학년에 단원만 올리면 설정에 나타납니다.

## 설정 파일

### `config/tts_rules.json`

Fish TTS에 넣기 전에 문장을 바꿉니다. `rules` 배열은 위에서 아래로 적용됩니다.

- `literal`: 글자를 그대로 바꿉니다. `직각이등변삼각형` → `직각 이등변삼각형`, `면?` → `면.`
- `regex`: 정규식. `pattern`, `flags`, `replacement`.
- `unit-cm`: 길이 단위를 `units.cm.spoken`으로 맞춥니다. `replaceTail`이 단위 바로 뒤에 있을 때만 `tail`로 바꿉니다. `6센티미터이니까`는 `6센치미터니까`가 되고, `6센치미터야`에는 니까를 붙이지 않습니다.
- `ratio-colon`: 콜론을 `ratio.joiner`(대)로 바꿉니다. `2:3` → `2대3`, `x:15` → `엑스대십오`, `3의제곱:5의제곱`.
- `native-times`: `4배`를 `times.native`의 `네`와 `suffix`로 `네 배`.
- `coef-letter`, `coef-four`, `minus-attach`, `attach-dim`: 계수와 문자는 붙입니다. 4 뒤에 엑스나 와이가 오면 `네 엑스`처럼 띄어 쓰고, 마이너스는 바로 뒤의 문자나 숫자와 붙입니다.

말투 단어(`digits`, `variables`, `powers`, `phrases`)도 이 파일에 있습니다. 규칙을 더할 때는 `rules`에 객체를 추가하면 되고, 코드는 그 종류를 이미 알 때만 필요합니다. `literal`과 `regex`는 코드 수정 없이 추가됩니다.

### `config/academy.json`

학원 표시 이름, 지역, 채널 이름, 게시 문구 템플릿입니다. `{{hook}}`, `{{placeLine}}`, `{{channelName}}`, `{{tags}}`를 쓸 수 있습니다.

유튜브 쇼츠 템플릿에는 학원 이름, 청주, 상담, 링크를 넣지 마세요. 채널 이름 `모세수학`만 씁니다. 인스타·당근·네이버 플레이스 템플릿에는 `placeLine`을 넣어도 됩니다.

### `config/feedback.json`

수준을 올리거나 내리는 기준입니다. `form.actionUrl`과 `entries`는 비워 둡니다. 원장님 브라우저의 피드백 탭에서 넣고, 학생 링크에 실어 폰으로 전달합니다. 저장소에는 채우지 않습니다.

## 원장님 도구

`?teacher=1`

- 대본: 문장 단위 나레이션. 복사, `.md` 다운로드.
- 쇼츠: 15–40초. 첫 3초는 후킹. 화면, 자막, 나레이션.
- 문구: 플레이스용과 유튜브용을 따로.
- 피드백: 코드 붙여 넣기, QR 스캔, 단원·유형별 막대, 상·중·하 제안, 적용, 난이도 JSON 내보내기/가져오기, 학생 링크.

학생 링크는 단원 고정과 바뀐 난이도를 포함합니다. 폼 주소가 있으면 링크에 함께 넣어 학생 폰이 반응을 폼으로 보냅니다.

## 구글 폼

서버가 없으므로 선택 기능입니다. 돈이 들지 않는 구글 폼만 사용합니다.

1. 구글 폼을 만들고 단답형 문항 6개를 둡니다. 단원, 유형, 날짜, 맞음(1 또는 0), 난이도감(easy/ok/hard), 좋아요(1 또는 0).
2. 미리 채우기 링크를 엽니다. 주소의 `entry.숫자`가 문항 ID입니다.
3. 응답을 받는 주소는 `https://docs.google.com/forms/d/e/.../formResponse` 입니다.
4. 원장님 도구의 구글 폼 칸에 주소와 entry ID를 붙여 넣고 저장합니다. 다른 사이트 주소는 보내지 않습니다.
5. 학생 링크를 다시 복사해 나누어 줍니다. 그 링크로 연 폰만 반응을 폼으로 보냅니다. 브라우저가 응답 본문을 보여 주지 않는 `no-cors` 방식이라, 도착 여부는 폼의 응답 시트에서 확인합니다.

폼을 만들지 않아도 학생은 코드와 QR로 반응을 보낼 수 있습니다.

## 집계를 다른 앱에서 읽기

키 이름과 필드 뜻은 `shared/feedback-schema.md`에 있습니다.

## 아이콘을 다시 만들 때

공식 로고를 `today/logo-source.png`로 받은 뒤:

```bash
node scripts/make-today-icons.mjs
```

직접 그린 로고는 쓰지 않습니다.

## 배포

저장소 루트에서:

```bash
npm test
npm run build
```

`main`에 푸시하면 `.github/workflows/pages.yml`이 `dist/`를 GitHub Pages로 올립니다. 오늘의 앱은 그 안의 `today/`입니다.

푸시 전에는 `git pull --rebase origin main`을 합니다. `/dday/`는 다른 작업이므로 충돌이 나도 그 폴더는 건드리지 않습니다.

컴퓨터에서 미리 보려면 `npm run dev` 다음 `http://127.0.0.1:5173/moses-subs-1000/today/` 입니다.

## 테스트

```bash
npm test
```

유형마다 하·중·상 200회씩, 정답이 정수 또는 기약분수인지, 해설의 검산이 맞는지, 보기가 겹치지 않는지 확인합니다. 읽기 규칙, 유튜브 문구에 학원·청주·상담·링크가 없는지, 피드백 중복과 수준 제안도 확인합니다.

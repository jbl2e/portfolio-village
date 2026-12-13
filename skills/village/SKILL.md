---
name: village
description: 사용자의 프로젝트 자료(폴더·파일, 형식 무관)로 아이소메트릭 포트폴리오 마을 사이트를 만든다. 템플릿 복사 → 자료 정리 → 사용자 확인 → data.js → 직무 탭과 배치 → 장면 건물(선택) → 배포 안내 순서로, 단계마다 브리프를 써서 서브에이전트에 맡기고 메인은 검토·전달만 한다. "마을 만들어줘", "포트폴리오 마을", "포트폴리오 마을 만들어줘", "내 경험으로 마을", "build my portfolio village"라고 하면 쓴다.
---

# village: 포트폴리오 마을 만들기 (지휘)

가운데 회관(학교나 소속), 둘레에 프로젝트 건물, 작은 동상·비석(수상)이 있는 아이소메트릭 마을을 만든다. 건물을 누르면 설명 페이지(`project.html?id=…`)로 가고, 위쪽 직무 탭을 바꾸면 그 직무에 맞는 프로젝트가 회관 가까이로 옮겨 간다.

- 템플릿: `${CLAUDE_PLUGIN_ROOT}/template/` (가상 인물의 예시 마을이 들어 있다)
- 참고: `references/brief-template.md`(브리프 양식), `references/project-card.md`(프로젝트 카드 + 빈칸 인터뷰), `references/data-format.md`(data.js 형식)
- 장면 건물은 `draw-building` 스킬, 문서 정리는 `sync-docs` 스킬을 쓴다.

## 작업 방식 (모든 단계에 적용)
- 단계마다 `docs/briefs/<이름>.md`에 브리프를 쓰고(`references/brief-template.md`), 서브에이전트 하나를 그 이름으로 띄운다. 브리프에는 항상 "`CLAUDE.md`, `docs/architecture.md`, 관련 ADR을 먼저 읽어라"를 넣는다.
- 메인은 결과 파일을 읽고 화면(스크린샷)으로 검토한 뒤 사용자에게 요약해 보여 준다. 메인이 직접 고치지 않는다.
- 사용자 피드백은 같은 에이전트에게 `SendMessage`로 그대로 보낸다. 브리프 맨 아래 '받은 피드백'에도 한 줄 쌓는다.
- 자료에 없는 사실과 수치는 쓰지 않는다. 모르면 '확인 필요'로 둔다(화면에서는 숨는다).
- 배포, git push처럼 밖으로 나가는 일은 사용자가 확인한 뒤에만 한다.

## 단계

### 0. 템플릿 복사
- 마을을 만들 폴더를 사용자에게 묻는다(기본: 지금 폴더).
- `cp -Rn "${CLAUDE_PLUGIN_ROOT}/template/." <폴더>/`로 복사한다. 이미 있는 파일은 덮어쓰지 않는다(macOS는 건너뛴 파일이 있으면 종료 코드 1을 내지만 실패가 아니다). 복사 전에 이미 있는 파일을 확인해 두고, 건너뛴 파일(특히 `CLAUDE.md`, `.claude/settings.json`)은 사용자에게 알리고 합칠지 묻는다.
- 프롬프트 수집 훅은 이 마을 폴더의 `.claude/`에만 있다(플러그인 전체에 걸지 않는다). 다음 프롬프트 뒤 `docs/raw/inbox.md`에 기록이 생기는지 본다. 안 생기면 그 폴더에서 Claude Code를 다시 열라고 안내한다.
- 확인: `npm run dev` → http://localhost:3000 에서 예시 마을이 뜬다.

### 1. 자료 받기
- 프로젝트 자료가 있는 폴더나 파일을 받는다. 형식은 묻지 않는다(md, pdf, 이력서, 노트, 저장소 README 등).
- 자료 위치를 `docs/memory.md` 사실 표에 적는다. 자료 원본은 마을 폴더로 복사하지 않는다.
- 공개하면 안 되는 것(지원한 회사·지원 상태·합불, 성적, 개인 연락처 등)을 사용자에게 먼저 묻고 `CLAUDE.md` 꼭 지킬 규칙에 적는다.

### 2. 자료 정리 (서브에이전트 `cards`)
- 서브에이전트 하나가 `docs/projects.md`에 프로젝트 카드를 쓴다(`references/project-card.md`).
- 수치마다 출처(자료 파일 경로와 줄이나 절)를 단다. 빈칸은 지어내지 않고 인터뷰 질문으로 남긴다.
- 메인이 수치 3개 이상을 원문과 대조하고, 공개 제외 항목을 grep으로 점검한다.

### 3. 사용자 확인
- 빈칸 인터뷰 질문을 사용자에게 묻는다(한 번에 너무 많이 묻지 않는다. 추천 답을 붙인다).
- 공개 제외 항목, 프로젝트 목록(넣을 것·뺄 것), 수상 목록, 회관 이름을 확인한다.
- 사용자가 확인한 뒤에야 4단계로 간다.

### 4. data.js 쓰기 (서브에이전트 `data`)
- `public/js/data.js`의 예시 데이터를 사용자 데이터로 바꾼다(`references/data-format.md`). 데이터 출처는 이 파일 하나뿐이다.
- 기본 건물(`building.kind`: lab · tower · workshop · shop, `color`)과 간판 아이콘(`icon` 또는 글자)을 프로젝트마다 고른다.
- 예시 장면 건물(`B["bakery-forecast"]`, `B["tiny-translator"]`)은 사용자 프로젝트에 안 맞으면 `buildings.js`에서 지운다.
- 확인: 설명 페이지가 프로젝트마다 빈칸 없이 열린다. '확인 필요'가 화면에 나오지 않는다.

### 5. 직무 탭과 배치 (서브에이전트 `village`)
- 직무 탭 2~4개와 탭마다 강조할 순서(`order`)를 사용자와 정한다.
- 첫 화면 '내 배치'(`mine`)는 사용자가 `http://localhost:3000/?edit`에서 끌어 옮긴 뒤 '내보내기'한 블록을 `PRESETS.mine`에 붙인다.
- 확인: `npm run dev`로 첫 화면을 본다. `PORT=3101 npm run dev`를 띄우고 `node scripts/check-village-overlap.mjs --port 3101 --size 1920x1080`(1280x720도)이 탭마다 clean이고 페이지 오류가 0이다. 1280×720과 1920×1080 스크린샷을 사용자에게 보여 준다.

### 6. 장면 건물 (선택, 서브에이전트 `buildings`)
- 기본 마을이 뜨면 장면으로 다시 그릴 만한 프로젝트 3개를 이유와 함께 제안한다(대표 프로젝트, 한 일이 그림으로 잘 드러나는 것).
- 사용자가 고른 것만 `draw-building` 스킬로 `buildings.js`에 `B[id]`를 더한다.

### 7. 배포 안내 (Vercel, 사용자 확인 뒤에만)
- 배포 전에 공개 점검: `public/` 아래를 공개 제외 목록으로 grep하고, `.env*`·키·개인 파일이 없는지 본다. `.vercelignore`가 `docs/`, `.claude/`, `scripts/`, `CLAUDE.md`, `dev-server.mjs`를 빼는지 본다.
- 사용자가 배포하자고 하면 Vercel CLI로 배포한다(프레임워크 없음, `public/`을 그대로 서빙). 배포 주소를 `docs/memory.md`에 적는다.

## 끝낼 때
- `docs/plan.md` 체크 상태를 갱신하고, `docs/memory.md` 세션 로그에 한 줄(날짜, 한 일, 다음 할 일)을 남긴다.
- 결정이 생기거나 바뀌면 `docs/adr/NNNN-제목.md`를 새로 쓴다. 옛 ADR은 지우지 않고 '대체됨: NNNN'으로 표시한다.
- `docs/raw/inbox.md`에 프롬프트가 쌓였으면 `sync-docs` 스킬로 정리한다.

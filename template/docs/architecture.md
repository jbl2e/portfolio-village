# 구조

정적 멀티페이지로, 빌드 단계가 없다. 브라우저가 `public/`의 파일을 그대로 받는다.

## 폴더
```
(마을 프로젝트)/
├─ CLAUDE.md                   # 세션 진입점 (자동으로 읽힘)
├─ docs/                       # 지식 베이스 (배포 제외)
│  ├─ plan.md  architecture.md  memory.md  projects.md
│  ├─ adr/NNNN-제목.md   briefs/<이름>.md
│  └─ raw/inbox.md  raw/archive/
├─ public/                     # 배포되는 정적 파일
│  ├─ index.html               # 마을
│  ├─ project.html             # 설명 페이지 공용 틀 (?id=)
│  ├─ css/common.css           # 디자인 토큰 (모든 페이지가 먼저 불러옴)
│  ├─ css/village.css  css/project.css  css/icons.css
│  ├─ js/data.js               # HOME / PROJECTS / AWARDS / PRESETS (유일한 데이터 출처)
│  ├─ js/village.js            # 격자, 탭, 길, 간판·이름표, 소품, 금빛, ?edit 편집 모드
│  ├─ js/buildings.js          # 건물(기본 4종 + 장면 B[id])·회관·장식물·소품 그림
│  ├─ js/icons.js              # 간판 아이콘(기본 4개 또는 글자)
│  └─ js/project.js            # 설명 페이지
├─ scripts/check-village-overlap.mjs   # 겹침 검사 (배포 제외)
├─ .claude/hooks/log-prompt.mjs   .claude/settings.json   # 프롬프트 수집 훅 (이 프로젝트에만)
├─ dev-server.mjs              # 로컬: public 정적 서빙
└─ package.json  .vercelignore  .gitignore
```

## 데이터 형식 (`public/js/data.js`)
`<script src="/js/data.js">`로 읽는 전역 변수다. 자세한 칸 설명은 플러그인의 `skills/village/references/data-format.md`.
```js
window.HOME = { name, tagline, logo?, href? };
window.PROJECTS = [{ id, name, short, building: { kind, color, name }, icon?, orgs?, oneLiner, period, role, stack,
  problem, approach, result, roles, demo: { type, href, label? }, sources }];
window.AWARDS = [{ id, name, kind: "statue" | "monument", detail, projectId }];
window.PRESETS = { mine: { label, cells: { id: [i, j] }, awards: { id: [i, j] } }, <직무 키>: { label, order: [ids…] }, … };
```

## 마을 (`index.html` + `village.js`)
- **격자**: 타일 한 칸 = 월드 36(화면 마름모 72×36). 타일 (i, j)의 중심은 월드 (36i, 36j)다. 땅은 '은은한 바둑판'이고 세기는 `village.css`의 `--check` 하나로 정한다.
- **고정**: 회관 블록 5×5(타일 −2..2), 회관 둘레 고리 길(max(|i|,|j|) = 3), 현관 앞 큰길(i = 0, j 3..11), 연못 (5,5), 꽃밭 (5,−2). 프로젝트 건물 땅은 3×3, 수상 장식물은 1칸이다.
- **탭**: '내 배치'(mine, 첫 화면)와 직무 탭. 직무 탭은 `order` 순서대로 14칸에 앉는다: (2,5)(5,2)(−5,2)(2,−5)(−5,−2)(−2,−5) / (2,9)(9,2)(−9,2)(2,−9) / (−2,9)(9,−2)(−6,9)(9,−6). 수상 기본 자리는 (−3,4)(−3,6)(−1,4)(−1,6). 탭을 바꾸면 건물이 새 칸까지 뛰어 옮겨 간다.
- **금빛**: 3×3 땅이 강조 구역 max(|i|,|j|) ≤ 6 안에 다 들어가면(땅 중심 ≤ 5) 바닥 금빛·금빛 깃발·이름표 금테가 켜진다.
- **길**: 고리 길과 큰길에서 건물마다 가장 가까운 길까지 격자를 따라 디딤돌로 잇는다.
- **간판**: 건물 원점 기준 왼쪽 (−100, +2) / 오른쪽 (+100, +2) 둘 중 하나에 선다. 기본은 화면 절반 규칙이고, 겹치면 그 건물만 반대쪽으로 바꾼다.
- **상호작용**: 마우스를 올리면 말풍선(이름 + oneLiner), 누르면 `project.html?id=…`. 수상 장식물은 `projectId`가 있으면 그 페이지로 간다. 회관은 `HOME.href`가 있을 때만 링크다.
- **편집 모드**(`?edit`일 때만, 주인용): '배치 편집' → 건물과 수상 장식물을 끌어 칸에 놓는다(초록 = 놓을 수 있음, 빨강 = 겹침·섬 밖). 도구 막대: 처음 배치로 / 내보내기(`mine: {…},` 블록을 클립보드로) / 취소 / 완료. 고친 배치는 `?edit`일 때만 localStorage에 둔다. 공개하려면 내보낸 블록을 `data.js`의 `PRESETS.mine`에 붙인다.
- **겹침 검사**: `node scripts/check-village-overlap.mjs --port <p> --size 1920x1080`(1280x720도). 탭마다 간판·이름표 가림, 이름표끼리 겹침, 기관 깃발 가림, 간판이 다른 것을 덮는 정도, 페이지 오류를 본다.

## 설명 페이지 (`project.html` + `project.js`)
`?id=`로 `PROJECTS`에서 찾아 카드를 그린다(머리 건물 그림 → 요약 → 문제 → 접근 → 결과 → 수상). `demo.type`이 `page`나 `link`면 버튼을, `none`이면 '체험 준비 중'을 보여 준다. '확인 필요'와 빈 칸은 숨긴다.

## 배포
- Vercel, 프레임워크 없음. `public/`을 그대로 서빙한다.
- `.vercelignore`로 `docs/`, `scripts/`, `.claude/`, `CLAUDE.md`, `dev-server.mjs`, `.env*`를 제외한다.

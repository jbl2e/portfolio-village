# Portfolio Village — 내 경험으로 짓는 아이소메트릭 포트폴리오 마을

[English](README_EN.md) | **한국어**

<p align="center">
  <img src="assets/preview-1920.png" alt="템플릿의 예시 마을 (가상 인물)" width="640">
  <br>
  <sub>템플릿에 들어 있는 예시 마을 (가상 인물 · 프로젝트 6개 · 수상 2개)</sub>
</p>

<p align="center">
  <!-- GIF 자리: assets/ 에 만든 사람의 실제 마을 GIF를 넣는다 (나중에) -->
  <a href="https://portfolio-village.vercel.app">만든 사람의 마을 보기 →</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Version-0.1.0-brightgreen.svg" alt="Version">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License"></a>
  <img src="https://img.shields.io/badge/Claude_Code-Plugin-purple.svg" alt="Claude Code Plugin">
</p>

> **자소서로 짓는 포트폴리오.** 내 프로젝트가 담긴 자기소개서를 넣으면, 프로젝트마다 건물이 서고 수상은 동상이 되는 아이소메트릭 포트폴리오 마을이 됩니다. 그다음엔 플러그인의 스킬과 훅으로, 방문자가 프로젝트를 직접 체험해 보는 페이지까지 에이전트와 함께 만들어 갈 수 있습니다.
> 시작은 **"포트폴리오 마을 만들어줘"** 한 마디부터 시작하면 됩니다.


> ver 0.1.0 (prototype)

## 핵심 기능

- **마을 = 포트폴리오** — 가운데 회관(학교나 소속), 둘레에 프로젝트 건물, 작은 동상·비석(수상). 건물을 누르면 문제 → 접근 → 결과 설명 페이지로 갑니다.
- **직무 탭** — 탭을 바꾸면 그 직무에 맞는 프로젝트가 회관 가까이(금빛 강조 구역)로 뛰어 옮겨 갑니다. 첫 화면 '내 배치'는 `?edit` 편집 모드에서 끌어 옮겨 정합니다.
- **기본 건물 + 원하면 장면** — 연구소 · 탑 · 공방 · 상점 4종으로 마을이 먼저 뜨고, 원하는 프로젝트만 그 일을 입체로 세운 '장면 건물'로 다시 그립니다.
- **자료에 있는 사실만** — 프로젝트 카드에 수치마다 출처를 달고, 빈칸은 지어내지 않고 인터뷰 질문으로 남깁니다. 사용자가 확인한 뒤에야 사이트 데이터를 씁니다.
- **작업 방식까지** — 단계마다 서브에이전트 하나에 맡기고 메인은 검토만 하는 흐름, md 지식 베이스, 프롬프트 수집 훅, 문서 정리 스킬을 함께 줍니다.

## 워크플로우

```
0단계: 템플릿 복사 (이미 있는 파일은 덮어쓰지 않음)
1단계: 자료 받기 (폴더나 파일, 형식 무관)
2단계: 자료 정리 (프로젝트 카드, 수치마다 출처, 빈칸은 인터뷰 질문)
3단계: 사용자 확인 (빈칸 인터뷰, 공개 제외 항목)
4단계: data.js 쓰기
5단계: 직무 탭과 배치, 첫 화면 확인 (npm run dev)
6단계: 장면 건물 (선택: 3개 제안 → draw-building)
7단계: 배포 안내 (Vercel, 사용자 확인 뒤에만)
```

## 설치

### 마켓플레이스 설치

```shell
/plugin marketplace add jbl2e/portfolio-village
/plugin install portfolio-village@portfolio-village
```

필요한 것: Node 22 이상. 겹침 검사 스크립트는 Google Chrome을 씁니다.

## 사용법

마을을 만들 빈 폴더에서 Claude Code를 열고:

```
포트폴리오 마을 만들어줘
내 경험으로 마을 만들어줘
build my portfolio village
```

장면 건물만 따로 그릴 때:

```
이 프로젝트 건물을 장면으로 그려줘
```

쌓인 프롬프트를 문서에 정리할 때:

```
정리해줘
```

## 만들어지는 파일

```
내-마을/
├── CLAUDE.md                 # 세션 진입점: 꼭 지킬 규칙, 문서 지도
├── public/                   # 배포되는 사이트 (빌드 없음)
│   ├── index.html            # 마을
│   ├── project.html          # 설명 페이지 (?id=)
│   ├── css/                  # common.css 디자인 토큰 + 페이지별 CSS
│   └── js/
│       ├── data.js           # 유일한 데이터 출처 (HOME · PROJECTS · AWARDS · PRESETS)
│       ├── village.js        # 격자, 탭, 길, 간판, 편집 모드
│       ├── buildings.js      # 건물·회관·장식물 그림
│       ├── icons.js          # 간판 아이콘
│       └── project.js        # 설명 페이지
├── docs/
│   ├── plan.md  architecture.md  memory.md  projects.md
│   ├── adr/                  # 결정 기록
│   ├── briefs/               # 서브에이전트 브리프
│   └── raw/inbox.md          # 훅이 모은 프롬프트 원문
├── .claude/                  # 프롬프트 수집 훅 (이 프로젝트에만)
├── scripts/check-village-overlap.mjs
├── dev-server.mjs  package.json  .gitignore  .vercelignore
```

## 작업 방식

마을 프로젝트에는 md 지식 베이스(`CLAUDE.md`, `docs/plan.md` · `architecture.md` · `memory.md` · `adr/`)가 함께 깔려, 새 세션도 이전 대화 없이 같은 규칙으로 이어서 일합니다. 사용자 프롬프트는 프로젝트 `.claude/`의 훅이 `docs/raw/inbox.md`에 자동으로 모으고(키처럼 보이는 문자열은 가림), `sync-docs` 스킬이 결정은 ADR로, 진행은 plan으로, 사실은 memory로 옮깁니다. 훅은 플러그인 전체가 아니라 마을 프로젝트에만 걸어 다른 프로젝트의 프롬프트는 모으지 않습니다. 단계마다 `docs/briefs/`에 브리프를 쓰고 서브에이전트 하나에 맡기며, 메인은 결과를 스크린샷으로 검토해 보여 주고 피드백은 같은 에이전트에게 그대로 전달합니다.

## 라이선스

MIT

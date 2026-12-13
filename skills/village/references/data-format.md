# data.js 형식

`public/js/data.js`는 마을의 유일한 데이터 출처다. `<script src="/js/data.js">`로 읽는 전역 변수이며, `file://`에서도 열리게 ES 모듈이나 fetch를 쓰지 않는다. 페이지에 프로젝트 내용을 직접 적지 않는다.

```js
// 마을 회관
window.HOME = {
  name: "○○대학교",            // 현판 글자와 말풍선 제목
  tagline: "…",                // 말풍선 설명
  logo: "/assets/home.png",    // 선택. 시계탑 둥근 판 그림. 없으면 시계를 그린다
  href: "/about.html"          // 선택. 회관을 누르면 갈 주소. 없으면 링크 없음
};

window.PROJECTS = [{
  id: "my-project",            // 영문 kebab-case. URL(project.html?id=)과 배치에 쓴다
  name: "프로젝트 이름",
  short: "이름표 문구",         // 마을 간판 아래 이름표. 약 10~18자. 10자가 넘으면 띄어쓰기에서 두 줄로 나뉜다
  building: { kind: "lab", color: "blue", name: "설명 페이지 나무 표지판 이름" },
  icon: "chart",               // 선택. chart | eye | chat | chip. 없으면 short의 첫 글자를 간판에 그린다
  orgs: [{ name: "주최 기관", logo: "/assets/logos/org.svg" }],   // 선택. 건물 앞 작은 깃발. 로고 사용 허락을 확인한다
  oneLiner: "…",
  period: "2026.03 ~ 2026.05", role: "…", stack: ["…"],
  problem: "…",                // 문단 하나
  approach: "…",               // 문장마다 한 행으로 보인다
  result: "… **42% → 61%** …", // **…**로 감싼 수치를 크게 보여 준다
  roles: ["ai", "data"],       // PRESETS의 직무 탭 키. 설명 페이지 직무 칩이 된다
  demo: { type: "page" | "link" | "none", href: "…", label: "써 보기" },   // label 없으면 "체험하기"
  sources: ["자료/…md"]        // 근거 자료 경로. 화면에 표시하지 않는다
}];

window.AWARDS = [{
  id: "my-award", name: "상 이름", kind: "statue" | "monument",   // 동상 | 비석
  detail: "…", projectId: "my-project"                            // projectId가 있으면 누르면 그 설명 페이지로 간다
}];

window.PRESETS = {
  // 첫 탭('내 배치'). 칸 좌표를 직접 갖는다. ?edit에서 옮기고 '내보내기'한 블록을 그대로 붙인다
  mine: { label: "내 배치", cells: { "my-project": [2, 5] }, awards: { "my-award": [-3, 4] } },
  // 직무 탭: order 순서대로 회관 가까운 칸부터 앉는다. 탭 순서 = 키 순서
  ai: { label: "AI 엔지니어", order: ["my-project", "…"] },
  data: { label: "데이터 분석", order: ["…"] }
};
```

## 값 규칙
- 모르는 글 칸은 `"확인 필요"`, 모르는 기술 목록은 `[]`로 둔다. 설명 페이지는 이 칸을 숨긴다.
- `building.kind`: `lab`(연구소) · `tower`(탑) · `workshop`(공방) · `shop`(상점). 모르는 값이면 `lab`.
- `building.color`: `red` · `blue` · `green` · `purple` (common.css의 `--roof-*`). 없으면 kind마다 기본 색.
- `buildings.js`에 `B[id]` 장면이 있으면 `kind`·`color` 대신 그 장면을 그린다.
- 칸 좌표 `[i, j]`: 회관이 (0, 0)이다. 프로젝트 칸(3×3 땅의 가운데) 14개는 `(2,5) (5,2) (−5,2) (2,−5) (−5,−2) (−2,−5)`(앞 6칸, 금빛 강조 구역) / `(2,9) (9,2) (−9,2) (2,−9)` / `(−2,9) (9,−2) (−6,9) (9,−6)`. 수상 기본 자리는 `(−3,4) (−3,6) (−1,4) (−1,6)`. 다른 칸은 `?edit`에서 끌어 놓아 정한다.
- 프로젝트가 14개를 넘으면 직무 탭에서 남는 것은 칸이 없다. 14개 이하로 고른다.

---
name: draw-building
description: 포트폴리오 마을의 프로젝트 하나를 기본 건물 대신 '장면 건물'(그 프로젝트에서 한 일을 입체로 세운 SVG 아이소메트릭 그림)로 그린다. public/js/buildings.js에 B[id]를 더하고 겹침 검사와 스크린샷으로 확인한다. "건물 그려줘", "장면 건물", "이 프로젝트 건물 바꿔줘", "draw a building"이라고 하거나 village 스킬 6단계에서 쓴다.
---

# draw-building: 장면 건물 그리기

기본 건물(lab · tower · workshop · shop)로 뜬 마을에서, 고른 프로젝트만 장면으로 다시 그린다. 고칠 파일은 `public/js/buildings.js` 하나다(`B[id]` 함수 추가). 예시는 `references/examples.md`.

## 좌표 계약
- 원점 = 그 건물 3×3 땅(바닥 마름모)의 중심. 2:1 아이소메트릭: 월드 (x, y, z) → 화면 (x − y, (x + y)/2 − z).
- x는 화면 오른쪽 아래, y는 왼쪽 아래, z는 위. 건물 바닥은 x·y ±44 안에 둔다(땅은 ±54).
- 그림 전체(깃발 포함)는 화면 x −88~86, y −187~48 안에 든다.
- 마을 간판이 건물 원점 기준 왼쪽 (−100, +2) 또는 오른쪽 (+100, +2)에 선다. 판·이름표가 차지하는 띠는 x ±42~158, y −103~−1이다(배치에 따라 좌우가 바뀐다). 그래서 **주인공 모티프와 포인트는 가운데(x −42~42)나 y −103보다 위**에 둔다.
- 기관 깃발(`orgFlags(id, ...FOOT_L)`)은 건물 앞 왼쪽 발치(x −84~−28, y 0~30)에 선다. 포인트를 덮으면 `FOOT_R`(오른쪽)로, 기관이 둘이면 `FOOT_2`.

## 도형 함수 (buildings.js 안에 이미 있다)
| 함수 | 하는 일 |
|---|---|
| `box(x0, y0, z0, x1, y1, z1, m)` | 상자. 보이는 세 면(왼면 +y, 오른면 +x, 윗면)만 그린다 |
| `cbox(cx, cy, z, hx, hy, h, m)` | 가운데·반폭으로 주는 상자 |
| `gableY(x0, y0, x1, y1, z, h, roofC, wallM, o)` | 박공지붕(용마루가 y 방향) |
| `hipX(x0, y0, x1, y1, z, h, roofC, o)` | 모임지붕(정사각형이면 피라미드) |
| `cyl(cx, cy, z0, z1, r, m)` · `cone(cx, cy, z, h, r, m)` | 원기둥 · 원뿔 |
| `rectL(Y, x0, x1, z0, z1, fill)` · `rectR(X, y0, y1, z0, z1, fill)` | 왼면·오른면 위 사각형(창·문·띠) |
| `winsL` · `winsR` · `archL` · `archR` | 창 여러 개, 아치 문 |
| `onL(Y, x, z)` · `onR(X, y, z)` · `onT(x, y, z)` | 면 위에 평면 그림을 그리는 변환(`g(tf, …)`와 함께) |
| `solidD(tf, d, dx, dy, side, face)` | 평면 경로 d에 두께를 준 판(말풍선, 화살촉, 깃발) |
| `ribbon(tf, d, w, dx, dy, side, face)` | 선에 두께를 준 띠(화살표, 그래프 선, 탐지 상자) |
| `rbox(cx, cy, z0, z1, L, W, a, c)` | 돌린 상자 |
| `dashBox(...)` | 테두리만 점선인 상자(아직 오지 않은 것, 빠진 자리) |
| `shadow(x0, y0, x1, y1)` | 바닥 그림자(오른쪽 아래로) |
| `ln(d, c, w)` · `dot(x, y, z, r, fill)` · `seg(p, q, c, w)` · `at(x, y, z, inner)` | 선, 점, 선분, 그 자리로 옮기기 |

재료 `m`은 3톤 `{ t: 윗면, l: 왼면, r: 오른면 }`이다. `M.paper` · `M.paper2` · `M.stone` · `M.wood` · `M.glass` …, 포인트는 `N.acc`, 잉크는 `N.ink` · `N.soft`. 새 색은 `mat(V("roof-red"))`처럼 common.css 변수로 만든다.

## 색 규칙
- 몸통은 중립 3톤(paper · paper-2 · stone · icon-ink-soft · icon-ink).
- 포인트 `--icon-accent`(`ACC`, `N.acc`)는 **그 프로젝트에서 찾아낸 것/한 것 하나**에만 칠한다.
- 색 값을 직접 쓰지 않는다. common.css 변수만 쓴다.

## 그리는 순서
1. 장면 한 줄을 정한다: "무엇이 → 무엇으로 바뀌었나" 또는 "무엇을 찾아냈나". 포인트 하나를 고른다.
2. 뒤(−x, −y)에서 앞(+x, +y)으로, 아래에서 위로 그린다: `shadow` → 받침 → 뒤 물체 → 앞 물체 → 포인트 → `orgFlags`.
3. 함수는 `B["<프로젝트 id>"] = id => { let s = …; s += orgFlags(id, ...FOOT_L); return s; };` 모양으로, '장면 건물 예시' 절 아래에 더한다. 위에 장면 한 줄 주석을 단다.
4. 사용자 프로젝트와 맞지 않는 예시 장면(`bakery-forecast`, `tiny-translator`)은 지운다.

## 확인
- `PORT=3101 npm run dev`를 띄우고 `node scripts/check-village-overlap.mjs --port 3101 --size 1920x1080`(1280x720도). 탭마다 clean, 페이지 오류 0이 목표다. 간판이 포인트를 가리면 그림을 가운데로 옮긴다.
- 스크린샷: 마을(1920×1080, 1280×720)과 설명 페이지 `project.html?id=<id>` 머리 그림. 건물이 3×3 땅을 넘지 않고, 회관보다 커 보이지 않는지 본다.
- 끝나면 띄운 서버만 끈다.

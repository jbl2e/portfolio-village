/* 포트폴리오 마을 · 마을 화면 (index.html)
 * data.js(HOME · PROJECTS · AWARDS · PRESETS)를 읽어 하늘에 뜬 섬 위의 아이소메트릭 마을을 그린다.
 * 그림은 buildings.js(drawBuilding · drawHall · drawAward · drawProp)가, 간판 속 아이콘은 icons.js(drawIcon, 없어도 됨)가 맡고,
 * 이 파일은 땅·길·칸 배치·탭·간판·이름표·편집 모드 같은 배치와 상호작용을 맡는다.
 * 좌표는 buildings.js와 같다: 월드 (x, y, z) → 화면 (x − y, (x + y)/2 − z). 타일 (i, j)의 중심 = 월드 (36i, 36j).
 * 땅은 '은은한 바둑판': 풀·흙·돌 타일을 아주 작은 명도 차로 번갈아 깐다. 세기는 village.css의 --check 하나로 정한다.
 * 주소에 ?edit가 있을 때만 주인용 '배치 편집' 버튼이 나온다. 방문자 화면(?edit 없음)은 localStorage를 읽지 않는다.
 */
(function () {
  "use strict";

  const r1 = n => Math.round(n * 10) / 10;
  const iso = (x, y, z = 0) => [x - y, (x + y) / 2 - z];
  const pt = (x, y) => iso(x, y).map(r1).join(",");
  const K = (i, j) => i + "," + j;
  const cheb = (i, j) => Math.max(Math.abs(i), Math.abs(j));

  // ── 격자: 타일 한 칸 = 월드 36(화면 마름모 72×36) ──
  const T = 36, H = T / 2;
  const ts = (i, j) => iso(i * T, j * T);                     // 타일 중심의 화면 좌표
  const rectD = (i0, j0, i1, j1, g = 0) => {                  // 타일 사각형(i0..i1, j0..j1)의 path. g = 바깥으로 넓힐 양(월드)
    const x0 = i0 * T - H - g, x1 = i1 * T + H + g, y0 = j0 * T - H - g, y1 = j1 * T + H + g;
    return `M${pt(x0, y0)}L${pt(x1, y0)}L${pt(x1, y1)}L${pt(x0, y1)}Z`;
  };
  const sq = (cx, cy, h) => `M${pt(cx - h, cy - h)}L${pt(cx + h, cy - h)}L${pt(cx + h, cy + h)}L${pt(cx - h, cy + h)}Z`;   // 월드 정사각형
  const ISL = { rx: r1(540 * Math.SQRT2), ry: r1(500 / Math.SQRT2), cliff: 44 };   // 섬(화면 타원)
  const onIsland = (i, j, k = 0.9) => { const [x, y] = ts(i, j); return (x / (ISL.rx * k)) ** 2 + (y / (ISL.ry * k)) ** 2 < 1; };

  // ── 자리 ──
  // 구획: i 또는 j가 0이거나 |값|이 3, 7, 11(4로 나눠 3이 남는 수)인 줄이 길(또는 빈 줄)이고, 그 사이가 3×3 땅(중심 ±5, ±9, ±13)이다.
  // 회관 블록 = 타일 −2..2(5×5): 회관 그림 + 둘레 돌 광장. 둘레 고리 길은 max(|i|, |j|) = 3.
  // 회관 옆 띠(−3..3)에는 0 줄을 사이에 두고 땅 두 개(중심 ±2)가 붙는다. 건물은 3×3, 수상 장식물은 1×1.
  // 옛 7×7 격자에서 옮길 때는 회관에서 먼 쪽 좌표만 1칸 당겼다(옆 좌표는 그대로). 그래서 3열 바깥 두 칸(−6, 9) · (9, −6)은
  // 옆 땅(−2, 9) · (9, −2)과 한 줄(±4)을 띄운다. 붙이면 옆 건물 간판이 이 땅의 기관 깃발을 가린다.
  const HALL = 2;
  const isLine = c => c === 0 || Math.abs(c) % 4 === 3;
  // 직무 프리셋 order의 n번째 → SLOTS[n]. 앞 6칸이 회관 둘레(강조 구역 안)다. '내 배치'(mine)는 칸 좌표를 직접 갖는다.
  const SLOTS = [
    [2, 5], [5, 2], [-5, 2], [2, -5], [-5, -2], [-2, -5],      // 1열: 앞 2 · 옆 2 · 뒤 2
    [2, 9], [9, 2], [-9, 2], [2, -9],                          // 2열
    [-2, 9], [9, -2], [-6, 9], [9, -6],                        // 3열
  ];
  const ZONE = 6;                                              // 강조 구역 max(|i|, |j|) ≤ 6. 3×3 땅이 다 들어가면(중심 ≤ 5) 금빛
  const inZone = (i, j) => cheb(i, j) <= ZONE - 1;
  const AWARD_TILES = [[-3, 4], [-3, 6], [-1, 4], [-1, 6]];    // 수상 장식물 기본 자리: 회관 앞 구획(중심 (−2, 5))의 네 귀. (−1, 4)는 (2, 5) 건물의 왼쪽 간판에 가리기 쉬워 뒤로 미룬다
  const POND = [5, 5], GARDEN = [5, -2], AVENUE = { j0: 3, j1: 11 };   // 연못·꽃밭·현관 앞 큰길(고정)

  // order 순서대로 SLOTS 번호를 준다. order에 빠진 id는 남은 칸에 차례로 넣는다. → { id: 칸 번호 }
  function assign(order, ids) {
    const map = {};
    let next = 0;
    for (const id of order) if (ids.includes(id) && !(id in map) && next < SLOTS.length) map[id] = next++;
    for (const id of ids) if (!(id in map) && next < SLOTS.length) map[id] = next++;
    return map;
  }

  window.VILLAGE = { SLOTS, ZONE, assign };
  if (typeof document === "undefined" || !document.getElementById("village")) return;

  // ───────────────────────── 화면 ─────────────────────────
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.getElementById("village");
  const tip = document.getElementById("tip");
  const tabsEl = document.getElementById("tabs");
  const PROJECTS = window.PROJECTS || [], AWARDS = window.AWARDS || [], PRESETS = window.PRESETS || {};
  const ids = PROJECTS.map(p => p.id);
  const EDIT_OK = new URLSearchParams(location.search).has("edit");
  const reduceMotion = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const elt = (cls, html, attrs = {}) => {
    const g = document.createElementNS(NS, "g");
    g.setAttribute("class", cls);
    for (const k in attrs) g.setAttribute(k, attrs[k]);
    g.innerHTML = html;
    return g;
  };
  const fill = (d, f, extra = "") => `<path d="${d}" style="fill:${f};${extra}"/>`;
  const outlined = (d, f, w = 4) => fill(d, "var(--line)", `stroke:var(--line);stroke-width:${w};stroke-linejoin:round`) + fill(d, f);

  // 씨앗이 같으면 같은 그림이 나오는 난수(풀 무더기용)와 타일 해시(소품용)
  let seed = 20261212;
  const rand = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const hash = (i, j, s = 0) => { let h = Math.imul((i * 73856093) ^ (j * 19349663) ^ (s * 83492791), 0x5bd1e995); h ^= h >>> 15; h = Math.imul(h, 0x27d4eb2d); h ^= h >>> 13; return (h >>> 0) / 4294967296; };

  // ── 고정 땅 지도: 회관·연못·꽃밭·큰길·회관 둘레 고리 길. 건물과 장식물은 여기에 놓을 수 없다 ──
  const FIXED = new Map();
  const mark = (i0, j0, i1, j1, kind) => { for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) FIXED.set(K(i, j), kind); };
  mark(-HALL, -HALL, HALL, HALL, "hall");
  mark(POND[0] - 1, POND[1] - 1, POND[0] + 1, POND[1] + 1, "pond");
  mark(GARDEN[0] - 1, GARDEN[1] - 1, GARDEN[0] + 1, GARDEN[1] + 1, "garden");
  mark(0, AVENUE.j0, 0, AVENUE.j1, "avenue");
  for (let i = -HALL - 1; i <= HALL + 1; i++) for (let j = -HALL - 1; j <= HALL + 1; j++) if (cheb(i, j) === HALL + 1 && !FIXED.has(K(i, j))) FIXED.set(K(i, j), "ring");
  const NET0 = [...FIXED].filter(([, v]) => v === "ring" || v === "avenue").map(([k]) => k);
  // 기본 자리(SLOTS 땅 · 수상 자리)에는 풀 무더기를 심지 않는다
  const BASE = new Set(FIXED.keys());
  for (const [si, sj] of SLOTS) for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) BASE.add(K(si + a, sj + c));
  for (const [ai, aj] of AWARD_TILES) BASE.add(K(ai, aj));

  // ── 땅(고정): 섬, 바둑판 풀, 풀 무더기, 회관 광장, 고리 길·큰길 디딤돌, 연못 ──
  function groundSvg() {
    const { rx, ry, cliff: C } = ISL;
    const band = (t0, t1) => `M${-rx},${t0}A${rx},${ry} 0 0 0 ${rx},${t0}L${rx},${t1}A${rx},${ry} 0 0 1 ${-rx},${t1}Z`;
    let s = `<ellipse cx="0" cy="${C + 46}" rx="${rx * 0.9}" ry="${ry * 0.5}" style="fill:var(--line);opacity:.07"/>`;
    s += `<path d="${band(0, C)}" style="fill:url(#cliff);stroke:var(--line);stroke-width:1.6"/>`;
    for (const t of [20, 32]) s += `<path d="M${-rx + 6},${t}A${rx},${ry} 0 0 0 ${rx - 6},${t}" style="fill:none;stroke:var(--dirt-dark);stroke-width:1.4;stroke-dasharray:28 10 6 12;opacity:.8"/>`;
    s += `<path d="${band(0, 9)}" style="fill:var(--grass-edge);stroke:var(--line);stroke-width:1.6"/>`;
    s += `<ellipse cx="0" cy="0" rx="${rx}" ry="${ry}" style="fill:var(--grass-1);stroke:var(--line);stroke-width:1.6"/>`;
    // 바둑판: 홀수 타일을 --grass-alt로(가장자리 띠는 비운다)
    let d = "";
    for (let i = -17; i <= 17; i++) for (let j = -17; j <= 17; j++) if ((i + j) & 1 && onIsland(i, j, 1.03)) d += rectD(i, j, i, j, 0.4);
    s += `<g clip-path="url(#checkClip)">${fill(d, "var(--grass-alt)")}</g>`;
    s += `<ellipse cx="0" cy="-4" rx="${rx - 14}" ry="${ry - 9}" style="fill:none;stroke:color-mix(in srgb, var(--grass-1), white 35%);stroke-width:3;opacity:.6"/>`;
    // 풀 무더기(타일 중심 근처)
    let tufts = "";
    for (let n = 0, tries = 0; n < 50 && tries < 300; tries++) {
      const ang = rand() * Math.PI * 2, k = Math.sqrt(rand()) * 0.93;
      const sx = ISL.rx * k * Math.cos(ang), sy = ISL.ry * k * Math.sin(ang);
      const ti = Math.round((sy + sx / 2) / T), tj = Math.round((sy - sx / 2) / T);
      const jx = (rand() - 0.5) * 20, jy = (rand() - 0.5) * 20;
      if (BASE.has(K(ti, tj))) continue;
      const [x, y] = ts(ti, tj).map((v, q) => r1(v + (q ? jy : jx)));
      tufts += `M${x - 3.5},${y}L${x - 1.5},${y - 4.5}L${x},${y}M${x + 1},${y}L${x + 3.5},${y - 3.5}`;
      n++;
    }
    s += `<path d="${tufts}" style="fill:none;stroke:var(--grass-2);stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round"/>`;
    // 회관 광장: 돌 바둑판
    let a = "";
    for (let i = -HALL; i <= HALL; i++) for (let j = -HALL; j <= HALL; j++) if ((i + j) & 1) a += rectD(i, j, i, j, 0.5);
    s += outlined(rectD(-HALL, -HALL, HALL, HALL), "var(--stone)") + fill(a, "var(--stone-alt)");
    // 고리 길과 큰길: 디딤돌
    let r = "", r2 = "";
    for (const k of NET0) {
      const [i, j] = k.split(",").map(Number);
      if (FIXED.get(k) === "ring") (i + j) & 1 ? (r2 += sq(i * T, j * T, 14)) : (r += sq(i * T, j * T, 14));
      else (j & 1) ? (r2 += sq(0, j * T, 16.5)) : (r += sq(0, j * T, 16.5));
    }
    s += outlined(r + r2, "var(--stone)", 3) + fill(r2, "var(--stone-alt)");
    // 연못
    const cx = POND[0] * T, cy = POND[1] * T, [px, py] = iso(cx, cy);
    s += outlined(sq(cx, cy, 50), "var(--stone)", 3);
    s += `<path d="${sq(cx, cy, 42)}" transform="translate(0 1.5)" style="fill:var(--water);stroke:var(--line);stroke-width:1.2"/>`;
    s += `<path d="M${px - 40},${py - 6}h18M${px + 12},${py + 10}h22M${px - 10},${py + 20}h10" style="stroke:color-mix(in srgb, var(--water), white 60%);stroke-width:2;stroke-linecap:round"/>`;
    for (const [dx, dy, rr] of [[-24, 8, 7], [30, -8, 6], [6, -12, 5]]) s += `<path d="M${px + dx},${py + dy}m${rr},0a${rr},${rr / 2} 0 1 1 -2,-2.5L${px + dx},${py + dy}Z" style="fill:var(--roof-green);stroke:var(--line);stroke-width:1"/>`;
    return s;
  }

  // ── 구름 ──
  function cloudsSvg() {
    const spec = [[-380, 0.9, 150, -20], [-300, 1.2, 190, -120], [-250, 0.75, 130, -70], [330, 1.1, 170, -40], [395, 0.8, 140, -100], [-415, 0.6, 120, -5]];
    return spec.map(([y, k, dur, delay]) =>
      `<g transform="translate(0 ${y}) scale(${k})"><g class="cloud" style="--dur:${dur}s;--delay:${delay}s">` +
      `<ellipse cx="0" cy="10" rx="70" ry="14" style="fill:color-mix(in srgb, var(--sky), var(--paper) 55%)"/>` +
      `<circle cx="-36" cy="0" r="22" style="fill:var(--paper)"/><circle cx="-4" cy="-14" r="30" style="fill:var(--paper)"/>` +
      `<circle cx="32" cy="-4" r="24" style="fill:var(--paper)"/><circle cx="52" cy="6" r="14" style="fill:var(--paper)"/>` +
      `<rect x="-58" y="0" width="122" height="14" rx="7" style="fill:var(--paper)"/></g></g>`).join("");
  }

  // ── 간판: 땅 왼쪽(−100, +2) 또는 오른쪽(+100, +2) 모서리 두 자리만 쓴다(건물 세션과 맞춘 계약) ──
  // 기둥은 건물 안에서 깊이 정렬되고, 판·아이콘·이름표는 맨 위 층(.signs)에 따로 둬서 앞 건물 지붕·깃발에 가리지 않는다.
  // 판 크기는 1920×1080 전체 화면에서 아이콘이 약 60px로 보이게 정했다(1280×720에서는 약 40px).
  const SIGN_X = 100, SIGN_ICON = 50, POST = 44, BOARD = { w: 70, h: 64, r: 14, inset: 5 };
  const BOARD_TOP = 2 + 3 - POST - BOARD.h, TAG_TOP = 2 + 3 - POST;   // 건물 원점 기준 판 윗변(−103)과 이름표 윗변(−39)
  const postSvg = () => `<rect x="-2.3" y="${-POST}" width="4.6" height="${POST}" style="fill:var(--wood)"/>` +
    `<rect x="0" y="${-POST}" width="2.3" height="${POST}" style="fill:var(--wood-dark);opacity:.55"/>` +
    `<rect x="-2.3" y="${-POST}" width="4.6" height="${POST}" style="fill:none;stroke:var(--line);stroke-width:1.2"/>`;
  function signSvg(id) {
    const icon = typeof window.drawIcon === "function" ? window.drawIcon(id) : "";
    const top = -POST - BOARD.h + 3, k = SIGN_ICON / 64;
    return `<rect x="${-BOARD.w / 2 + 2}" y="${top + 3}" width="${BOARD.w}" height="${BOARD.h}" rx="${BOARD.r}" style="fill:var(--line);opacity:.2"/>` +
      `<rect class="sign-board" x="${-BOARD.w / 2}" y="${top}" width="${BOARD.w}" height="${BOARD.h}" rx="${BOARD.r}" style="fill:var(--wood);stroke:var(--line);stroke-width:1.4"/>` +
      `<rect x="${-BOARD.w / 2 + BOARD.inset}" y="${top + BOARD.inset}" width="${BOARD.w - BOARD.inset * 2}" height="${BOARD.h - BOARD.inset * 2}" rx="${BOARD.r - BOARD.inset + 1}" style="fill:var(--paper);stroke:var(--line);stroke-width:1"/>` +
      (icon ? `<g class="sign-icon" transform="translate(${-SIGN_ICON / 2} ${top + BOARD.h / 2 - SIGN_ICON / 2}) scale(${k})">${icon}</g>` : "");
  }

  // ── 이름표: 간판 판 바로 아래 작은 알약 ──
  // 글자 폭을 재서 알약 폭을 맞춘다. 영문·숫자는 0.55자로 쳐서 10자를 넘으면,
  // 띄어쓰기 중 두 줄 길이가 가장 비슷해지는 곳에서 두 줄로 나눈다. 띄어쓰기가 없으면 한 줄로 둔다.
  const TAG = { font: 14, line: 16, padX: 9, padY: 3, wrap: 10, minPx: 8 };
  const textLen = s => [...s].reduce((n, c) => n + (c.charCodeAt(0) < 128 ? 0.55 : 1), 0);
  function tagLines(s) {
    let best = [s];
    if (textLen(s) <= TAG.wrap) return best;
    for (let i = s.indexOf(" "), m = Infinity; i > 0; i = s.indexOf(" ", i + 1)) {
      const a = s.slice(0, i), b = s.slice(i + 1), k = Math.max(textLen(a), textLen(b));
      if (k < m) { m = k; best = [a, b]; }
    }
    return best;
  }
  function tagSvg(label) {
    const lines = tagLines(label), h = lines.length * TAG.line + TAG.padY * 2;
    const tspans = lines.map((l, i) => `<tspan x="0" y="${r1(TAG.padY + TAG.line * i + TAG.line / 2 + TAG.font * 0.36)}"></tspan>`).join("");
    return `<g class="name-tag" transform="translate(0 ${3 - POST})" aria-hidden="true">` +
      `<rect class="name-tag-shadow" x="-40" y="2" width="80" height="${h}" rx="${Math.min(h, 22) / 2}"/>` +
      `<rect class="name-tag-pill" x="-40" y="0" width="80" height="${h}" rx="${Math.min(h, 22) / 2}"/>` +
      `<text class="name-tag-text" text-anchor="middle">${tspans}</text></g>`;
  }
  function fitTags() {
    for (const b of buildings) {
      const tag = b.sign.querySelector(".name-tag"), w = tag.querySelector("text").getBBox().width + TAG.padX * 2;
      if (!w || w === TAG.padX * 2) continue;   // 숨은 건물은 잴 수 없다
      for (const r of tag.querySelectorAll("rect")) { r.setAttribute("x", r1(-w / 2)); r.setAttribute("width", r1(w)); }
      b.tagW = w;
    }
  }
  // 화면이 작아 글자가 TAG.minPx보다 작게 보이면 이름표를 숨긴다(뭉개진 글자는 읽히지 않고 건물만 가린다)
  const toggleTags = () => { const m = svg.getScreenCTM(); svg.classList.toggle("tags-off", !!m && m.a * TAG.font < TAG.minPx); };

  // ── 말풍선 ──
  let editing = false, drag = null;
  function showTip(target, title, text, badge) {
    tip.replaceChildren();
    const h = document.createElement("div"); h.className = "tip-name"; h.textContent = title;
    if (badge) { const b = document.createElement("span"); b.className = "tip-badge"; b.textContent = badge; h.append(b); }
    tip.append(h);
    if (text) { const p = document.createElement("div"); p.className = "tip-text"; p.textContent = text; tip.append(p); }
    const art = target.querySelector(".b-art") || target, r = art.getBoundingClientRect();
    tip.classList.add("show");
    const tw = tip.offsetWidth, th = tip.offsetHeight, below = r.top - th - 14 < 64;
    const x = Math.max(tw / 2 + 8, Math.min(innerWidth - tw / 2 - 8, r.left + r.width / 2));
    tip.classList.toggle("below", below);
    tip.style.left = `${x}px`;
    tip.style.top = `${below ? r.bottom + 12 : r.top - 12}px`;
  }
  const hideTip = () => tip.classList.remove("show");
  // targets: 마우스를 받는 요소들(건물과 그 간판), owner: 초점을 받고 말풍선이 붙는 요소
  function interactive(targets, owner, getTip, href) {
    const on = () => { if (drag) return; targets.forEach(t => t.classList.add("is-hover")); showTip(owner, ...getTip()); };
    const off = () => { targets.forEach(t => t.classList.remove("is-hover")); hideTip(); };
    for (const t of targets) { t.addEventListener("mouseenter", on); t.addEventListener("mouseleave", off); }
    owner.addEventListener("focus", on);
    owner.addEventListener("blur", off);
    if (!href) return;
    for (const t of targets) t.addEventListener("click", () => { if (!editing) location.href = href; });
    owner.addEventListener("keydown", e => { if (e.key === "Enter" && !editing) { e.preventDefault(); location.href = href; } });
  }

  // ── 물체(깊이 정렬)와 간판 층 ──
  const objects = [];         // { el, depth }
  const objLayer = elt("objects", "");
  const signLayer = elt("signs", "");

  // ── 건물 ──
  // demo.label이 있으면 배지에 그 문구를, 없으면 "체험 가능"을 쓴다.
  const demoLabel = p => !p.demo ? "" : (p.demo.type === "page" || (p.demo.type === "link" && p.demo.href)) ? (p.demo.label || "체험 가능") : "";
  const buildings = PROJECTS.map(p => {
    const badge = demoLabel(p), label = p.short || p.name, lines = tagLines(label);
    const el = elt("bldg", "", { tabindex: "0", role: "link", "aria-label": `${p.name}. ${p.oneLiner}${badge ? ` (${badge})` : ""}`, "data-id": p.id });
    el.innerHTML = `<ellipse class="drag-shadow" cx="6" cy="4" rx="96" ry="44"/><g class="hop"><g class="lift">` +
      `<g class="glow"><ellipse rx="118" ry="60" style="fill:url(#glow)"/><path d="${sq(0, 0, 52)}" style="fill:none;stroke:var(--gold);stroke-width:2.6;stroke-linejoin:round"/></g>` +
      `<path class="focus-ring" d="${sq(0, 0, 50)}" style="fill:none;stroke:var(--accent);stroke-width:3;stroke-dasharray:10 6"/>` +
      window.drawBuilding(p.id) +
      `<g class="sign-post">${postSvg()}</g>` +
      `<g class="rank-flag">${window.drawProp("flag")}</g>` +
      `</g></g>`;
    const sign = elt("sign", `<g class="hop"><g class="lift">${signSvg(p.id)}${tagSvg(label)}</g></g>`, { "data-id": p.id, "aria-hidden": "true" });
    sign.querySelectorAll(".name-tag-text tspan").forEach((t, i) => { t.textContent = lines[i]; });
    interactive([el, sign], el, () => [p.name, p.oneLiner, badge], `/project.html?id=${encodeURIComponent(p.id)}`);
    const b = { kind: "b", r: 1, id: p.id, el, sign, els: [el, sign], post: el.querySelector(".sign-post"), flag: el.querySelector(".rank-flag"),
      at: null, side: -1, depth: 0, flags: [], tagW: Math.max(...lines.map(textLen)) * TAG.font + TAG.padX * 2, tagH: lines.length * TAG.line + TAG.padY * 2 };
    objects.push(b);
    return b;
  });

  // ── 회관과 수상 장식물 ──
  // 회관 이름·소개는 data.js HOME에서 읽는다. HOME.href가 있을 때만 누르면 그 주소로 간다.
  const HOME = window.HOME || {}, homeName = HOME.name || "마을 회관", homeHref = HOME.href || "";
  const hall = elt(`hall${homeHref ? " is-link" : ""}`, window.drawHall(), Object.assign({ "aria-label": `${homeName} (마을 회관). ${HOME.tagline || ""}` }, homeHref ? { tabindex: "0", role: "link" } : { role: "img" }));
  interactive([hall], hall, () => [homeName, HOME.tagline || "", ""], homeHref);
  objects.push({ el: hall, depth: 0 });
  const kinds = ["statue", "monument"];
  const awards = [...AWARDS].sort((a, b) => kinds.indexOf(a.kind) - kinds.indexOf(b.kind)).map(a => {
    const link = a.projectId && ids.includes(a.projectId) ? `/project.html?id=${encodeURIComponent(a.projectId)}` : "";
    const attrs = { "aria-label": `${a.name}. ${a.detail}`, "data-id": a.id };
    Object.assign(attrs, link ? { tabindex: "0", role: "link" } : { role: "img" });
    const el = elt(`award${link ? " is-link" : ""}`, `<ellipse class="drag-shadow" cx="3" cy="3" rx="26" ry="13"/><g class="hop"><g class="lift">${window.drawAward(a.kind)}</g></g>`, attrs);
    interactive([el], el, () => [a.name, a.detail, ""], link);
    const o = { kind: "a", r: 0, id: a.id, el, els: [el], at: null, depth: 0 };
    objects.push(o);
    return o;
  });

  // ── 소품: 고정(광장·큰길 가로등, 꽃밭)과 타일 중심에 앉는 나무·덤불·꽃 ──
  // 나무·덤불은 한 번만 심고, 배치가 바뀔 때마다 건물 땅·길·간판 앞·건물 앞을 가리는 것만 숨긴다.
  const props = [];           // { el, i, j, tall }
  function addProp(kind, x, y, size, tile) {
    const [sx, sy] = iso(x, y).map(r1);
    const el = elt("prop", window.drawProp(kind, size), { transform: `translate(${sx} ${sy})`, "aria-hidden": "true" });
    objects.push({ el, depth: x + y });
    if (tile) props.push({ el, i: tile[0], j: tile[1], tall: kind === "tree" || kind === "pine" });
  }
  function placeProps() {
    for (const [i, j] of [[-HALL, -HALL], [HALL, -HALL], [-HALL, HALL], [HALL, HALL]]) addProp("lamp", i * T, j * T);
    for (let j = AVENUE.j0 + 2; j <= AVENUE.j1; j += 4) for (const s of [-1, 1]) addProp("lamp", s * 15, j * T);
    const gx = GARDEN[0] * T, gy = GARDEN[1] * T, h = 50;
    addProp("fence-y", gx - h, gy, h * 2); addProp("fence-x", gx, gy - h, h * 2);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) addProp("flowers", gx + i * 30, gy + j * 30);
    addProp("fence-x", gx, gy + h, h * 2); addProp("fence-y", gx + h, gy, h * 2);
    for (let i = -16; i <= 16; i++) for (let j = -16; j <= 16; j++) {
      if (FIXED.has(K(i, j)) || !onIsland(i, j, 0.95)) continue;
      const [x, y] = ts(i, j), r = hash(i, j, 4), atRim = Math.hypot(x / ISL.rx, y / ISL.ry) > 0.8;
      let kind = null;
      if (atRim && r < 0.55) kind = y > 150 ? (r < 0.275 ? "bush" : "flowers") : (hash(i, j, 6) < 0.5 ? "pine" : "tree");
      else if (!atRim && r < 0.24) kind = ["tree", "bush", "flowers", "flowers", "rock", "pine"][Math.floor(hash(i, j, 8) * 6)];
      if (kind) addProp(kind, i * T, j * T, undefined, [i, j]);
    }
  }
  function updateProps(occ, paths) {
    const placed = buildings.filter(b => pos.cells[b.id]).map(b => { const [x, y] = ts(...pos.cells[b.id]); return { x, y, cx: x + b.side * SIGN_X }; });
    for (const p of props) {
      const k = K(p.i, p.j), [sx, sy] = ts(p.i, p.j), h = p.tall ? 44 : 14, w = p.tall ? 15 : 10;
      let off = occ.has(k) || paths.has(k);
      for (const b of placed) {
        if (off) break;
        off = (sx + w > b.cx - 80 && sx - w < b.cx + 80 && sy > b.y - 112 && sy - h < b.y + 6) ||          // 간판 앞
          (p.tall && Math.abs(sx - b.x) < 105 && sy > b.y && sy - b.y < 110);                                   // 키 큰 나무가 건물 앞
      }
      if (p.tall && Math.abs(sx) < 190 && sy > 0 && sy < 150) off = true;                                     // 회관 앞
      p.el.classList.toggle("off", off);
    }
  }

  // ── 배치 ──
  // 배치 = { cells: { 프로젝트 id: [i, j] }, awards: { 수상 id: [i, j] } }. complete()가 빠지거나 겹치는 것을 기본 자리로 채운다.
  const isPair = c => Array.isArray(c) && Number.isInteger(c[0]) && Number.isInteger(c[1]);
  function complete(src) {
    const out = { cells: {}, awards: {} }, used = new Set();
    const fits = (r, i, j) => { for (let a = -r; a <= r; a++) for (let c = -r; c <= r; c++) if (FIXED.has(K(i + a, j + c)) || used.has(K(i + a, j + c)) || !onIsland(i + a, j + c)) return false; return true; };
    const take = (o, list, c) => { for (let a = -o.r; a <= o.r; a++) for (let d = -o.r; d <= o.r; d++) used.add(K(c[0] + a, c[1] + d)); list[o.id] = [c[0], c[1]]; };
    const given = [[buildings, out.cells, (src && src.cells) || {}], [awards, out.awards, (src && src.awards) || {}]];
    for (const [items, list, from] of given) for (const o of items) { const c = from[o.id]; if (isPair(c) && fits(o.r, c[0], c[1])) take(o, list, c); }
    for (const [items, list, spots] of [[buildings, out.cells, SLOTS], [awards, out.awards, AWARD_TILES]]) {
      for (const o of items) if (!list[o.id]) { const c = spots.find(([i, j]) => fits(o.r, i, j)); if (c) take(o, list, c); }
    }
    return out;
  }
  function presetLayout(key) {
    const order = assign(PRESETS[key].order || [], ids), cells = {}, aw = {};
    for (const id in order) cells[id] = SLOTS[order[id]];
    awards.forEach((a, k) => { if (AWARD_TILES[k]) aw[a.id] = AWARD_TILES[k]; });
    return complete({ cells, awards: aw });
  }

  // 편집 중 고친 '내 배치'는 ?edit일 때만 이 브라우저에 남긴다(방문자 화면은 읽지도 쓰지도 않는다)
  const DRAFT_KEY = "village-mine-draft-v2";                   // v2: 광장 5×5 격자(옛 7×7 격자 초안은 읽지 않는다)
  const readDraft = () => { try { return JSON.parse(localStorage.getItem(DRAFT_KEY)); } catch { return null; } };
  const saveDraft = () => { try { localStorage.setItem(DRAFT_KEY, JSON.stringify(mine)); } catch { /* 저장소를 못 쓰면 이번 화면에서만 유지 */ } };
  let mine = complete((EDIT_OK && readDraft()) || PRESETS.mine);
  let current = "", pos = mine;

  // 지금 배치의 땅 지도(고정 + 건물 3×3 + 수상 1×1). skip = 들어 올린 것
  function occupancy(skip) {
    const occ = new Map(FIXED);
    for (const o of [...buildings, ...awards]) {
      const c = (o.kind === "b" ? pos.cells : pos.awards)[o.id];
      if (!c || o.id === skip) continue;
      for (let a = -o.r; a <= o.r; a++) for (let d = -o.r; d <= o.r; d++) occ.set(K(c[0] + a, c[1] + d), o.id);
    }
    return occ;
  }

  // ── 길: 고정 길망(회관 둘레 고리 + 큰길)에서 건물마다 가장 가까운 길까지 격자를 따라 잇는다(직각으로만 꺾임) ──
  const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  function connect(occ, skip) {
    const net = new Set(NET0), paths = new Set();
    const blocked = (i, j) => { const o = occ.get(K(i, j)); return (o && o !== "ring" && o !== "avenue") || !onIsland(i, j); };
    const lots = buildings.filter(b => pos.cells[b.id] && b.id !== skip).map(b => pos.cells[b.id]).sort((a, c) => cheb(...a) - cheb(...c));
    for (const [bi, bj] of lots) {
      const src = [];
      DIRS.forEach(([dx, dy], d) => { for (let t = -1; t <= 1; t++) src.push({ i: bi + 2 * dx + (dx ? 0 : t), j: bj + 2 * dy + (dy ? 0 : t), d: (d + 2) % 4 }); });
      if (src.some(s => net.has(K(s.i, s.j)))) continue;
      const dist = new Map(), prev = new Map(), heap = [];
      const push = (s, c) => { heap.push([c, s]); let k = heap.length - 1; while (k) { const m = (k - 1) >> 1; if (heap[m][0] <= heap[k][0]) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } };
      const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
      for (const s of src) if (!blocked(s.i, s.j)) { dist.set(K(s.i, s.j) + "," + s.d, 0); push(s, 0); }
      while (heap.length) {
        const [c, s] = pop(), sk = K(s.i, s.j) + "," + s.d;
        if (c > dist.get(sk)) continue;
        if (net.has(K(s.i, s.j))) {    // 길망에 닿았다: 거꾸로 따라가며 새 길을 적는다
          for (let k = prev.get(sk); k; k = prev.get(k)) { const t = k.split(",").slice(0, 2).join(","); paths.add(t); net.add(t); }
          break;
        }
        DIRS.forEach(([dx, dy], d) => {
          const ni = s.i + dx, nj = s.j + dy;
          if (blocked(ni, nj)) return;
          const nk = K(ni, nj) + "," + d;
          const nc = c + (net.has(K(ni, nj)) ? 0.3 : (isLine(ni) || isLine(nj)) ? 1 : 1.6) + (d !== s.d ? 0.7 : 0);
          if (nc < (dist.has(nk) ? dist.get(nk) : Infinity)) { dist.set(nk, nc); prev.set(nk, sk); push({ i: ni, j: nj, d }, nc); }
        });
      }
    }
    return paths;
  }

  // ── 땅(배치에 따라 바뀜): 연결 길 디딤돌, 건물 땅(흙 바둑판), 수상 장식물 돌판 ──
  const liveGround = elt("ground-live", "", { "aria-hidden": "true" });
  function drawGround(paths, skip) {
    let s = "", d = "", d2 = "";
    for (const k of paths) { const [i, j] = k.split(",").map(Number); (i + j) & 1 ? (d2 += sq(i * T, j * T, 14)) : (d += sq(i * T, j * T, 14)); }
    if (d + d2) s += outlined(d + d2, "var(--stone)", 3) + fill(d2, "var(--stone-alt)");
    let lots = "", alt = "";
    for (const b of buildings) {
      const c = pos.cells[b.id];
      if (!c || b.id === skip) continue;
      lots += rectD(c[0] - 1, c[1] - 1, c[0] + 1, c[1] + 1);
      for (let a = -1; a <= 1; a++) for (let e = -1; e <= 1; e++) if ((a + e) & 1) alt += rectD(c[0] + a, c[1] + e, c[0] + a, c[1] + e, 0.5);
    }
    if (lots) s += outlined(lots, "var(--dirt-pad)", 3.5) + fill(alt, "var(--dirt-alt)");
    const ad = awards.filter(a => pos.awards[a.id] && a.id !== skip).map(a => sq(pos.awards[a.id][0] * T, pos.awards[a.id][1] * T, 15)).join("");
    if (ad) s += outlined(ad, "var(--stone-alt)", 3);
    liveGround.innerHTML = s;
  }

  // ── 간판 쪽 고르기 ──
  // 기본은 화면 절반 규칙(화면 왼쪽 절반의 건물은 왼쪽, 오른쪽 절반은 오른쪽 = 바깥쪽)이다.
  // 그 자리의 판·이름표가 다른 건물의 판·이름표나 기관 깃발(.org-flag)과 겹치거나, 반대쪽으로 가는 금빛 깃발이 기관 깃발을 가리면,
  // 겹침이 줄어들 때만 그 건물 하나를 반대쪽으로 바꾼다. 겹침이 같으면 회관 그림을 덜 덮는 쪽을 고른다. 그래도 금빛 깃발이 남의 기관 깃발을 가리면 그 금빛 깃발만 숨긴다(금빛 바닥은 남는다).
  let hallBox = [0, 0, 0, 0];
  const overlap = (a, c) => Math.max(0, Math.min(a[2], c[2]) - Math.max(a[0], c[0])) * Math.max(0, Math.min(a[3], c[3]) - Math.max(a[1], c[1]));
  function chooseSides() {
    const list = buildings.filter(b => pos.cells[b.id]);
    const at = b => ts(...pos.cells[b.id]);
    const signRects = (b, s) => { const [x, y] = at(b), cx = x + s * SIGN_X; return [[cx - BOARD.w / 2, y + BOARD_TOP, cx + BOARD.w / 2, y + TAG_TOP], [cx - b.tagW / 2, y + TAG_TOP, cx + b.tagW / 2, y + TAG_TOP + b.tagH]]; };
    const flagRects = b => { const [x, y] = at(b); return b.flags.map(f => [x + f[0], y + f[1], x + f[2], y + f[3]]); };
    const rankRect = (b, s) => { const [x, y] = at(b), fx = x - s * SIGN_X; return [fx - (s > 0 ? 22 : 2), y - 47, fx + (s < 0 ? 22 : 2), y]; };   // 금빛 깃발(간판 반대쪽)
    const cost = (b, s) => {   // [남과 겹침, 회관 덮음]
      let n = 0, h = 0;
      const own = signRects(b, s), rank = inZone(...pos.cells[b.id]) ? rankRect(b, s) : null;
      for (const a of own) h += overlap(a, hallBox);
      for (const c of list) {
        if (c === b) continue;
        for (const o of [...signRects(c, c.side), ...flagRects(c)]) for (const a of own) n += overlap(a, o);
        if (rank) for (const f of flagRects(c)) n += overlap(rank, f);
      }
      return [n, h];
    };
    const better = (b, s) => { const [n1, h1] = cost(b, s), [n0, h0] = cost(b, -s); return n1 + 1 < n0 || (Math.abs(n1 - n0) <= 1 && h1 + 1 < h0); };
    for (const b of list) b.side = pos.cells[b.id][0] - pos.cells[b.id][1] > 0 ? 1 : -1;
    for (let pass = 0; pass < 4; pass++) {
      let changed = false;
      for (const b of list) if (better(b, -b.side)) { b.side = -b.side; changed = true; }
      if (!changed) break;
    }
    for (const b of list) b.rankOff = inZone(...pos.cells[b.id]) && list.some(c => c !== b && flagRects(c).some(f => overlap(rankRect(b, b.side), f) > 0));
  }

  // 건물(과 간판)·수상 장식물을 칸 (i, j)에 놓는다. 이동은 CSS transition이 맡는다.
  function setAt(o, i, j) {
    const [x, y] = ts(i, j);
    o.el.style.transform = `translate(${r1(x)}px, ${r1(y)}px)`;
    if (o.kind !== "b") return;
    o.sign.style.transform = `translate(${r1(x + o.side * SIGN_X)}px, ${r1(y + 2)}px)`;
    o.post.setAttribute("transform", `translate(${o.side * SIGN_X} 2)`);
    o.flag.setAttribute("transform", o.side > 0 ? `translate(${-SIGN_X} 0) scale(-1 1)` : `translate(${SIGN_X} 0)`);
    o.flag.style.display = o.rankOff && !drag ? "none" : "";
  }
  const sortObjects = () => {
    objects.sort((a, b) => a.depth - b.depth).forEach(o => objLayer.appendChild(o.el));
    buildings.slice().sort((a, b) => a.depth - b.depth).forEach(b => signLayer.appendChild(b.sign));
  };

  // 지금 배치(pos)대로 땅·길·간판·깊이·소품을 다시 맞춘다. animate = 탭을 바꿀 때처럼 깡충 뛰며 옮겨 간다.
  function render(animate) {
    const occ = occupancy(), paths = connect(occ);
    drawGround(paths);
    chooseSides();
    for (const o of [...buildings, ...awards]) { const c = (o.kind === "b" ? pos.cells : pos.awards)[o.id]; o.depth = c ? (c[0] + c[1]) * T : 0; }
    sortObjects();
    objLayer.getBoundingClientRect();   // 옛 위치를 확정한 뒤에 새 위치로 옮겨야 전환이 일어난다
    for (const o of [...buildings, ...awards]) {
      const c = (o.kind === "b" ? pos.cells : pos.awards)[o.id];
      o.els.forEach(el => { el.style.display = c ? "" : "none"; });
      if (!c) { o.at = null; continue; }
      const k = SLOTS.findIndex(s => s[0] === c[0] && s[1] === c[1]);
      const delay = animate ? `${(k < 0 ? SLOTS.length : k) * 32}ms` : "0ms";
      const moved = !o.at || o.at[0] !== c[0] || o.at[1] !== c[1];
      o.els.forEach(el => { el.style.transitionDelay = delay; });
      setAt(o, c[0], c[1]);
      if (o.kind === "b") o.els.forEach(el => el.classList.toggle("is-top", inZone(c[0], c[1])));
      if (animate && moved && o.at && !reduceMotion) {
        for (const el of o.els) {
          const hop = el.querySelector(".hop");
          el.classList.remove("hopping");
          hop.getBoundingClientRect();
          hop.style.animationDelay = delay;
          el.classList.add("hopping");
        }
      }
      o.at = [c[0], c[1]];
    }
    updateProps(occ, paths);
    drawEdit();
  }

  function applyLayout(key, animate) {
    current = key;
    pos = key === "mine" ? mine : presetLayout(key);
    render(animate);
    for (const btn of tabsEl.querySelectorAll("button")) btn.setAttribute("aria-pressed", String(btn.dataset.key === key));
  }
  function selectTab(key) {
    if (key === current) return;
    hideTip();
    applyLayout(key, true);
    const q = new URLSearchParams(location.search);
    q.set("layout", key);
    history.replaceState(null, "", `${location.pathname}?${q}${location.hash}`);
  }

  // ───────────────────────── 편집 모드(?edit) ─────────────────────────
  // 건물과 수상 장식물을 끌어서 칸에 맞춰 놓는다. 회관·연못·꽃밭·큰길·고리 길과 다른 것에 겹치거나 섬 밖이면 빨강이고,
  // 놓으면 제자리로 돌아간다. 놓을 때마다 길을 다시 잇고 금빛을 자리로 다시 정한다.
  const editLive = elt("edit-live", "");
  const editChip = elt("edit-chip", "");
  function chip(x, y, text, color) {
    const w = [...text].length * 13.4 + 26;
    return `<g transform="translate(${r1(x)} ${r1(y)})"><rect x="${r1(-w / 2 + 2)}" y="3" width="${r1(w)}" height="28" rx="14" style="fill:var(--line);opacity:.25"/>` +
      `<rect x="${r1(-w / 2)}" y="0" width="${r1(w)}" height="28" rx="14" style="fill:${color};stroke:var(--line);stroke-width:2"/>` +
      `<text class="chip-text" x="0" y="19.5" text-anchor="middle">${text}</text></g>`;
  }
  function drawEdit() {
    if (!EDIT_OK) return;
    const skip = drag && drag.item.id;
    let foot = "";
    for (const o of [...buildings, ...awards]) {
      const c = (o.kind === "b" ? pos.cells : pos.awards)[o.id];
      if (c && o.id !== skip) foot += rectD(c[0] - o.r, c[1] - o.r, c[0] + o.r, c[1] + o.r);
    }
    let s = foot ? `<path d="${foot}" style="fill:color-mix(in srgb, var(--paper), transparent 82%);stroke:var(--paper);stroke-width:1.6;opacity:.85"/>` : "", c = "";
    if (drag) {
      const { item: { r }, from: [fi, fj], at: [i, j], bad } = drag, ok = !bad.size;
      s += `<path d="${rectD(fi - r, fj - r, fi + r, fj + r)}" style="fill:color-mix(in srgb, var(--paper), transparent 55%);stroke:var(--paper);stroke-width:2.8;stroke-dasharray:9 6"/>`;
      for (let a = -r; a <= r; a++) for (let e = -r; e <= r; e++) {
        const f = ok ? "color-mix(in srgb, var(--ok), transparent 28%)" : bad.has(K(i + a, j + e)) ? "color-mix(in srgb, var(--danger), transparent 22%)" : "color-mix(in srgb, var(--danger), transparent 62%)";
        s += `<path d="${rectD(i + a, j + e, i + a, j + e, -1.5)}" style="fill:${f};stroke:var(--paper);stroke-width:1.4"/>`;
      }
      s += `<path d="${rectD(i - r, j - r, i + r, j + r)}" style="fill:none;stroke:${ok ? "var(--ok)" : "var(--danger)"};stroke-width:3.2;stroke-linejoin:round"/>`;
      const [x, y] = ts(i, j), offIsland = [...bad].some(k => !onIsland(...k.split(",").map(Number)));
      c = chip(x, y + (r ? 60 : 28), ok ? "놓을 수 있음" : offIsland ? "섬 밖이라 놓을 수 없음" : "겹쳐서 놓을 수 없음", ok ? "var(--ok)" : "var(--danger)");
    }
    editLive.innerHTML = s;
    editChip.innerHTML = c;
  }
  function editLayers() {
    let grid = "";
    for (let k = -17; k <= 17; k++) { const c = k * T - H; grid += `M${pt(c, -17 * T)}L${pt(c, 17 * T)}M${pt(-17 * T, c)}L${pt(17 * T, c)}`; }
    const zc = ZONE * T + H, y = r1(-zc - 34), w = 196;
    const under = elt("edit-under", `<g clip-path="url(#topClip)"><path d="${grid}" style="fill:none;stroke:var(--tile-line);stroke-width:1.2"/></g>` +
      `<path d="${sq(0, 0, zc)}" style="fill:color-mix(in srgb, var(--gold), transparent 88%);stroke:var(--gold-dark);stroke-width:2.4;stroke-dasharray:12 7;stroke-linejoin:round"/>`, { "aria-hidden": "true" });
    under.append(editLive);
    const over = elt("edit-over", `<g transform="translate(0 ${y})"><rect x="${-w / 2}" y="0" width="${w}" height="26" rx="13" style="fill:var(--paper);stroke:var(--gold-dark);stroke-width:2"/>` +
      `<text class="zone-text" x="0" y="17.5" text-anchor="middle">강조 구역 · 여기 놓으면 금빛</text></g>`, { "aria-hidden": "true" });
    over.append(editChip);
    return [under, over];
  }

  const toWorld = e => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); return [(p.y + p.x / 2) / T, (p.y - p.x / 2) / T]; };
  function pick(e, item) {
    if (!editing || drag || !item.at || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.preventDefault();
    hideTip();
    const [fi, fj] = item.at, [wi, wj] = toWorld(e), occ = occupancy(item.id);
    drag = { item, occ, from: [fi, fj], at: [fi, fj], off: [wi - fi, wj - fj], bad: new Set() };
    item.els.forEach(el => el.classList.add("dragging"));
    objLayer.appendChild(item.el);
    if (item.sign) signLayer.appendChild(item.sign);
    drawGround(connect(occ, item.id), item.id);
    drawEdit();
    addEventListener("pointermove", move);
    addEventListener("pointerup", drop);
    addEventListener("pointercancel", drop);
  }
  function move(e) {
    const [wi, wj] = toWorld(e), i = Math.round(wi - drag.off[0]), j = Math.round(wj - drag.off[1]), { item, occ } = drag;
    if (i === drag.at[0] && j === drag.at[1]) return;
    drag.at = [i, j];
    drag.bad = new Set();
    for (let a = -item.r; a <= item.r; a++) for (let d = -item.r; d <= item.r; d++) if (occ.has(K(i + a, j + d)) || !onIsland(i + a, j + d)) drag.bad.add(K(i + a, j + d));
    if (item.kind === "b") {
      item.side = i - j > 0 ? 1 : -1;
      item.els.forEach(el => el.classList.toggle("is-top", inZone(i, j) && !drag.bad.size));
    }
    setAt(item, i, j);
    drawEdit();
  }
  function drop(e) {
    removeEventListener("pointermove", move);
    removeEventListener("pointerup", drop);
    removeEventListener("pointercancel", drop);
    const { item, from, at, bad } = drag, ok = e.type === "pointerup" && !bad.size;
    drag = null;
    item.els.forEach(el => el.classList.remove("dragging", "is-hover"));
    (item.kind === "b" ? pos.cells : pos.awards)[item.id] = ok ? at : from;
    render(false);
    saveDraft();
  }
  for (const o of [...buildings, ...awards]) for (const el of o.els) {
    el.addEventListener("pointerdown", e => pick(e, o));
    el.querySelector(".hop").addEventListener("animationend", e => { if (e.target === e.currentTarget) el.classList.remove("hopping"); });
  }

  // ── 내보내기: data.js PRESETS에 그대로 붙여 넣을 mine 블록 ──
  function exportText() {
    const rows = (items, list) => items.filter(o => list[o.id]).map(o => `      "${o.id}": [${list[o.id][0]}, ${list[o.id][1]}]`).join(",\n");
    const byData = AWARDS.map(a => awards.find(o => o.id === a.id));
    return `  mine: {\n    label: ${JSON.stringify((PRESETS.mine && PRESETS.mine.label) || "내 배치")},\n` +
      `    cells: {\n${rows(buildings, mine.cells)}\n    },\n    awards: {\n${rows(byData, mine.awards)}\n    }\n  },\n`;
  }

  function editUi() {
    const ICON = {
      edit: `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 16l1-4 8.5-8.5a2 2 0 0 1 3 3L8 15z"/><path d="M12 5l3 3"/></svg>`,
      reset: `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 8a6.5 6.5 0 1 1 1.2 6.2"/><path d="M3.5 3.5V8.2H8.2"/></svg>`,
      copy: `<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="6.5" y="6.5" width="10" height="10" rx="2"/><path d="M13.5 6.5V4.5a1.5 1.5 0 0 0-1.5-1.5H4.5A1.5 1.5 0 0 0 3 4.5V12a1.5 1.5 0 0 0 1.5 1.5h2"/></svg>`,
    };
    const open = document.createElement("button");
    open.type = "button"; open.className = "btn secondary edit-open"; open.innerHTML = ICON.edit + "배치 편집";
    const bar = document.createElement("div");
    bar.className = "edit-bar"; bar.hidden = true; bar.setAttribute("role", "toolbar"); bar.setAttribute("aria-label", "배치 편집 도구");
    bar.innerHTML = `<span class="edit-mode"><span class="edit-dot"></span><b>편집 모드</b><small>끌어서 칸에 맞춰 놓기</small></span><span class="edit-sep"></span>` +
      `<button type="button" class="btn secondary" data-act="reset">${ICON.reset}처음 배치로</button>` +
      `<button type="button" class="btn secondary" data-act="export">${ICON.copy}내보내기</button><span class="edit-sep"></span>` +
      `<button type="button" class="btn secondary" data-act="cancel">취소</button><button type="button" class="btn" data-act="done">완료</button>`;
    const toast = document.createElement("div");
    toast.className = "edit-toast"; toast.setAttribute("role", "status");
    const box = document.createElement("div");
    box.className = "edit-export"; box.hidden = true; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "내보내기");
    box.innerHTML = `<p>복사가 막혔어요. 아래 글을 복사해 data.js의 PRESETS 안 <b>mine</b> 블록과 바꾸세요.</p><textarea readonly spellcheck="false"></textarea><button type="button" class="btn">닫기</button>`;
    document.body.append(open, bar, toast, box);
    const ta = box.querySelector("textarea");
    let snapshot = null, toastTimer = 0;
    const say = msg => { toast.textContent = msg; toast.classList.add("show"); clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove("show"), 2800); };
    const setMine = v => { mine = v; if (current === "mine") pos = mine; };
    const end = () => {
      editing = false;
      document.body.classList.remove("editing");
      for (const btn of tabsEl.querySelectorAll("button")) btn.disabled = false;
      open.hidden = false; bar.hidden = true;
      saveDraft();
      open.focus();
    };
    open.addEventListener("click", () => {
      hideTip();
      snapshot = structuredClone(mine);
      editing = true;
      document.body.classList.add("editing");
      selectTab("mine");
      for (const btn of tabsEl.querySelectorAll("button")) btn.disabled = btn.dataset.key !== "mine";
      open.hidden = true; bar.hidden = false;
    });
    bar.addEventListener("click", async e => {
      const act = e.target.closest("button") && e.target.closest("button").dataset.act;
      if (act === "reset") { setMine(complete(PRESETS.mine)); render(true); saveDraft(); say("data.js의 내 배치로 되돌렸어요"); }
      if (act === "cancel") { setMine(snapshot); render(true); end(); }
      if (act === "done") end();
      if (act === "export") {
        const text = exportText();
        try { await navigator.clipboard.writeText(text); say("복사했어요 · data.js PRESETS의 mine 블록과 바꾸세요"); }
        catch { ta.value = text; box.hidden = false; ta.focus(); ta.select(); }
      }
    });
    box.querySelector("button").addEventListener("click", () => { box.hidden = true; });
  }

  // ── 조립 ──
  const topClip = `M${-ISL.rx + 4},0A${ISL.rx - 4},${ISL.ry - 2} 0 1 0 ${ISL.rx - 4},0A${ISL.rx - 4},${ISL.ry - 2} 0 1 0 ${-ISL.rx + 4},0Z`;
  svg.innerHTML =
    `<defs>` +
    `<radialGradient id="glow"><stop offset="0" style="stop-color:var(--gold);stop-opacity:.75"/><stop offset=".55" style="stop-color:var(--gold);stop-opacity:.35"/><stop offset="1" style="stop-color:var(--gold);stop-opacity:0"/></radialGradient>` +
    `<linearGradient id="cliff" x1="0" x2="1" y1="0" y2="0"><stop offset="0" style="stop-color:color-mix(in srgb, var(--dirt), white 18%)"/><stop offset=".55" style="stop-color:var(--dirt)"/><stop offset="1" style="stop-color:color-mix(in srgb, var(--dirt), var(--line) 28%)"/></linearGradient>` +
    `<clipPath id="checkClip"><ellipse cx="0" cy="0" rx="${r1(ISL.rx * 0.955)}" ry="${r1(ISL.ry * 0.955)}"/></clipPath>` +
    `<clipPath id="topClip"><path d="${topClip}"/></clipPath>` +
    `</defs>` +
    `<g class="clouds" aria-hidden="true">${cloudsSvg()}</g>` +
    `<g class="ground" aria-hidden="true">${groundSvg()}</g>`;
  const [editUnder, editOver] = EDIT_OK ? editLayers() : [null, null];
  svg.append(liveGround);
  if (editUnder) svg.append(editUnder);
  svg.append(objLayer, signLayer);
  if (editOver) svg.append(editOver);
  placeProps();
  sortObjects();
  // 기관 깃발 자리(건물 원점 기준)와 회관 그림 상자를 한 번 재 둔다. 간판 쪽을 고를 때 피한다.
  { const r = hall.querySelector(".b-art").getBBox(); hallBox = [r.x, r.y, r.x + r.width, r.y + r.height]; }
  for (const b of buildings) b.flags = [...b.el.querySelectorAll(".org-flag")].map(f => { const r = f.getBBox(); return [r.x, r.y, r.x + r.width, r.y + r.height]; });

  for (const key of Object.keys(PRESETS)) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.dataset.key = key;
    btn.textContent = PRESETS[key].label;
    btn.addEventListener("click", () => selectTab(key));
    tabsEl.append(btn);
  }
  if (EDIT_OK) editUi();

  // 모르는 ?layout(옛 default 포함)은 '내 배치'로 연다
  const asked = new URLSearchParams(location.search).get("layout");
  applyLayout(asked && Object.hasOwn(PRESETS, asked) ? asked : "mine", false);
  window.VILLAGE.where = id => pos.cells[id] || pos.awards[id] || null;
  // 이름표 폭을 재고, 잰 폭으로 간판 쪽이 바뀌면 다시 맞춘다(Jua가 늦게 오면 한 번 더)
  const refit = () => {
    fitTags();
    const before = buildings.map(b => b.side).join();
    chooseSides();
    if (!drag && buildings.map(b => b.side).join() !== before) render(false);
  };
  refit();
  if (document.fonts) document.fonts.ready.then(refit);
  toggleTags();
  addEventListener("resize", toggleTags);
})();

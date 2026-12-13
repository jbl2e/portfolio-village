/* 포트폴리오 마을 · 건물과 장식물 그림 모음 (buildings.js)
 *
 * 전역 함수 (모두 SVG 조각 문자열 "<g …>…</g>"를 돌려준다):
 *   drawBuilding(projectId)  장면 건물 B[id]가 있으면 그것을, 없으면 data.js building.kind의 기본 건물을 그린다. 모르는 id면 "".
 *   drawHall()               마을 회관(현판 글자 = data.js HOME.name)
 *   drawAward(kind)          수상 장식물: "statue"(동상) | "monument"(비석)
 *   drawProp(kind, size)     마을 소품: tree | pine | bush | flowers | rock | lamp | flag | fence-x | fence-y
 *
 * 좌표: 원점 = 바닥 마름모의 중심. 2:1 아이소메트릭으로 월드 (x, y, z) → 화면 (x − y, (x + y)/2 − z).
 *   x는 화면 오른쪽 아래, y는 왼쪽 아래, z는 위. 건물 바닥은 ±44, 회관은 ±76 안에 들어간다.
 *   건물 하나만 보여 줄 때는 viewBox="-100 -195 200 250"이면 기관 깃발까지 들어간다(계약 x −88~86, y −187~48).
 * 색: common.css 변수만 쓴다. 빛은 왼쪽 위에서 오고, 면이 향한 방향에 따라 같은 재료를
 *   color-mix로 밝게(윗면)·그대로(왼면, +y)·어둡게(오른면, +x) 칠한다. 외곽선은 --line.
 * 이 파일은 다른 파일에 의존하지 않는다(색 변수만 common.css에서 온다). 단, 그리는 순간 window.PROJECTS·window.HOME(data.js)을 읽는다:
 *   building.kind·color로 기본 건물을 고르고, orgs([{ name, logo }])가 있으면 기관 로고 깃발을 단다.
 */
(function () {
  "use strict";

  // ── 투영 ──
  const r1 = n => Math.round(n * 10) / 10;
  const iso = (x, y, z = 0) => [r1(x - y), r1((x + y) / 2 - z)];
  const pts = list => list.map(p => iso(p[0], p[1], p[2] || 0).join(",")).join(" ");

  // ── 색: 빛 방향으로 면의 밝기를 정한다 ──
  const V = name => `var(--${name})`;
  const mix = (a, b, k) => { const n = Math.round(k); return n <= 0 ? a : `color-mix(in srgb, ${a}, ${b} ${n}%)`; };
  const LIGHT = [-0.35, 0.55, 0.85];                       // 왼쪽 위에서 오는 빛
  function tone(c, nx, ny, nz) {                           // 면의 법선 (nx, ny, nz)
    const b = (LIGHT[0] * nx + LIGHT[1] * ny + LIGHT[2] * nz) / Math.hypot(nx, ny, nz);
    return b >= 0.55 ? mix(c, "white", Math.min(36, (b - 0.55) / 0.3 * 30))
                     : mix(c, V("line"), Math.min(30, (0.55 - b) / 0.9 * 20));
  }
  const mat = c => ({ c, t: tone(c, 0, 0, 1), l: c, r: tone(c, 1, 0, 0) });   // 윗면·왼면·오른면 3톤

  const M = {
    stone: mat(V("stone")), stoneD: mat(V("stone-dark")), wood: mat(V("wood")), woodD: mat(V("wood-dark")),
    gold: mat(V("gold")), paper: mat(V("paper")), paper2: mat(V("paper-2")), glass: mat(V("water")),
    ink: mat(V("ink")), inkS: mat(V("ink-soft")), leaf: mat(V("roof-green")), pine: mat(V("grass-edge")), grass: mat(V("grass-2")),
  };

  // ── 기본 도형 ──
  const st = (fill, extra) => `style="fill:${fill}${extra ? ";" + extra : ""}"`;
  const poly = (list, fill, extra) => `<polygon points="${pts(list)}" ${st(fill, extra)}/>`;
  const path = (d, fill, extra) => `<path d="${d}" ${st(fill, extra)}/>`;
  const dot = (x, y, z, r, fill, extra) => { const [a, b] = iso(x, y, z); return `<circle cx="${a}" cy="${b}" r="${r}" ${st(fill, extra)}/>`; };
  const seg = (p, q, color, w) => { const [a, b] = iso(...p), [c, d] = iso(...q); return `<path d="M${a},${b}L${c},${d}" style="fill:none;stroke:${color};stroke-width:${w}"/>`; };
  const g = (tf, inner) => `<g transform="${tf}">${inner}</g>`;
  const at = (x, y, z, inner) => { const [a, b] = iso(x, y, z); return g(`translate(${a} ${b})`, inner); };

  // 면 위에 평면 그림을 그릴 때 쓰는 변환. 로컬 (u, v): u는 면을 따라 오른쪽, v는 아래(−z).
  const onL = (Y, x, z) => { const [a, b] = iso(x, Y, z); return `matrix(1 0.5 0 1 ${a} ${b})`; };   // 왼면(y = Y), u → +x
  const onR = (X, y, z) => { const [a, b] = iso(X, y, z); return `matrix(1 -0.5 0 1 ${a} ${b})`; };  // 오른면(x = X), u → −y
  const onT = (x, y, z) => { const [a, b] = iso(x, y, z); return `matrix(1 0.5 -1 0.5 ${a} ${b})`; }; // 윗면, u → +x, v → +y

  // 상자: (x0, y0, z0) ~ (x1, y1, z1). 보이는 세 면만 그린다.
  function box(x0, y0, z0, x1, y1, z1, m) {
    return poly([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], m.l) +
           poly([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], m.r) +
           poly([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], m.t);
  }
  const cbox = (cx, cy, z, hx, hy, h, m) => box(cx - hx, cy - hy, z, cx + hx, cy + hy, z + h, m);
  // 면 위 사각형(창·문·띠)
  const rectL = (Y, x0, x1, z0, z1, fill, extra) => poly([[x0, Y, z0], [x1, Y, z0], [x1, Y, z1], [x0, Y, z1]], fill, extra);
  const rectR = (X, y0, y1, z0, z1, fill, extra) => poly([[X, y0, z0], [X, y1, z0], [X, y1, z1], [X, y0, z1]], fill, extra);
  const winsL = (Y, xs, w, z0, z1, fill = M.glass.l) => xs.map(x => rectL(Y, x, x + w, z0, z1, fill)).join("");
  const winsR = (X, ys, w, z0, z1, fill = M.glass.r) => ys.map(y => rectR(X, y, y + w, z0, z1, fill)).join("");
  const archD = (w, h) => `M0,${h}L0,${w / 2}A${w / 2},${w / 2} 0 0 1 ${w},${w / 2}L${w},${h}Z`;
  const archL = (Y, x, zTop, w, h, fill) => g(onL(Y, x, zTop), path(archD(w, h), fill));
  const archR = (X, y, zTop, w, h, fill) => g(onR(X, y, zTop), path(archD(w, h), fill));

  // 박공지붕(용마루가 y 방향): 경사면은 ±x, 박공 삼각형은 왼면(+y)
  function gableY(x0, y0, x1, y1, z, h, roofC, wallM, o = 4) {
    const xm = (x0 + x1) / 2, hx = (x1 - x0) / 2, Z = z + h, ze = z - h * o / hx;
    return poly([[x0 - o, y0 - o, ze], [x0 - o, y1 + o, ze], [xm, y1 + o, Z], [xm, y0 - o, Z]], tone(roofC, -h, 0, hx)) +
           poly([[x0, y1, z], [x1, y1, z], [xm, y1, Z]], wallM.l) +
           poly([[x1 + o, y0 - o, ze], [x1 + o, y1 + o, ze], [xm, y1 + o, Z], [xm, y0 - o, Z]], tone(roofC, h, 0, hx));
  }
  // 모임지붕: 네 면이 모두 기운다(정사각형이면 피라미드)
  function hipX(x0, y0, x1, y1, z, h, roofC, o = 4) {
    x0 -= o; y0 -= o; x1 += o; y1 += o;
    const ym = (y0 + y1) / 2, hy = (y1 - y0) / 2, ra = x0 + hy, rb = x1 - hy, Z = z + h;
    return poly([[x0, y0, z], [x1, y0, z], [rb, ym, Z], [ra, ym, Z]], tone(roofC, 0, -h, hy)) +
           poly([[x0, y0, z], [x0, y1, z], [ra, ym, Z]], tone(roofC, -h, 0, hy)) +
           poly([[x0, y1, z], [x1, y1, z], [rb, ym, Z], [ra, ym, Z]], tone(roofC, 0, h, hy)) +
           poly([[x1, y0, z], [x1, y1, z], [rb, ym, Z]], tone(roofC, h, 0, hy));
  }
  // 세운 원기둥
  function cyl(cx, cy, z0, z1, r, m) {
    const [sx, sb] = iso(cx, cy, z0), stp = r1(sb - (z1 - z0)), rx = r1(r * Math.SQRT2), ry = r1(r * Math.SQRT2 / 2);
    const L = r1(sx - rx), R = r1(sx + rx);
    return path(`M${L},${stp}L${L},${sb}A${rx},${ry} 0 0 0 ${sx},${r1(sb + ry)}L${sx},${r1(stp + ry)}A${rx},${ry} 0 0 1 ${L},${stp}Z`, m.l, "stroke:none") +
           path(`M${sx},${r1(stp + ry)}L${sx},${r1(sb + ry)}A${rx},${ry} 0 0 0 ${R},${sb}L${R},${stp}A${rx},${ry} 0 0 1 ${sx},${r1(stp + ry)}Z`, m.r, "stroke:none") +
           path(`M${L},${stp}L${L},${sb}A${rx},${ry} 0 0 0 ${R},${sb}L${R},${stp}`, "none") +
           `<ellipse cx="${sx}" cy="${stp}" rx="${rx}" ry="${ry}" ${st(m.t)}/>`;
  }
  // 원뿔
  function cone(cx, cy, z, h, r, m) {
    const [sx, sy] = iso(cx, cy, z), rx = r1(r * Math.SQRT2), ry = r1(r * Math.SQRT2 / 2), ay = r1(sy - h);
    const L = r1(sx - rx), R = r1(sx + rx), B = r1(sy + ry);
    return path(`M${sx},${ay}L${L},${sy}A${rx},${ry} 0 0 0 ${sx},${B}Z`, m.l, "stroke:none") +
           path(`M${sx},${ay}L${sx},${B}A${rx},${ry} 0 0 0 ${R},${sy}Z`, m.r, "stroke:none") +
           path(`M${sx},${ay}L${L},${sy}A${rx},${ry} 0 0 0 ${R},${sy}Z`, "none");
  }
  // 바닥 그림자(빛이 왼쪽 위에서 오므로 오른쪽 아래로 진다)
  const shadow = (x0, y0, x1, y1) => poly([[x0 + 8, y0, 0], [x1 + 12, y0, 0], [x1 + 12, y1 + 3, 0], [x0 + 8, y1 + 3, 0]], V("line"), "opacity:.13;stroke:none");

  const ART = "stroke:var(--line);stroke-width:1.2;stroke-linejoin:round;stroke-linecap:round";
  const wrap = (cls, inner) => `<g class="${cls}" style="${ART}">${inner}</g>`;

  // ── 장면 건물용 도구 ──
  const INK = V("icon-ink"), SOFT = V("icon-ink-soft"), ACC = V("icon-accent"), LINE = V("line");
  const N = { ink: mat(INK), soft: mat(SOFT), acc: mat(ACC) };
  const ln = (d, c, w, extra) => `<path d="${d}" style="fill:none;stroke:${c};stroke-width:${w}${extra ? ";" + extra : ""}"/>`;
  const shift = (dx, dy, tf) => `translate(${r1(dx)} ${r1(dy)}) ${tf}`;
  const backL = d => [d, -d / 2];          // 왼면(onL) 그림을 뒤(−y)로 d만큼 미는 화면 방향
  // 아이콘 경로(절대 좌표 M·L·H·V·C·A·Z)를 k배 하고 (dx, dy)만큼 옮긴다
  function icoT(d, k, dx, dy) {
    const t = d.match(/[MLHVCAZ]|-?[\d.]+/g), P = (x, y) => `${r1(x * k + dx)},${r1(y * k + dy)}`;
    let out = "", i = 0, c = "", x = 0, y = 0;
    const n = () => +t[i++];
    while (i < t.length) {
      if (/[A-Z]/.test(t[i])) c = t[i++];
      if (c === "Z") { out += "Z"; continue; }
      if (c === "M" || c === "L") { x = n(); y = n(); out += c + P(x, y); if (c === "M") c = "L"; }
      else if (c === "H") { x = n(); out += "L" + P(x, y); }
      else if (c === "V") { y = n(); out += "L" + P(x, y); }
      else if (c === "C") { const a = [n(), n(), n(), n()]; x = n(); y = n(); out += `C${P(a[0], a[1])} ${P(a[2], a[3])} ${P(x, y)}`; }
      else if (c === "A") { const rx = n(), ry = n(), f = [n(), n(), n()]; x = n(); y = n(); out += `A${r1(rx * k)},${r1(ry * k)} ${f.join(" ")} ${P(x, y)}`; }
    }
    return out;
  }

  // 평면 도형에 두께를 준다: 도형을 화면 방향 (dx, dy)로 한 단위씩 밀어 겹친다(바깥선 → 옆면 → 앞면).
  // shape(style)은 tf 평면의 로컬 좌표로 도형 문자열을 돌려준다.
  function solid(tf, shape, dx, dy, side, face) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dy)));
    let o = "", b = "";
    for (let i = n; i >= 1; i--) {
      const t = shift(dx * i / n, dy * i / n, tf);
      o += g(t, shape(`fill:${LINE};stroke:${LINE};stroke-width:2.4`));
      b += g(t, shape(`fill:${side};stroke:${side};stroke-width:.8`));
    }
    return o + b + g(tf, shape(`fill:${face}`));
  }
  const solidD = (tf, d, dx, dy, side, face) => solid(tf, p => `<path d="${d}" style="${p}"/>`, dx, dy, side, face);
  // 선(경로 d, 굵기 w)에 두께를 준 띠
  function ribbon(tf, d, w, dx, dy, side, face, cap = "square") {
    const sh = (c, ww) => ln(d, c, ww, `stroke-linecap:${cap};stroke-linejoin:miter`);
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dy)));
    let o = "", b = "";
    for (let i = n; i >= 1; i--) {
      const t = shift(dx * i / n, dy * i / n, tf);
      o += g(t, sh(LINE, w + 2.4));
      b += g(t, sh(side, w));
    }
    return o + b + g(tf, sh(LINE, w + 2.4) + sh(face, w));
  }
  // 돌린 상자: 바닥 가운데 (cx, cy), 진행 방향 a(라디안)로 길이 L, 폭 W, 높이 z0~z1. c는 색(3톤은 면 방향으로 정한다)
  function rbox(cx, cy, z0, z1, L, W, a, c) {
    const ux = Math.cos(a), uy = Math.sin(a), vx = -uy, vy = ux;
    const q = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => [cx + ux * L / 2 * i + vx * W / 2 * j, cy + uy * L / 2 * i + vy * W / 2 * j]);
    let s = "";
    for (let k = 0; k < 4; k++) {
      const p = q[k], r = q[(k + 1) % 4], nx = (p[0] + r[0]) / 2 - cx, ny = (p[1] + r[1]) / 2 - cy;
      if (nx + ny > 0.01) s += poly([[p[0], p[1], z0], [r[0], r[1], z0], [r[0], r[1], z1], [p[0], p[1], z1]], tone(c, nx, ny, 0));
    }
    return s + poly(q.map(([x, y]) => [x, y, z1]), tone(c, 0, 0, 1));
  }
  // 테두리만 점선으로 그린 상자(아직 오지 않은 칸)
  const dashBox = (x0, y0, z0, x1, y1, z1, c) => {
    const e = `stroke:${c};stroke-width:1.4;stroke-dasharray:2.6 2.2`;
    return poly([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], "none", e) +
           poly([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], "none", e) +
           poly([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], "none", e);
  };

  // ── 기관 로고 깃발 ──
  // 그리는 순간 PROJECTS에서 그 프로젝트의 orgs([{ name, logo }])를 읽는다. 없으면 아무것도 그리지 않는다.
  // 깃대는 자기 땅 앞쪽, 건물 옆 땅(월드 (x, y), z = 0)에 h만큼 짧게 선다. 건물 위에서 뻗지 않는다.
  // 깃발은 화면 정면을 본다(비스듬히 누르지 않아 로고가 찌그러지지 않는다).
  // dir = 1이면 깃대 오른쪽, −1이면 왼쪽에 단다. 기관이 여럿이면 그쪽으로 나란히 단다. dir = 0이면 왼쪽·오른쪽에 번갈아 단다.
  // 자리 규칙은 마을 배치가 아니라 건물 기준으로만 정한다(배치가 바뀌어도 그대로 쓴다).
  //   기본 FOOT_L: 건물 앞 왼쪽 발치 땅(월드 (20, 47))에 h 34로 서고 깃발은 바깥(왼쪽)으로 단다
  //     → 깃발 x −84~−28, y 0~30. 양쪽 간판 띠(y −103~−1) 아래이고 모든 건물 꼭대기보다 낮다.
  //   FOOT_R: 왼쪽 깃발이 그 건물의 주인공·포인트를 덮으면 오른쪽 발치(월드 (47, 20))로 뒤집는다 → 깃발 x 28~84.
  //   FOOT_2: 기관이 둘이면 앞 모서리 가운데(월드 (47, 43))에 h 32로 서고 양쪽에 하나씩 단다 → 깃발 x −54~61, y 14~44.
  const FLAG = { w: 56, h: 30, pad: 3, gap: 3 };   // 로고 칸 50×24 (최소 32×16보다 크게: 작게 보면 글자가 뭉개지는 로고가 있다)
  const FOOT_L = [20, 47, 34, -1], FOOT_R = [47, 20, 34, 1], FOOT_2 = [47, 43, 32, 0];
  const esc = v => String(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  function orgFlags(id, x, y, h, dir) {
    const list = Array.isArray(window.PROJECTS) ? window.PROJECTS : [];
    const p = list.find(q => q && q.id === id);
    const orgs = p && Array.isArray(p.orgs) ? p.orgs.filter(o => o && o.logo) : [];
    if (!orgs.length) return "";
    const [px, py] = iso(x, y, h);
    let s = cbox(x, y, 0, 0.8, 0.8, h, N.ink) + `<circle cx="${px}" cy="${r1(py - 1.6)}" r="2.2" ${st(INK)}/>`;
    orgs.forEach((o, k) => {
      const side = dir || (k % 2 ? 1 : -1), n = dir ? k : k >> 1, step = n * (FLAG.w + FLAG.gap);
      const fx = r1(side > 0 ? px + 1.4 + step : px - 1.4 - FLAG.w - step), fy = r1(py + 1);
      s += `<g class="org-flag"><title>${esc(o.name || "")}</title>` +
        `<rect x="${r1(fx + 1.6)}" y="${r1(fy + 1.6)}" width="${FLAG.w}" height="${FLAG.h}" rx="2" ${st(LINE, "stroke:none;opacity:.18")}/>` +
        `<rect x="${fx}" y="${fy}" width="${FLAG.w}" height="${FLAG.h}" rx="2" ${st(V("paper"))}/>` +
        `<image href="${esc(o.logo)}" x="${r1(fx + FLAG.pad)}" y="${r1(fy + FLAG.pad)}" width="${FLAG.w - FLAG.pad * 2}" height="${FLAG.h - FLAG.pad * 2}" preserveAspectRatio="xMidYMid meet"/></g>`;
    });
    return s;
  }

  const B = {};

  // ── 기본 건물: data.js의 building: { kind, color }로 고른다. 장면 건물 B[id]가 없으면 이것을 쓴다 ──
  // kind: lab(연구소) | tower(탑) | workshop(공방) | shop(상점). color: red | blue | green | purple (지붕·포인트 색)
  const ROOF = { red: "roof-red", blue: "roof-blue", green: "roof-green", purple: "roof-purple" };
  const KIND_COLOR = { lab: "blue", tower: "purple", workshop: "red", shop: "green" };
  const BASIC = {
    // 연구소: 낮은 흰 건물 + 지붕 위 둥근 관측실
    lab(rc) {
      let s = shadow(-40, -30, 36, 30) + box(-40, -30, 0, 36, 30, 4, M.stone);
      s += box(-34, -24, 4, 30, 24, 38, M.paper);
      s += winsL(24, [-28, -16, 8, 20], 8, 16, 30) + winsR(30, [-18, -6, 6], 8, 16, 30);
      s += rectL(24, -4, 4, 4, 22, M.woodD.l);
      s += box(-36, -26, 38, 32, 26, 42, mat(rc));
      s += cyl(-2, 0, 42, 56, 14, M.paper) + cone(-2, 0, 56, 16, 15, mat(rc));
      return s;
    },
    // 탑: 좁고 높은 몸통 + 모임지붕
    tower(rc) {
      let s = shadow(-26, -26, 26, 26) + box(-28, -28, 0, 28, 28, 5, M.stone);
      s += cbox(0, 0, 5, 18, 18, 70, M.paper);
      s += winsL(18, [-11, 4], 7, 52, 64) + winsR(18, [-11, 4], 7, 52, 64) + winsL(18, [-4], 8, 30, 42);
      s += archL(18, -6, 20, 12, 15, M.woodD.l);
      s += box(-21, -21, 75, 21, 21, 80, M.stone);
      s += hipX(-21, -21, 21, 21, 80, 30, rc, 3);
      return s;
    },
    // 공방: 나무 벽 + 박공지붕 + 굴뚝
    workshop(rc) {
      let s = shadow(-40, -26, 36, 26) + box(-40, -26, 0, 36, 26, 4, M.stone);
      s += box(-34, -20, 4, 30, 20, 34, M.wood);
      s += winsL(20, [-26, 14], 9, 16, 26) + winsR(30, [-8], 12, 16, 26);
      s += rectL(20, -6, 6, 4, 24, M.woodD.l);
      s += gableY(-34, -20, 30, 20, 34, 22, rc, M.wood);
      s += cbox(16, -8, 42, 4, 4, 22, M.stone);
      return s;
    },
    // 상점: 줄무늬 차양 + 평지붕 위 간판
    shop(rc) {
      let s = shadow(-38, -24, 36, 30) + box(-38, -24, 0, 36, 30, 4, M.stone);
      s += box(-32, -18, 4, 30, 20, 38, M.paper2);
      s += rectL(20, -26, 2, 8, 26, M.glass.l) + rectL(20, 10, 22, 4, 26, M.woodD.l) + winsR(30, [-10, 4], 9, 16, 28);
      s += box(-34, -20, 38, 32, 22, 42, M.stone);
      for (let k = 0; k < 6; k++) {   // 차양: 칸마다 지붕색과 종이색을 번갈아
        const x0 = -28 + k * 9, x1 = x0 + 9, c = k % 2 ? V("paper") : rc;
        s += poly([[x0, 20, 31], [x1, 20, 31], [x1, 29, 24], [x0, 29, 24]], tone(c, 0, 1, 1.3)) + rectL(29, x0, x1, 21, 24, c);
      }
      s += box(-20, -4, 42, 16, 0, 58, mat(rc)) + rectL(0, -16, 12, 46, 54, V("paper"));
      return s;
    },
  };
  const projectOf = id => (Array.isArray(window.PROJECTS) ? window.PROJECTS : []).find(p => p && p.id === id);
  function basic(id) {
    const p = projectOf(id);
    if (!p) return "";
    const b = p.building || {}, kind = BASIC[b.kind] ? b.kind : "lab";
    return BASIC[kind](V(ROOF[b.color] || ROOF[KIND_COLOR[kind]])) + orgFlags(id, ...FOOT_L);
  }

  // ── 장면 건물 예시 (draw-building 스킬로 프로젝트마다 더한다) ──
  // 프로젝트에서 한 일을 장면으로 세운다. 몸통은 중립 3톤(paper · paper-2 · stone · icon-ink-soft · icon-ink),
  // 포인트 --icon-accent는 '찾아낸 것/한 것' 하나에만 칠한다.
  // 마을 간판(왼쪽 x −158~−42, 오른쪽 칸은 좌우 반전, y −103~−1)이 건물 앞을 가릴 수 있어서
  // 주인공 모티프·포인트는 가운데(x −42~42)나 y −103보다 위에 둔다. 기관 깃발은 그 띠 아래, 건물 앞 땅에 둔다.

  // 작게 줄인 모델: 큰 모델 블록(격자) → 화살표 → 작게 줄인 블록(포인트)
  B["tiny-translator"] = id => {
    const S = 34, G = S / 4;
    let s = shadow(-38, -22, 34, 12);
    s += box(-38, -22, 0, -4, 12, S, M.paper);
    let grid = "";
    for (let i = 1; i < 4; i++) grid += `M${i * G},0V${S}M0,${i * G}H${S}`;
    s += g(onL(12, -38, S), ln(grid, SOFT, 1.4)) + g(onR(-4, 12, S), ln(grid, SOFT, 1.4)) + g(onT(-38, -22, S), ln(grid, SOFT, 1.4));
    s += ribbon(onL(4, -1, 19), "M0,0H14M8,-6L14,0L8,6", 3.2, ...backL(2), N.ink.t, N.ink.l);
    s += box(16, -6, 0, 32, 10, 16, N.acc);
    const half = `M8,0V16M0,8H16`;
    s += g(onL(10, 16, 16), ln(half, V("paper"), 1.6)) + g(onR(32, 10, 16), ln(half, V("paper"), 1.6)) + g(onT(16, -6, 16), ln(half, V("paper"), 1.6));
    s += orgFlags(id, ...FOOT_L);
    return s;
  };

  // 수요 예측: 받침 위 요일별 막대가 줄고(점선 추세), 끝에 예측한 날 깃발(포인트)
  B["bakery-forecast"] = id => {
    let s = shadow(-40, -9, 34, 9) + box(-40, -9, 0, 34, 9, 10, M.stone);
    s += box(-36, -5, 10, -26, 5, 58, M.paper) + box(-23, -5, 10, -13, 5, 42, M.paper) + box(-10, -5, 10, 0, 5, 30, M.paper);
    s += g(onL(0, 0, 30), ln("M0,0C9,1 17,6 24,16", INK, 2.2, "stroke-dasharray:3.4 2.6"));
    s += cbox(26, 0, 10, 1, 1, 56, N.acc);
    s += solidD(onL(0, 27, 66), "M0,0L13,6L0,12Z", ...backL(1.5), N.acc.r, N.acc.l);
    s += orgFlags(id, ...FOOT_L);
    return s;
  };

  // ── 마을 회관 (흰 벽 + 청동빛 초록 지붕 + 시계탑 + 기둥 현관 + 현판) ──
  // 원래 그림의 70%로 그린다: 아래 좌표 전체를 scale(HALL_K)로 줄이고, 선 굵기는 1.2 / HALL_K로 되돌려 다른 건물과 같게 둔다.
  // 현판 글자는 data.js HOME.name이다. 시계탑 앞 모서리의 둥근 판에는 HOME.logo가 있으면 그 그림을, 없으면 시계를 그린다.
  const HALL_K = 0.7, PLATE = { size: 36, pad: 3, z: 114 };
  function hall() {
    const H = window.HOME || {}, name = String(H.name || "마을 회관");
    const roof = V("roof-green"), white = M.paper;
    let s = shadow(-76, -54, 76, 54);
    s += box(-76, -54, 0, 76, 54, 5, M.stone);
    s += box(-70, -48, 5, 70, 48, 58, white);
    for (const [z0, z1] of [[14, 28], [36, 50]]) {
      s += winsL(48, [-66, -57, 50, 59], 7, z0, z1);
      s += winsR(70, [-39, -25, -11, 3, 17, 31], 8, z0, z1);
    }
    s += box(-72, -50, 58, 72, 50, 62, M.stone);
    s += hipX(-72, -50, 72, 50, 62, 24, roof, 3);
    s += cbox(0, -6, 78, 16, 16, 68, white);                  // 시계탑: 로고 판이 들어가게 원래(14 × 46)보다 굵고 높다
    s += cbox(0, -6, 146, 12, 12, 12, M.stone);
    s += archL(6, -4, 156, 8, 9, M.ink.l) + archR(12, -2, 156, 8, 9, M.ink.r);
    s += hipX(-14, -20, 14, 8, 158, 28, roof, 2);
    s += at(0, -6, 186, P.flag());
    s += box(-46, 48, 5, 46, 66, 9, M.stone);
    for (const x of [-40, -24, -8, 8, 24, 40]) s += cyl(x, 62, 9, 38, 3.2, white);
    s += box(-46, 48, 38, 46, 66, 62, white);                 // 현관 띠를 원래(44~62)보다 높여 글자 현판이 줄기 전 화면 크기를 지킨다
    const fs = r1(Math.min(19, 94 / Math.max(1, [...name].reduce((n, c) => n + (c.charCodeAt(0) < 128 ? 0.55 : 1), 0))));   // 현판 폭(86)에 맞춘 글자 크기
    s += g(onL(66, -46, 61),
      `<rect x="3" y="0.8" width="86" height="22" rx="2.5" ${st(V("wood-dark"))}/>` +
      `<text x="46" y="${r1(11.8 + fs * 0.34)}" text-anchor="middle" style="font-family:var(--font-display);font-size:${fs}px;fill:var(--gold);stroke:none">${esc(name)}</text>`);
    s += gableY(-46, 48, 46, 66, 62, 16, roof, white, 3);
    s += box(-40, 66, 0, 40, 70, 6, M.stone) + box(-40, 70, 0, 40, 74, 3, M.stone);
    // 둥근 판: 시계탑 앞 모서리(월드 (16, 10))의 높이 PLATE.z에 중심을 둔다. 화면 정면을 보고, 줄이지 않은 크기로 그린다.
    const r = PLATE.size / 2 + PLATE.pad, [cx, cy] = iso(16 * HALL_K, 10 * HALL_K, PLATE.z * HALL_K);
    const face = H.logo
      ? `<title>${esc(name)}</title><image href="${esc(H.logo)}" x="${r1(cx - PLATE.size / 2)}" y="${r1(cy - PLATE.size / 2)}" width="${PLATE.size}" height="${PLATE.size}" preserveAspectRatio="xMidYMid meet"/>`
      : `<path d="M${cx},${r1(cy - 12)}V${cy}L${r1(cx + 8)},${r1(cy + 4)}" style="fill:none;stroke:${INK};stroke-width:2.4;stroke-linecap:round"/><circle cx="${cx}" cy="${cy}" r="2.2" ${st(INK, "stroke:none")}/>`;
    const logo = `<g class="${H.logo ? "hall-logo" : "hall-clock"}">` +
      `<circle cx="${r1(cx + 1.6)}" cy="${r1(cy + 1.6)}" r="${r}" ${st(LINE, "stroke:none;opacity:.18")}/>` +
      `<circle cx="${cx}" cy="${cy}" r="${r}" ${st(V("paper"))}/>` + face + `</g>`;
    return `<g transform="scale(${HALL_K})" style="stroke-width:${r1(1.2 / HALL_K * 100) / 100}">${s}</g>` + logo;
  }

  // ── 소품 ──
  const P = {
    tree() {
      const [x, y] = iso(0, 0, 24);
      return cbox(0, 0, 0, 2.2, 2.2, 12, M.woodD) +
        `<circle cx="${x + 2}" cy="${y + 2}" r="14" ${st(M.leaf.r)}/>` +
        `<circle cx="${x - 1.5}" cy="${y - 1.5}" r="9" ${st(M.leaf.l, "stroke:none")}/>` +
        `<circle cx="${x - 5}" cy="${y - 6}" r="3.4" ${st(M.leaf.t, "stroke:none")}/>`;
    },
    pine() { return cbox(0, 0, 0, 1.8, 1.8, 8, M.woodD) + cone(0, 0, 6, 26, 11, M.pine) + cone(0, 0, 18, 22, 8, M.pine); },
    bush() {
      const [x, y] = iso(0, 0, 5);
      return `<circle cx="${x - 5}" cy="${y + 1}" r="6" ${st(M.leaf.l)}/><circle cx="${x + 5}" cy="${y + 1}" r="6" ${st(M.leaf.r)}/><circle cx="${x}" cy="${y - 3}" r="7" ${st(M.leaf.l)}/>`;
    },
    flowers() {
      const cols = ["roof-red", "gold", "paper", "roof-purple"];
      let s = `<ellipse rx="14" ry="6.5" ${st(V("grass-2"), "stroke:none")}/>`;
      [[-8, -1], [-3, 2], [3, -2], [8, 1], [1, 3.5], [-4, -3.5], [6, -4]].forEach(([x, y], i) => {
        s += `<circle cx="${x}" cy="${y - 2}" r="1.9" ${st(V(cols[i % cols.length]), "stroke-width:.7")}/>`;
      });
      return s;
    },
    rock() {
      return path("M-7,0L-5,-5L1,-7L6,-4L7,0L2,2L-4,2Z", M.stone.r) + path("M-5,-5L1,-7L6,-4L0,-2.5Z", M.stone.t, "stroke:none");
    },
    lamp() {
      return cbox(0, 0, 0, 2, 2, 3, M.inkS) + cbox(0, 0, 3, 0.9, 0.9, 24, M.ink) +
        dot(0, 0, 29.5, 8, V("gold"), "opacity:.22;stroke:none") +
        cbox(0, 0, 27, 3, 3, 5, M.gold) + hipX(-3, -3, 3, 3, 32, 3, V("ink"), 1);
    },
    flag() {
      const [x, y] = iso(0, 0, 44);
      return cbox(0, 0, 0, 0.9, 0.9, 44, M.inkS) +
        `<g class="flag-cloth"><path d="M${x + 1},${y + 1}L${x + 21},${y + 6}L${x + 1},${y + 11}Z" ${st(V("gold"))}/>` +
        `<path d="M${x + 1},${y + 4.6}L${x + 13},${y + 6}L${x + 1},${y + 7.4}Z" ${st(V("gold-dark"), "stroke:none")}/></g>` +
        `<circle cx="${x}" cy="${y - 1}" r="2" ${st(V("gold"))}/>`;
    },
    fence(axis, len = 32) {
      const n = Math.max(2, Math.round(len / 8)), h = len / 2;
      const p = t => axis === "x" ? [t, 0] : [0, t];
      let s = axis === "x" ? box(-h, -0.6, 4, h, 0.6, 5.4, M.wood) + box(-h, -0.6, 8, h, 0.6, 9.4, M.wood)
                           : box(-0.6, -h, 4, 0.6, h, 5.4, M.wood) + box(-0.6, -h, 8, 0.6, h, 9.4, M.wood);
      for (let i = 0; i <= n; i++) { const [x, y] = p(-h + len * i / n); s += cbox(x, y, 0, 1.1, 1.1, 11, M.wood); }
      return s;
    },
  };

  // ── 공개 함수 ──
  window.drawBuilding = id => {
    const s = Object.prototype.hasOwnProperty.call(B, id) ? B[id](id) : basic(id);
    return s ? wrap("b-art", s) : "";
  };
  window.drawHall = () => wrap("b-art hall-art", hall());
  window.drawAward = kind => {
    let s = shadow(-12, -12, 12, 12);
    if (kind === "statue") {
      s += cbox(0, 0, 0, 12, 12, 4, M.stone) + cbox(0, 0, 4, 9, 9, 16, M.stone) + cbox(0, 0, 20, 11, 11, 3, M.stone);
      s += rectL(9, -5, 5, 9, 16, V("gold"));
      s += at(0, 0, 23,
        `<path d="M-5.5,0L-4,-14Q0,-17 4,-14L5.5,0Z" ${st(V("gold"))}/>` +
        `<path d="M0,-15.4Q3,-15.6 4,-14L5.5,0L1,0Z" ${st(V("gold-dark"), "stroke:none")}/>` +
        `<circle cx="0" cy="-19.5" r="4.2" ${st(V("gold"))}/>` +
        `<path d="M3,-13L9,-24" style="fill:none;stroke:var(--line);stroke-width:4"/><path d="M3,-13L9,-24" style="fill:none;stroke:var(--gold);stroke-width:2.2"/>` +
        `<path d="M9.5,-31l1.5,3 3.3,.5 -2.4,2.3 .6,3.3 -3,-1.6 -3,1.6 .6,-3.3 -2.4,-2.3 3.3,-.5z" ${st(V("gold"))}/>`);
    } else {
      s += cbox(0, 0, 0, 13, 9, 4, M.stone);
      s += box(-10, -3, 4, 10, 3, 30, M.stoneD);
      s += hipX(-10, -3, 10, 3, 30, 4, V("stone-dark"), 1);
      for (const [z, w] of [[24, 6], [19.5, 6], [15, 4.5], [10.5, 5.5]]) s += seg([-w, 3, z], [w, 3, z], mix(V("paper"), V("stone-dark"), 25), 1.2);
      s += at(0, 3, 28.5, `<path d="M0,-3.4l1,2.1 2.3,.3 -1.7,1.6 .4,2.3 -2,-1.1 -2,1.1 .4,-2.3 -1.7,-1.6 2.3,-.3z" ${st(V("gold"), "stroke-width:.7")}/>`);
    }
    return wrap("b-art award-art", s);
  };
  window.drawProp = (kind, size) => {
    if (kind === "fence-x") return wrap("prop-art", P.fence("x", size));
    if (kind === "fence-y") return wrap("prop-art", P.fence("y", size));
    return P[kind] ? wrap("prop-art", P[kind]()) : "";
  };
})();

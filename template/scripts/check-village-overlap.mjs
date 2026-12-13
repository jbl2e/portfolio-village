// 마을 겹침 검사: 탭(data.js PRESETS: mine + 직무 프리셋)마다 간판 판·이름표·기관 깃발이 서로, 또는 다른 것에 가리는지 잰다.
//
// 실행
//   1) 다른 터미널에서 서버를 띄운다:  PORT=3101 node dev-server.mjs
//   2) node scripts/check-village-overlap.mjs [--port 3101] [--size 1280x720] [--shot 폴더]
//      --size  창 크기(기본 1280x720). 1920x1080도 같이 재 보면 좋다.
//      --shot  주면 탭마다 스크린샷을 <폴더>/village-<탭>-<크기>.png로 저장한다.
// 필요한 것: Node 22 이상(내장 WebSocket), Google Chrome(macOS 기본 경로. 다른 곳이면 CHROME=경로).
//   이 스크립트가 임시 프로필로 헤드리스 Chrome을 직접 띄우고, 끝나면 그 Chrome만 끈다.
//
// 재는 방법: 화면 위 표본점마다 맨 위에 그려진 것이 무엇인지 elementFromPoint로 본다.
//   간판 판과 이름표는 맨 위 층(.signs)에 있다. 그것이 무엇을 덮는지는 간판 층을 숨긴 뒤 같은 점 아래를 본다.
//
// 출력 읽는 법: 탭마다 한 줄. "clean"이면 문제 0이다. 아니면 아래 항목이 나온다(뒤의 [i,j]는 그 건물이 선 칸).
//   sign-hidden:<id>=N%          그 건물 간판 판의 N%가 다른 것(다른 간판 등)에 가려졌다
//   tag-hidden:<id>=N%           그 건물 이름표의 N%가 가려졌다
//   tag-x-tag:<a>/<b>            두 이름표 상자가 서로 겹친다
//   flag-hidden:<id>=N%(<누가>)   그 건물 기관 깃발(.org-flag)의 N%가 가려졌다. 10% 넘을 때만. 누가 = sign:<id> | <건물 id> | prop | hall | award
//   covers:<id>><대상>=N%          그 건물 간판(판+이름표)이 <대상>(다른 건물 id, hall, award)을 N% 덮는다. 10% 넘을 때만
//   logo-hidden=N%(<누가>)         회관 시계탑의 로고(.hall-logo, data.js HOME.logo가 있을 때만)가 N% 가려졌다. 10% 넘으면 문제(목표 0%).
//                                 줄 끝의 'logo N%'는 넘지 않아도 늘 적는다(로고가 없으면 '-').
// 문제가 하나라도 있거나 페이지 오류(예외·콘솔 error·자원 실패)가 있으면 종료 코드 1, 모두 clean이면 0.

import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const arg = (name, def) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : def; };
const port = arg("--port", "3101");
const [W, H] = arg("--size", "1280x720").split("x").map(Number);
const shotDir = arg("--shot", "");
const chromePath = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const base = `http://localhost:${port}/`;
const LIMIT = 10;   // 깃발 가림·간판 덮음 판정 기준(%)

try { await fetch(base); } catch { console.error(`서버가 없다: ${base}  먼저 PORT=${port} node dev-server.mjs`); process.exit(2); }

const profile = mkdtempSync(join(tmpdir(), "village-check-"));
const chrome = spawn(chromePath, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--no-default-browser-check", "--hide-scrollbars", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
const cleanup = () => { chrome.kill(); setTimeout(() => rmSync(profile, { recursive: true, force: true }), 500); };
const devPort = await new Promise((resolve, reject) => {
  let buf = "";
  chrome.stderr.on("data", d => { buf += d; const m = buf.match(/DevTools listening on ws:\/\/[^:]+:(\d+)\//); if (m) resolve(m[1]); });
  chrome.on("exit", () => reject(new Error("Chrome이 바로 꺼졌다. CHROME 경로를 확인하라.")));
});

const target = await (await fetch(`http://127.0.0.1:${devPort}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener("open", r, { once: true }));
let seq = 0; const pending = new Map(); const errors = [];
ws.addEventListener("message", ev => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; }
  if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errors.push(m.params.args.map(a => a.value ?? a.description).join(" "));
  // favicon.ico는 브라우저가 스스로 찾는 요청이라 뺀다(index.html에 아이콘이 없다)
  if (m.method === "Log.entryAdded" && m.params.entry.level === "error" && !/\/favicon\.ico$/.test(m.params.entry.url || "")) errors.push(`${m.params.entry.text} ${m.params.entry.url || ""}`.trim());
});
const send = (method, params = {}) => new Promise(r => { const i = ++seq; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await send("Runtime.enable"); await send("Page.enable"); await send("Log.enable");
await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });

// 페이지 안에서 도는 검사. 결과: { cells: {id: [i, j]}, issues: [...], fontPx, tabs }
const MEASURE = `(async () => {
  await document.fonts.ready;
  await new Promise(r => setTimeout(r, 900));   // 글꼴이 온 뒤 간판 쪽이 바뀌면 옮겨 가는 시간
  const LIMIT = ${LIMIT};
  const st = document.createElement("style");
  st.textContent = "#village * { pointer-events: all !important; } #village .glow, #village .glow *, #village .focus-ring, #village .drag-shadow, #village .bldg:not(.is-top) .rank-flag, #village .bldg:not(.is-top) .rank-flag *, #village .ground, #village .ground *, #village .ground-live, #village .ground-live *, #village .clouds, #village .clouds * { pointer-events: none !important; } .tabs, .village-title { pointer-events: none !important; }";
  document.head.append(st);
  const grid = (r, nx, ny) => { const a = []; for (let i = 1; i <= nx; i++) for (let j = 1; j <= ny; j++) a.push([r.left + r.width * i / (nx + 1), r.top + r.height * j / (ny + 1)]); return a; };
  const pct = (n, d) => Math.round(100 * n / d);
  const svg = document.getElementById("village"), signs = [...svg.querySelectorAll(".signs .sign")].filter(g => g.style.display !== "none"), issues = [];
  const at = (x, y) => document.elementFromPoint(x, y);
  const who = t => { if (!t) return "none"; const s = t.closest(".sign"); if (s) return "sign:" + s.dataset.id; const o = t.closest(".bldg, .hall, .award, .prop"); return !o ? "ground" : o.classList.contains("bldg") || o.classList.contains("award") ? o.dataset.id : o.getAttribute("class").split(" ")[0]; };
  // 간판 판·이름표가 가려졌나
  for (const g of signs) {
    const tag = g.querySelector(".name-tag"), id = g.dataset.id;
    const p = grid(g.querySelector(".sign-board").getBoundingClientRect(), 6, 6), q = grid(tag.querySelector(".name-tag-pill").getBoundingClientRect(), 8, 3);
    const hid = p.filter(([x, y]) => { const t = at(x, y); return !(t && g.contains(t)) || tag.contains(t); }).length;
    const th = q.filter(([x, y]) => { const t = at(x, y); return !(t && tag.contains(t)); }).length;
    if (hid) issues.push({ id, t: "sign-hidden:" + id + "=" + pct(hid, p.length) + "%" });
    if (th) issues.push({ id, t: "tag-hidden:" + id + "=" + pct(th, q.length) + "%" });
  }
  // 이름표끼리
  for (let i = 0; i < signs.length; i++) for (let j = i + 1; j < signs.length; j++) {
    const a = signs[i].querySelector(".name-tag-pill").getBoundingClientRect(), c = signs[j].querySelector(".name-tag-pill").getBoundingClientRect();
    if (Math.min(a.right, c.right) > Math.max(a.left, c.left) && Math.min(a.bottom, c.bottom) > Math.max(a.top, c.top)) issues.push({ id: signs[i].dataset.id, t: "tag-x-tag:" + signs[i].dataset.id + "/" + signs[j].dataset.id });
  }
  // 기관 깃발이 가려졌나(간판 층, 앞 건물, 소품 모두)
  for (const f of svg.querySelectorAll(".bldg .org-flag")) {
    const b = f.closest(".bldg"); if (b.style.display === "none") continue;
    const q = grid(f.querySelectorAll("rect")[1].getBoundingClientRect(), 8, 4), by = {};
    let n = 0;
    for (const [x, y] of q) { const t = at(x, y); if (t && f.contains(t)) continue; n++; const w = who(t); by[w] = (by[w] || 0) + 1; }
    if (pct(n, q.length) > LIMIT) {
      const top = Object.entries(by).sort((a, c) => c[1] - a[1]).map(([w, c]) => w + " " + pct(c, q.length) + "%").join(", ");
      issues.push({ id: b.dataset.id, t: "flag-hidden:" + b.dataset.id + "=" + pct(n, q.length) + "%(" + top + ")" });
    }
  }
  // 회관 로고가 가려졌나(둥근 판 안의 점만 본다)
  let logo = null;
  const lg = svg.querySelector(".hall .hall-logo");
  if (lg) {
    const r = lg.querySelector("image").getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, by = {};
    const q = grid(r, 9, 9).filter(([x, y]) => Math.hypot(x - cx, y - cy) <= r.width / 2);
    let n = 0;
    for (const [x, y] of q) { const t = at(x, y); if (t && lg.contains(t)) continue; n++; const w = who(t); by[w] = (by[w] || 0) + 1; }
    logo = pct(n, q.length);
    if (logo > LIMIT) issues.push({ id: "hall", t: "logo-hidden=" + logo + "%(" + Object.entries(by).map(([w, c]) => w + " " + pct(c, q.length) + "%").join(", ") + ")" });
  }
  // 간판(판+이름표)이 다른 건물·회관·수상 장식물을 덮나
  const layer = svg.querySelector(".signs"), boxes = signs.map(g => [g.querySelector(".sign-board").getBoundingClientRect(), g.querySelector(".name-tag-pill").getBoundingClientRect()]);
  layer.style.visibility = "hidden";
  signs.forEach((g, k) => {
    const q = [...grid(boxes[k][0], 6, 6), ...grid(boxes[k][1], 8, 3)], hit = {};
    for (const [x, y] of q) { const o = at(x, y), w = o && o.closest(".bldg, .hall, .award"); if (w && w.dataset.id !== g.dataset.id) { const n = w.dataset.id || "hall"; hit[n] = (hit[n] || 0) + 1; } }
    for (const [n, c] of Object.entries(hit)) if (pct(c, q.length) > LIMIT) issues.push({ id: g.dataset.id, t: "covers:" + g.dataset.id + ">" + n + "=" + pct(c, q.length) + "%" });
  });
  layer.style.visibility = "";
  st.remove();
  const cells = {}; for (const p of PROJECTS) cells[p.id] = window.VILLAGE.where(p.id);
  const t = svg.querySelector(".name-tag-text");
  return { cells, issues, logo, fontPx: +(svg.getScreenCTM().a * parseFloat(getComputedStyle(t).fontSize)).toFixed(1), tabs: Object.keys(PRESETS) };
})()`;

const load = async layout => { await send("Page.navigate", { url: `${base}?layout=${layout}` }); await new Promise(r => setTimeout(r, 1500)); };
let bad = 0, tabs = ["mine"], i = 0, fontPx = 0;
console.log(`마을 겹침 검사  ${W}x${H}  ${base}`);
while (i < tabs.length) {
  const key = tabs[i++];
  await load(key);
  const res = (await send("Runtime.evaluate", { expression: MEASURE, awaitPromise: true, returnByValue: true })).result;
  const v = res.result?.value;
  if (!v) { console.log(`${key}: 검사 실패 ${res.exceptionDetails?.exception?.description || ""}`); bad++; continue; }
  if (i === 1) { tabs = v.tabs; fontPx = v.fontPx; }
  bad += v.issues.length;
  console.log(`${key.padEnd(8)} ${v.issues.length ? v.issues.map(x => `${x.t} [${v.cells[x.id] || "-"}]`).join("  ") : "clean"}  · logo ${v.logo ?? "-"}%`);
  if (shotDir) {
    mkdirSync(shotDir, { recursive: true });
    const shot = await send("Page.captureScreenshot", { format: "png" });
    writeFileSync(join(shotDir, `village-${key}-${W}x${H}.png`), Buffer.from(shot.result.data, "base64"));
  }
}
console.log(`이름표 글자 ${fontPx}px · 문제 ${bad}건${errors.length ? " · 페이지 오류: " + errors.join(" | ") : " · 페이지 오류 0"}`);
ws.close();
cleanup();
process.exitCode = bad || errors.length ? 1 : 0;

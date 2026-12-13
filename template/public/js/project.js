// 설명 페이지: /project.html?id=<id>
// 1) projectView, villageHref: 데이터 → 화면에 보일 값. DOM을 쓰지 않는 순수 함수라 node vm에서 시험할 수 있다.
// 2) render: 그 값으로 화면을 그린다.
// 프로젝트 글은 data.js에서만 읽는다. "확인 필요"·빈 값은 숨기고, sources는 쓰지 않는다(출처 기록용).
(() => {
  const UNKNOWN = "확인 필요";
  const isBlank = v => v == null || v === UNKNOWN || (typeof v === "string" && v.trim() === "") || (Array.isArray(v) && v.length === 0);

  const SECTIONS = [
    { key: "problem", label: "문제", title: "어떤 문제였나요?" },
    { key: "approach", label: "접근", title: "이렇게 풀었어요" },
    { key: "result", label: "결과", title: "이만큼 달라졌어요" }
  ];

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  // 글 → HTML. 먼저 이스케이프한 뒤 **…** 표시를 바꾼다.
  // big이면 표시한 부분을 크게(<strong class="num">), 아니면 기호만 지운다. 짝이 안 맞는 **는 지운다.
  const textHTML = (text, big = false) =>
    esc(text).replace(/\*\*(.+?)\*\*/g, (_, s) => big ? `<strong class="num">${s}</strong>` : s).replaceAll("**", "");

  const sentences = text => text.trim().split(/(?<=\.)\s+/);

  function projectView(id, { PROJECTS = [], AWARDS = [], PRESETS = {}, drawIcon, drawBuilding }) {
    const p = PROJECTS.find(x => x.id === id);
    if (!p) return { found: false, title: "빈 터 · 포트폴리오 마을" };

    // 머리 그림: 건물 그림(buildings.js, 기관 로고 깃발 포함)이 주인공, 없으면 아이콘(icons.js), 둘 다 없으면 그림 없이
    const buildingSVG = typeof drawBuilding === "function" ? drawBuilding(p.id) || "" : "";
    const iconSVG = typeof drawIcon === "function" ? drawIcon(p.id) || "" : "";

    const hidden = ["oneLiner", "period", "role", "stack", "roles", "problem", "approach", "result"].filter(k => isBlank(p[k]));
    const show = k => !hidden.includes(k);
    const { type, href, label } = p.demo || {};
    const demo = (type === "page" || type === "link") && !isBlank(href)
      ? { state: type, href, label: isBlank(label) ? "체험하기" : label }
      : { state: "soon", label: "체험 준비 중" };

    return {
      found: true,
      id: p.id,
      title: `${p.name} · 포트폴리오 마을`,
      name: p.name,
      building: p.building && !isBlank(p.building.name) ? p.building.name : "",
      art: { kind: buildingSVG ? "building" : iconSVG ? "icon" : "none", iconSVG, buildingSVG },
      oneLinerHTML: show("oneLiner") ? textHTML(p.oneLiner) : "",
      jobs: show("roles") ? p.roles.filter(k => PRESETS[k]).map(k => PRESETS[k].label) : [],
      info: [["기간", "period"], ["역할", "role"]].filter(([, k]) => show(k)).map(([label, k]) => ({ label, value: p[k] })),
      stack: show("stack") ? p.stack : [],
      // 문제는 문단 하나, 접근·결과는 문장마다 한 행. 결과만 **…**를 크게 보여 준다.
      sections: SECTIONS.filter(s => show(s.key)).map(s => ({
        ...s,
        rowsHTML: s.key === "problem" ? [textHTML(p.problem)] : sentences(p[s.key]).map(r => textHTML(r, s.key === "result"))
      })),
      awards: AWARDS.filter(a => a.projectId === p.id).map(a => ({ kind: a.kind, name: a.name, detailHTML: isBlank(a.detail) ? "" : textHTML(a.detail) })),
      demo,
      hidden
    };
  }

  // 마을에서 쓰던 배치(?layout=)가 referrer에 있으면 그 배치로 돌아간다.
  function villageHref(referrer, presets) {
    try {
      const key = new URL(referrer).searchParams.get("layout");
      if (key && Object.hasOwn(presets, key)) return "/?layout=" + encodeURIComponent(key);
    } catch {}
    return "/";
  }

  /* ---------- 화면 그리기 ---------- */

  // 원점이 가운데인 잔디 타일(마름모 + 두께). a = 가로 반폭, t = 두께
  const tileSVG = (a, t) => `
    <g class="tile">
      <path d="M${-a} 0 L0 ${a / 2} L0 ${a / 2 + t} L${-a} ${t}Z" fill="var(--grass-2)" stroke="var(--line)" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M${a} 0 L0 ${a / 2} L0 ${a / 2 + t} L${a} ${t}Z" fill="var(--grass-edge)" stroke="var(--line)" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M${-a} 0 L0 ${-a / 2} L${a} 0 L0 ${a / 2}Z" fill="var(--grass-1)" stroke="var(--line)" stroke-width="1.5" stroke-linejoin="round"/>
    </g>`;

  const medalSVG = kind => `
    <svg class="medal ${kind === "statue" ? "gold" : "stone"}" viewBox="0 0 48 56" aria-hidden="true">
      <path d="M14 2h8l6 18h-8z" fill="var(--roof-blue)" stroke="var(--line)" stroke-width="2" stroke-linejoin="round"/>
      <path d="M34 2h-8l-6 18h8z" fill="var(--roof-red)" stroke="var(--line)" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="24" cy="36" r="17" class="medal-face" stroke="var(--line)" stroke-width="2"/>
      <circle cx="24" cy="36" r="11.5" class="medal-rim" fill="none" stroke-width="2"/>
      <path d="M24 28.5l2.3 4.6 5.1.7-3.7 3.6.9 5.1-4.6-2.4-4.6 2.4.9-5.1-3.7-3.6 5.1-.7z" class="medal-star" stroke="var(--line)" stroke-width="1.2" stroke-linejoin="round"/>
    </svg>`;

  function demoButton(demo) {
    if (demo.state === "page") return `<a class="btn cta" href="${esc(demo.href)}">${esc(demo.label)} <span aria-hidden="true">→</span></a>`;
    if (demo.state === "link") return `<a class="btn cta" href="${esc(demo.href)}" target="_blank" rel="noopener">${esc(demo.label)} <span aria-hidden="true">↗</span><span class="sr-only">(새 탭)</span></a>`;
    return `<button class="btn secondary" type="button" disabled>${esc(demo.label)}</button>`;
  }

  function sectionHTML(s, i) {
    const body = s.key === "problem"
      ? `<p class="story-text">${s.rowsHTML[0]}</p>`
      : `<ul class="rows ${s.key}">${s.rowsHTML.map(r => `<li>${r}</li>`).join("")}</ul>`;
    return `
      <section class="card story-card ${s.key}" aria-labelledby="sec-${s.key}">
        <div class="card-head">
          <span class="step" aria-hidden="true">${i + 1}</span>
          <div>
            <p class="card-label">${s.label}</p>
            <h2 id="sec-${s.key}">${s.title}</h2>
          </div>
        </div>
        ${body}
      </section>`;
  }

  // 머리 왼쪽 그림 칸. 나무 표지판(건물 이름)은 마을과 이어지는 고리라 두 경우 모두 단다.
  function artHTML(v) {
    const sign = v.building ? `<span class="sign">${esc(v.building)}</span>` : "";
    if (v.art.kind === "icon") return `
        <div class="hero-art icon-art">
          <div class="icon-disc"><svg class="icon" viewBox="0 0 64 64" role="img" aria-label="${esc(v.name)} 아이콘">${v.art.iconSVG}</svg></div>
          ${sign}
        </div>`;
    if (v.art.kind === "building") return `
        <div class="hero-art">
          <svg class="art" role="img" aria-label="${esc(v.building || v.name)} 건물 그림"><g class="art-g"></g></svg>
          ${sign}
        </div>`;
    return "";
  }

  function pageHTML(v, back) {
    const summary = v.info.length || v.stack.length ? `
      <section class="card summary" aria-label="요약">
        <dl class="info">
          ${v.info.map(i => `<div class="row"><dt>${i.label}</dt><dd>${esc(i.value)}</dd></div>`).join("")}
          ${v.stack.length ? `<div class="row"><dt>기술</dt><dd><ul class="chips">${v.stack.map(s => `<li class="chip">${esc(s)}</li>`).join("")}</ul></dd></div>` : ""}
        </dl>
      </section>` : "";

    const awards = v.awards.length ? `
      <section class="card awards" aria-labelledby="sec-awards">
        <h2 id="sec-awards">이 프로젝트로 받은 상</h2>
        <ul class="award-list">
          ${v.awards.map(a => `
            <li class="award">
              ${medalSVG(a.kind)}
              <div><p class="award-name">${esc(a.name)}</p>${a.detailHTML ? `<p class="award-detail">${a.detailHTML}</p>` : ""}</div>
            </li>`).join("")}
        </ul>
      </section>` : "";

    return `
      <nav class="topbar"><a class="btn secondary back" href="${esc(back)}"><span aria-hidden="true">←</span> 마을로</a></nav>
      <header class="hero${v.art.kind === "none" ? " no-art" : ""}">
        ${artHTML(v)}
        <div class="hero-text">
          ${v.jobs.length ? `<ul class="jobs" aria-label="직무">${v.jobs.map(j => `<li class="job">${esc(j)}</li>`).join("")}</ul>` : ""}
          <h1>${esc(v.name)}</h1>
          ${v.oneLinerHTML ? `<p class="one-liner">${v.oneLinerHTML}</p>` : ""}
          <div class="cta-row">${demoButton(v.demo)}</div>
        </div>
      </header>
      ${summary}
      <div class="story">${v.sections.map(sectionHTML).join("")}</div>
      ${awards}`;
  }

  function missingHTML(back) {
    return `
      <header class="hero missing">
        <div class="hero-art">
          <svg class="art" viewBox="-110 -60 220 120" aria-hidden="true">
            ${tileSVG(90, 12)}
            <path d="M-50 0 L0 -25 L50 0 L0 25Z" fill="none" stroke="var(--dirt-dark)" stroke-width="2.5" stroke-dasharray="6 5" stroke-linejoin="round"/>
          </svg>
        </div>
        <div class="hero-text">
          <h1>이 건물은 아직 지어지지 않았어요</h1>
          <p class="one-liner">주소가 맞는지 확인하거나, 마을에서 다른 건물을 골라 보세요.</p>
          <div class="cta-row"><a class="btn" href="${esc(back)}"><span aria-hidden="true">←</span> 마을로 돌아가기</a></div>
        </div>
      </header>`;
  }

  // 건물 그림을 잔디 타일 위에 올리고, 그림 크기(깃발 포함)에 맞춰 viewBox를 잡는다.
  function drawBuildingArt(buildingSVG) {
    const svg = document.querySelector(".hero-art .art");
    const g = svg.querySelector(".art-g");
    g.innerHTML = buildingSVG;
    const b = g.getBBox();
    const a = Math.max(-b.x, b.x + b.width, 40) * 1.25;
    g.insertAdjacentHTML("afterbegin", tileSVG(a, a * 0.13));
    const all = g.getBBox();
    const pad = Math.max(all.width, all.height) * 0.08;
    svg.setAttribute("viewBox", `${all.x - pad} ${all.y - pad} ${all.width + pad * 2} ${all.height + pad * 2}`);
  }

  function render() {
    const view = projectView(new URLSearchParams(location.search).get("id"), window);
    const back = villageHref(document.referrer, window.PRESETS || {});
    document.title = view.title;
    document.getElementById("app").innerHTML = view.found ? pageHTML(view, back) : missingHTML(back);
    if (view.found && view.art.kind === "building") drawBuildingArt(view.art.buildingSVG);
  }

  // node vm에서 시험할 수 있게 순수 함수 두 개만 밖으로 꺼낸다. 나머지 이름은 buildings.js 등과 겹치지 않게 안에 둔다.
  window.projectView = projectView;
  window.villageHref = villageHref;
  if (typeof document !== "undefined") render();
})();

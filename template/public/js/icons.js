/* 간판 아이콘 — 모노 라인
   window.drawIcon(id) → 0~64 좌표에 그린 '<g class="ic">…</g>' 문자열. 없는 id면 "".
   data.js 프로젝트의 icon 값(chart | eye | chat | chip)이면 기본 아이콘을, 없으면 이름표(short)의 첫 글자를 그린다.
   색과 선 굵기는 /css/icons.css의 클래스와 common.css 변수로 정한다(색 값을 여기 쓰지 않는다).
   쓰는 법: <svg viewBox="0 0 64 64">${drawIcon(id)}</svg> */
(function () {
  function P(c, d) { return "<path" + (c ? ' class="' + c + '"' : "") + ' d="' + d + '"/>'; }
  function C(c, x, y, r) { return "<circle" + (c ? ' class="' + c + '"' : "") + ' cx="' + x + '" cy="' + y + '" r="' + r + '"/>'; }

  var BASIC = {
    // 막대와 추세선: 데이터 분석
    chart: [P("ic-soft ic-thin", "M8 56H58"), P("", "M14 56V38H22V56M28 56V28H36V56M42 56V18H50V56"), P("ic-acc", "M10 30L26 20L38 24L56 8")],
    // 눈과 동공: 비전·탐지
    eye: [P("", "M6 32C14 18 24 12 32 12C40 12 50 18 58 32C50 46 40 52 32 52C24 52 14 46 6 32Z"), C("ic-fill-acc", 32, 32, 8)],
    // 말풍선: 서비스·대화
    chat: [P("", "M8 10H56V42H26L16 52V42H8Z"), P("ic-acc", "M18 22H46M18 31H38")],
    // 칩: 모델·하드웨어
    chip: [P("ic-soft", "M22 6V14M32 6V14M42 6V14M22 50V58M32 50V58M42 50V58M6 22H14M6 32H14M6 42H14M50 22H58M50 32H58M50 42H58"), P("", "M14 14H50V50H14Z"), P("ic-fill-acc", "M24 24H40V40H24Z")]
  };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); };

  window.drawIcon = function (id) {
    var list = Array.isArray(window.PROJECTS) ? window.PROJECTS : [];
    var p = list.filter(function (q) { return q && q.id === id; })[0];
    if (!p) return "";
    if (BASIC[p.icon]) return '<g class="ic">' + BASIC[p.icon].join("") + "</g>";
    var ch = [...String(p.short || p.name || "?")][0];
    return '<g class="ic">' + P("ic-soft", "M8 8H56V56H8Z") +
      '<text x="32" y="44" text-anchor="middle" style="font-family:var(--font-display);font-size:34px;fill:var(--icon-ink);stroke:none">' + esc(ch) + "</text></g>";
  };
})();

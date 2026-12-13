// 포트폴리오 마을 데이터 (유일한 데이터 출처)
// ※ 지금 내용은 가상 인물 '하람'의 예시다. 사람·학교·대회·수치는 모두 지어낸 것이다. 내 자료로 바꿔 쓴다.
// 규칙: 내 자료에 있는 사실만 쓴다. 모르는 글 칸은 "확인 필요", 모르는 기술 목록은 []로 둔다("확인 필요"·빈 칸은 화면에서 숨는다).
// sources는 근거 자료 경로이며 화면에 표시하지 않는다. 형식 설명은 docs/architecture.md '데이터 형식'.
// <script src="/js/data.js">로 읽는 일반 스크립트다(ES 모듈·fetch를 쓰지 않는다).

// 마을 회관. name은 현판 글자와 말풍선 제목, tagline은 말풍선 설명.
// logo(선택): 시계탑 둥근 판에 넣을 그림 경로. 없으면 시계를 그린다. href(선택): 회관을 누르면 갈 주소. 없으면 링크 없음.
window.HOME = {
  name: "구름숲대학교",
  tagline: "가상 인물 하람의 예시 마을"
};

window.PROJECTS = [
  {
    id: "bakery-forecast",
    name: "동네 빵집 수요 예측",
    short: "빵 수요 예측",
    building: { kind: "lab", color: "red", name: "요일 막대 관측소" },   // buildings.js에 B["bakery-forecast"] 장면이 있어 그것을 쓴다
    icon: "chart",
    oneLiner: "요일·날씨로 다음 날 빵 수요를 예측해 남는 빵을 줄인 프로젝트 (예시).",
    period: "2026.03 ~ 2026.05",
    role: "1인 프로젝트 · 데이터 수집, 모델링",
    stack: ["Python", "pandas", "LightGBM"],
    problem: "동네 빵집은 매일 감으로 빵을 구워 저녁마다 남는 빵이 많았다.",
    approach: "1년 치 판매 기록에 요일과 날씨를 붙였다. 요일별로 오차를 비교하며 모델을 골랐다. 사장님이 아침에 볼 수 있게 표 한 장으로 결과를 냈다.",
    result: "남는 빵이 **30% → 12%**로 줄었다. 예측 오차는 하루 평균 **9개**였다.",
    roles: ["data", "ai"],
    demo: { type: "none" },
    sources: ["자료/빵집 수요 예측.md"]
  },
  {
    id: "tiny-translator",
    name: "작게 줄인 번역 모델",
    short: "번역 모델 경량화",
    building: { kind: "tower", color: "blue", name: "줄이는 공장" },   // 장면 B["tiny-translator"]
    icon: "chip",
    oneLiner: "큰 번역 모델을 휴대폰에서 돌릴 만큼 작게 줄인 실험 (예시).",
    period: "2026.06 ~ 2026.08",
    role: "팀원 · 양자화와 속도 측정",
    stack: ["PyTorch", "ONNX", "양자화"],
    problem: "번역 모델이 너무 커서 휴대폰에서 한 문장에 몇 초씩 걸렸다.",
    approach: "가중치를 8비트로 줄이고, 자주 쓰지 않는 층을 덜어냈다. 줄일 때마다 번역 품질과 속도를 함께 쟀다.",
    result: "모델 크기를 **1.2GB → 310MB**로 줄였다. 번역 품질 점수는 **1점** 안에서 지켰다.",
    roles: ["ai"],
    demo: { type: "none" },
    sources: ["자료/번역 모델 경량화.md"]
  },
  {
    id: "recycle-sorter",
    name: "분리수거 사진 분류기",
    short: "분리수거 분류",
    building: { kind: "workshop", color: "green", name: "분류 공방" },
    icon: "eye",
    oneLiner: "쓰레기 사진을 찍으면 어느 통에 버릴지 알려 주는 분류 모델 (예시).",
    period: "2025.09 ~ 2025.12",
    role: "팀장 · 데이터 정리, 모델 학습",
    stack: ["Python", "PyTorch", "ResNet"],
    problem: "기숙사 분리수거장에 잘못 버린 쓰레기가 많았다.",
    approach: "직접 찍은 사진 2천 장을 6가지로 나눴다. 헷갈리는 종류끼리 사진을 더 모았다.",
    result: "6가지 분류 정확도 **91%**를 냈다.",
    roles: ["ai"],
    demo: { type: "none" },
    sources: ["자료/분리수거 분류기.md"]
  },
  {
    id: "library-seat-bot",
    name: "도서관 좌석 알림 챗봇",
    short: "좌석 알림 챗봇",
    building: { kind: "shop", color: "blue", name: "알림 상점" },
    icon: "chat",
    oneLiner: "원하는 열람실 자리가 나면 메신저로 알려 주는 챗봇 (예시).",
    period: "2026.01 ~ 2026.02",
    role: "1인 프로젝트 · 기획, 개발",
    stack: ["Node.js", "메신저 봇 API"],
    problem: "시험 기간에 빈자리를 찾으려 열람실을 여러 번 오갔다.",
    approach: "좌석 현황 페이지를 1분마다 읽어 바뀐 자리만 골랐다. 알림을 원하는 자리를 대화로 고르게 했다.",
    result: "시험 기간 2주 동안 **120명**이 썼다.",
    roles: ["service"],
    demo: { type: "link", href: "https://example.com/", label: "써 보기" },
    sources: ["자료/좌석 알림 챗봇.md"]
  },
  {
    id: "subway-crowd",
    name: "지하철 혼잡도 대시보드",
    short: "혼잡도 대시보드",
    building: { kind: "tower", color: "purple", name: "혼잡도 전망탑" },
    oneLiner: "역과 시간대별 혼잡도를 한눈에 보는 대시보드 (예시).",
    period: "확인 필요",
    role: "팀원 · 시각화",
    stack: ["Python", "Streamlit"],
    problem: "출근길에 덜 붐비는 칸과 시간을 알기 어려웠다.",
    approach: "공개 승하차 자료를 시간대별로 모아 역마다 붐비는 정도를 색으로 칠했다.",
    result: "수업 발표에서 **3개 노선**의 혼잡 시간대를 보여 줬다.",
    roles: ["data", "service"],
    demo: { type: "none" },
    sources: ["자료/혼잡도 대시보드.md"]
  },
  {
    id: "club-website",
    name: "동아리 홈페이지",
    short: "동아리 홈페이지",
    building: { kind: "lab", color: "purple", name: "동아리 연구소" },
    oneLiner: "동아리 소개와 모집을 한 페이지에 모은 홈페이지 (예시).",
    period: "2025.03 ~ 2025.04",
    role: "1인 프로젝트 · 디자인, 개발",
    stack: ["HTML", "CSS", "JavaScript"],
    problem: "모집 공지가 여러 곳에 흩어져 지원자가 길을 잃었다.",
    approach: "소개, 활동 사진, 지원 양식을 한 페이지에 모았다.",
    result: "그 학기 지원자가 **2배**로 늘었다.",
    roles: ["service"],
    demo: { type: "none" },
    sources: ["자료/동아리 홈페이지.md"]
  }
];

// 수상: kind는 "statue"(동상) | "monument"(비석). projectId가 있으면 누르면 그 설명 페이지로 간다.
window.AWARDS = [
  { id: "hackathon-prize", name: "구름숲대학교 교내 해커톤 최우수상", kind: "statue", detail: "좌석 알림 챗봇 · 2026.02 (예시)", projectId: "library-seat-bot" },
  { id: "data-contest-prize", name: "구름숲 데이터 분석 경진대회 우수상", kind: "monument", detail: "빵 수요 예측 · 2026.05 (예시)", projectId: "bakery-forecast" }
];

// 탭. mine('내 배치')은 첫 화면이고 칸 좌표를 직접 갖는다. ?edit로 옮긴 뒤 '내보내기'한 블록을 그대로 붙인다.
// 나머지는 직무 탭이다. order 순서대로 회관 가까운 칸부터 앉는다(앞 6칸이 금빛 강조 구역). 탭 순서 = 키 순서.
window.PRESETS = {
  mine: {
    label: "내 배치",
    cells: {
      "bakery-forecast": [2, 5],
      "tiny-translator": [5, 2],
      "recycle-sorter": [-5, 2],
      "library-seat-bot": [2, -5],
      "subway-crowd": [-5, -2],
      "club-website": [9, 2]
    },
    awards: {
      "hackathon-prize": [-3, 4],
      "data-contest-prize": [-3, 6]
    }
  },
  ai: { label: "AI 엔지니어", order: ["tiny-translator", "recycle-sorter", "bakery-forecast", "subway-crowd", "library-seat-bot", "club-website"] },
  data: { label: "데이터 분석", order: ["bakery-forecast", "subway-crowd", "recycle-sorter", "tiny-translator", "library-seat-bot", "club-website"] },
  service: { label: "서비스 개발", order: ["library-seat-bot", "club-website", "subway-crowd", "bakery-forecast", "recycle-sorter", "tiny-translator"] }
};

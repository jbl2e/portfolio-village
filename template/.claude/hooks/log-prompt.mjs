// UserPromptSubmit 훅: 사용자 프롬프트 원문을 docs/raw/inbox.md 끝에 덧붙인다. 정리는 sync-docs 스킬이 한다.
// 이 마을 프로젝트의 .claude/settings.json에만 건다(플러그인 전체에 걸면 다른 프로젝트의 프롬프트까지 모은다).
// stdout에 아무것도 쓰지 않는다 (UserPromptSubmit의 stdout은 대화 맥락에 들어가기 때문).
// 실패해도 사용자 입력을 막지 않도록 항상 exit 0.
import { appendFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";

const REDACT = [
  /sk-[A-Za-z0-9_-]{16,}/g,                    // OpenAI·Anthropic 계열 키
  /gh[pousr]_[A-Za-z0-9]{20,}/g,               // GitHub 토큰
  /AIza[0-9A-Za-z_-]{30,}/g,                   // Google API 키
  /xox[abpr]-[A-Za-z0-9-]{10,}/g,              // Slack 토큰
  /((?:authtoken|api[_-]?key|token|secret|password)\s*[:=]?\s*)[^\s"'`]{12,}/gi,  // 라벨 뒤의 값
];
const redact = s => REDACT.reduce((t, re) => t.replace(re, (m, label) => (typeof label === "string" ? label : "") + "[가림]"), s);

let raw = "";
process.stdin.on("data", d => (raw += d));
process.stdin.on("end", () => {
  try {
    const { prompt = "", session_id = "" } = JSON.parse(raw || "{}");
    const text = prompt.trim();
    if (!text || /^\/\S+$/.test(text)) return;   // 빈 입력, 인자 없는 슬래시 명령(/sync-docs 등)은 건너뜀
    // 서브에이전트 보고, 백그라운드 알림, 시스템 메시지도 이 훅을 지나가므로 건너뜀 (사용자 입력이 아님)
    if (/^(<agent-message|<cross-session-message|<task-notification|<system-reminder|<local-command-|\[SYSTEM NOTIFICATION|\[Request interrupted)/.test(text)) return;

    const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
    const file = join(root, "docs", "raw", "inbox.md");
    const now = new Intl.DateTimeFormat("sv-SE", {
      year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
    }).format(new Date());
    mkdirSync(dirname(file), { recursive: true });
    appendFileSync(file, `\n## ${now} · ${String(session_id).slice(0, 8)}\n\n${redact(text)}\n`);
  } catch {
    // 기록 실패는 무시한다
  }
});

# Portfolio Village — an isometric portfolio village built from your own experience

**English** | [한국어](README.md)

<p align="center">
  <img src="assets/preview-1920.png" alt="Example village in the template (fictional person)" width="640">
  <br>
  <sub>The example village in the template (fictional person · 6 projects · 2 awards). UI text is Korean for now.</sub>
</p>

<p align="center">
  <!-- GIF placeholder: the author's real village GIF goes in assets/ (later) -->
  <a href="https://portfolio-village.vercel.app">See the author's village →</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Version-0.1.0-brightgreen.svg" alt="Version">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License"></a>
  <img src="https://img.shields.io/badge/Claude_Code-Plugin-purple.svg" alt="Claude Code Plugin">
</p>

> **A portfolio built from your cover letters.** Feed in the cover letters / personal statements (자기소개서) that describe your projects, and they become an isometric portfolio village: a building for every project, a statue for every award. From there, with this plugin's skills and hooks, you can go on to build pages where visitors try your projects hands-on, together with an agent. It all starts with one line: **"build my portfolio village"** (or **"포트폴리오 마을 만들어줘"**).

> ver 0.1.0 (prototype)

## Features

- **The village is the portfolio** — a town hall in the middle (your school or organization), project buildings around it, small statues and monuments for awards. Click a building to open its problem → approach → result page.
- **Job tabs** — switching tabs makes the projects that fit that role hop closer to the hall (the gold highlight zone). The first tab, "my layout", is arranged by dragging in `?edit` mode.
- **Basic buildings, scenes if you want** — the village first appears with four basic building kinds (lab, tower, workshop, shop). Only the projects you pick are redrawn as "scene buildings" that show what you did.
- **Only facts from your materials** — every number on a project card carries its source; gaps are not invented but kept as interview questions. Site data is written only after you confirm.
- **The way of working, too** — one subagent per step with the main session only reviewing, an md knowledge base, a prompt-collecting hook, and a docs-sync skill.

## Workflow

```
Step 0: Copy the template (existing files are never overwritten)
Step 1: Receive materials (any folder or file, any format)
Step 2: Organize (project cards, a source for every number, gaps become interview questions)
Step 3: Confirm with you (interview the gaps, what must stay private)
Step 4: Write data.js
Step 5: Job tabs and layout, check the first screen (npm run dev)
Step 6: Scene buildings (optional: 3 suggestions → draw-building)
Step 7: Deploy guide (Vercel, only after you confirm)
```

## Installation

### Via marketplace

```shell
/plugin marketplace add jbl2e/portfolio-village
/plugin install portfolio-village@portfolio-village
```

Requires Node 22+. The overlap check script uses Google Chrome.

## Usage

Open Claude Code in an empty folder for your village and say:

```
build my portfolio village
포트폴리오 마을 만들어줘
```

To redraw one project as a scene building:

```
draw this project's building as a scene
```

To fold collected prompts into the docs:

```
sync docs
```

## Generated files

```
my-village/
├── CLAUDE.md                 # session entry point: rules, doc map
├── public/                   # the deployed site (no build step)
│   ├── index.html            # village
│   ├── project.html          # project page (?id=)
│   ├── css/                  # common.css design tokens + page CSS
│   └── js/
│       ├── data.js           # single source of data (HOME · PROJECTS · AWARDS · PRESETS)
│       ├── village.js        # grid, tabs, paths, signs, edit mode
│       ├── buildings.js      # buildings, hall, award and prop drawings
│       ├── icons.js          # sign icons
│       └── project.js        # project page
├── docs/
│   ├── plan.md  architecture.md  memory.md  projects.md
│   ├── adr/                  # decision records
│   ├── briefs/               # subagent briefs
│   └── raw/inbox.md          # prompts collected by the hook
├── .claude/                  # prompt-collecting hook (this project only)
├── scripts/check-village-overlap.mjs
├── dev-server.mjs  package.json  .gitignore  .vercelignore
```

## How it works

The village project ships with an md knowledge base (`CLAUDE.md`, `docs/plan.md` · `architecture.md` · `memory.md` · `adr/`), so a new session can continue under the same rules without the earlier conversation. A hook in the project's `.claude/` appends your prompts to `docs/raw/inbox.md` (key-like strings are masked), and the `sync-docs` skill moves decisions into ADRs, progress into the plan, and facts into memory. The hook is installed only in the village project, not plugin-wide, so prompts from your other projects are never collected. Each step gets a brief in `docs/briefs/` and one subagent; the main session reviews the result with screenshots and passes your feedback back to the same agent.

## License

MIT

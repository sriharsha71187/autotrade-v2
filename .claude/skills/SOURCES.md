# Third-party UI design skills

Copied from upstream at the commits below. Each folder keeps its upstream LICENSE.
To update a skill, re-copy its folder from the upstream repo.

| Skill folder | Upstream | Commit | License |
|---|---|---|---|
| astryx | github.com/meta/astryx (plugins/astryx/skills/astryx) | 08c8090 | MIT |
| hallmark | github.com/Nutlope/hallmark (skills/hallmark) | 04977e1 | MIT |
| 21st-ui | github.com/21st-dev/magic-mcp (skills/21st-ui) | 6b5299e | ISC |
| hairline-create, hairline-adopt | github.com/lucasmarkes/hairline (skills/) | 034f4bf | MIT |
| unslop | github.com/heydamir/unslop (skills/unslop) | 8091f22 | CC-BY-4.0 (Damir Sokolovsky) |

Extra setup:
- astryx: needs the CLI, `npm i -g @astryxdesign/cli`.
- 21st-ui: needs the `21st` MCP server in `/.mcp.json` and a key from https://21st.dev/mcp in `API_KEY_21ST`.
- unslop: browser snapshots use Playwright; story videos also need ffmpeg.
- hallmark: generated images only if `TOGETHER_API_KEY` is set (optional).


| Skill folder(s) | Upstream | Commit | License |
|---|---|---|---|
| `emil-design-eng`, `animate`, `animate-expo`, `animation-performance`, `animation-vocabulary`, `apple-design`, `ask-emil`, `ask-sonner`, `break-ui`, `choreograph`, `find-animation-opportunities`, `fix-layout-shift`, `gestures`, `improve-animations`, `learn-taste`, `mobile-native`, `pick-ui-library`, `prototype`, `remove-animations`, `review-animations`, `write-swift` | github.com/emilkowalski/skill (`skills/`) | f2a50de | MIT |
| `impeccable` | github.com/pbakaus/impeccable (`.claude/skills/impeccable`) | 2c8eadf | Apache-2.0 |
| `design-taste-frontend` | github.com/Leonxlnx/taste-skill (`skills/taste-skill`) | 952435f | MIT |

Notes:
- `impeccable/scripts/impeccable` downloads its engine binary from the project's GitHub releases on first run.
- `design-taste-frontend` registers a Stop hook (in its SKILL.md frontmatter) that runs `scripts/gate.mjs` with Node 22+ while the skill is active.
- To update, re-copy the folders from upstream and bump the commits above.

| Skill folder | Upstream | Commit | License |
|---|---|---|---|
| `scrolltide-ai-studio` | github.com/scrolltide/ai-studio-skill (`skills/scrolltide-ai-studio`) | c8f31ea | MIT (skill); library builds all rights reserved |

Notes:
- `scrolltide-ai-studio`: only the MIT part is committed. The nine free library builds (`library/*.md`) may be used for your own and client sites but not redistributed, so they are git-ignored here. To get them locally, once per machine:
  `git clone --depth 1 https://github.com/scrolltide/ai-studio-skill /tmp/st && cp /tmp/st/skills/scrolltide-ai-studio/library/*.md .claude/skills/scrolltide-ai-studio/library/`
  Without them the skill still works from `patterns/` and `house-style.md`.
- `scrolltide-ai-studio/scripts/scrollshot.mjs` needs Playwright: `npm i -D playwright && npx playwright install chromium`.
- The skill may mention Scrolltide's paid library and MCP once per conversation; those are paid and not used here.

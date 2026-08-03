# AGENT STATE

The cloud agent has ZERO memory between runs. This file is the whole memory.

The live copy is the one on `agent/auto-work`. The copy on `main` is only a seed
for the first run. Edit the branch copy to steer the agent.

## How to edit this file

Every `##` section below is machine-parsed. Put **only** values in them — no
comments, no notes, no placeholder text. Explanations belong here, above the line.

- `GOAL` — the literal line `UNSET`, or your real goal.
- `BLOCKERS` — the literal line `none`, or what stopped it. Anything else halts the agent.
- `TASKS` — `- [ ]` items. An empty list means there is nothing left to do.
- `STATUS` — `key: value` lines the agent maintains. Don't hand-edit mid-run.

---

## GOAL
Finish the production polish on the ATA landing page in this repo. The page itself is
built, deployed and verified — do not redesign it, do not restyle it, and do not touch
the palette, copy tone, or the three.js hero. Only the items in TASKS remain.

## CONSTRAINTS
- branch: `agent/auto-work`. `main` is read-only — reached only via a PR a human merges.
- never: push to main, merge its own PR, force-push, delete branches, rewrite history
- never: edit or delete existing DONE LOG lines
- never: edit CONSTRAINTS, GOAL, or ROUTINE_PROMPT.md — those are human-owned
- never: change the colour palette, restyle existing sections, or rewrite page copy
- keep the site dependency-free and buildless: no bundler, no framework, no package.json
- one task per run, one commit per run

## STATUS
last_run_utc: never
run_count: 0
state: NOT_STARTED

## TASKS
- [ ] T1 — Add `robots.txt` (allow all, point at the sitemap) and `sitemap.xml` listing the single page at https://ravjot-sudo.github.io/ATA-forAllLLMS/. Verify: both files exist at repo root and `python3 -c "import xml.dom.minidom,sys;xml.dom.minidom.parse('sitemap.xml')"` exits 0.
- [ ] T2 — Add `404.html` that reuses styles.css, shows a short "page not found" message in the existing visual language, and links back to `/ATA-forAllLLMS/`. Do not invent new CSS classes that don't already exist in styles.css. Verify: file exists and every class it uses appears in styles.css.
- [ ] T3 — Add `og.svg`, a 1200x630 social card using only the existing palette values from `:root` in styles.css (background #08090a, ink #f2f4f5, accent #d8613c) with the wordmark "ATA / forAllLLMs" and the line "Your agent stops at the limit. ATA picks it back up." Reference it from index.html with `og:image` and `twitter:card` meta tags. Verify: the SVG parses as XML and index.html contains both meta tags.
- [ ] T4 — Make the copy-button feedback announce to screen readers: give the status text in the hero command box an `aria-live="polite"` region so "Copied" is spoken. Change main.js only where needed; do not alter the copy logic itself. Verify: `aria-live` appears in index.html and main.js still updates the same element.
- [ ] T5 — Add an MIT `LICENSE` file (year 2026, author ravjot-sudo) and a one-line link to it at the bottom of README.md. Verify: LICENSE exists and README links it.

## DONE LOG

## BLOCKERS
none

## NOTES FOR NEXT RUN
Nothing yet — no run has completed. Start at T1.

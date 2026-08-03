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
- [ ] T1 — PROOF-OF-LIFE. Change nothing except this file. Append one line to DONE LOG reading `PROOF | <utc timestamp> | push works`, then commit and push. This exists to prove the push path works before any real work is attempted. If the push fails, write the exact git error into BLOCKERS and stop.
- [ ] T2 — Add `<meta name="description">` to `404.html` (it has none) matching the tone of the one in index.html, and add `<html lang="en">` verification — confirm 404.html already has it. Verify: `grep -c 'name="description"' 404.html` returns 1.
- [ ] T3 — The install tab labelled "CLI" tells people to run `npx ata init`, but no `ata` package is published, so that command fails for every visitor. Add a short, honest note directly under that tab's code block saying the CLI is not published yet and pointing at the "Template repo" tab as the working path. Match the existing `.tabs__note` styling — do not add new CSS. Verify: index.html contains the note inside the `data-panel="cli"` block.
- [ ] T4 — Add `<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>` to the head of index.html, since both three.js and anime.js load from there. Verify: `grep -c preconnect index.html` returns 1.
- [ ] T5 — In README.md, add a short "Deployed at" line near the top linking https://ravjot-sudo.github.io/ATA-forAllLLMS/. Verify: README contains that URL.

## DONE LOG

## BLOCKERS
none

## NOTES FOR NEXT RUN
No run has ever landed a commit. A run was fired on 2026-08-02 at 23:55 UTC and
the remote was polled for nine minutes: no commit, no PR, nothing. The cause is
unknown from outside — it may be that the cloud session cannot push at all.

That is why T1 is a proof-of-life task that touches nothing but DONE LOG. Do it
first and do not skip it. If the push fails, the exact git error in BLOCKERS is
the single most useful thing you can leave behind.

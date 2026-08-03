# ATA — forAllLLMs

Landing page for **ATA (Auto Task Continuation)** — an agent harness that keeps a long task
moving across token-window resets, in the cloud, with no machine left running.

## What this repo is

The marketing site only. Static HTML, CSS and JS. No build step, no dependencies,
no framework. It deploys to GitHub Pages as-is.

```
index.html    markup + copy
styles.css    theme tokens, layout, motion
main.js       theme toggle, scroll reveal, tabs, copy button
```

## Run it locally

```bash
npx serve .
```

Any static server works — there is nothing to compile.

## Deploy

Settings → Pages → Source: `main` / root. That's the whole deploy.

## Design notes

Colour, type and spacing follow a deliberately sober system — no gradient wash, no
decorative motion. Every animation earns its place by explaining something:

| Effect | Why it exists |
|---|---|
| Hero word stagger | Draws the eye through the two-clause headline in reading order |
| Timeline reveal | The before/after bands *are* a sequence, so they arrive as one |
| Card flip | Front states the claim, back gives the evidence — 3D flip on hover, `500ms cubic-bezier(.77,0,.175,1)`, features staggered 50ms apart |
| Provider marquee | Communicates breadth without a logo wall; pauses on hover |
| Count-up | Only on the cadence figure, where the number is the point |

Theme follows the OS by default and remembers an explicit override in `localStorage`.
`prefers-reduced-motion: reduce` disables every animation, including the flip.

## Accessibility

- Skip link, visible focus rings, semantic landmarks
- Tab list is keyboard-driven (arrow keys wrap)
- Flip cards are focusable and flip on `:focus-visible`, not hover alone
- Under 660px the flip is dropped entirely and the back face renders statically —
  hover-only content is unreachable on touch
- No horizontal page scroll at any width; wide content scrolls inside its own container

## Verified

Checked in-browser at 375px, 800px and 1280px, in both themes:
document never scrolls horizontally, tab `aria-selected` stays in sync with panel
visibility, the theme toggle round-trips and persists, and the flip transition
measures exactly `transform 0.5s cubic-bezier(0.77, 0, 0.175, 1)`.

## Status

The page describes the Claude adapter, which is the one that runs today. Other
providers are stubs against the same interface. The copy says so on the page —
please keep it honest if you edit it.

---

MIT licensed — see [LICENSE](LICENSE).

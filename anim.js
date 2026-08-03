/* anime.js grid work — the opening sequence and the site-wide cursor field.
   Both are the same idea: a stagger that radiates out from one cell of a grid. */

import { animate, stagger, utils } from 'https://cdn.jsdelivr.net/npm/animejs@4/+esm';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ── 1. opening sequence ───────────────────────────────────────────
   An 11x4 grid that pulses out from a random cell, looping until the
   page is ready. This is how the site opens.                        */
(() => {
  const veil = document.getElementById('preload');
  if (!veil) return;

  const COLS = 11, ROWS = 4;

  const dismiss = () => {
    veil.classList.add('is-gone');
    document.body.classList.remove('is-loading');
    /* main.js holds the hero entrance until this lands */
    dispatchEvent(new Event('ata:ready'));
    setTimeout(() => veil.remove(), 700);
  };

  if (reduced) { dismiss(); return; }

  const grid = veil.querySelector('.preload__grid');
  for (let i = 0; i < COLS * ROWS; i++) {
    const s = document.createElement('i');
    s.className = 'square';
    grid.appendChild(s);
  }

  const $squares = utils.$('#preload .square');
  let running = true;

  function animateGrid() {
    if (!running) return;
    animate($squares, {
      scale: [
        { to: [0, 1.25] },
        { to: 0 }
      ],
      boxShadow: [
        { to: '0 0 1rem 0 currentColor' },
        { to: '0 0 0rem 0 currentColor' }
      ],
      delay: stagger(100, {
        grid: [COLS, ROWS],
        from: utils.random(0, COLS * ROWS)
      }),
      onComplete: animateGrid
    });
  }
  animateGrid();

  /* hold the veil until the page is genuinely ready, but never trap anyone */
  const MIN_MS = 1400, MAX_MS = 4000;
  const start = performance.now();
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    const wait = Math.max(0, MIN_MS - (performance.now() - start));
    setTimeout(() => { running = false; dismiss(); }, wait);
  };

  if (document.readyState === 'complete') finish();
  else addEventListener('load', finish, { once: true });
  setTimeout(finish, MAX_MS);      // never hold the page hostage to a slow asset
})();

/* ── 2. site-wide cursor field ─────────────────────────────────────
   A fixed grid behind everything. Moving the pointer fires the same
   stagger, radiating from whichever cell you are over.               */
(() => {
  const field = document.getElementById('field');
  if (!field || reduced) return;
  if (matchMedia('(hover: none)').matches) return;   // no cursor to follow

  const CELL = 46;                  // px — dense enough to read as a field, still ~500 nodes
  let cols = 0, rows = 0, cells = [];

  const build = () => {
    cols = Math.ceil(innerWidth / CELL);
    rows = Math.ceil(innerHeight / CELL);
    field.style.setProperty('--cols', cols);
    field.style.setProperty('--rows', rows);
    field.replaceChildren();
    const frag = document.createDocumentFragment();
    for (let i = 0; i < cols * rows; i++) {
      const s = document.createElement('i');
      s.className = 'square';
      frag.appendChild(s);
    }
    field.appendChild(frag);
    cells = utils.$('#field .square');
  };

  build();

  let rt;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(build, 200); }, { passive: true });

  /* One ripple per cell entered, rate-limited. Without the throttle a fast
     drag would restart a few hundred animations every frame. */
  let lastIndex = -1, lastFire = 0;
  const GAP = 220;

  addEventListener('pointermove', (e) => {
    const col = Math.floor(e.clientX / CELL);
    const row = Math.floor(e.clientY / CELL);
    const index = row * cols + col;
    const now = performance.now();
    if (index === lastIndex || now - lastFire < GAP) return;
    if (index < 0 || index >= cells.length) return;
    lastIndex = index;
    lastFire = now;

    animate(cells, {
      scale: [
        { to: [0, 1] },
        { to: 0 }
      ],
      /* a tight halo — at 1rem on a 3px dot the glow swallows the dot */
      boxShadow: [
        { to: '0 0 .35rem 0 currentColor' },
        { to: '0 0 0rem 0 currentColor' }
      ],
      delay: stagger(30, { grid: [cols, rows], from: index })
    });
  }, { passive: true });
})();

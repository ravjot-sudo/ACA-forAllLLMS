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

  /* Continuous field, not discrete ripples.
     Re-triggering a staggered animation on every cell change reads as
     stepping, because each new ripple restarts the previous one mid-flight.
     Instead the cursor is eased toward the pointer and every frame each dot
     near it is scaled by a smoothstep falloff. Nothing restarts, so there is
     nothing to stutter.

     Cost stays flat: only the dots inside the radius are touched, ~60 of
     them, rather than all ~500. */
  const R = 165;                  // px of influence
  const EASE = 0.16;              // cursor follow — lower is heavier
  let px = 0, py = 0, tx = -9999, ty = -9999, seen = false;
  let lit = new Set();

  addEventListener('pointermove', (e) => {
    tx = e.clientX; ty = e.clientY;
    if (!seen) { px = tx; py = ty; seen = true; }   // don't fly in from 0,0
  }, { passive: true });

  addEventListener('pointerleave', () => { tx = -9999; ty = -9999; }, { passive: true });

  const frame = () => {
    px += (tx - px) * EASE;
    py += (ty - py) * EASE;

    const c0 = Math.max(0, Math.floor((px - R) / CELL));
    const c1 = Math.min(cols - 1, Math.floor((px + R) / CELL));
    const r0 = Math.max(0, Math.floor((py - R) / CELL));
    const r1 = Math.min(rows - 1, Math.floor((py + R) / CELL));

    const next = new Set();
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        const i = r * cols + c;
        const el = cells[i];
        if (!el) continue;
        const dx = (c + 0.5) * CELL - px;
        const dy = (r + 0.5) * CELL - py;
        const d = Math.hypot(dx, dy);
        if (d >= R) continue;
        const t = 1 - d / R;
        const s = t * t * (3 - 2 * t);            // smoothstep, so the rim reaches 0
        el.style.transform = `scale(${(s * 2.4).toFixed(3)})`;
        el.style.opacity = s.toFixed(3);
        next.add(i);
      }
    }
    /* dots that fell out of range were already near zero at the rim */
    for (const i of lit) {
      if (!next.has(i)) { cells[i].style.transform = 'scale(0)'; cells[i].style.opacity = '0'; }
    }
    lit = next;

    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
})();

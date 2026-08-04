/* anime.js grid work — the opening sequence and the site-wide cursor field.
   Both are the same idea: a stagger that radiates out from one cell of a grid. */

import * as anime from 'https://cdn.jsdelivr.net/npm/animejs@4/+esm';

const { animate, stagger, utils, createTimeline, onScroll, createSpring } = anime;

/* Same physics as the card stack, so the whole page moves with one hand. */
const SPRING = createSpring({ stiffness: 220, damping: 28, mass: 1 });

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
    setTimeout(() => {
      running = false;
      /* Exit as one timeline instead of racing setTimeouts: the grid
         collapses from a corner, the wordmark lifts, then the veil goes. */
      createTimeline({ defaults: { duration: 460, ease: 'outQuad' } })
        .add($squares, {
          scale: 0,
          delay: stagger(18, { grid: [COLS, ROWS], from: 0 })
        })
        .add('.preload__word', { opacity: 0, y: -14, duration: 340 }, '<-=260')
        .add(veil, { opacity: 0, duration: 420, onComplete: dismiss }, '<-=120');
    }, wait);
  };

  if (document.readyState === 'complete') finish();
  else addEventListener('load', finish, { once: true });
  setTimeout(finish, MAX_MS);      // never hold the page hostage to a slow asset
})();

/* ── 1b. hero ring, made of particles ──────────────────────────────
   Was a three.js point cloud. Rebuilt as DOM particles for two reasons:
   it now speaks the same dot language as the cursor field, and additive
   WebGL sprites on overlapping coils kept summing to a white smear no
   amount of dimming fixed.

   anime.js owns the behaviour — the run travelling the ring, dying when
   the window empties, then resuming from exactly where it died. The
   per-frame 3D projection is plain math, same as the cursor field. */
(() => {
  const mount = document.getElementById('hero3d');
  if (!mount || reduced) return;

  const N = 190;                 // particles
  const TURNS = 3;               // coils, so it reads as depth not a circle
  const FOV = 3.0;

  const dots = [];
  const base = [];
  const frag = document.createDocumentFragment();

  for (let i = 0; i < N; i++) {
    const t = i / N;
    const a = t * Math.PI * 2 * TURNS;
    const wob = 0.10 * Math.sin(a * 2.7) + 0.05 * Math.cos(a * 5.1);
    const r = 1 + wob;
    base.push({
      t,
      x: Math.cos(a) * r,
      y: Math.sin(a) * r * 0.42 + Math.sin(t * Math.PI * 2) * 0.30,
      z: Math.sin(a) * r * 0.55
    });
    const el = document.createElement('i');
    el.className = 'particle';
    frag.appendChild(el);
    dots.push(el);
  }
  mount.appendChild(frag);

  /* the run: head advances, dies when the window empties, resumes from
     the same place. anime drives it so the timing lives in one object. */
  const run = { head: 0, alive: 1 };
  createTimeline({ loop: true })
    .add(run, { head: 0.42, duration: 5200, ease: 'linear' }, 0)
    .add(run, { alive: 0, duration: 420, ease: 'out(2)' }, '<-=120')
    .add(run, { alive: 0, duration: 1100, ease: 'linear' })          // the dry window
    .add(run, { alive: 1, duration: 520, ease: 'out(2)' })
    .add(run, { head: 1, duration: 5200, ease: 'linear' })
    .add(run, { alive: 0, duration: 420, ease: 'out(2)' }, '<-=120')
    .add(run, { alive: 0, duration: 1100, ease: 'linear' })
    .add(run, { alive: 1, head: 0, duration: 520, ease: 'out(2)' });

  let yaw = 0, w = 0, h = 0;
  const measure = () => {
    w = mount.clientWidth; h = mount.clientHeight;
    if (w) project();          // reposition immediately on resize, don't wait for a frame
  };
  new ResizeObserver(measure).observe(mount);

  let onScreenNow = true;
  new IntersectionObserver(([e]) => { onScreenNow = e.isIntersecting; }, { threshold: 0.02 })
    .observe(mount);

  const project = () => {
    if (!w) return;
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const R = Math.min(w, h) * 0.36;
    const ox = w / 2, oy = h / 2;

    for (let i = 0; i < N; i++) {
      const p = base[i];
      const x = p.x * cy - p.z * sy;
      const z = p.x * sy + p.z * cy;
      const persp = FOV / (FOV - z);
      const sx = ox + x * R * persp;
      const sy2 = oy + p.y * R * persp;

      /* distance behind the head, wrapped — this is the comet tail */
      let d = run.head - p.t;
      d -= Math.floor(d);
      const tail = d < 0.17 ? 1 - d / 0.17 : 0;
      const glow = tail * tail * run.alive;

      const depth = (persp - 0.72) / 0.9;
      const scale = (0.55 + depth * 0.5) * (1 + glow * 1.9);
      dots[i].style.transform =
        `translate3d(${sx.toFixed(1)}px, ${sy2.toFixed(1)}px, 0) scale(${scale.toFixed(2)})`;
      dots[i].style.opacity = utils.clamp(0.12 + depth * 0.26 + glow * 0.8, 0, 1).toFixed(3);
      dots[i].style.backgroundColor = glow > 0.06 ? 'var(--accent)' : '';
    }
  };

  /* Place them once, synchronously. The particles start at opacity 0 in CSS
     because an unpositioned particle sits at the mount's top-left — without
     this first pass, loading in a background tab (where rAF is throttled and
     the loop below early-returns) shows all 190 stacked in the corner. */
  measure();

  let last = performance.now();
  const frame = (now) => {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (!onScreenNow || document.hidden || !w) return;
    yaw += dt * 0.34;
    project();
  };
  requestAnimationFrame(frame);
})();

/* ── 2. stat counters ──────────────────────────────────────────────
   anime drives the number and rounds it through a modifier, so there is
   no hand-rolled easing loop to keep in sync with the rest of the page. */
(() => {
  const nums = utils.$('[data-count]');
  if (!nums.length) return;
  if (reduced) return;                       // the HTML already holds the final value

  nums.forEach((el) => {
    const to = Number(el.dataset.count);
    if (!Number.isFinite(to)) return;
    /* Animate a proxy, not the element. Targeting innerHTML directly makes
       anime write the `from` value at init, so a scroll trigger that never
       fires would leave the stat reading 0 — worse than the static markup
       this replaced. The DOM keeps its real value until the tween runs. */
    const proxy = { v: 0 };
    animate(proxy, {
      v: to,
      duration: 1100,
      ease: 'out(3)',
      modifier: utils.round(0),
      onUpdate: () => { el.textContent = String(proxy.v); },
      /* anime's own scroll observer rather than a second IntersectionObserver */
      autoplay: onScroll({ target: el, enter: 'bottom-=60 top', repeat: false })
    });
  });
})();

/* ── 3. provider cards deal in ─────────────────────────────────────
   The connect grid is the point of that section, so it arrives as a
   deliberate stagger rather than fading in with everything else.      */
(() => {
  const list = document.getElementById('providers');
  if (!list || reduced) return;
  const cards = utils.$('#providers .prov');
  if (!cards.length) return;

  utils.set(cards, { opacity: 0, y: 20, scale: 0.97 });

  let played = false;
  animate(cards, {
    opacity: 1,
    y: 0,
    scale: 1,
    ease: SPRING,
    delay: stagger(55),
    onBegin: () => { played = true; },
    autoplay: onScroll({ target: list, enter: 'bottom-=80 top', repeat: false })
  });

  /* Hiding content behind a scroll trigger means a trigger that never fires
     takes the whole connect grid with it. If it hasn't played by then, show
     the cards outright — a missed animation is survivable, a blank section
     is not. */
  setTimeout(() => {
    if (!played) utils.set(cards, { opacity: 1, y: 0, scale: 1 });
  }, 6000);
})();

/* ── 4. hero eyebrow resolves out of noise ─────────────────────────
   Fires only once the veil lifts, so it is not spent behind the grid. */
(() => {
  const el = document.querySelector('.eyebrow');
  if (!el || reduced || typeof anime.scrambleText !== 'function') return;
  const run = () => animate(el, {
    scrambleText: { chars: 'lowercase' },
    duration: 1200,
    ease: 'out(2)'
  });
  if (document.getElementById('preload')) addEventListener('ata:ready', run, { once: true });
  else run();
})();

/* ── 5. site-wide cursor field ─────────────────────────────────────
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

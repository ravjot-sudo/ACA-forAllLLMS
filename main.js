/* ATA — forAllLLMs. No dependencies. */
(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* theme ------------------------------------------------------------- */
  const root = document.documentElement;
  const saved = localStorage.getItem('ata-theme');
  root.dataset.theme = saved || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
  document.getElementById('themeToggle')?.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('ata-theme', root.dataset.theme);
  });

  /* The opening grid covers the page, so nothing on-screen should animate
     until it lifts — otherwise the headline rises behind the veil and the
     entrance is spent before anyone sees it. anim.js fires 'ata:ready'. */
  const whenReady = (fn) => {
    if (!document.getElementById('preload')) { fn(); return; }
    let fired = false;
    const go = () => { if (fired) return; fired = true; fn(); };
    addEventListener('ata:ready', go, { once: true });
    /* If anim.js never loads (CDN blocked, module error) the event never
       arrives and the page would sit blank. Release it regardless. */
    setTimeout(() => {
      const veil = document.getElementById('preload');
      if (veil) { veil.classList.add('is-gone'); document.body.classList.remove('is-loading'); }
      go();
    }, 5000);
  };

  /* hero word stagger -------------------------------------------------- */
  document.querySelectorAll('.hero__title .word').forEach((w, i) => {
    w.style.setProperty('--i', i);
  });
  whenReady(() => requestAnimationFrame(() => document.body.classList.add('is-ready')));

  /* sticky nav border -------------------------------------------------- */
  const nav = document.getElementById('nav');
  const onScroll = () => nav.classList.toggle('is-stuck', window.scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* scroll reveal ------------------------------------------------------ */
  const items = document.querySelectorAll('.reveal');
  if (reduced || !('IntersectionObserver' in window)) {
    items.forEach(el => el.classList.add('in'));
  } else {
    whenReady(() => {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((e, n) => {
          if (!e.isIntersecting) return;
          setTimeout(() => e.target.classList.add('in'), n * 70);
          io.unobserve(e.target);
        });
      }, { rootMargin: '0px 0px -12% 0px', threshold: 0.1 });
      items.forEach(el => io.observe(el));
    });
  }

  /* count-up ----------------------------------------------------------- */
  document.querySelectorAll('[data-count]').forEach(el => {
    const target = Number(el.dataset.count);
    if (reduced || !Number.isFinite(target)) { el.textContent = String(target); return; }
    const io = new IntersectionObserver((entries) => {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      const t0 = performance.now(), dur = 900;
      const tick = (now) => {
        const p = Math.min((now - t0) / dur, 1);
        el.textContent = String(Math.round(target * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, { threshold: 0.6 });
    io.observe(el);
  });

  /* copy install command ----------------------------------------------- */
  document.querySelectorAll('[data-copy]').forEach(box => {
    const btn = box.querySelector('[data-copy-btn]');
    const label = box.querySelector('[data-copy-label]');
    const status = box.querySelector('[data-copy-status]');
    const code = box.querySelector('code');
    if (!btn || !code) return;
    btn.addEventListener('click', async () => {
      const text = code.textContent.trim();
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        const ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;opacity:0';
        document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); } catch { /* clipboard unavailable */ }
        ta.remove();
      }
      box.classList.add('is-copied');
      if (label) label.textContent = 'Copied';
      /* the label change alone is silent to a screen reader */
      if (status) status.textContent = 'Install command copied to clipboard';
      setTimeout(() => {
        box.classList.remove('is-copied');
        if (label) label.textContent = 'Copy';
        if (status) status.textContent = '';
      }, 1800);
    });
  });

  /* deck: kokonut card-stack → card-flip -------------------------------- */
  (() => {
    const deck = document.getElementById('deck');
    const cards = document.getElementById('deckCards');
    const toggle = document.getElementById('deckToggle');
    if (!deck || !cards || !toggle) return;

    const items = [...cards.querySelectorAll('.flip')];
    const label = toggle.querySelector('.deck__toggle-txt');
    const hint = deck.querySelector('.deck__hint');
    const narrow = () => matchMedia('(max-width: 660px)').matches;

    // stacked geometry: 10px across, 2px down, 1.5deg per card, z descending
    items.forEach((el, i) => {
      el.style.setProperty('--dx', `${i * 10}px`);
      el.style.setProperty('--dy', `${i * 2}px`);
      el.style.setProperty('--rot', `${i * 1.5}deg`);
      el.style.zIndex = String(items.length - i);
      el.style.setProperty('--k', String(i));           // 40ms stagger, back to front
    });

    const apply = (fanned) => {
      cards.dataset.state = fanned ? 'fanned' : 'stacked';
      deck.dataset.state = cards.dataset.state;
      toggle.setAttribute('aria-expanded', String(fanned));
      if (label) label.textContent = fanned ? 'Restack' : 'Fan out';
      if (hint) hint.textContent = fanned ? 'hover a card' : '6 cards';
      items.forEach((el, i) => {
        el.setAttribute('tabindex', fanned ? '0' : '-1');
        el.setAttribute('aria-hidden', fanned ? 'false' : String(i !== 0));
        // fanning back to front reads as a deal; restacking reverses it
        el.style.setProperty('--k', String(fanned ? i : items.length - 1 - i));
      });
    };

    let fanned = narrow();     // no room to stack on a phone — start dealt
    apply(fanned);

    const flip = () => { fanned = !fanned; apply(fanned); };
    toggle.addEventListener('click', flip);
    // the pile itself is the affordance, same as the source component
    cards.addEventListener('click', (e) => {
      if (cards.dataset.state === 'stacked' && !e.target.closest('a')) flip();
    });

    let wasNarrow = narrow();
    addEventListener('resize', () => {
      const now = narrow();
      if (now === wasNarrow) return;
      wasNarrow = now;
      if (now && !fanned) { fanned = true; apply(true); }
    }, { passive: true });
  })();

  /* liquid glass: the specular highlight tracks the pointer ------------- */
  (() => {
    if (reduced) return;
    if (matchMedia('(hover: none)').matches) return;
    const SEL = '.cmd, .tabs, .statefile, .note, .deck__toggle, .btn--ghost, .iconbtn';
    /* The queued flag must live outside `latest` — hanging it on the object
       makes it a fresh `undefined` every move, so the guard never fires and
       a frame is scheduled per raw event. */
    let latest = null, queued = false;

    addEventListener('pointermove', (e) => {
      const el = e.target.closest?.(SEL);
      if (!el) return;
      latest = { el, x: e.clientX, y: e.clientY };
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        if (!latest) return;
        const { el: t, x, y } = latest;
        const r = t.getBoundingClientRect();
        t.style.setProperty('--mx', `${(((x - r.left) / r.width) * 100).toFixed(1)}%`);
        t.style.setProperty('--my', `${(((y - r.top) / r.height) * 100).toFixed(1)}%`);
      });
    }, { passive: true });
  })();

  /* provider connect dialog --------------------------------------------- */
  (() => {
    const dlg = document.getElementById('connect');
    const list = document.getElementById('providers');
    if (!dlg || !list) return;

    const set = (id, txt) => { const n = document.getElementById(id); if (n) n.textContent = txt; };

    list.addEventListener('click', (e) => {
      const b = e.target.closest('.prov');
      if (!b) return;
      const d = b.dataset;
      const live = d.status === 'live';

      set('cx-title', `Connect ${d.name}`);
      set('cx-name2', d.name);
      set('cx-vendor', d.vendor);
      set('cx-note', d.note);
      set('cx-cmd', `npx ata init --provider ${d.flag}`);

      const pill = document.getElementById('cx-pill');
      pill.textContent = live ? 'Live' : 'Stub';
      pill.classList.toggle('prov__pill--live', live);

      const link = document.getElementById('cx-link');
      link.href = d.url;
      link.textContent = `Open ${d.vendor} console`;

      /* Say plainly which of these actually runs today. Shipping a connect
         button that implies a working adapter would be a lie. */
      set('cx-foot', live
        ? 'ATA never receives your password. You sign in with the provider; ATA reads a token your machine already holds.'
        : `The ${d.name} adapter is not finished — the command above will not run yet. Signing in is still useful: it is the same account ATA will use once the adapter lands.`);

      if (typeof dlg.showModal === 'function') dlg.showModal();
      else dlg.setAttribute('open', '');
    });

    /* click the backdrop to dismiss */
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) dlg.close();
    });
  })();

  /* install tabs -------------------------------------------------------- */
  document.querySelectorAll('[data-tabs]').forEach(group => {
    const tabs = [...group.querySelectorAll('[data-tab]')];
    const panels = [...group.querySelectorAll('[data-panel]')];
    const select = (name) => {
      tabs.forEach(t => t.setAttribute('aria-selected', String(t.dataset.tab === name)));
      panels.forEach(p => { p.hidden = p.dataset.panel !== name; });
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => select(t.dataset.tab));
      t.addEventListener('keydown', (e) => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        const next = tabs[(i + d + tabs.length) % tabs.length];
        next.focus(); select(next.dataset.tab);
      });
    });
  });
})();

/* ACA — forAllLLMs. No dependencies. */
(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* theme ------------------------------------------------------------- */
  const root = document.documentElement;
  const saved = localStorage.getItem('aca-theme');
  root.dataset.theme = saved || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
  document.getElementById('themeToggle')?.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('aca-theme', root.dataset.theme);
  });

  /* hero word stagger -------------------------------------------------- */
  document.querySelectorAll('.hero__title .word').forEach((w, i) => {
    w.style.setProperty('--i', i);
  });
  requestAnimationFrame(() => document.body.classList.add('is-ready'));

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
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e, n) => {
        if (!e.isIntersecting) return;
        setTimeout(() => e.target.classList.add('in'), n * 70);
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.1 });
    items.forEach(el => io.observe(el));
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
      setTimeout(() => {
        box.classList.remove('is-copied');
        if (label) label.textContent = 'Copy';
      }, 1800);
    });
  });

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

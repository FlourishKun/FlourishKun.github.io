/* ==========================================================================
   Flourish — site behaviour
   - floating background tiles with mouse + scroll parallax
   - cursor spotlight
   - fade-in sections on scroll
   - footer year
   ========================================================================== */

(function () {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;

  /* ---------- footer year ---------- */
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- scroll reveal ---------- */
  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reducedMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  /* ---------- floating tiles ---------- */
  const layer = document.querySelector('.tiles');
  const spotlight = document.querySelector('.spotlight');
  if (!layer) return;

  // Reuse the skill logos already on the page, plus a few code glyphs.
  const logos = Array.from(document.querySelectorAll('.skill img')).map((img) => img.src);
  const glyphs = ['</>', '{ }', '$_', 'λ', '=>', '#', '()', '//'];

  const CONTENT_WIDTH = 660;
  let tiles = [];

  const rand = (min, max) => min + Math.random() * (max - min);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function build() {
    layer.innerHTML = '';
    layer.classList.remove('is-ready');
    tiles = [];

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const gutter = (vw - CONTENT_WIDTH) / 2;
    const wide = gutter > 140;            // room for tiles beside the text
    const count = wide ? Math.min(18, Math.round(vh / 70)) : 7;
    const logoPool = shuffle(logos);

    for (let i = 0; i < count; i++) {
      const depth = rand(0.25, 1);        // 1 = close to viewer, 0.25 = far away
      const size = Math.round(28 + depth * 46);

      // alternate sides so both gutters are filled; spread top to bottom
      const left = i % 2 === 0;
      let x;
      if (wide) {
        const span = gutter - size - 24;
        x = left ? rand(16, span) : vw - rand(16, span) - size;
      } else {
        x = rand(-size * 0.3, vw - size * 0.7);
      }
      // spread a little past the viewport so scroll parallax never leaves a gap
      const band = (vh + 300) / count;
      const y = i * band + rand(0, Math.max(0, band - size)) - 60;

      const el = document.createElement('div');
      el.className = 'tile';
      el.setAttribute('aria-hidden', 'true');

      const inner = document.createElement('div');
      inner.className = 'tile__inner';

      // roughly half the tiles carry a skill logo, a few a glyph, rest empty glass
      const roll = Math.random();
      if (roll < 0.5 && logoPool.length) {
        const img = document.createElement('img');
        img.src = logoPool.pop();
        img.alt = '';
        inner.appendChild(img);
      } else if (roll < 0.75) {
        const span = document.createElement('span');
        span.textContent = pick(glyphs);
        inner.appendChild(span);
      }

      const r0 = rand(-14, 14);
      const s = inner.style;
      s.setProperty('--size', size + 'px');
      s.setProperty('--dur', rand(14, 26).toFixed(1) + 's');
      s.setProperty('--delay', (-rand(0, 26)).toFixed(1) + 's');
      s.setProperty('--r0', r0.toFixed(1) + 'deg');
      s.setProperty('--r1', (r0 + rand(-10, 10)).toFixed(1) + 'deg');
      s.setProperty('--dx', rand(-14, 14).toFixed(0) + 'px');
      s.setProperty('--dy', rand(-28, -10).toFixed(0) + 'px');
      s.setProperty('--blur', depth < 0.45 ? '1px' : '0px');

      const alpha = (wide ? 0.35 : 0.18) + depth * (wide ? 0.55 : 0.25);
      el.style.setProperty('--alpha', alpha.toFixed(2));

      el.appendChild(inner);
      layer.appendChild(el);
      tiles.push({ el, x, y, depth });
    }

    place();
    requestAnimationFrame(() => layer.classList.add('is-ready'));
  }

  /* ---------- parallax ---------- */
  let mouseX = 0, mouseY = 0;      // -1..1, smoothed toward target
  let targetX = 0, targetY = 0;
  let ticking = false;

  function place() {
    const scroll = window.scrollY;
    for (const t of tiles) {
      const px = reducedMotion ? 0 : mouseX * 26 * t.depth;
      const py = reducedMotion ? 0 : mouseY * 18 * t.depth - scroll * 0.18 * t.depth;
      t.el.style.transform = `translate3d(${(t.x + px).toFixed(1)}px, ${(t.y + py).toFixed(1)}px, 0)`;
    }
  }

  function loop() {
    mouseX += (targetX - mouseX) * 0.06;
    mouseY += (targetY - mouseY) * 0.06;
    place();
    if (Math.abs(targetX - mouseX) > 0.001 || Math.abs(targetY - mouseY) > 0.001) {
      requestAnimationFrame(loop);
    } else {
      ticking = false;
    }
  }

  function kick() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(loop);
    }
  }

  if (!reducedMotion) {
    if (finePointer) {
      window.addEventListener('pointermove', (e) => {
        targetX = (e.clientX / window.innerWidth) * 2 - 1;
        targetY = (e.clientY / window.innerHeight) * 2 - 1;
        if (spotlight) {
          spotlight.style.setProperty('--mx', e.clientX + 'px');
          spotlight.style.setProperty('--my', e.clientY + 'px');
        }
        kick();
      }, { passive: true });
    }
    window.addEventListener('scroll', kick, { passive: true });
  }

  // Rebuild only when the width changes: mobile browsers fire resize
  // when the address bar shows/hides, which would reshuffle tiles mid-scroll.
  let resizeTimer;
  let lastWidth = window.innerWidth;
  window.addEventListener('resize', () => {
    if (window.innerWidth === lastWidth) return;
    lastWidth = window.innerWidth;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(build, 200);
  });

  build();
})();

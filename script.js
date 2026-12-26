/* Mohammad Tbakhi — portfolio interactions. No dependencies. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Theme toggle (follows system until the user chooses) */
  const root = document.documentElement;
  const toggle = $('#theme-toggle');
  const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
  if (toggle) toggle.addEventListener('click', () => {
    const next = isDark() ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch (e) {}
  });

  /* Nav: glass appears once the page scrolls */
  const nav = $('.nav-wrap');
  const onScrollNav = () => nav && nav.classList.toggle('scrolled', window.scrollY > 8);
  onScrollNav();
  window.addEventListener('scroll', onScrollNav, { passive: true });

  /* Scroll reveal */
  const reveals = $$('.reveal');
  if (reduce || !('IntersectionObserver' in window)) {
    reveals.forEach((el) => el.classList.add('is-in'));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    reveals.forEach((el) => io.observe(el));
  }

  /* Active nav link */
  const links = $$('.nav-links a');
  if ('IntersectionObserver' in window) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) links.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ['work', 'stack', 'contact'].forEach((id) => { const s = document.getElementById(id); if (s) spy.observe(s); });
  }

  /* Phone parallax (scroll-linked, subtle) */
  const phones = $$('[data-parallax]');
  if (phones.length && !reduce) {
    const stage = $('[data-stage]');
    let ticking = false;
    const update = () => {
      ticking = false;
      const r = stage.getBoundingClientRect();
      const p = Math.max(-400, Math.min(400, r.top + r.height / 2 - window.innerHeight / 2));
      phones.forEach((el) => el.style.setProperty('--py', (p * Number(el.dataset.parallax) * -1).toFixed(1)));
    };
    window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  }

  /* Lifly phones: gentle screen cycling while visible */
  const visibleWhile = (el, cb) => {
    if (!('IntersectionObserver' in window)) { cb(true); return; }
    new IntersectionObserver((es) => cb(es[0].isIntersecting), { threshold: 0.25 }).observe(el);
  };
  $$('[data-cycle]').forEach((phone) => {
    const shots = $$('.shot', phone);
    if (shots.length < 2 || reduce) return;
    let i = 0, timer = null, on = false;
    const next = () => { shots[i].classList.remove('is-active'); i = (i + 1) % shots.length; shots[i].classList.add('is-active'); };
    const start = () => { if (timer || !on) return; setTimeout(() => { timer = setInterval(next, 3600); }, Number(phone.dataset.offset || 0)); };
    const stop = () => { clearInterval(timer); timer = null; };
    visibleWhile(phone, (v) => { on = v; v ? start() : stop(); });
  });

  /* Galleries */
  $$('[data-gallery]').forEach((gallery) => {
    const track = $('.gallery-track', gallery);
    const slides = $$('.gallery-slide', track);
    const segs = $$('[data-goto]', gallery);
    const DUR = 5200;
    let i = 0, timer = null, paused = false, visible = false;

    const render = () => {
      track.style.transform = `translate3d(${-i * 100}%,0,0)`;
      segs.forEach((b, n) => {
        const active = n === i;
        b.classList.toggle('is-active', active);
        if (active) {
          b.style.setProperty('--dur', DUR + 'ms');
          b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
          const bar = b.parentElement;
          const left = b.offsetLeft - (bar.clientWidth - b.offsetWidth) / 2;
          if (bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left, behavior: reduce ? 'auto' : 'smooth' });
        }
      });
    };
    const go = (n) => { i = (n + slides.length) % slides.length; render(); restart(); };
    const stop = () => { clearInterval(timer); timer = null; };
    const start = () => { if (reduce || timer || paused || !visible) return; timer = setInterval(() => go(i + 1), DUR); };
    const restart = () => { stop(); start(); };
    const setPaused = (p) => { paused = p; gallery.classList.toggle('is-paused', p); p ? stop() : (render(), start()); };

    $$('[data-dir]', gallery).forEach((b) => b.addEventListener('click', () => go(i + Number(b.dataset.dir))));
    segs.forEach((b) => b.addEventListener('click', () => go(Number(b.dataset.goto))));
    gallery.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(i + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(i - 1); }
    });
    gallery.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') setPaused(true); });
    gallery.addEventListener('pointerleave', () => setPaused(false));
    gallery.addEventListener('focusin', () => setPaused(true));
    gallery.addEventListener('focusout', () => setPaused(false));

    let x0 = null;
    gallery.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    gallery.addEventListener('touchend', (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1));
    }, { passive: true });

    visibleWhile(gallery, (v) => { visible = v; v ? (render(), start()) : stop(); });
    render();
  });
})();

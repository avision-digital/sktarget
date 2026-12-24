/* SK Target Travnik — ponašanje sajta i animacije (GSAP + ScrollTrigger + SplitText). */
(() => {
  'use strict';

  const d = document;
  const root = d.documentElement;
  const $ = (s, c = d) => c.querySelector(s);
  const $$ = (s, c = d) => Array.from(c.querySelectorAll(s));
  const on = (el, ev, fn, opt) => el && el.addEventListener(ev, fn, opt);

  let data = {};
  try { data = JSON.parse(($('#page-data') || {}).textContent || '{}'); } catch (e) { data = {}; }
  const M = data.msg || {};

  const gsap = window.gsap;
  const animate = root.classList.contains('js-anim') && !!gsap && !!window.ScrollTrigger;
  if (!animate) root.classList.remove('js-anim');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- Navigacija: uvijek vidljiva, dobije pozadinu poslije vrha stranice ---------- */
  const nav = $('[data-nav]');
  const burger = $('.burger');
  const menu = $('#menu');
  const toTop = $('.to-top');
  const keepSolid = nav && nav.hasAttribute('data-solid');
  let ticking = false;

  function onScroll() {
    ticking = false;
    const y = window.scrollY;
    const max = Math.max(1, d.documentElement.scrollHeight - window.innerHeight);
    if (nav && !keepSolid) nav.classList.toggle('is-solid', y > 40);
    if (toTop) {
      toTop.classList.toggle('is-visible', y > 600);
      toTop.style.setProperty('--p', Math.min(1, y / max).toFixed(4));
    }
  }
  on(window, 'scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  // Aktivni link u meniju prema sekciji na ekranu (samo na početnoj, gdje linkovi vode na "#sekcija").
  const navLinks = $$('.nav__link').filter((a) => (a.getAttribute('href') || '').startsWith('#'));
  if ('IntersectionObserver' in window && navLinks.length) {
    const byId = new Map(navLinks.map((a) => [a.getAttribute('href').slice(1), a]));
    // Zlatna oznaka koja glatko klizi do aktivnog linka (samo kad su linkovi u redu, na širem ekranu).
    const menuEl = navLinks[0].closest('.nav__menu');
    const ind = d.createElement('span');
    ind.className = 'nav__ind';
    ind.setAttribute('aria-hidden', 'true');
    if (menuEl) menuEl.appendChild(ind);
    let current = null;
    const placeInd = (instant) => {
      if (!menuEl) return;
      if (!current) { ind.classList.remove('is-on'); return; }
      const m = menuEl.getBoundingClientRect();
      const r = current.getBoundingClientRect();
      if (instant || !ind.classList.contains('is-on')) ind.classList.add('no-move');
      ind.style.width = `${r.width}px`;
      ind.style.height = `${r.height}px`;
      ind.style.transform = `translate(${r.left - m.left}px, ${r.top - m.top}px)`;
      ind.getBoundingClientRect();
      ind.classList.remove('no-move');
      ind.classList.add('is-on');
    };
    const setActive = (a) => {
      if (a === current) return;
      navLinks.forEach((x) => { x.classList.remove('is-active'); x.removeAttribute('aria-current'); });
      current = a || null;
      if (current) { current.classList.add('is-active'); current.setAttribute('aria-current', 'true'); }
      placeInd(false);
    };
    on(window, 'resize', () => placeInd(true), { passive: true });
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(() => placeInd(true));
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        setActive(byId.get(en.target.id));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ['pocetna', 'kup', ...byId.keys(), 'kontakt'].forEach((id) => { const s = d.getElementById(id); if (s) spy.observe(s); });
  }

  // Mobilni meni.
  function setMenu(open, focusBack) {
    if (!nav || !burger) return;
    nav.classList.toggle('menu-open', open);
    root.classList.toggle('menu-lock', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? burger.dataset.labelClose : burger.dataset.labelOpen);
    if (open) { const f = $('a', menu); if (f) setTimeout(() => f.focus({ preventScroll: true }), 300); }
    else if (focusBack) burger.focus();
  }
  on(burger, 'click', () => setMenu(!nav.classList.contains('menu-open')));
  on(menu, 'click', (e) => { if (e.target.closest('a')) setMenu(false); });
  on(d, 'keydown', (e) => { if (e.key === 'Escape' && nav && nav.classList.contains('menu-open')) setMenu(false, true); });
  matchMedia('(min-width: 1240px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });

  /* ---------- Izbor jezika ---------- */
  const lang = $('[data-lang]');
  if (lang) {
    const btn = $('.lang__btn', lang);
    const setLang = (open) => { lang.classList.toggle('is-open', open); btn.setAttribute('aria-expanded', String(open)); };
    on(btn, 'click', (e) => { e.stopPropagation(); setLang(!lang.classList.contains('is-open')); });
    on(d, 'click', (e) => { if (!lang.contains(e.target)) setLang(false); });
    on(lang, 'keydown', (e) => { if (e.key === 'Escape') { setLang(false); btn.focus(); } });
    on(lang, 'focusout', (e) => { if (!lang.contains(e.relatedTarget)) setLang(false); });
    // Promjena jezika: nova stranica se otvara bez loadera.
    // i ostaje na istom mjestu na stranici (sekcija + udio unutar nje).
    $$('.lang__opt', lang).forEach((a) => on(a, 'click', () => {
      try {
        sessionStorage.setItem('sk-nl', '1');
        const secs = $$('main [id]').filter((el) => el.matches('section, article, header, footer'));
        let pos = { p: new URL(a.href, location.href).pathname, y: scrollY / Math.max(1, d.documentElement.scrollHeight - innerHeight) };
        for (const el of secs) {
          const r = el.getBoundingClientRect();
          if (r.top <= innerHeight * 0.3 && r.bottom > innerHeight * 0.3 && r.height) { pos = { ...pos, id: el.id, r: -r.top / r.height }; break; }
        }
        if (scrollY > 0) sessionStorage.setItem('sk-pos', JSON.stringify(pos));
      } catch (_) { /* privatni način */ }
    }));
  }

  /* ---------- Tekst u najviše dva reda: najveći font (do onog iz CSS-a) s kojim stane ---------- */
  const fitLines = (el, lines = 2, min = 16) => {
    if (!el) return;
    el.style.fontSize = '';
    const max = parseFloat(getComputedStyle(el).fontSize);
    const lh = parseFloat(getComputedStyle(el).lineHeight) / max || 1;
    const linesAt = (px) => { el.style.fontSize = `${px}px`; return Math.round(el.getBoundingClientRect().height / (px * lh)); };
    if (linesAt(max) <= lines) { el.style.fontSize = ''; return; }
    let lo = Math.min(min, max);
    let hi = max;
    for (let i = 0; i < 12 && hi - lo > 0.5; i++) {
      const mid = (lo + hi) / 2;
      if (linesAt(mid) <= lines) lo = mid; else hi = mid;
    }
    el.style.fontSize = `${Math.floor(lo)}px`;
  };

  /* ---------- Naslov kupa: prva riječ (Travnik) sama u svom redu ---------- */
  const setCupTitle = (el, text) => {
    const str = String(text || '').trim();
    const i = str.indexOf(' ');
    const first = d.createElement('span');
    first.className = 'cup__first';
    first.textContent = i < 0 ? str : str.slice(0, i);
    const parts = [first];
    if (i >= 0) {
      const rest = d.createElement('span');
      rest.className = 'cup__rest';
      rest.textContent = str.slice(i + 1);
      parts.push(d.createTextNode(' '), rest);
    }
    el.replaceChildren(...parts);
  };
  // "Travnik" i ostatak ("Kup je za...") su iste veličine, svaki uvijek u jednom redu;
  // naslov se smanji samo ako duži red ne stane u širinu.
  const fitCup = () => {
    const title = $('.cup__title');
    if (!title) return;
    title.style.fontSize = '';
    const w = Math.max(...$$('.cup__first, .cup__rest', title).map((el) => el.getBoundingClientRect().width));
    const tw = title.clientWidth;
    if (w > tw && tw > 0) title.style.fontSize = `${Math.floor(parseFloat(getComputedStyle(title).fontSize) * tw / w * 100) / 100}px`;
  };

  /* ---------- Učlani se: lijevi okvir ostaje iste visine kad se poruka razvuče,
     a poruka se ne može smanjiti ispod početne visine ---------- */
  const joinInfo = $('.join__info');
  const joinText = $('#join-form textarea');
  const lockJoin = () => {
    if (!joinInfo || !joinText) return;
    joinInfo.style.height = '';
    joinInfo.style.alignSelf = '';
    joinText.style.height = '';
    joinText.style.minHeight = '';
    const h = joinInfo.getBoundingClientRect().height;
    joinText.style.minHeight = `${joinText.getBoundingClientRect().height}px`;
    if (getComputedStyle(joinInfo.parentElement).gridTemplateColumns.split(' ').length > 1) {
      joinInfo.style.height = `${h}px`;
      joinInfo.style.alignSelf = 'start';
    }
  };

  const fitAll = () => {
    fitLines($('.hero__title'), 2, 28);
    fitLines($('.join__title'), 3, 24);
    fitCup();
    lockJoin();
  };
  fitAll();
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(fitAll);

  /* ---------- Poslije promjene jezika: vrati se na isto mjesto na stranici ---------- */
  (() => {
    let pos = null;
    try { pos = JSON.parse(sessionStorage.getItem('sk-pos') || 'null'); sessionStorage.removeItem('sk-pos'); } catch (_) { return; }
    if (!pos || pos.p !== location.pathname || location.hash) return;
    const go = () => {
      const el = pos.id && d.getElementById(pos.id);
      const y = el
        ? el.getBoundingClientRect().top + scrollY + (pos.r || 0) * el.getBoundingClientRect().height
        : (pos.y || 0) * (d.documentElement.scrollHeight - innerHeight);
      window.scrollTo({ top: Math.max(0, Math.round(y)), behavior: 'instant' });
    };
    go();
    // Kad se učitaju fontovi, visine se malo promijene: popravi poziciju ako korisnik još nije skrolao.
    let target = scrollY;
    const again = () => { if (Math.abs(scrollY - target) < 4) { go(); target = scrollY; } };
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(() => requestAnimationFrame(again));
  })();
  let fitTimer = 0;
  let fitWidth = window.innerWidth;
  on(window, 'resize', () => {
    // Na mobitelu se visina mijenja kad se sakrije traka preglednika; računa se ponovo samo kad se promijeni širina.
    if (window.innerWidth === fitWidth) return;
    fitWidth = window.innerWidth;
    clearTimeout(fitTimer);
    fitTimer = setTimeout(fitAll, 120);
  });

  /* ---------- Video u zaglavlju: učitava se tek poslije stranice, i ne na sporoj vezi ---------- */
  const video = $('.hero__video');
  if (video) {
    const conn = navigator.connection || {};
    const slow = conn.saveData || /(^|-)2g$/.test(conn.effectiveType || '');
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!slow && !still) {
      const start = () => {
        const src = window.innerWidth >= 700 && window.devicePixelRatio * window.innerWidth > 900 ? video.dataset.srcHd : video.dataset.srcSd;
        video.src = src;
        video.preload = 'auto';
        on(video, 'playing', () => video.classList.add('is-playing'), { once: true });
        video.play().catch(() => {});
        if ('IntersectionObserver' in window) {
          new IntersectionObserver(([en]) => { if (en.isIntersecting) video.play().catch(() => {}); else video.pause(); }).observe(video);
        }
      };
      if (d.readyState === 'complete') setTimeout(start, 200);
      else on(window, 'load', () => setTimeout(start, 200), { once: true });
    }
  }

  /* ---------- Odbrojavanje do kupa ---------- */
  const cup = $('.cup');
  if (cup && data.cup) {
    const DAY = 864e5;
    const LIVE = DAY;
    const nums = {};
    $$('[data-unit]', cup).forEach((el) => { nums[el.dataset.unit] = el; });
    const title = $('.cup__title', cup);
    const live = $('.cup__live', cup);
    const titleText = title ? title.textContent.trim() : '';
    let target = Number(data.cup);
    const nextTarget = (now) => {
      // Poslije kupa (dan slavlja, kup traje jedan dan) odbrojava se do istog datuma iduće godine.
      while (now >= target + LIVE) { const t = new Date(target); t.setUTCFullYear(t.getUTCFullYear() + 1); target = t.getTime(); }
    };
    let wasLive = null;
    const pad = (n) => String(n).padStart(2, '0');
    const set = (u, v) => {
      const el = nums[u];
      if (!el || el.textContent === v) return;
      el.textContent = v;
      if (animate && cup.dataset.seen) gsap.fromTo(el, { yPercent: -25, opacity: 0.35 }, { yPercent: 0, opacity: 1, duration: 0.45, ease: 'power3.out', overwrite: true });
    };
    const tick = () => {
      const now = Date.now();
      nextTarget(now);
      const isLive = now >= target;
      if (isLive !== wasLive) {
        wasLive = isLive;
        cup.classList.toggle('is-live', isLive);
        if (live) { live.hidden = !isLive; }
        if (title) { setCupTitle(title, isLive ? cup.dataset.live || titleText : titleText); fitCup(); }
      }
      if (isLive) return;
      let diff = Math.max(0, target - now);
      const days = Math.floor(diff / DAY); diff -= days * DAY;
      const h = Math.floor(diff / 36e5); diff -= h * 36e5;
      const m = Math.floor(diff / 6e4); diff -= m * 6e4;
      const s = Math.floor(diff / 1e3);
      set('d', pad(days)); set('h', pad(h)); set('m', pad(m)); set('s', pad(s));
    };
    tick();
    setInterval(tick, 1000);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([en], ob) => { if (en.isIntersecting) { cup.dataset.seen = '1'; ob.disconnect(); } }).observe(cup);
    }
  }

  /* ---------- Vijesti (početna i "Još vijesti" u članku): strelice, povlačenje mišem, traka napretka ---------- */
  $$('[data-news]').forEach((track) => {
    const sec = track.closest('section') || d;
    const prev = $('[data-news-prev]', sec);
    const next = $('[data-news-next]', sec);
    const bar = $('.news__progress span', sec);
    const step = () => {
      const card = $('.news-card', track);
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      return card ? card.getBoundingClientRect().width + gap : track.clientWidth * 0.8;
    };
    const update = () => {
      const max = track.scrollWidth - track.clientWidth;
      if (prev) prev.disabled = track.scrollLeft <= 4;
      if (next) next.disabled = track.scrollLeft >= max - 4;
      if (bar) bar.style.setProperty('--p', Math.min(1, (track.scrollLeft + track.clientWidth) / track.scrollWidth).toFixed(4));
    };
    on(prev, 'click', () => track.scrollBy({ left: -step(), behavior: 'smooth' }));
    on(next, 'click', () => track.scrollBy({ left: step(), behavior: 'smooth' }));
    on(track, 'scroll', () => requestAnimationFrame(update), { passive: true });
    on(window, 'resize', update);
    update();

    // Povlačenje mišem (na dodir telefon već skrola sam).
    let down = null;
    let moved = false;
    on(track, 'pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      down = { x: e.clientX, left: track.scrollLeft };
      moved = false;
    });
    on(window, 'pointermove', (e) => {
      if (!down) return;
      const dx = e.clientX - down.x;
      if (!moved && Math.abs(dx) > 6) { moved = true; track.classList.add('is-dragging'); }
      if (moved) track.scrollLeft = down.left - dx;
    });
    on(window, 'pointerup', () => {
      if (!down) return;
      down = null;
      if (moved) {
        track.classList.remove('is-dragging');
        // Poravnaj na najbližu karticu.
        const s = step();
        track.scrollTo({ left: Math.round(track.scrollLeft / s) * s, behavior: 'smooth' });
      }
    });
    on(track, 'click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    on(track, 'dragstart', (e) => e.preventDefault());
  });

  /* ---------- Fotografije u članku: traka sa strelicama, brojačem i sličicama ---------- */
  $$('[data-slider]').forEach((slider) => {
    const track = $('[data-slider-track]', slider);
    const slides = $$('.slider__slide', track);
    if (slides.length < 2) return;
    const prev = $('[data-slider-prev]', slider);
    const next = $('[data-slider-next]', slider);
    const count = $('[data-slider-count]', slider);
    const thumbs = $$('[data-slider-to]', slider.parentElement);
    const current = () => Math.round(track.scrollLeft / track.clientWidth);
    const go = (i) => track.scrollTo({ left: Math.max(0, Math.min(slides.length - 1, i)) * track.clientWidth, behavior: 'smooth' });
    const update = () => {
      const i = current();
      if (count) count.textContent = String(i + 1);
      if (prev) prev.disabled = i <= 0;
      if (next) next.disabled = i >= slides.length - 1;
      thumbs.forEach((t, k) => t.classList.toggle('is-active', k === i));
      const act = thumbs[i];
      if (act && act.parentElement && act.parentElement.parentElement) {
        const strip = act.parentElement.parentElement;
        const l = act.offsetLeft - (strip.clientWidth - act.offsetWidth) / 2;
        strip.scrollTo({ left: l, behavior: 'smooth' });
      }
    };
    on(prev, 'click', () => go(current() - 1));
    on(next, 'click', () => go(current() + 1));
    thumbs.forEach((t) => on(t, 'click', () => go(Number(t.dataset.sliderTo))));
    let raf = 0;
    on(track, 'scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); }, { passive: true });
    on(track, 'keydown', (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(current() - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); go(current() + 1); }
    });
    update();
  });

  /* ---------- Galerija: prikaži više + lightbox ---------- */
  const grid = $('[data-gallery]');
  const moreBtn = $('[data-gallery-more]');
  if (grid && moreBtn) {
    on(moreBtn, 'click', () => {
      const open = !grid.classList.contains('is-expanded');
      // Kod "Prikaži manje" dugme ostaje na istom mjestu na ekranu (stranica se ne spusti do footera).
      const btnTop = moreBtn.getBoundingClientRect().top;
      grid.classList.toggle('is-expanded', open);
      moreBtn.setAttribute('aria-expanded', String(open));
      moreBtn.textContent = open ? M.showLess : M.showMore;
      const extra = $$('.is-extra', grid);
      if (open) {
        if (animate) gsap.fromTo(extra, { opacity: 0, y: 40, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 0.7, ease: 'power3.out', stagger: 0.05, clearProps: 'transform' });
        const first = $('a', extra[0]);
        if (first) first.focus({ preventScroll: true });
      } else {
        const top = Math.max(0, window.scrollY + moreBtn.getBoundingClientRect().top - Math.min(btnTop, window.innerHeight * 0.7));
        window.scrollTo({ top, behavior: 'instant' });
        moreBtn.focus({ preventScroll: true });
      }
      if (animate) window.ScrollTrigger.refresh();
    });
  }

  const lb = $('.lightbox');
  const links = $$('.gallery__link');
  if (lb && links.length) {
    const img = $('[data-lb-img]', lb);
    const count = $('[data-lb-count]', lb);
    const dl = $('[data-lb-download]', lb);
    const closeBtn = $('[data-lb-close]', lb);
    const outside = [$('main'), $('header.nav'), $('footer'), $('.to-top'), $('.skip')].filter(Boolean);
    const srcs = links.map((a) => a.getAttribute('href'));
    let idx = 0;
    let opener = null;
    const preload = (i) => { const im = new Image(); im.src = srcs[(i + srcs.length) % srcs.length]; };
    const show = (i, dir = 0) => {
      idx = (i + srcs.length) % srcs.length;
      const src = srcs[idx];
      if (animate && dir) {
        gsap.fromTo(img, { opacity: 0, x: dir * 40 }, { opacity: 1, x: 0, duration: 0.4, ease: 'power3.out' });
      }
      img.src = src;
      img.alt = (links[idx].querySelector('.slider__img') || links[idx].querySelector('img') || {}).alt || '';
      count.textContent = `${idx + 1} / ${srcs.length}`;
      dl.href = src;
      dl.setAttribute('download', `sk-target-${idx + 1}${(src.match(/\.\w+$/) || ['.webp'])[0]}`);
      preload(idx + 1); preload(idx - 1);
    };
    const open = (i) => {
      opener = d.activeElement;
      lb.hidden = false;
      root.classList.add('lb-open');
      outside.forEach((el) => { el.inert = true; });
      show(i);
      if (animate) {
        gsap.fromTo(lb, { opacity: 0 }, { opacity: 1, duration: 0.3 });
        gsap.fromTo(img, { scale: 0.94, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.45, ease: 'power3.out' });
      }
      closeBtn.focus();
    };
    const close = () => {
      const done = () => {
        lb.hidden = true;
        root.classList.remove('lb-open');
        outside.forEach((el) => { el.inert = false; });
        img.removeAttribute('src');
        if (opener && opener.focus) opener.focus({ preventScroll: true });
      };
      if (animate) gsap.to(lb, { opacity: 0, duration: 0.25, onComplete: done }); else done();
    };
    links.forEach((a, i) => on(a, 'click', (e) => { e.preventDefault(); open(i); }));
    on(closeBtn, 'click', close);
    on($('[data-lb-prev]', lb), 'click', () => show(idx - 1, -1));
    on($('[data-lb-next]', lb), 'click', () => show(idx + 1, 1));
    on(lb, 'click', (e) => { if (e.target === lb || e.target.classList.contains('lightbox__stage')) close(); });
    on(d, 'keydown', (e) => {
      if (lb.hidden) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') show(idx - 1, -1);
      else if (e.key === 'ArrowRight') show(idx + 1, 1);
      else if (e.key === 'Tab') {
        // Fokus ostaje unutar lightboxa.
        const f = $$('a[href], button', lb).filter((el) => !el.disabled && el.offsetParent !== null);
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && d.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && d.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    // Prevlačenje prstom.
    let sx = null;
    let sy = null;
    on(lb, 'pointerdown', (e) => { if (e.pointerType !== 'mouse') { sx = e.clientX; sy = e.clientY; } });
    on(lb, 'pointerup', (e) => {
      if (sx === null) return;
      const dx = e.clientX - sx;
      const dy = e.clientY - sy;
      sx = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) show(idx + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    });
  }

  /* ---------- Česta pitanja (otvoreno je jedno po jedno) ---------- */
  const faqItems = $$('.faq-item');
  faqItems.forEach((item) => {
    const q = $('.faq-item__q', item);
    on(q, 'click', () => {
      const open = !item.classList.contains('is-open');
      faqItems.forEach((it) => { it.classList.remove('is-open'); $('.faq-item__q', it).setAttribute('aria-expanded', 'false'); });
      item.classList.toggle('is-open', open);
      q.setAttribute('aria-expanded', String(open));
    });
  });

  /* ---------- Mapa se učitava sama kad je blizu ekrana ---------- */
  const map = $('.ccard--map iframe[data-src]');
  if (map) {
    const load = () => { if (!map.src) map.src = map.dataset.src; };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([en], ob) => { if (en.isIntersecting) { load(); ob.disconnect(); } }, { rootMargin: '600px 0px' }).observe(map);
    } else load();
  }

  /* ---------- Forme: šalju se našoj funkciji /api/posalji (mail klubu preko SMTP-a) ---------- */
  /* Zaštita od botova: server izda izazov, browser u pozadini nađe broj n tako da
     SHA-256("izazov:n") počinje s d nula-bitova. Počinje čim osoba uđe u formu. */
  const proofs = new WeakMap();
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const solve = async () => {
    const r = await fetch('/api/posalji?izazov=1', { cache: 'no-store' });
    if (!r.ok) { const e = new Error(`HTTP ${r.status}`); e.status = r.status; throw e; }
    const { c, d, min } = await r.json();
    const at = Date.now();
    const enc = new TextEncoder();
    const ok = (buf) => { const a = new Uint8Array(buf); let bits = d; for (let i = 0; bits > 0; i++, bits -= 8) { if (bits >= 8 ? a[i] !== 0 : a[i] >> (8 - bits)) return false; } return true; };
    for (let base = 0; base < 5e7; base += 256) {
      const batch = [];
      for (let i = 0; i < 256; i++) batch.push(crypto.subtle.digest('SHA-256', enc.encode(`${c}:${base + i}`)));
      const res = await Promise.all(batch);
      for (let i = 0; i < 256; i++) if (ok(res[i])) return { c, n: base + i, ready: at + (min || 3000) + 300 };
    }
    throw new Error('pow');
  };
  const proofFor = (form) => {
    if (!proofs.has(form)) proofs.set(form, solve().catch((e) => { proofs.delete(form); throw e; }));
    return proofs.get(form);
  };
  const post = async (form, body) => {
    const p = await proofFor(form);
    proofs.delete(form); // svaki izazov vrijedi za jedno slanje
    const wait = p.ready - Date.now();
    if (wait > 0) await sleep(wait); // prebrzo slanje (manje od 3 s) server odbija
    const r = await fetch('/api/posalji', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...body, c: p.c, n: p.n }),
    });
    if (r.ok) return null;
    const j = await r.json().catch(() => ({}));
    const err = new Error(j.error || `HTTP ${r.status}`);
    err.status = r.status;
    err.field = j.field;
    return err;
  };
  const send = async (form, body) => {
    let err = await post(form, body);
    if (err && err.field === 'check') err = await post(form, body); // istekao ili iskorišten izazov: još jednom s novim
    if (err) throw err;
  };
  const warmUp = (form) => {
    if (!form || !window.crypto || !crypto.subtle) return;
    on(form, 'focusin', () => { proofFor(form).catch(() => {}); }, { once: true });
  };

  const msgTimers = new WeakMap();
  const say = (el, text, ok) => {
    if (!el) return;
    el.textContent = text;
    el.className = 'form__msg ' + (ok ? 'is-ok' : 'is-err');
    clearTimeout(msgTimers.get(el));
    msgTimers.set(el, setTimeout(() => { el.textContent = ''; el.className = 'form__msg'; }, 7000));
    if (animate) gsap.fromTo(el, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.35 });
  };
  const sendError = (err) => (err && err.status === 429 ? M.slow : M.error);
  const busy = (btn, on2, label) => {
    btn.setAttribute('aria-busy', String(on2));
    btn.textContent = on2 ? M.sending : label;
  };

  /* ---------- Kalendar za datum rođenja (vlastiti, u stilu sajta) ----------
     Godina → mjesec → dan; datum se i dalje može upisati rukom (DD/MM/GGGG). */
  $$('.field--date').forEach((wrap) => {
    const input = $('input', wrap);
    const btn = $('.field__cal', wrap);
    let T = {};
    try { T = JSON.parse(wrap.dataset.cal || '{}'); } catch (_) { /* zadani tekstovi */ }
    const months = T.months || ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];
    const days = T.days || ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
    const pad = (n) => String(n).padStart(2, '0');
    const today = new Date();
    const TY = today.getFullYear();
    const MIN_Y = 1920;
    const el = (tag, cls, attrs = {}) => { const e = d.createElement(tag); if (cls) e.className = cls; Object.entries(attrs).forEach(([k, v]) => { if (k === 'text') e.textContent = v; else e.setAttribute(k, v); }); return e; };
    const ICO = (dir) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${dir < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

    const pop = el('div', 'cal', { role: 'dialog', 'aria-modal': 'false', 'aria-label': T.open || '' });
    const prev = el('button', 'cal__nav', { type: 'button', 'aria-label': T.prev || '‹' });
    const next = el('button', 'cal__nav', { type: 'button', 'aria-label': T.next || '›' });
    prev.innerHTML = ICO(-1);
    next.innerHTML = ICO(1);
    const title = el('button', 'cal__title', { type: 'button', 'aria-live': 'polite' });
    const week = el('div', 'cal__week', { 'aria-hidden': 'true' });
    days.forEach((x) => week.appendChild(el('span', '', { text: x })));
    const grid = el('div', 'cal__grid');
    pop.append(el('div', 'cal__head'), week, grid);
    pop.firstChild.append(prev, title, next);
    wrap.appendChild(pop);

    let view = 'years';
    let y = TY - 15;
    let m = 0;
    let sel = null; // { y, m, d } iz polja

    const parse = () => {
      const r = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(input.value.trim());
      if (!r) return null;
      const dt = new Date(+r[3], +r[2] - 1, +r[1]);
      return dt.getDate() === +r[1] && dt.getMonth() === +r[2] - 1 ? { y: +r[3], m: +r[2] - 1, d: +r[1] } : null;
    };
    const cell = (text, cls, disabled, onPick, label) => {
      const b = el('button', `cal__cell${cls ? ` ${cls}` : ''}`, { type: 'button', text });
      if (label) b.setAttribute('aria-label', label);
      if (disabled) b.disabled = true;
      else b.addEventListener('click', onPick);
      return b;
    };
    const focusFirst = () => { const f = $('.is-sel:not(:disabled)', grid) || $('.cal__cell:not(:disabled)', grid); if (f) f.focus({ preventScroll: true }); };

    const render = (keepFocus) => {
      grid.replaceChildren();
      grid.className = `cal__grid${view === 'days' ? '' : ' cal__grid--wide'}`;
      week.hidden = view !== 'days';
      if (view === 'years') {
        const start = Math.floor((y - MIN_Y) / 12) * 12 + MIN_Y;
        title.textContent = `${start} – ${Math.min(start + 11, TY)}`;
        title.disabled = true;
        title.removeAttribute('aria-label');
        prev.disabled = start <= MIN_Y;
        next.disabled = start + 12 > TY;
        for (let k = start; k < start + 12; k++) {
          grid.appendChild(cell(String(k), sel && sel.y === k ? 'is-sel' : '', k > TY, () => { y = k; view = 'months'; render(true); }));
        }
      } else if (view === 'months') {
        title.textContent = String(y);
        title.disabled = false;
        title.setAttribute('aria-label', T.year || String(y));
        prev.disabled = y <= MIN_Y;
        next.disabled = y >= TY;
        months.forEach((name, k) => {
          const future = y > TY || (y === TY && k > today.getMonth());
          grid.appendChild(cell(name.slice(0, 3), sel && sel.y === y && sel.m === k ? 'is-sel' : '', future, () => { m = k; view = 'days'; render(true); }, `${name} ${y}`));
        });
      } else {
        title.textContent = `${months[m]} ${y}`;
        title.disabled = false;
        title.setAttribute('aria-label', T.month || `${months[m]} ${y}`);
        prev.disabled = y <= MIN_Y && m === 0;
        next.disabled = y > TY || (y === TY && m >= today.getMonth());
        const first = new Date(y, m, 1);
        const lead = (first.getDay() + 6) % 7; // sedmica počinje ponedjeljkom
        const count = new Date(y, m + 1, 0).getDate();
        const prevCount = new Date(y, m, 0).getDate();
        const total = Math.ceil((lead + count) / 7) * 7; // bez praznog reda na kraju
        for (let k = 0; k < total; k++) {
          const dayN = k - lead + 1;
          let dt; let out = '';
          if (dayN < 1) { dt = new Date(y, m - 1, prevCount + dayN); out = 'is-out'; }
          else if (dayN > count) { dt = new Date(y, m + 1, dayN - count); out = 'is-out'; }
          else dt = new Date(y, m, dayN);
          const isSel = sel && sel.y === dt.getFullYear() && sel.m === dt.getMonth() && sel.d === dt.getDate();
          const isToday = dt.toDateString() === today.toDateString();
          const cls = [out, isSel ? 'is-sel' : '', isToday ? 'is-today' : ''].filter(Boolean).join(' ');
          grid.appendChild(cell(String(dt.getDate()), cls, dt > today || dt.getFullYear() < MIN_Y, () => pick(dt), `${dt.getDate()}. ${months[dt.getMonth()]} ${dt.getFullYear()}`));
        }
      }
      if (keepFocus) focusFirst();
    };

    const pick = (dt) => {
      input.value = `${pad(dt.getDate())}/${pad(dt.getMonth() + 1)}/${dt.getFullYear()}`;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      close(true);
    };
    const step = (dir) => {
      if (view === 'years') y += dir * 12;
      else if (view === 'months') y += dir;
      else { m += dir; if (m < 0) { m = 11; y -= 1; } if (m > 11) { m = 0; y += 1; } }
      y = Math.max(MIN_Y, Math.min(TY, y));
      render(false);
    };
    on(prev, 'click', () => step(-1));
    on(next, 'click', () => step(1));
    on(title, 'click', () => { view = view === 'days' ? 'months' : 'years'; render(true); });

    const isOpen = () => pop.classList.contains('is-open');
    function open() {
      sel = parse();
      if (sel) { y = sel.y; m = sel.m; view = 'days'; } else { view = 'years'; y = TY - 15; }
      render(false);
      pop.classList.add('is-open');
      btn.setAttribute('aria-expanded', 'true');
      requestAnimationFrame(focusFirst);
    }
    function close(focusBtn) {
      if (!isOpen()) return;
      pop.classList.remove('is-open');
      btn.setAttribute('aria-expanded', 'false');
      if (focusBtn) btn.focus({ preventScroll: true });
    }
    on(btn, 'click', (e) => { e.preventDefault(); if (isOpen()) close(false); else open(); });
    on(d, 'pointerdown', (e) => { if (isOpen() && !wrap.contains(e.target)) close(false); });
    on(wrap, 'keydown', (e) => {
      if (e.key === 'Escape' && isOpen()) { e.preventDefault(); close(true); return; }
      // Strelice pomjeraju fokus po mreži (dani: 7 kolona, godine i mjeseci: 3).
      if (!isOpen() || !pop.contains(d.activeElement) || !d.activeElement.classList.contains('cal__cell')) return;
      const cols = view === 'days' ? 7 : 3;
      const move = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[e.key];
      if (!move) return;
      e.preventDefault();
      const cells = $$('.cal__cell', grid);
      let i = cells.indexOf(d.activeElement) + move;
      while (cells[i] && cells[i].disabled) i += Math.sign(move);
      if (cells[i]) cells[i].focus();
    });
    on(pop, 'focusout', (e) => { if (isOpen() && e.relatedTarget && !wrap.contains(e.relatedTarget)) close(false); });
  });

  const join = $('#join-form');
  warmUp(join);
  if (join) {
    const f = join.elements;
    const msg = $('.form__msg', join);
    const btn = $('button[type="submit"]', join);
    on(f.name, 'input', () => { const v = f.name.value.replace(/\d/g, ''); if (v !== f.name.value) f.name.value = v; });
    on(f.birth, 'input', (e) => {
      if (e.inputType && e.inputType.startsWith('delete')) return;
      const digits = f.birth.value.replace(/\D/g, '').slice(0, 8);
      let out = digits.slice(0, 2);
      if (digits.length >= 2) out += '/' + digits.slice(2, 4);
      if (digits.length >= 4) out += '/' + digits.slice(4, 8);
      f.birth.value = out;
    });
    join.querySelectorAll('input, textarea').forEach((el) => on(el, 'input', () => { if (el.closest('.field')) el.closest('.field').classList.remove('is-invalid'); el.removeAttribute('aria-invalid'); }));
    if (msg) { msg.id = msg.id || 'join-msg'; }
    const bad = (el, text) => { el.closest('.field').classList.add('is-invalid'); el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', msg ? msg.id : ''); el.focus(); say(msg, text, false); };

    on(join, 'submit', (e) => {
      e.preventDefault();
      if (btn.getAttribute('aria-busy') === 'true') return;
      const name = f.name.value.trim();
      const email = f.email.value.trim();
      const phone = f.phone.value.trim();
      const birth = f.birth.value.trim();
      const message = f.message.value.trim();
      if (!name || !email || !phone || !birth) {
        const empty = [f.name, f.email, f.phone, f.birth].find((el) => !el.value.trim());
        return bad(empty, M.required);
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return bad(f.email, M.email);
      if (!/^\+?\d{6,20}$/.test(phone.replace(/[\s\-/().]/g, ''))) return bad(f.phone, M.phone);
      const m = birth.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
      if (!m) return bad(f.birth, M.dateFormat);
      const day = +m[1];
      const month = +m[2] - 1;
      const year = +m[3];
      const bd = new Date(year, month, day);
      const today = new Date();
      if (bd.getFullYear() !== year || bd.getMonth() !== month || bd.getDate() !== day || bd > today || year < 1900) return bad(f.birth, M.date);
      let age = today.getFullYear() - year;
      if (today.getMonth() < month || (today.getMonth() === month && today.getDate() < day)) age -= 1;
      if (age < 11) return bad(f.birth, M.age);

      const label = btn.textContent;
      if (f.website && f.website.value) { join.reset(); return say(msg, M.sent, true); }
      busy(btn, true, label);
      send(join, { kind: 'join', name, email, phone, birth, message, website: f.website ? f.website.value : '' }).then(() => {
        join.reset();
        say(msg, M.sent, true);
      }).catch((err) => say(msg, sendError(err), false)).finally(() => busy(btn, false, label));
    });
  }

  const ask = $('#ask-form');
  warmUp(ask);
  if (ask) {
    const input = ask.elements.question;
    const msg = $('.form__msg', ask);
    const btn = $('button[type="submit"]', ask);
    on(input, 'input', () => { input.closest('.ask__field').classList.remove('is-invalid'); input.removeAttribute('aria-invalid'); });
    const dlg = $('.askdlg');
    const cform = $('#ask-contact');
    let openDlg = null;
    if (msg) msg.id = msg.id || 'ask-msg';
    const askBad = () => { input.closest('.ask__field').classList.add('is-invalid'); input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', msg ? msg.id : ''); input.focus(); };
    on(ask, 'submit', (e) => {
      e.preventDefault();
      const question = input.value.trim();
      if (!question) { askBad(); return say(msg, M.askEmpty, false); }
      if (ask.elements.website && ask.elements.website.value) { ask.reset(); return say(msg, M.askSent, true); }
      if (openDlg) openDlg(question);
    });

    /* Drugi korak: prozor za kontakt (ime i email ili telefon), jer bez kontakta klub ne može odgovoriti.
       Fokus ostaje u prozoru, Esc ili klik pored zatvara. */
    if (dlg && cform) {
      const cf = cform.elements;
      const cmsg = $('.form__msg', cform);
      const cbtn = $('button[type="submit"]', cform);
      const qBox = $('[data-askdlg-q]', dlg);
      const panel = $('.askdlg__panel', dlg);
      const outside = [$('main'), $('header.nav'), $('footer'), $('.to-top'), $('.skip')].filter(Boolean);
      cmsg.id = 'askdlg-msg';
      let question = '';
      const clearBad = (el) => { const fl = el.closest('.field'); if (fl) fl.classList.remove('is-invalid'); el.removeAttribute('aria-invalid'); };
      const cbad = (el, text) => { const fl = el.closest('.field'); if (fl) fl.classList.add('is-invalid'); el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', cmsg.id); el.focus(); say(cmsg, text, false); };
      $$('input', cform).forEach((el) => on(el, 'input', () => {
        clearBad(el);
        // Email i telefon su "jedno od dva": upis u jedno skida grešku i s drugog.
        if (el === cf.email || el === cf.phone) [cf.email, cf.phone].forEach(clearBad);
      }));
      on(cf.name, 'input', () => { const v = cf.name.value.replace(/\d/g, ''); if (v !== cf.name.value) cf.name.value = v; });
      const busyNow = () => cbtn.getAttribute('aria-busy') === 'true';
      openDlg = (q) => {
        question = q;
        qBox.textContent = q;
        dlg.hidden = false;
        root.classList.add('lb-open');
        outside.forEach((el) => { el.inert = true; });
        if (animate) {
          gsap.fromTo(dlg, { opacity: 0 }, { opacity: 1, duration: 0.3 });
          gsap.fromTo(panel, { y: 24, scale: 0.97, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.45, ease: 'power3.out' });
        }
        (!cf.name.value ? cf.name : !cf.email.value && !cf.phone.value ? cf.email : cbtn).focus();
      };
      const closeDlg = (sent) => {
        const done = () => {
          dlg.hidden = true;
          root.classList.remove('lb-open');
          outside.forEach((el) => { el.inert = false; });
          input.focus({ preventScroll: true });
          if (sent) say(msg, M.askSent, true);
        };
        if (animate) gsap.to(dlg, { opacity: 0, duration: 0.25, onComplete: done }); else done();
      };
      on($('[data-askdlg-close]', dlg), 'click', () => { if (!busyNow()) closeDlg(false); });
      on(dlg, 'click', (e) => { if (e.target === dlg && !busyNow()) closeDlg(false); });
      on(d, 'keydown', (e) => {
        if (dlg.hidden) return;
        if (e.key === 'Escape') { if (!busyNow()) closeDlg(false); }
        else if (e.key === 'Tab') {
          const f = $$('a[href], button, input', dlg).filter((el) => !el.disabled && el.offsetParent !== null);
          const first = f[0];
          const last = f[f.length - 1];
          if (e.shiftKey && d.activeElement === first) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && d.activeElement === last) { e.preventDefault(); first.focus(); }
        }
      });
      on(cform, 'submit', (e) => {
        e.preventDefault();
        if (busyNow()) return;
        const name = cf.name.value.trim();
        const email = cf.email.value.trim();
        const phone = cf.phone.value.trim();
        if (!name) return cbad(cf.name, M.askName);
        if (!email && !phone) { cf.phone.closest('.field').classList.add('is-invalid'); return cbad(cf.email, M.askContact); }
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return cbad(cf.email, M.email);
        if (phone && !/^\+?\d{6,20}$/.test(phone.replace(/[\s\-/().]/g, ''))) return cbad(cf.phone, M.phone);
        const label = cbtn.textContent;
        busy(cbtn, true, label);
        send(ask, { kind: 'ask', question, name, email, phone, website: ask.elements.website ? ask.elements.website.value : '' })
          .then(() => { ask.reset(); cform.reset(); closeDlg(true); })
          .catch((err) => say(cmsg, sendError(err), false))
          .finally(() => busy(cbtn, false, label));
      });
    }
  }

  /* ---------- Brojači u statistici ---------- */
  const counters = $$('[data-count]');
  const runCounter = (el) => {
    const raw = el.dataset.count;
    const target = parseFloat(raw);
    if (!animate || !isFinite(target)) return;
    const decimals = (raw.split('.')[1] || '').length;
    const o = { v: 0 };
    gsap.to(o, { v: target, duration: 1.8, ease: 'power2.out', onUpdate: () => { el.textContent = o.v.toFixed(decimals); }, onComplete: () => { el.textContent = raw; } });
  };

  /* ---------- Sponzori: sami klize, a mogu se i ručno pomjerati (prevlačenje, prst, točkić) ---------- */
  const marquee = $('.marquee');
  if (marquee && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const row = $('.marquee__row', marquee);
    marquee.classList.add('is-scroll');
    const SPEED = 40; // piksela u sekundi
    let W = row.offsetWidth;
    let pos = 1;
    let v = SPEED; // trenutna brzina; glatko prelazi prema ciljnoj
    let hover = false;
    let holdUntil = 0; // poslije dodira ili točkića traka kratko sačeka
    let drag = null;
    let moved = false;
    let visible = false;
    let last = 0;
    // Dva ista reda: kad se dođe do kraja prvog, vraća se neprimjetno na početak.
    const wrap = (x) => { if (W <= 0) return x; while (x >= W) x -= W; while (x < 1) x += W; return x; };
    const setPos = (x) => { pos = wrap(x); marquee.scrollLeft = pos; };
    const tick = (now) => {
      if (!visible) { last = 0; return; }
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      if (!drag && now > holdUntil) {
        // Ispod miša traka samo uspori (da se logo lako klikne); poslije prevlačenja nastavi zamahom.
        const goal = hover ? SPEED * 0.5 : SPEED;
        v += (goal - v) * Math.min(1, dt * 3);
        setPos(pos + v * dt);
      }
      requestAnimationFrame(tick);
    };
    const start = () => { if (!visible) { visible = true; requestAnimationFrame(tick); } };
    new IntersectionObserver(([e]) => { if (e.isIntersecting) start(); else visible = false; }).observe(marquee);
    setPos(1);
    on(window, 'resize', () => { W = row.offsetWidth; setPos(pos); }, { passive: true });
    // Ručno pomjeranje (prst ili točkić): prati gdje je korisnik stao.
    on(marquee, 'scroll', () => {
      if (drag || Math.abs(marquee.scrollLeft - pos) < 2) return;
      pos = marquee.scrollLeft;
      if (pos >= W || pos < 1) setPos(pos);
      v = 0;
      holdUntil = performance.now() + 250;
    }, { passive: true });
    on(marquee, 'pointerenter', (e) => { if (e.pointerType === 'mouse') hover = true; });
    on(marquee, 'pointerleave', (e) => { if (e.pointerType === 'mouse') hover = false; });
    on(marquee, 'touchstart', () => { holdUntil = Infinity; v = 0; }, { passive: true });
    on(marquee, 'touchend', () => { holdUntil = performance.now() + 250; }, { passive: true });
    // Prevlačenje mišem; brzina pri puštanju se nastavlja i polako prelazi u normalno klizanje.
    on(marquee, 'pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      drag = { x: e.clientX, from: pos, lx: e.clientX, lt: performance.now(), vel: 0 };
      moved = false;
    });
    on(window, 'pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (!moved && Math.abs(dx) > 5) { moved = true; marquee.classList.add('is-dragging'); }
      if (!moved) return;
      setPos(drag.from - dx);
      const now = performance.now();
      const dtm = Math.max(1, now - drag.lt);
      drag.vel = drag.vel * 0.6 + (-(e.clientX - drag.lx) / dtm * 1000) * 0.4;
      drag.lx = e.clientX; drag.lt = now;
    });
    on(window, 'pointerup', () => {
      if (!drag) return;
      const fresh = performance.now() - drag.lt < 80;
      v = moved && fresh ? Math.max(-2500, Math.min(2500, drag.vel)) : v;
      if (moved && !fresh) v = 0;
      drag = null;
      marquee.classList.remove('is-dragging');
    });
    // Poslije prevlačenja klik ne otvara link sponzora.
    on(marquee, 'click', (e) => { if (moved) { e.preventDefault(); moved = false; } }, true);
    on(marquee, 'dragstart', (e) => e.preventDefault());
  }

  /* ---------- Animacije ---------- */
  const loader = $('.loader');
  const removeLoader = () => { if (loader) loader.remove(); root.classList.remove('show-loader'); };

  if (!animate) {
    removeLoader();
    return;
  }

  const { ScrollTrigger } = window;
  const SplitText = window.SplitText;
  gsap.registerPlugin(ScrollTrigger);
  if (SplitText) gsap.registerPlugin(SplitText);
  gsap.defaults({ ease: 'power3.out', duration: 0.9 });

  // Pokreće animaciju samo ako element postoji (članak nema npr. zaglavlje s videom), bez upozorenja u konzoli.
  const has = (sel) => !!$(sel);
  const when = (sel, fn) => { if (has(sel)) fn(); };

  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    /* Uvod: loader pa naslov u zaglavlju. */
    const heroBits = $$('[data-hero]');
    const heroTitle = $('.hero__title');
    const intro = () => {
      const tl = gsap.timeline();
      tl.from('.nav__bar', { y: -30, autoAlpha: 0, duration: 0.8, clearProps: 'all' }, 0.1);
      if (!heroTitle) return tl;
      gsap.set(heroBits, { autoAlpha: 1 });
      if (SplitText) {
        const split = SplitText.create(heroTitle, { type: 'words,chars', mask: 'words', wordsClass: 'split-mask' });
        tl.from(split.chars, { yPercent: 110, duration: 0.9, stagger: 0.025, ease: 'power4.out' }, 0.15);
      } else {
        tl.from(heroTitle, { y: 40, autoAlpha: 0 }, 0.15);
      }
      tl.from('.hero__actions > *', { y: 30, autoAlpha: 0, duration: 0.8, stagger: 0.08 }, '-=0.5')
        .from('.hero__reticle', { scale: 0.6, rotate: -60, autoAlpha: 0, duration: 2, ease: 'power3.out' }, 0)
        .from('.hero__lines', { autoAlpha: 0, duration: 1.6 }, 0.2)
        .from('.hero__video', { scale: 1.12, duration: 2.4, ease: 'power2.out' }, 0);
      return tl;
    };

    const showLoader = loader && root.classList.contains('show-loader');
    if (showLoader && getComputedStyle(loader).visibility !== 'hidden') {
      // CSS crta metu, pogodak i logo (gotovo oko 1,8 s od početka učitavanja); logo se zadrži,
      // pa loader odlazi gore oko 2,3 s.
      loader.style.animation = 'none';
      const left = Math.max(0, 2.3 - performance.now() / 1000);
      gsap.timeline({ delay: left })
        .to('.loader__stage', { scale: 0.92, autoAlpha: 0, duration: 0.4, ease: 'power2.in' })
        .to(loader, { yPercent: -100, duration: 0.85, ease: 'power4.inOut' }, '-=0.1')
        .call(removeLoader)
        .add(intro(), '-=0.35');
    } else {
      removeLoader();
      intro();
    }

    // Paralaksa u zaglavlju: tekst odlazi, video klizi sporije.
    when('.hero', () => {
      const st = { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true };
      gsap.to('.hero__inner', { y: -80, opacity: 0, ease: 'none', scrollTrigger: st });
      gsap.to('.hero__video', { yPercent: 12, ease: 'none', scrollTrigger: { ...st } });
      gsap.to('.hero__reticle .reticle', { rotate: 90, ease: 'none', scrollTrigger: { ...st, scrub: 1 } });
    });

    /* Naslovi sekcija slovo po slovo. */
    $$('[data-split]').forEach((el) => {
      gsap.set(el, { autoAlpha: 1 });
      if (!SplitText) { gsap.from(el, { y: 30, autoAlpha: 0, scrollTrigger: { trigger: el, start: 'top 88%', once: true } }); return; }
      SplitText.create(el, {
        type: 'words,chars',
        mask: 'words',
        wordsClass: 'split-mask',
        autoSplit: true,
        onSplit: (self) => gsap.from(self.chars, { yPercent: 110, duration: 0.8, stagger: 0.018, ease: 'power4.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } }),
      });
    });

    /* Pojavljivanje elemenata pri skrolu, u grupama. */
    const FROM = {
      left: { x: -60 },
      right: { x: 60 },
      scale: { scale: 0.88 },
      card: { y: 60, rotate: 1.5 },
      story: { y: 70 },
    };
    const reveals = $$('[data-reveal]');
    // Samo opacity (ne visibility), da tastatura i čitači ekrana i dalje mogu doći do sadržaja.
    reveals.forEach((el) => gsap.set(el, { opacity: 0, y: 40, ...(FROM[el.dataset.reveal] || {}) }));
    // Elementi iznad ekrana (npr. kad se stranica otvori na sredini poslije promjene jezika)
    // odmah se prikažu, a animiraju se samo oni koji se vide, da ne čekaju u redu.
    const showAll = (els, stagger = 0.12) => {
      const list = gsap.utils.toArray(els);
      const above = list.filter((el) => el.getBoundingClientRect().bottom <= 0);
      const rest = list.filter((el) => !above.includes(el));
      if (above.length) gsap.set(above, { opacity: 1, x: 0, y: 0, scale: 1, rotate: 0, overwrite: true, clearProps: 'transform' });
      if (rest.length) gsap.to(rest, { opacity: 1, x: 0, y: 0, scale: 1, rotate: 0, duration: 1, stagger, overwrite: true, clearProps: 'transform' });
    };
    if (reveals.length) ScrollTrigger.batch(reveals, { start: 'top 88%', once: true, onEnter: (batch) => showAll(batch) });

    // Galerija: slike ulaze u talasima.
    const items = $$('.gallery__item:not(.is-extra)');
    if (items.length) {
      gsap.set(items, { opacity: 0, y: 40, scale: 0.96 });
      ScrollTrigger.batch(items, { start: 'top 92%', once: true, onEnter: (batch) => showAll(batch, 0.07) });
    }
    when('.gallery__item.is-extra', () => gsap.set('.gallery__item.is-extra', { opacity: 0 }));

    // Ako fokus (Tab) dođe do elementa koji se još nije pojavio, prikaži ga odmah.
    const onFocus = (e) => {
      const box = e.target.closest && e.target.closest('[data-reveal], .gallery__item');
      if (box && Number(gsap.getProperty(box, 'opacity')) < 1) showAll(box, 0);
    };
    d.addEventListener('focusin', onFocus);

    // Slike u "O klubu" se pomjeraju različitom brzinom, značka lebdi i okreće se.
    when('.about__media', () => {
      gsap.fromTo('.about__img--1', { y: -30 }, { y: 30, ease: 'none', scrollTrigger: { trigger: '.about__media', start: 'top bottom', end: 'bottom top', scrub: true } });
      gsap.fromTo('.about__img--2', { y: 50 }, { y: -50, ease: 'none', scrollTrigger: { trigger: '.about__media', start: 'top bottom', end: 'bottom top', scrub: true } });
      gsap.to('.about__badge', { y: -14, duration: 2.4, ease: 'sine.inOut', yoyo: true, repeat: -1 });
      gsap.to('.about__badge .reticle', { rotate: 180, ease: 'none', scrollTrigger: { trigger: '.about', start: 'top bottom', end: 'bottom top', scrub: 1 } });
    });
    when('.join__info-bg', () => gsap.to('.join__info-bg .reticle', { rotate: 120, ease: 'none', scrollTrigger: { trigger: '.join', start: 'top bottom', end: 'bottom top', scrub: 1 } }));

    // Slike u pričama izlaze iz zlatnog sjaja.
    $$('.story__photo img').forEach((im) => gsap.from(im, { yPercent: 18, opacity: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: im.parentNode, start: 'top 85%', once: true } }));

    // Brojači krenu kad se statistika pojavi.
    counters.forEach((el) => {
      el.textContent = (0).toFixed((el.dataset.count.split('.')[1] || '').length);
      ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => runCounter(el) });
    });

    // Citat se "pali" riječ po riječ dok se skrola.
    const quote = $('[data-words]');
    if (quote && SplitText) {
      SplitText.create(quote, {
        type: 'words',
        autoSplit: true,
        onSplit: (self) => gsap.fromTo(self.words, { opacity: 0.15 }, { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: quote, start: 'top 80%', end: 'bottom 55%', scrub: true } }),
      });
    }

    // Velika riječ SK TARGET u footeru izranja dok se skrola do dna.
    when('.footer__word', () => gsap.from('.footer__word', { yPercent: 45, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.footer__word', start: 'top bottom', end: 'bottom bottom', scrub: true } }));

    // Magnetna velika dugmad (samo miš).
    if (finePointer) {
      $$('.btn--lg').forEach((b) => {
        on(b, 'pointermove', (e) => {
          const r = b.getBoundingClientRect();
          gsap.to(b, {
            x: (e.clientX - r.left - r.width / 2) * 0.45,
            y: (e.clientY - r.top - r.height / 2) * 0.6,
            duration: 0.45, ease: 'power3.out', overwrite: 'auto',
          });
        });
        // Pri izlasku dugme "odskoči" nazad na mjesto.
        on(b, 'pointerleave', () => gsap.to(b, { x: 0, y: 0, duration: 1, ease: 'elastic.out(1, 0.35)', overwrite: 'auto' }));
      });
    }

    // Kursor-nišan prati miš (pravi kursor ostaje vidljiv).
    let cursor = null;
    if (finePointer) {
      cursor = d.createElement('div');
      cursor.className = 'cursor';
      cursor.setAttribute('aria-hidden', 'true');
      d.body.appendChild(cursor);
      // Meta prati miš s malim, mekim kašnjenjem; pri prvom pokretu odmah stane pod miš.
      const toX = gsap.quickTo(cursor, 'x', { duration: 0.16, ease: 'power3.out' });
      const toY = gsap.quickTo(cursor, 'y', { duration: 0.16, ease: 'power3.out' });
      let placed = false;
      const HOT = 'a, button, label, summary, [role="button"], .gallery__link';
      const TEXT = 'input:not([type=checkbox]):not([type=radio]), textarea, [contenteditable]';
      // Iznad trake za skrolanje (i dok se ona vuče) meta nestane, a kad se miš vrati, blago se pojavi.
      let barDrag = false;
      const onBar = (e) => e.clientX >= root.clientWidth || e.clientY >= root.clientHeight;
      on(d, 'pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        if (!placed) { gsap.set(cursor, { x: e.clientX, y: e.clientY }); toX(e.clientX, e.clientX); toY(e.clientY, e.clientY); placed = true; }
        else { toX(e.clientX); toY(e.clientY); }
        cursor.classList.toggle('is-away', barDrag || onBar(e));
        cursor.classList.add('is-on');
        root.classList.add('has-cursor');
        const t = e.target.closest ? e.target : null;
        cursor.classList.toggle('is-text', !!(t && t.closest(TEXT)));
        cursor.classList.toggle('is-link', !!(t && t.closest(HOT)));
      }, { passive: true });
      on(d, 'pointerdown', (e) => { if (onBar(e)) barDrag = true; cursor.classList.add('is-down'); });
      on(window, 'pointerup', (e) => { barDrag = false; cursor.classList.remove('is-down'); cursor.classList.toggle('is-away', onBar(e)); });
      // Izlaz iz prozora ili ulaz u mapu (iframe ima svoj kursor): meta se sakrije.
      on(d, 'mouseout', (e) => { const to = e.relatedTarget; if (!to || to.tagName === 'IFRAME') { cursor.classList.remove('is-on'); root.classList.remove('has-cursor'); placed = false; } });
    }

    root.classList.add('anim-ready');
    return () => {
      d.removeEventListener('focusin', onFocus);
      if (cursor) cursor.remove();
      // Korisnik je u međuvremenu uključio smanjeno kretanje: sve prikaži bez animacija.
      root.classList.remove('js-anim');
      removeLoader();
    };
  });

  // Ako animacije nisu pokrenute (npr. smanjeno kretanje uključeno poslije učitavanja), ne skrivaj ništa.
  if (!root.classList.contains('anim-ready')) { root.classList.remove('js-anim'); removeLoader(); }

  if (d.fonts && d.fonts.ready) d.fonts.ready.then(() => ScrollTrigger.refresh());
})();

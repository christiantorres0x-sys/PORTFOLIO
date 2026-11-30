/* Portfolio interactions. No framework; smooth scrolling uses the vendored
   Lenis library (js/vendor/lenis.min.js, MIT). Sections, in order:
   helpers · loader · theme · header + menu · smooth scroll · typewriter ·
   reveal · active nav · hero tilt · lanyard · carousel · repo tabs · avatar */
(() => {
  'use strict';

  const html = document.documentElement;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const pad = (n, len = 2) => String(n).padStart(len, '0');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage blocked */ } },
    sessionSet: (k, v) => { try { sessionStorage.setItem(k, v); } catch { /* storage blocked */ } },
  };

  /* ── Smooth scroll (Lenis) ──────────────────────────────────────────────
     Falls back to native scrolling if the library is missing or the visitor
     prefers reduced motion. */
  let lenis = null;
  if (typeof window.Lenis === 'function' && !reduced.matches) {
    lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true });
    const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }
  const lockScroll = (on) => { if (lenis) (on ? lenis.stop() : lenis.start()); };

  /* ── Loader ─────────────────────────────────────────────────────────────
     Shown once per browser session. The counter eases from 1 to 100 over
     ~3.5 s, waits for the window load event, and then prompts the user to
     click once anywhere on the screen before revealing the portfolio. */
  const readyHandlers = [];
  const whenReady = (fn) => (html.classList.contains('is-ready') && !html.classList.contains('has-loader') ? fn() : readyHandlers.push(fn));
  const fireReady = () => { html.classList.add('is-ready'); readyHandlers.splice(0).forEach((fn) => fn()); };

  (function loader() {
    if (window.__loaderFailsafe) { clearTimeout(window.__loaderFailsafe); window.__loaderFailsafe = null; }
    const el = $('#loader');
    if (!el || !html.classList.contains('has-loader')) { fireReady(); return; }

    el.classList.add('is-active');
    const count = $('#loaderCount'), bar = $('#loaderBar'), status = $('#loaderStatus');
    const DURATION_MS = 3500;
    const ease = (t) => 1 - Math.pow(1 - t, 3);
    let loaded = document.readyState === 'complete';
    let finished = false;
    window.addEventListener('load', () => { loaded = true; });
    lockScroll(true);

    const t0 = performance.now();
    (function tick(now) {
      const p = clamp((now - t0) / DURATION_MS, 0, 1);
      const value = 1 + Math.min(ease(p) * 99, loaded ? 99 : 91);
      const rounded = Math.round(value);
      count.textContent = String(rounded);
      bar.style.transform = `scaleX(${value / 100})`;
      if (rounded < 100 || !loaded) { requestAnimationFrame(tick); return; }

      count.textContent = '100';
      bar.style.transform = 'scaleX(1)';
      if (status) status.textContent = 'Ready';
      el.classList.add('is-complete');

      const onEnter = () => {
        if (finished) return;
        finished = true;
        window.removeEventListener('keydown', onKey);
        finish();
      };
      const onKey = (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onEnter();
        }
      };
      el.addEventListener('click', onEnter, { once: true });
      window.addEventListener('keydown', onKey);
    })(t0);

    function finish() {
      el.classList.add('is-done');
      html.classList.remove('has-loader');
      store.sessionSet('intro-seen', '1');
      lockScroll(false);
      fireReady();                               // hero entrance starts under the lifting curtain
      setTimeout(() => el.remove(), 1100);
    }
  })();

  /* ── Theme toggle ─────────────────────────────────────────────────────── */
  (function theme() {
    const btn = $('#themeToggle');
    const meta = $('meta[name="theme-color"]');
    if (!btn) return;

    const apply = (name) => {
      html.dataset.theme = name;
      if (meta) meta.content = name === 'light' ? '#fafafa' : '#050505';
      btn.setAttribute('aria-label', `Switch to ${name === 'light' ? 'dark' : 'light'} theme`);
    };
    apply(html.dataset.theme === 'light' ? 'light' : 'dark');

    btn.addEventListener('click', () => {
      const next = html.dataset.theme === 'light' ? 'dark' : 'light';
      html.classList.add('theme-anim');
      apply(next);
      store.set('theme', next);
      setTimeout(() => html.classList.remove('theme-anim'), 600);
    });
  })();

  /* ── Header: scrolled state, hide on scroll down, mobile menu ─────────── */
  const header = $('#siteHeader');
  const menuBtn = $('#menuBtn');
  let navLockUntil = 0;                          // keep header visible during anchor jumps

  (function headerBehaviour() {
    if (!header) return;
    let lastY = window.scrollY;

    window.addEventListener('scroll', () => {
      const y = window.scrollY, dy = y - lastY;
      header.classList.toggle('is-scrolled', y > 8);
      if (html.classList.contains('menu-open') || performance.now() < navLockUntil || y < 120) {
        header.classList.remove('is-hidden');
      } else if (Math.abs(dy) > 6) {
        header.classList.toggle('is-hidden', dy > 0);
      }
      lastY = y;
    }, { passive: true });

    // Reveal the header when keyboard focus lands in it.
    header.addEventListener('focusin', () => header.classList.remove('is-hidden'));
  })();

  function setMenu(open) {
    if (!menuBtn) return;
    html.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    lockScroll(open);
    if (!lenis) document.body.style.overflow = open ? 'hidden' : '';
  }
  if (menuBtn) {
    menuBtn.addEventListener('click', () => setMenu(!html.classList.contains('menu-open')));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && html.classList.contains('menu-open')) { setMenu(false); menuBtn.focus(); }
    });
    window.matchMedia('(min-width: 761px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });
  }

  /* ── Anchor links ─────────────────────────────────────────────────────── */
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    const id = link.getAttribute('href');
    const target = id.length > 1 ? $(id) : null;
    if (!target) return;
    e.preventDefault();

    const wasOpen = html.classList.contains('menu-open');
    if (wasOpen) setMenu(false);
    navLockUntil = performance.now() + 1600;
    header?.classList.remove('is-hidden');

    // Lenis reads the CSS scroll-padding-top, so sections land just below the header.
    if (lenis) lenis.scrollTo(target, { duration: 1.3, easing: (t) => 1 - Math.pow(1 - t, 4) });
    else target.scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth' });
    history.replaceState(null, '', id);
  });

  /* ── Typewriter (starts once the page is revealed) ────────────────────── */
  (function typewriter() {
    const el = $('#type');
    if (!el) return;
    const roles = ['Computer Science Student', 'Hackathon Participant', 'Aspiring Developer', 'Personal Project Builder'];
    if (reduced.matches) { el.textContent = roles[0]; return; }

    let role = 0, chars = 0, deleting = false;
    const tick = () => {
      const word = roles[role];
      chars += deleting ? -1 : 1;
      el.textContent = word.slice(0, chars);
      let delay = deleting ? 45 : 85;
      if (!deleting && chars === word.length) { deleting = true; delay = 1800; }
      else if (deleting && chars === 0) { deleting = false; role = (role + 1) % roles.length; delay = 350; }
      setTimeout(tick, delay);
    };
    whenReady(() => setTimeout(tick, 700));
  })();

  /* ── Scroll reveal ────────────────────────────────────────────────────── */
  (function reveal() {
    const items = $$('[data-reveal]');
    if (!('IntersectionObserver' in window) || reduced.matches) { items.forEach((el) => el.classList.add('is-visible')); return; }
    const io = new IntersectionObserver((entries) => {
      entries.filter((e) => e.isIntersecting).forEach((entry, i) => {
        entry.target.style.setProperty('--reveal-delay', `${i * 90}ms`);
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    items.forEach((el) => io.observe(el));
  })();

  /* ── Active nav link ──────────────────────────────────────────────────── */
  (function activeNav() {
    const links = $$('[data-nav-link]');
    const ids = [...new Set(links.map((a) => a.getAttribute('href')))];
    const sections = ids.map((id) => $(id)).filter(Boolean);
    if (!sections.length) return;

    const setActive = (id) => links.forEach((a) => a.setAttribute('aria-current', String(a.getAttribute('href') === `#${id}`)));
    const visible = new Set();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? visible.add(e.target.id) : visible.delete(e.target.id)));
      const current = sections.filter((s) => visible.has(s.id)).pop();
      if (current) setActive(current.id);
    }, { rootMargin: '-40% 0px -55% 0px' });
    sections.forEach((s) => io.observe(s));

    window.addEventListener('scroll', () => {
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) setActive(sections[sections.length - 1].id);
    }, { passive: true });
  })();

  /* ── Hero stage parallax & hover depth ────────────────────────────────── */
  (function heroStage() {
    const stage = $('#home');
    if (!stage || reduced.matches || !window.matchMedia('(hover: hover)').matches) return;

    let mx = 0, my = 0, tx = 0, ty = 0;
    let px = 50, py = 46, tpx = 50, tpy = 46;
    let raf = 0, onScreen = true;

    const frame = () => {
      mx += (tx - mx) * 0.08;
      my += (ty - my) * 0.08;
      px += (tpx - px) * 0.1;
      py += (tpy - py) * 0.1;
      stage.style.setProperty('--mx', mx.toFixed(4));
      stage.style.setProperty('--my', my.toFixed(4));
      stage.style.setProperty('--px', `${px.toFixed(2)}%`);
      stage.style.setProperty('--py', `${py.toFixed(2)}%`);
      const settled =
        Math.abs(tx - mx) < 0.002 && Math.abs(ty - my) < 0.002 &&
        Math.abs(tpx - px) < 0.05 && Math.abs(tpy - py) < 0.05;
      raf = !settled && onScreen ? requestAnimationFrame(frame) : 0;
    };
    const kick = () => { if (!raf && onScreen) raf = requestAnimationFrame(frame); };

    stage.addEventListener('pointerenter', () => stage.classList.add('is-hovering'));
    stage.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch' || !onScreen) return;
      const r = stage.getBoundingClientRect();
      const nx = clamp((e.clientX - r.left) / r.width, 0, 1);
      const ny = clamp((e.clientY - r.top) / r.height, 0, 1);
      tx = (nx - 0.5) * 2;
      ty = (ny - 0.5) * 2;
      tpx = nx * 100;
      tpy = ny * 100;
      kick();
    }, { passive: true });
    stage.addEventListener('pointerleave', () => {
      stage.classList.remove('is-hovering');
      tx = 0; ty = 0; tpx = 50; tpy = 46;
      kick();
    });
    new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) kick(); }).observe(stage);
  })();

  /* ── Hero card tilt ───────────────────────────────────────────────────── */
  (function heroTilt() {
    const card = $('#idCard'), hero = $('#intro') || $('#home');
    if (!card || !hero || reduced.matches || !window.matchMedia('(hover: hover)').matches) return;

    const MAX = 11;
    let x = 0, y = 0, tx = 0, ty = 0, raf = 0, onScreen = true;
    const frame = () => {
      x += (tx - x) * 0.09; y += (ty - y) * 0.09;
      card.style.transform = `rotateY(${x.toFixed(2)}deg) rotateX(${(-y).toFixed(2)}deg)`;
      raf = (Math.abs(tx - x) > 0.01 || Math.abs(ty - y) > 0.01) ? requestAnimationFrame(frame) : 0;
    };
    const kick = () => { if (!raf && onScreen) raf = requestAnimationFrame(frame); };

    window.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch' || !onScreen) return;
      tx = clamp((e.clientX / innerWidth - 0.5) * 2, -1, 1) * MAX;
      ty = clamp((e.clientY / innerHeight - 0.5) * 2, -1, 1) * MAX;
      kick();
    }, { passive: true });
    html.addEventListener('pointerleave', () => { tx = ty = 0; kick(); });
    new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) kick(); }).observe(hero);
  })();

  /* ── About panel cursor spotlight ─────────────────────────────────────── */
  (function aboutSpotlight() {
    const panel = $('#aboutPanel');
    if (!panel || reduced.matches || !window.matchMedia('(hover: hover)').matches) return;
    panel.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const r = panel.getBoundingClientRect();
      panel.style.setProperty('--ax', `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`);
      panel.style.setProperty('--ay', `${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`);
    }, { passive: true });
  })();

  /* ── Lanyard badge physics ────────────────────────────────────────────── */
  (function lanyard() {
    const root = $('#lanyard'), swing = $('#lanyardSwing'), string = $('#lanyardString'), card = $('#lanyardCard'), about = $('#about');
    if (!root || !swing || !string || !card) return;

    const STRING_H = 58, MAX_ANGLE = 35, MAX_STRETCH = 120;
    const RETURN = 0.085, DAMP = 0.968, ELASTIC = 0.12, STRETCH_DAMP = 0.91, STEP = 1000 / 120;
    let angle = 0, vel = 0, stretch = 0, sVel = 0, yaw = 0, yawVel = 0;
    let hoverYaw = 0, dragging = false, lastDx = 0, raf = 0, last = 0, acc = 0;

    const render = () => {
      swing.style.transform = `rotate(${angle.toFixed(2)}deg)`;
      string.style.transform = `scaleY(${(1 + stretch / STRING_H).toFixed(3)})`;
      card.style.transform = `translateY(${stretch.toFixed(2)}px) rotateY(${yaw.toFixed(2)}deg)`;
    };
    const atRest = () =>
      Math.abs(angle) < 0.02 && Math.abs(vel) < 0.02 &&
      stretch < 0.1 && Math.abs(sVel) < 0.1 &&
      Math.abs(yaw - hoverYaw) < 0.05 && Math.abs(yawVel) < 0.05;
    const physicsStep = () => {
      vel += -angle * RETURN; vel *= DAMP; angle += vel;
      sVel += -stretch * ELASTIC; sVel *= STRETCH_DAMP; stretch += sVel;
      yawVel += (hoverYaw - yaw) * 0.07; yawVel *= 0.91; yaw += yawVel;
      if (stretch < 0) { stretch = 0; sVel *= -0.45; }
      if (Math.abs(angle) > MAX_ANGLE) { angle = Math.sign(angle) * MAX_ANGLE; vel *= 0.4; }
    };
    const loop = (now) => {
      acc += Math.min(now - last, 100); last = now;
      if (!dragging) {
        while (acc >= STEP) { physicsStep(); acc -= STEP; }
        if (atRest()) { angle = vel = stretch = sVel = yawVel = 0; yaw = hoverYaw; render(); raf = 0; return; }
      } else acc = 0;
      render();
      raf = requestAnimationFrame(loop);
    };
    const start = () => { if (!raf) { last = performance.now(); acc = 0; raf = requestAnimationFrame(loop); } };

    root.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      dragging = true; vel = sVel = yawVel = 0; lastDx = 0;
      root.classList.add('is-dragging');
      root.setPointerCapture(e.pointerId);
      start();
    });
    root.addEventListener('pointermove', (e) => {
      const r = root.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      if (!dragging) {
        if (e.pointerType !== 'touch' && !reduced.matches) {
          hoverYaw = clamp((dx / (r.width / 2)) * 12, -12, 12);
          start();
        }
        return;
      }
      const dy = e.clientY - r.top;
      angle = clamp(dx * 0.2, -MAX_ANGLE, MAX_ANGLE);
      stretch = dy > STRING_H ? Math.min((dy - STRING_H) * 0.75, MAX_STRETCH) : 0;
      vel = (dx - lastDx) * 0.022;
      yaw = clamp(vel * 16, -24, 24);
      lastDx = dx;
    });
    const release = () => { dragging = false; hoverYaw = 0; root.classList.remove('is-dragging'); start(); };
    root.addEventListener('pointerup', release);
    root.addEventListener('pointercancel', release);
    root.addEventListener('pointerleave', () => { if (!dragging) { hoverYaw = 0; start(); } });

    if (about && !reduced.matches && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect(); angle = -22; vel = 0; yaw = -14; start();
      }, { threshold: 0.4 });
      io.observe(about);
    }
  })();

  /* ── 3D lanyard ───────────────────────────────────────────────────────────
     Loads three.js (js/vendor/lanyard3d.min.js, ~0.6 MB) only when the About
     section is near. If WebGL or the script is unavailable, the 2D lanyard
     above stays in place. */
  (function lanyard3d() {
    const host = $('#lanyard3d'), fallback = $('#lanyard'), panel = $('.about-panel'), about = $('#about');
    if (!host || !fallback || !panel || !about) return;

    const hasWebGL = (() => {
      try { const c = document.createElement('canvas'); return Boolean(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
    })();
    if (!hasWebGL || !('IntersectionObserver' in window)) return;

    let api = null, kicked = false;

    // 60fps hover tilt around the 3D lanyard canvas
    if (!reduced.matches && window.matchMedia('(hover: hover)').matches) {
      let lx = 0, ly = 0, tlx = 0, tly = 0, lRaf = 0;
      const tiltLoop = () => {
        lx += (tlx - lx) * 0.08;
        ly += (tly - ly) * 0.08;
        host.style.setProperty('--lx', lx.toFixed(4));
        host.style.setProperty('--ly', ly.toFixed(4));
        lRaf = (Math.abs(tlx - lx) > 0.002 || Math.abs(tly - ly) > 0.002)
          ? requestAnimationFrame(tiltLoop)
          : 0;
      };
      const kickTilt = () => { if (!lRaf) lRaf = requestAnimationFrame(tiltLoop); };
      host.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch') return;
        const r = host.getBoundingClientRect();
        tlx = clamp(((e.clientX - r.left) / r.width - 0.5) * 2, -1, 1);
        tly = clamp(((e.clientY - r.top) / r.height - 0.5) * 2, -1, 1);
        kickTilt();
      }, { passive: true });
      host.addEventListener('pointerleave', () => { tlx = 0; tly = 0; kickTilt(); });
    }

    function load() {
      const script = document.createElement('script');
      script.src = 'js/vendor/lanyard3d.min.js';
      script.onload = () => {
        try {
          panel.classList.add('has-3d'); host.hidden = false; fallback.hidden = true;
          api = window.Lanyard3D.init(host, { reducedMotion: reduced.matches, avatar: 'assets/images/avatar.png' });
          host._lanyard = api;                       // handle for debugging and tests
          maybeKick();
        } catch (err) {
          console.warn('3D lanyard unavailable, keeping the 2D version.', err);
          panel.classList.remove('has-3d'); host.hidden = true; fallback.hidden = false;
          api = null;
        }
      };
      document.head.appendChild(script);
    }

    const maybeKick = () => { if (api && !kicked && visible) { kicked = true; api.kick(16); } };

    let visible = false;
    const near = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { near.disconnect(); load(); }
    }, { rootMargin: '700px 0px' });
    near.observe(about);

    new IntersectionObserver(([e]) => { visible = e.isIntersecting; maybeKick(); }, { threshold: 0.4 }).observe(about);
  })();

  /* ── Project coverflow carousel ───────────────────────────────────────────
     60fps curved-arc 3D vinyl coverflow: ping-pong autoplay, hover-to-focus,
     arrows, index list, keyboard (← →) and drag/swipe. */
  (function carousel() {
    const root = $('#carousel'), track = $('#carTrack');
    if (!root || !track) return;
    const slides = $$('.slide', track);
    const prev = $('#carPrev'), next = $('#carNext'), current = $('#carCurrent'), live = $('#carLive');
    const listBtns = $$('#carList button');
    const eyebrow = $('#vinylEyebrow'), title = $('#vinylTitle'), desc = $('#vinylDesc'), stack = $('#vinylStack');
    const playBtn = $('#vinylPlayBtn'), playLabel = $('#vinylPlayLabel');

    let index = 0;
    let targetPos = 0;
    let pos = 0;
    let posRaf = 0;
    let lastPosT = 0;
    let playing = false;
    let paused = false;
    let onScreen = false;
    let autoTimer = 0;
    let switchLockUntil = 0;
    const AUTO_MS = 4000;

    function syncPlay() {
      slides.forEach((s, k) => s.classList.toggle('is-playing', playing && k === index));
      if (playBtn) playBtn.setAttribute('aria-pressed', String(playing));
      if (playLabel) playLabel.textContent = playing ? 'Stop record' : 'Spin record';
    }

    function applyLayout(centerPos) {
      const n = slides.length;
      slides.forEach((s, k) => {
        let off = (((k - centerPos) % n) + n) % n;
        if (off > n / 2) off -= n;
        s.style.setProperty('--offset', off.toFixed(4));
        s.style.setProperty('--abs', Math.abs(off).toFixed(4));
        s.style.setProperty('--z', String(Math.round(Math.abs(off) * 6)));
      });
    }

    function posLoop(now) {
      if (dragging) { posRaf = 0; return; }
      const dt = Math.min((now - lastPosT) / 1000, 0.05);
      lastPosT = now;
      // Frame-rate-independent Lenis-style exponential glide (zero overshoot, silky at 60-144Hz)
      const alpha = 1 - Math.exp(-6.5 * dt);
      pos += (targetPos - pos) * alpha;
      if (Math.abs(targetPos - pos) < 0.0008) {
        pos = targetPos;
        applyLayout(pos);
        posRaf = 0;
        return;
      }
      applyLayout(pos);
      posRaf = requestAnimationFrame(posLoop);
    }

    function kickPos() {
      if (reduced.matches) { pos = targetPos; applyLayout(pos); return; }
      if (!posRaf) {
        lastPosT = performance.now();
        posRaf = requestAnimationFrame(posLoop);
      }
    }

    function restartAuto() {
      clearInterval(autoTimer);
      autoTimer = 0;
      if (reduced.matches || paused || playing || !onScreen) return;
      autoTimer = setInterval(() => go(index + 1, { announce: false, step: 1 }), AUTO_MS);
    }

    function go(i, { announce = true, step = null } = {}) {
      const n = slides.length;
      const nextIndex = ((i % n) + n) % n;
      if (nextIndex !== index) {
        playing = false;
        switchLockUntil = performance.now() + 420;
      }
      if (step !== null) {
        targetPos += step;
      } else {
        // Shortest circular delta from current targetPos mod n
        const curMod = ((targetPos % n) + n) % n;
        let delta = nextIndex - curMod;
        if (delta > n / 2) delta -= n;
        if (delta < -n / 2) delta += n;
        targetPos += delta;
      }
      index = nextIndex;

      slides.forEach((s, k) => {
        const active = k === index;
        s.classList.toggle('is-active', active);
        s.setAttribute('aria-hidden', String(!active));
      });
      const activeSlide = slides[index];
      if (eyebrow) eyebrow.textContent = `NO. ${activeSlide.dataset.num || pad(index + 1)} — FEATURED`;
      if (title) title.textContent = activeSlide.dataset.title || '';
      if (desc) desc.textContent = activeSlide.dataset.desc || '';
      if (stack) stack.textContent = activeSlide.dataset.stack || '';

      current.textContent = pad(index + 1);
      prev.disabled = false;
      next.disabled = false;
      listBtns.forEach((b, k) => b.setAttribute('aria-current', String(k === index)));
      syncPlay();
      kickPos();
      restartAuto();
      if (announce) live.textContent = `Project ${index + 1} of ${slides.length}: ${activeSlide.dataset.title || ''}`;
    }

    if (playBtn) {
      playBtn.addEventListener('click', () => { playing = !playing; syncPlay(); restartAuto(); });
    }

    const projectsTitle = $('#projects-title');
    if (projectsTitle) {
      projectsTitle.style.cursor = 'pointer';
      projectsTitle.addEventListener('click', () => go(index + 1, { step: 1 }));
    }

    let hoverTimer = 0;
    const modal = $('#projectModal');
    const pmGallery = $('#pmGallery');
    const pmMainImg = $('#pmMainImg');
    const pmCount = $('#pmCount');
    const pmThumbs = $('#pmThumbs');
    const pmEyebrow = $('#pmEyebrow');
    const pmTitle = $('#pmTitle');
    const pmTags = $('#pmTags');
    const pmDesc = $('#pmDesc');
    const pmAbout = $('#pmAbout');
    const pmClose = $('#pmClose');
    const pmPrev = $('#pmPrev');
    const pmNext = $('#pmNext');

    let pmImages = [];
    let pmImgIdx = 0;

    function renderModalImage(nextIdx) {
      if (!pmImages.length) return;
      pmImgIdx = ((nextIdx % pmImages.length) + pmImages.length) % pmImages.length;
      const item = pmImages[pmImgIdx];
      pmMainImg.src = item.src;
      pmMainImg.alt = item.alt;
      pmCount.textContent = `${pmImgIdx + 1} / ${pmImages.length}`;
      $$('.project-modal-thumb', pmThumbs).forEach((btn, idx) => {
        btn.setAttribute('aria-selected', String(idx === pmImgIdx));
      });
    }

    function openProjectModal(slide, startImgIdx = 0) {
      if (!modal) return;
      pmEyebrow.textContent = `NO. ${slide.dataset.num || '01'} — FEATURED PROJECT`;
      pmTitle.textContent = slide.dataset.title || '';
      pmDesc.textContent = slide.dataset.desc || '';
      pmAbout.textContent = slide.dataset.about || '';
      pmAbout.hidden = !slide.dataset.about;

      pmTags.innerHTML = '';
      (slide.dataset.stack || '').split('·').map((t) => t.trim()).filter(Boolean).forEach((tag) => {
        const span = document.createElement('span');
        span.className = 'project-modal-tag';
        span.textContent = tag;
        pmTags.appendChild(span);
      });

      pmImages = $$('.folder-sheet img', slide).map((img) => ({ src: img.getAttribute('src'), alt: img.getAttribute('alt') || '' }));
      pmThumbs.innerHTML = '';
      if (pmImages.length) {
        pmGallery.hidden = false;
        pmImages.forEach((item, idx) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'project-modal-thumb';
          btn.setAttribute('role', 'tab');
          btn.setAttribute('aria-label', `Screenshot ${idx + 1}`);
          const thumbImg = document.createElement('img');
          thumbImg.src = item.src;
          thumbImg.alt = '';
          btn.appendChild(thumbImg);
          btn.addEventListener('click', () => renderModalImage(idx));
          pmThumbs.appendChild(btn);
        });
        renderModalImage(startImgIdx);
      } else {
        pmGallery.hidden = true;
      }

      paused = true;
      restartAuto();
      lockScroll(true);
      modal.hidden = false;
      if (pmClose) pmClose.focus();
    }

    function closeProjectModal() {
      if (!modal || modal.hidden) return;
      modal.hidden = true;
      lockScroll(false);
      paused = false;
      restartAuto();
    }

    if (modal) {
      if (pmClose) pmClose.addEventListener('click', closeProjectModal);
      $$('[data-pm-close]', modal).forEach((el) => el.addEventListener('click', closeProjectModal));
      if (pmPrev) pmPrev.addEventListener('click', () => renderModalImage(pmImgIdx - 1));
      if (pmNext) pmNext.addEventListener('click', () => renderModalImage(pmImgIdx + 1));
      window.addEventListener('keydown', (e) => {
        if (modal.hidden) return;
        if (e.key === 'Escape') closeProjectModal();
        else if (e.key === 'ArrowLeft' && pmImages.length) renderModalImage(pmImgIdx - 1);
        else if (e.key === 'ArrowRight' && pmImages.length) renderModalImage(pmImgIdx + 1);
      });
    }

    slides.forEach((s, k) => {
      s.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'touch' || dragging || k === index) return;
        if (performance.now() < switchLockUntil) return;
        clearTimeout(hoverTimer);
        hoverTimer = setTimeout(() => {
          if (!dragging && k !== index && performance.now() >= switchLockUntil) go(k);
        }, 80);
      });
      s.addEventListener('pointerleave', () => clearTimeout(hoverTimer));
      s.addEventListener('click', (e) => {
        if (dragging) return;
        clearTimeout(hoverTimer);
        const clickedSheet = e.target.closest('.folder-sheet');
        if (k === index) {
          const sheets = $$('.folder-sheet', s);
          const startIdx = clickedSheet ? Math.max(0, sheets.indexOf(clickedSheet)) : 0;
          openProjectModal(s, startIdx);
        } else {
          go(k);
        }
      });
    });

    // Smooth 60fps lerp for hover tilt & stage drift
    let hx = 0, hy = 0, thx = 0, thy = 0, hoverRaf = 0;
    const hoverFrame = () => {
      hx += (thx - hx) * 0.09;
      hy += (thy - hy) * 0.09;
      root.style.setProperty('--hover-x', hx.toFixed(4));
      root.style.setProperty('--hover-y', hy.toFixed(4));
      hoverRaf = (Math.abs(thx - hx) > 0.002 || Math.abs(thy - hy) > 0.002)
        ? requestAnimationFrame(hoverFrame)
        : 0;
    };
    const kickHover = () => { if (!hoverRaf && !reduced.matches) hoverRaf = requestAnimationFrame(hoverFrame); };

    root.addEventListener('pointerenter', () => { paused = true; restartAuto(); });
    root.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch' || dragging || reduced.matches) return;
      const r = root.getBoundingClientRect();
      thx = clamp(((e.clientX - r.left) / r.width - 0.5) * 2, -1, 1);
      thy = clamp(((e.clientY - r.top) / r.height - 0.5) * 2, -1, 1);
      kickHover();
    }, { passive: true });
    root.addEventListener('pointerleave', () => {
      paused = false;
      clearTimeout(hoverTimer);
      thx = 0; thy = 0;
      kickHover();
      restartAuto();
    });
    root.addEventListener('focusin', () => { paused = true; restartAuto(); });
    root.addEventListener('focusout', () => { paused = false; restartAuto(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; restartAuto(); }, { threshold: 0.25 }).observe(root);
    } else {
      onScreen = true;
    }

    prev.addEventListener('click', () => go(index - 1, { step: -1 }));
    next.addEventListener('click', () => go(index + 1, { step: 1 }));
    listBtns.forEach((b) => b.addEventListener('click', () => go(Number(b.dataset.slide))));

    const region = root.closest('[data-reveal]') || root;
    region.addEventListener('keydown', (e) => {
      if (e.target.closest('#carList') && e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(index - 1, { step: -1 }); }
      if (e.key === 'ArrowRight') { e.preventDefault(); go(index + 1, { step: 1 }); }
    });

    // Scrollwheel navigation when hovering over the projects carousel (plus touch swipe on mobile).
    let wheelAccum = 0, lastWheelStep = 0;
    root.addEventListener('wheel', (e) => {
      if (modal && !modal.hidden) return;
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (!delta) return;
      e.preventDefault();
      const now = performance.now();
      if (now - lastWheelStep < 220) return;
      wheelAccum += delta;
      if (Math.abs(wheelAccum) >= 24) {
        const dir = wheelAccum > 0 ? 1 : -1;
        wheelAccum = 0;
        lastWheelStep = now;
        go(index + dir, { step: dir });
      }
    }, { passive: false });

    // Touch swipe only (mouse uses scrollwheel + click).
    let startX = 0, startY = 0, dx = 0, tracking = false, dragging = false, stepPx = 300, t0 = 0;
    root.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch' || e.target.closest('a, button')) return;
      tracking = true; dragging = false; startX = e.clientX; startY = e.clientY; dx = 0;
      stepPx = Math.max(200, Math.min(340, root.clientWidth * 0.32));
      t0 = performance.now();
    });
    root.addEventListener('pointermove', (e) => {
      if (!tracking) return;
      dx = e.clientX - startX;
      if (!dragging) {
        if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - startY)) return;
        dragging = true; root.classList.add('is-dragging'); root.setPointerCapture(e.pointerId);
      }
      pos = targetPos - dx / stepPx;
      applyLayout(pos);
    });
    const end = () => {
      if (!tracking) return;
      tracking = false;
      root.classList.remove('is-dragging');
      if (!dragging) return;
      setTimeout(() => { dragging = false; }, 0);
      const fast = Math.abs(dx) / Math.max(performance.now() - t0, 1) > 0.45;
      if (Math.abs(dx) > stepPx * 0.28 || (fast && Math.abs(dx) > 36)) {
        const dir = dx < 0 ? 1 : -1;
        go(index + dir, { step: dir });
      } else {
        go(index, { announce: false, step: 0 });
      }
    };
    root.addEventListener('pointerup', end);
    root.addEventListener('pointercancel', end);

    go(0, { announce: false });
  })();

  /* ── Open-source tabs ─────────────────────────────────────────────────── */
  (function repoTabs() {
    const tabs = $$('.os-tab'), pages = $$('.os-page'), dots = $$('.os-dot');
    if (!tabs.length) return;
    const show = (index, { focus = false } = {}) => {
      tabs.forEach((tab, i) => { tab.setAttribute('aria-selected', String(i === index)); tab.tabIndex = i === index ? 0 : -1; if (i === index && focus) tab.focus(); });
      pages.forEach((p, i) => p.classList.toggle('is-active', i === index));
      dots.forEach((d, i) => d.setAttribute('aria-current', String(i === index)));
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => show(i));
      tab.addEventListener('keydown', (e) => {
        const dir = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (dir) { e.preventDefault(); show((i + dir + tabs.length) % tabs.length, { focus: true }); }
        else if (e.key === 'Home') { e.preventDefault(); show(0, { focus: true }); }
        else if (e.key === 'End') { e.preventDefault(); show(tabs.length - 1, { focus: true }); }
      });
    });
    dots.forEach((dot, i) => dot.addEventListener('click', () => show(i)));
  })();

  /* ── Scroll snake milestone line ──────────────────────────────────────── */
  (function milestoneSnake() {
    const main = $('#main');
    const host = $('#milestoneSnake');
    const svg = $('#snakeSvg');
    const track = $('#snakeTrack');
    const line = $('#snakeLine');
    const nodesGroup = $('#snakeNodes');
    const head = $('#snakeHead');
    if (!main || !host || !svg || !track || !line || !nodesGroup || !head) return;

    const milestones = [
      { id: '#home', label: '01 · HOME' },
      { id: '#about', label: '02 · ABOUT' },
      { id: '#projects', label: '03 · PROJECTS' },
      { id: '#opensource', label: '04 · GITHUB' },
      { id: '#contact', label: '05 · CONTACT' },
    ].map((m) => ({ ...m, el: $(m.id) })).filter((m) => m.el);

    if (milestones.length < 2) return;

    const NS = 'http://www.w3.org/2000/svg';
    let totalLen = 0;
    let currentLen = 0;
    let targetLen = 0;
    let raf = 0;
    let nodeData = [];

    function findLengthAtY(path, targetY, maxLen) {
      let lo = 0, hi = maxLen;
      for (let i = 0; i < 18; i++) {
        const mid = (lo + hi) * 0.5;
        if (path.getPointAtLength(mid).y < targetY) lo = mid;
        else hi = mid;
      }
      return (lo + hi) * 0.5;
    }

    function buildPath() {
      const w = main.clientWidth;
      const h = main.scrollHeight;
      if (!w || !h) return;

      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      svg.style.width = `${w}px`;
      svg.style.height = `${h}px`;

      const mainTop = main.getBoundingClientRect().top + window.scrollY;
      const narrow = w < 760;
      const leftX = narrow ? Math.max(18, w * 0.06) : Math.max(28, w * 0.055);
      const rightX = narrow ? Math.min(w - 18, w * 0.94) : Math.min(w - 28, w * 0.945);

      const pts = milestones.map((m, idx) => {
        const rect = m.el.getBoundingClientRect();
        const yOffset = idx === 0 ? Math.min(rect.height * 0.72, 540) : Math.min(rect.height * 0.22, 140);
        const y = clamp(rect.top + window.scrollY - mainTop + yOffset, 60, h - 40);
        const isLeft = idx % 2 === 0;
        return { x: isLeft ? leftX : rightX, y, isLeft, label: m.label };
      });

      // Build smooth S-curve weaving between milestones
      let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i];
        const p1 = pts[i + 1];
        const dy = p1.y - p0.y;
        const c1y = p0.y + dy * 0.48;
        const c2y = p1.y - dy * 0.48;
        d += ` C ${p0.x.toFixed(1)} ${c1y.toFixed(1)}, ${p1.x.toFixed(1)} ${c2y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
      }
      // Tail extending cleanly into the footer
      const last = pts[pts.length - 1];
      const endY = Math.max(last.y + 40, h - 18);
      const midY = (last.y + endY) * 0.5;
      d += ` C ${last.x.toFixed(1)} ${midY.toFixed(1)}, ${(w * 0.5).toFixed(1)} ${midY.toFixed(1)}, ${(w * 0.5).toFixed(1)} ${endY.toFixed(1)}`;

      track.setAttribute('d', d);
      line.setAttribute('d', d);

      totalLen = line.getTotalLength();
      line.style.strokeDasharray = `${totalLen} ${totalLen}`;

      nodesGroup.textContent = '';
      nodeData = pts.map((p) => {
        const g = document.createElementNS(NS, 'g');
        g.setAttribute('class', 'snake-node');

        const ring = document.createElementNS(NS, 'circle');
        ring.setAttribute('class', 'snake-node-ring');
        ring.setAttribute('cx', p.x.toFixed(1));
        ring.setAttribute('cy', p.y.toFixed(1));
        ring.setAttribute('r', '9');

        const dot = document.createElementNS(NS, 'circle');
        dot.setAttribute('class', 'snake-node-dot');
        dot.setAttribute('cx', p.x.toFixed(1));
        dot.setAttribute('cy', p.y.toFixed(1));
        dot.setAttribute('r', '4');

        const txt = document.createElementNS(NS, 'text');
        txt.setAttribute('class', 'snake-node-label');
        txt.setAttribute('x', (p.isLeft ? p.x + 16 : p.x - 16).toFixed(1));
        txt.setAttribute('y', (p.y + 3.5).toFixed(1));
        txt.setAttribute('text-anchor', p.isLeft ? 'start' : 'end');
        txt.textContent = p.label;

        g.append(ring, dot, txt);
        nodesGroup.appendChild(g);

        return { g, len: findLengthAtY(line, p.y, totalLen) };
      });

      updateTarget();
      if (reduced.matches) {
        currentLen = totalLen;
        render();
      } else {
        kick();
      }
    }

    function updateTarget() {
      if (!totalLen) return;
      const mainTop = main.getBoundingClientRect().top + window.scrollY;
      const focalY = window.scrollY + window.innerHeight * 0.48 - mainTop;
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      if (window.scrollY <= 10) {
        targetLen = 0;
      } else if (maxScroll > 0 && window.scrollY >= maxScroll - 8) {
        targetLen = totalLen;
      } else {
        targetLen = findLengthAtY(line, clamp(focalY, 0, main.scrollHeight), totalLen);
      }
    }

    function render() {
      const len = clamp(currentLen, 0, totalLen);
      line.style.strokeDashoffset = `${(totalLen - len).toFixed(2)}`;
      host.classList.toggle('is-active', len > 6);
      const pt = line.getPointAtLength(len);
      head.setAttribute('cx', pt.x.toFixed(2));
      head.setAttribute('cy', pt.y.toFixed(2));
      for (const n of nodeData) {
        n.g.classList.toggle('is-reached', len >= n.len - 4);
      }
    }

    function frame() {
      currentLen += (targetLen - currentLen) * 0.14;
      if (Math.abs(targetLen - currentLen) < 0.5) {
        currentLen = targetLen;
        render();
        raf = 0;
        return;
      }
      render();
      raf = requestAnimationFrame(frame);
    }

    const kick = () => { if (!raf && !reduced.matches) raf = requestAnimationFrame(frame); };

    window.addEventListener('scroll', () => {
      updateTarget();
      if (reduced.matches) { currentLen = targetLen; render(); }
      else kick();
    }, { passive: true });

    let resizeTimer = 0;
    const scheduleRebuild = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(buildPath, 120);
    };
    window.addEventListener('resize', scheduleRebuild, { passive: true });
    if ('ResizeObserver' in window) new ResizeObserver(scheduleRebuild).observe(main);

    whenReady(() => setTimeout(buildPath, 80));
  })();

  /* ── Avatar fallback ──────────────────────────────────────────────────────
     If assets/images/avatar.png is missing, hide the broken image so the
     monogram behind it shows. */
  $$('img[data-avatar]').forEach((img) => {
    const hide = () => img.classList.add('is-missing');
    img.addEventListener('error', hide);
    if (img.complete && img.naturalWidth === 0) hide();
  });

  /* ── Spotlight: wipe-the-glass ───────────────────────────────────────── */
  (function spotlightGlass() {
    const glass = $('#spGlass');
    if (!glass || reduced.matches) return;
    let raf = 0, x = 50, y = 50, tx = 50, ty = 50, big = false;
    const step = () => {
      raf = 0;
      x += (tx - x) * 0.22; y += (ty - y) * 0.22;
      glass.style.setProperty('--mx', x.toFixed(2) + '%');
      glass.style.setProperty('--my', y.toFixed(2) + '%');
      if (Math.abs(tx - x) > 0.05 || Math.abs(ty - y) > 0.05) raf = requestAnimationFrame(step);
    };
    const move = (e) => {
      const r = glass.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width) * 100; ty = ((e.clientY - r.top) / r.height) * 100;
      glass.style.setProperty('--r', '118px'); glass.classList.add('is-wiped');
      if (!raf) raf = requestAnimationFrame(step);
    };
    glass.addEventListener('pointermove', move, { passive: true });
    glass.addEventListener('pointerdown', move, { passive: true });
    glass.addEventListener('pointerleave', () => { tx = 50; ty = 50; glass.style.setProperty('--r', '84px'); if (!raf) raf = requestAnimationFrame(step); });
  })();
})();

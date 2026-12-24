/* ==========================================
   LIMITLESS - Main JS
   GSAP + ScrollTrigger (CDN)
   ========================================== */
(() => {
  'use strict';

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGSAP = typeof gsap !== 'undefined';
  const hasST = typeof ScrollTrigger !== 'undefined';
  if (hasGSAP && hasST) gsap.registerPlugin(ScrollTrigger);

  const $ = (s, ctx = document) => ctx.querySelector(s);
  const $$ = (s, ctx = document) => Array.from(ctx.querySelectorAll(s));

  /* --------------------------
     LANGUAGE TOGGLE (EN / MM)
  -------------------------- */
  const langToggle = $('#lang-toggle');
  const translatables = $$('[data-en]');

  function getInitialLang() {
    try { const s = localStorage.getItem('limitless-lang'); if (s === 'en' || s === 'mm') return s; } catch (e) {}
    return 'en';
  }
  let currentLang = getInitialLang();

  function splitLines(text) {
    const cleaned = text.replace(/<br\s*\/?>/gi, '\n').trim();
    if (cleaned.includes('\n')) return cleaned.split('\n').map(s => s.trim()).filter(Boolean);
    const lower = cleaned.toLowerCase();
    const breakWords = ['boundaries', 'limits', 'louder', 'impact.', 'impact', 'growth.'];
    for (const w of breakWords) {
      const idx = lower.indexOf(w);
      if (idx > 10 && idx < cleaned.length - 2) return [cleaned.slice(0, idx).trim(), cleaned.slice(idx).trim()];
    }
    if (cleaned.length > 40) {
      const mid = Math.floor(cleaned.length / 2);
      let at = cleaned.lastIndexOf(' ', mid);
      if (at < 10) at = cleaned.indexOf(' ', mid);
      if (at > 0) return [cleaned.slice(0, at).trim(), cleaned.slice(at).trim()];
    }
    return [cleaned];
  }
  function escapeHtml(str) {
    return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  function setKineticText(el, value) {
    if (/<[^>]+>/.test(value)) { el.innerHTML = value; return; }
    const lines = splitLines(value);
    const accentWords = ['limitless','impact','growth','fearless','vision','clarity','remembered','life','partner','story','boundaries','connect','idea','boundaries.','impact.','growth.','vision.','clarity.','life.','partner.','story.'];
    el.innerHTML = lines.map((l, i) => {
      let inner = escapeHtml(l);
      const isLast = (i === lines.length - 1 && lines.length > 1);
      if (isLast) {
        inner = '<span class="accent-text">' + inner + '</span>';
      } else if (lines.length === 1) {
        const parts = inner.split(/\s+/);
        if (parts.length > 2) {
          const last = parts[parts.length - 1].toLowerCase().replace(/[^a-z]/g, '');
          if (accentWords.some(w => last.indexOf(w.replace(/[^a-z]/g,'')) !== -1 || w.replace(/[^a-z]/g,'').indexOf(last) !== -1)) {
            const lastWord = parts.pop();
            inner = parts.join(' ') + ' <span class="accent-text">' + lastWord + '</span>';
          }
        }
      }
      return '<span class="line"><span class="line-inner">' + inner + '</span></span>';
    }).join('');
  }

  function applyLang(lang) {
    currentLang = lang;
    document.documentElement.lang = lang === 'mm' ? 'my' : 'en';

    translatables.forEach(el => {
      const value = el.dataset[lang];
      if (value == null) return;

      if (el.classList.contains('eyebrow')) {
        const t = el.querySelector('.eyebrow-text');
        if (t) { t.textContent = value; return; }
      }
      if (el.classList.contains('kinetic-text')) {
        setKineticText(el, value);
        el.dataset.animated = 'false';
        el.dataset.splitDone = 'false';
        splitKineticElement(el);
        // make sure chars are visible after swap
        $$('.char', el).forEach(c => { c.style.opacity = '1'; c.style.transform = 'none'; });
        return;
      }
      if (/<[^>]+>/.test(value)) el.innerHTML = value;
      else el.textContent = value;
    });

    // placeholders & options
    $$('[data-en-placeholder]').forEach(el => {
      const v = el.getAttribute(lang === 'mm' ? 'data-mm-placeholder' : 'data-en-placeholder');
      if (v) el.setAttribute('placeholder', v);
    });
    $$('option[data-en]').forEach(opt => {
      const v = opt.dataset[lang];
      if (v) opt.textContent = v;
    });

    if (langToggle) {
      $$('.lang-option', langToggle).forEach(opt => opt.classList.toggle('active', opt.dataset.lang === lang));
      langToggle.setAttribute('aria-pressed', lang === 'mm' ? 'true' : 'false');
    }
    try { localStorage.setItem('limitless-lang', lang); } catch (e) {}
  }

  function initLang() {
    if (currentLang === 'mm') {
      applyLang('mm');
    } else {
      // ensure toggle UI is in sync
      if (langToggle) {
        $$('.lang-option', langToggle).forEach(opt => opt.classList.toggle('active', opt.dataset.lang === 'en'));
        langToggle.setAttribute('aria-pressed', 'false');
      }
    }
  }

  if (langToggle) {
    langToggle.addEventListener('click', () => {
      const next = currentLang === 'en' ? 'mm' : 'en';
      applyLang(next);
      // re-trigger simple reveal for newly split items
      animateKineticInView();
    });
  }
  /* --------------------------
     HEADER / MOBILE NAV
  -------------------------- */
  const header = $('#site-header');
  const menuToggle = $('#menu-toggle');
  const mainNav = $('#main-nav');
  const spotlight = $('#nav-spotlight');
  const navLinks = $$('.nav-link', mainNav || document);

  function updateHeader() {
    if (!header) return;
    header.classList.toggle('scrolled', window.scrollY > 20);
  }
  window.addEventListener('scroll', updateHeader, { passive: true });
  updateHeader();

  if (menuToggle && mainNav) {
    menuToggle.addEventListener('click', () => {
      const isOpen = mainNav.classList.toggle('open');
      menuToggle.classList.toggle('active', isOpen);
      menuToggle.setAttribute('aria-expanded', String(isOpen));
      document.body.classList.toggle('nav-open', isOpen);
      if (isOpen) positionSpotlightToActive();
    });
    document.addEventListener('click', (e) => {
      if (!mainNav.classList.contains('open')) return;
      if (header.contains(e.target)) return;
      mainNav.classList.remove('open');
      menuToggle.classList.remove('active');
      menuToggle.setAttribute('aria-expanded', 'false');
      document.body.classList.remove('nav-open');
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mainNav.classList.contains('open')) {
        mainNav.classList.remove('open');
        menuToggle.classList.remove('active');
        menuToggle.setAttribute('aria-expanded', 'false');
        document.body.classList.remove('nav-open');
        menuToggle.focus();
      }
    });
    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (window.innerWidth > 980) {
          mainNav.classList.remove('open');
          menuToggle.classList.remove('active');
          menuToggle.setAttribute('aria-expanded', 'false');
          document.body.classList.remove('nav-open');
        }
        positionSpotlightToActive();
      }, 100);
    });
  }

  /* --------------------------
     SPOTLIGHT NAV
  -------------------------- */
  function moveSpotlightTo(el) {
    if (!spotlight || !el || !mainNav) return;
    const navRect = mainNav.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const left = r.left - navRect.left;
    const top = r.top - navRect.top;
    const width = r.width;
    const height = r.height;
    spotlight.classList.add('visible');
    if (hasGSAP && !prefersReduced) {
      gsap.to(spotlight, { left, top, width, height, duration: 0.42, ease: 'power3.out', overwrite: true });
    } else {
      spotlight.style.left = left + 'px';
      spotlight.style.top = top + 'px';
      spotlight.style.width = width + 'px';
      spotlight.style.height = height + 'px';
    }
  }
  function positionSpotlightToActive() {
    const active = $('.nav-link.active', mainNav || document);
    if (active) moveSpotlightTo(active);
  }
  navLinks.forEach(link => {
    link.addEventListener('mouseenter', () => moveSpotlightTo(link));
    link.addEventListener('focus', () => moveSpotlightTo(link));
  });
  if (mainNav) {
    mainNav.addEventListener('mouseleave', () => positionSpotlightToActive());
  }
  window.addEventListener('load', () => { positionSpotlightToActive(); setTimeout(positionSpotlightToActive, 120); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(positionSpotlightToActive);

  /* --------------------------
     SCROLL PROGRESS
  -------------------------- */
  const progressBar = $('.scroll-progress-bar');
  function updateProgress() {
    if (!progressBar) return;
    const h = document.documentElement;
    const max = h.scrollHeight - h.clientHeight;
    const p = max > 0 ? h.scrollTop / max : 0;
    progressBar.style.transform = 'scaleX(' + p + ')';
  }
  window.addEventListener('scroll', updateProgress, { passive: true });
  updateProgress();

  /* --------------------------
     CURSOR GLOW
  -------------------------- */
  const cursorGlow = $('.cursor-glow');
  if (cursorGlow && window.matchMedia('(hover: hover)').matches) {
    let cx = window.innerWidth / 2, cy = window.innerHeight / 2, tx = cx, ty = cy;
    window.addEventListener('pointermove', (e) => { tx = e.clientX; ty = e.clientY; });
    function rafGlow() {
      cx += (tx - cx) * 0.08; cy += (ty - cy) * 0.08;
      cursorGlow.style.left = cx + 'px'; cursorGlow.style.top = cy + 'px';
      requestAnimationFrame(rafGlow);
    }
    if (!prefersReduced) rafGlow();
    else window.addEventListener('pointermove', (e) => { cursorGlow.style.left = e.clientX + 'px'; cursorGlow.style.top = e.clientY + 'px'; });
  }
  /* --------------------------
     KINETIC TYPOGRAPHY (SPLIT)
  -------------------------- */
  function splitKineticElement(el) {
    if (el.dataset.splitDone === 'true') return;
    const lineInners = $$('.line-inner', el);
    if (lineInners.length > 0) {
      lineInners.forEach((inner, idx) => {
        const wasAccent = inner.classList.contains('accent-text') || inner.querySelector('.accent-text');
        // unwrap nested accent spans for clean split
        const accentSpan = inner.querySelector('.accent-text');
        if (accentSpan && inner.children.length === 1) {
          inner.textContent = accentSpan.textContent;
          inner.dataset.accent = 'true';
        } else if (inner.classList.contains('accent-text')) {
          inner.dataset.accent = 'true';
        }
        splitWords(inner);
        if (inner.dataset.accent === 'true' || (idx === lineInners.length - 1 && lineInners.length > 1 && !el.classList.contains('no-accent-last'))) {
          inner.querySelectorAll('.char').forEach(c => c.classList.add('accent-char'));
          inner.style.color = 'var(--cyan)';
        }
      });
    } else {
      splitWords(el);
    }
    el.dataset.splitDone = 'true';
  }

  function splitWords(el) {
    if (el.querySelector('.word')) return;
    const text = el.textContent.trim();
    const hasMyanmar = /[\u1000-\u109F\uAA60-\uAA7F]/.test(text);
    if (hasMyanmar) {
      // Keep Myanmar grapheme clusters intact; animate by word chunks
      const words = text.split(/\s+/);
      el.innerHTML = words.map(w => {
        return '<span class="word" style="display:inline-block;white-space:nowrap"><span class="char" style="display:inline-block">' + escapeHtml(w) + '</span></span>';
      }).join('<span class="word-space" style="display:inline-block;width:0.32em"> </span>');
      return;
    }
    const words = text.split(/\s+/);
    el.innerHTML = words.map(w => {
      const chars = Array.from(w).map(c => '<span class="char">' + escapeHtml(c) + '</span>').join('');
      return '<span class="word" style="display:inline-block;white-space:nowrap">' + chars + '</span>';
    }).join('<span class="word-space" style="display:inline-block;width:0.32em"> </span>');
  }

  function prepareKinetic() {
    $$('.kinetic-text').forEach(el => {
      // For headings that contain our .line structure, split the inner text
      // Skip hero title on initial load? we want it animated
      splitKineticElement(el);
    });
  }

  function animateKineticInView() {
    if (prefersReduced || !hasGSAP) {
      $$('.kinetic-text .char').forEach(c => { c.style.opacity = '1'; c.style.transform = 'none'; });
      return;
    }
    $$('.kinetic-text').forEach(el => {
      const chars = $$('.char', el);
      if (!chars.length) return;
      if (el.dataset.animated === 'true') return;
      if (el.classList.contains('hero-title') && document.body.classList.contains('page-home')) return;
      if (el.closest('.page-hero')) return;

      gsap.set(chars, { yPercent: 120, opacity: 0, rotateX: -40 });
      ScrollTrigger.create({
        trigger: el,
        start: 'top 85%',
        once: true,
        onEnter: () => {
          el.dataset.animated = 'true';
          gsap.to(chars, {
            yPercent: 0, opacity: 1, rotateX: 0,
            duration: 0.9,
            ease: 'power4.out',
            stagger: 0.018
          });
        }
      });
    });
  }

  function refreshKineticSplits() {
    // after lang swap, re-split and animate visible ones
    $$('.kinetic-text').forEach(el => {
      if (el.dataset.splitDone !== 'true') splitKineticElement(el);
    });
    if (hasGSAP && hasST) ScrollTrigger.refresh();
    $$('.kinetic-text').forEach(el => {
      if (el.classList.contains('hero-title')) return;
      const chars = $$('.char', el);
      if (!chars.length) return;
      // animate if in view
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.9 && el.dataset.animated !== 'true') {
        el.dataset.animated = 'true';
        if (prefersReduced || !hasGSAP) { chars.forEach(c=>{c.style.opacity=1; c.style.transform='none';}); return; }
        gsap.fromTo(chars, {yPercent: 120, opacity:0, rotateX:-40}, {yPercent:0, opacity:1, rotateX:0, duration:0.8, ease:'power4.out', stagger:0.015});
      }
    });
  }
  /* --------------------------
     CINEMATIC 3D LOGO REVEAL (HOME)
  -------------------------- */
  function initLogoReveal() {
    const wrap = $('#logo-3d-wrap');
    const stage = $('#logo-reveal-stage');
    const logo = $('#logo-3d');
    const sweep = $('.logo-reveal-sweep');
    const ringOuter = $('.logo-reveal-ring-outer');
    const ringInner = $('.logo-reveal-ring-inner');
    const heroTitle = $('.hero-title');
    const heroSub = $('.hero-subtitle');
    const heroEyebrow = $('.hero-eyebrow');
    const heroBrand = $('.hero-brand');
    const heroActions = $('.hero-actions');
    const heroStats = $('.hero-stats');
    const scrollIndicator = $('.hero-scroll');

    if (!wrap || !stage) return;

    // Prepare hero chars
    const titleChars = heroTitle ? $$('.char', heroTitle) : [];

    if (prefersReduced || !hasGSAP) {
      // Simple visible state
      gsap && gsap.set && gsap.set([wrap, ringOuter, ringInner, heroBrand, heroSub, heroActions, heroStats, heroEyebrow, scrollIndicator].filter(Boolean), {opacity:1, clearProps:'transform,filter'});
      if (titleChars.length) titleChars.forEach(c => { c.style.opacity='1'; c.style.transform='none'; });
      return;
    }

    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

    // Initial states
    gsap.set(stage, { perspective: 1200 });
    gsap.set(wrap, { opacity: 0, scale: 0.35, rotateX: 68, rotateY: -35, z: -400, filter: 'blur(18px)', transformOrigin: '50% 50%' });
    gsap.set(logo, { filter: 'brightness(0.5) saturate(0.2)' });
    gsap.set([ringOuter, ringInner], { opacity: 0, scale: 0.7 });
    gsap.set(sweep, { opacity: 0, rotation: 0, scale: 0.8 });
    gsap.set([heroEyebrow, heroBrand], { opacity: 0, y: 20 });
    gsap.set(titleChars, { yPercent: 120, opacity: 0, rotateX: -60 });
    gsap.set(heroSub, { opacity: 0, y: 24 });
    gsap.set(heroActions, { opacity: 0, y: 24 });
    gsap.set(heroStats, { opacity: 0, y: 24 });
    gsap.set(scrollIndicator, { opacity: 0, y: 10 });

    tl
      .to([ringOuter, ringInner], { opacity: 1, scale: 1, duration: 1.1, stagger: 0.12, ease: 'power2.out' }, 0.1)
      .to(ringInner, { rotationX: 65, rotationZ: 25, duration: 1.6, ease: 'power2.inOut' }, 0.1)
      .to(wrap, { opacity: 1, scale: 1, rotateX: 0, rotateY: 0, z: 0, filter: 'blur(0px)', duration: 1.6, ease: 'power4.out' }, 0.2)
      .to(logo, { filter: 'brightness(1) saturate(0.1)', duration: 1.2, ease: 'power2.out' }, 0.4)
      .to(sweep, { opacity: 0.9, scale: 1.1, rotation: 220, duration: 1.2, ease: 'power2.inOut' }, 0.5)
      .to(sweep, { opacity: 0, duration: 0.6, ease: 'power2.out' }, 1.4)
      .to(wrap, { rotateY: 10, rotateX: -6, duration: 0.6, ease: 'power2.inOut' }, 1.1)
      .to(wrap, { rotateY: 0, rotateX: 0, duration: 0.8, ease: 'elastic.out(1, 0.6)' }, 1.6)
      .to(heroEyebrow, { opacity: 1, y: 0, duration: 0.8 }, 0.6)
      .to(heroBrand, { opacity: 1, y: 0, duration: 0.8 }, 1.0)
      .to(titleChars, { yPercent: 0, opacity: 1, rotateX: 0, duration: 1.0, ease: 'power4.out', stagger: 0.016 }, 1.1)
      .to(heroSub, { opacity: 1, y: 0, duration: 0.9 }, 1.55)
      .to(heroActions, { opacity: 1, y: 0, duration: 0.8 }, 1.75)
      .to(heroStats, { opacity: 1, y: 0, duration: 0.8 }, 1.9)
      .to(scrollIndicator, { opacity: 1, y: 0, duration: 0.8 }, 2.1);

    // gentle floating after reveal
    tl.add(() => {
      gsap.to(wrap, { y: -10, rotateY: 6, rotateX: -4, duration: 3.2, ease: 'sine.inOut', yoyo: true, repeat: -1 });
      gsap.to(ringOuter, { rotation: 360, duration: 28, ease: 'none', repeat: -1, transformOrigin: '50% 50%' });
      gsap.to(ringInner, { rotationZ: -335, duration: 20, ease: 'none', repeat: -1, transformOrigin: '50% 50%' });
    });

    // Subtle mouse parallax for logo
    if (window.matchMedia('(hover: hover)').matches) {
      stage.addEventListener('pointermove', (e) => {
        const r = stage.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
        const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
        gsap.to(wrap, { rotateY: dx * 12, rotateX: -dy * 12, duration: 0.6, ease: 'power2.out', overwrite: 'auto' });
      });
      stage.addEventListener('pointerleave', () => {
        gsap.to(wrap, { rotateY: 0, rotateX: 0, y: -6, duration: 0.8, ease: 'power2.out' });
      });
    }
  }
  /* --------------------------
     LIQUID DISTORTION TRANSITION
  -------------------------- */
  function initLiquidDistortion() {
    const turbulence = document.getElementById('liquid-turbulence');
    const displacement = document.getElementById('liquid-displacement');
    if (!turbulence || !displacement) return;

    // Apply filter to hero bg / key reveal targets on load
    const heroBg = $('.hero-bg');
    const targets = $$('.liquid-target');

    if (prefersReduced || !hasGSAP) return;

    // Hero intro liquid burst
    if (heroBg && document.body.classList.contains('page-home')) {
      heroBg.style.filter = 'url(#liquidFilter)';
      gsap.fromTo(displacement,
        { attr: { scale: 80 } },
        { attr: { scale: 0 }, duration: 1.8, ease: 'power3.out', delay: 0.1,
          onComplete: () => { heroBg.style.filter = 'none'; } }
      );
      gsap.fromTo(turbulence,
        { attr: { baseFrequency: 0.03 } },
        { attr: { baseFrequency: 0.012 }, duration: 1.8, ease: 'power2.out', delay: 0.1 }
      );
    } else if (targets.length) {
      // inner pages: subtle liquid on page hero
      targets.forEach(t => {
        t.style.filter = 'url(#liquidFilter)';
        gsap.fromTo(displacement, { attr: { scale: 50 } }, { attr: { scale: 0 }, duration: 1.4, ease: 'power3.out',
          onComplete: () => { t.style.filter = 'none'; } });
      });
    }

    // Scroll-triggered liquid pulse on section reveals
    $$('.liquid-on-scroll').forEach(section => {
      ScrollTrigger.create({
        trigger: section,
        start: 'top 78%',
        once: true,
        onEnter: () => {
          section.style.filter = 'url(#liquidFilter)';
          gsap.fromTo(displacement, { attr: { scale: 35 } }, { attr: { scale: 0 }, duration: 1.1, ease: 'power2.out',
            onComplete: () => { section.style.filter = 'none'; } });
          gsap.fromTo(turbulence, { attr: { baseFrequency: 0.025 } }, { attr: { baseFrequency: 0.012 }, duration: 1.1, ease: 'power2.out' });
        }
      });
    });
  }

  /* --------------------------
     PARALLAX (data-parallax)
  -------------------------- */
  function initParallax() {
    if (prefersReduced || !hasGSAP || !hasST) return;
    $$('[data-parallax]').forEach(el => {
      const speed = parseFloat(el.dataset.parallax) || 30;
      gsap.to(el, {
        y: speed,
        ease: 'none',
        scrollTrigger: {
          trigger: el.closest('section') || el.parentElement,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 1.2
        }
      });
    });
  }

  /* --------------------------
     GLASS MORPHING CARDS
  -------------------------- */
  function initGlassMorph() {
    const cards = $$('.glass-card, .glass-frame, .contact-channel');
    if (prefersReduced || !hasGSAP) return;

    cards.forEach(card => {
      // entrance morph
      gsap.fromTo(card,
        { borderRadius: '28px', filter: 'blur(6px)' },
        {
          borderRadius: '18px', filter: 'blur(0px)', duration: 1, ease: 'power2.out',
          scrollTrigger: hasST ? { trigger: card, start: 'top 88%', once: true } : undefined
        }
      );
    });

    // hover morph (pointer devices)
    if (window.matchMedia('(hover: hover)').matches) {
      $$('.magnetic-card, .glass-card').forEach(card => {
        card.addEventListener('mousemove', (e) => {
          const r = card.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width - 0.5;
          const y = (e.clientY - r.top) / r.height - 0.5;
          gsap.to(card, { rotateY: x * 6, rotateX: -y * 6, transformPerspective: 900, duration: 0.4, ease: 'power2.out' });
        });
        card.addEventListener('mouseleave', () => {
          gsap.to(card, { rotateY: 0, rotateX: 0, duration: 0.6, ease: 'power3.out' });
        });
      });
    }
  }

  /* --------------------------
     SCROLL REVEALS
  -------------------------- */
  function initReveals() {
    const revealEls = $$('.reveal, .reveal-left, .reveal-right, .service-card, .work-card, .process-card, .team-card, .team-quote, .timeline-item, .pillar, .contact-channel, .stat, .feature-list-item');
    if (prefersReduced || !hasGSAP || !hasST) {
      revealEls.forEach(el => { el.style.opacity = 1; el.style.transform = 'none'; });
      return;
    }

    // groups by section for stagger
    $$('section, .page-hero, .footer-top').forEach(section => {
      const items = $$('.reveal, .reveal-left, .reveal-right, .service-card, .work-card, .process-card, .team-card, .team-quote, .timeline-item, .pillar, .contact-channel, .stat, .feature-list-item', section);
      if (!items.length) return;
      // skip hero elements that are in the timeline
      const filtered = items.filter(el => !el.closest('.hero-stats') || !document.body.classList.contains('page-home'));
      if (!filtered.length) return;

      gsap.set(filtered, { opacity: 0, y: 40 });
      // handle directional reveals
      filtered.forEach(el => {
        if (el.classList.contains('reveal-left')) gsap.set(el, { opacity: 0, x: -50, y: 0 });
        if (el.classList.contains('reveal-right')) gsap.set(el, { opacity: 0, x: 50, y: 0 });
        if (el.classList.contains('team-quote')) gsap.set(el, { opacity: 0, y: 24, scale: 0.96, rotationX: 8, transformPerspective: 900 });
      });

      ScrollTrigger.create({
        trigger: section,
        start: 'top 82%',
        once: true,
        onEnter: () => {
          gsap.to(filtered, {
            opacity: 1, x: 0, y: 0, scale: 1, rotationX: 0,
            duration: 1,
            ease: 'power3.out',
            stagger: 0.12
          });
          const quotes = filtered.filter(el => el.classList.contains('team-quote'));
          if (quotes.length) {
            gsap.fromTo(quotes,
              { boxShadow: '0 0 0 rgba(0,240,255,0)' },
              {
                boxShadow: '0 0 32px rgba(0,240,255,0.22)',
                duration: 0.9,
                ease: 'power2.out',
                yoyo: true,
                repeat: 1,
                stagger: 0.18,
                clearProps: 'boxShadow'
              }
            );
          }
        }
      });
    });

    // Hero stats: only animate on inner pages (home handled by timeline)
    if (!document.body.classList.contains('page-home')) {
      const stats = $$('.stat');
      if (stats.length) {
        gsap.fromTo(stats, {opacity:0, y:20}, {opacity:1, y:0, duration:0.8, stagger:0.1, ease:'power2.out',
          scrollTrigger:{trigger: stats[0], start:'top 90%', once:true}});
      }
    }
  }

  /* --------------------------
     MAGNETIC BUTTONS
  -------------------------- */
  function initMagnetic() {
    if (prefersReduced || !window.matchMedia('(hover: hover)').matches || !hasGSAP) return;
    $$('.magnetic').forEach(btn => {
      btn.addEventListener('mousemove', (e) => {
        const r = btn.getBoundingClientRect();
        const x = e.clientX - (r.left + r.width / 2);
        const y = e.clientY - (r.top + r.height / 2);
        gsap.to(btn, { x: x * 0.2, y: y * 0.2, duration: 0.35, ease: 'power2.out' });
      });
      btn.addEventListener('mouseleave', () => {
        gsap.to(btn, { x: 0, y: 0, duration: 0.6, ease: 'elastic.out(1, 0.5)' });
      });
    });
  }
  /* --------------------------
     CONTACT FORM (FRONT-END ONLY)
  -------------------------- */
  function initContactForm() {
    const form = $('#contact-form');
    if (!form) return;
    const status = $('#form-status');

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = ($('#name')?.value || '').trim();
      const email = ($('#email')?.value || '').trim();
      const service = ($('#service')?.value || '').trim();
      const message = ($('#message')?.value || '').trim();

      const subject = encodeURIComponent('Limitless Project Inquiry' + (service ? ' - ' + service : ''));
      const body = encodeURIComponent(
        'Name: ' + name + '\n' +
        'Email: ' + email + '\n' +
        'Service: ' + (service || 'N/A') + '\n\n' +
        'Message:\n' + message
      );

      // Open mailto as a helpful front-end action
      const mailto = 'mailto:limitlessstudio26@gmail.com?subject=' + subject + '&body=' + body;
      window.location.href = mailto;

      if (status) {
        const msg = currentLang === 'mm'
          ? 'သင့်အီးမေးလ်အက်ပ်ကို ဖွင့်ပေးလိုက်ပါပြီ။ ဆက်သွယ်မှုအသေးစိတ်များကို ပြင်ဆင်နိုင်ပါသည်။'
          : 'Your email app should open. You can update the contact details anytime.';
        status.textContent = msg;
        status.classList.add('show');
        setTimeout(() => status.classList.remove('show'), 6000);
      }
      form.reset();
    });
  }

  /* --------------------------
     ACTIVE NAV LINK (by page)
  -------------------------- */
  function initActiveNav() {
    const path = window.location.pathname.split('/').pop() || 'index.html';
    navLinks.forEach(link => {
      const href = link.getAttribute('href');
      const isActive = href === path || (path === '' && href === 'index.html');
      link.classList.toggle('active', isActive);
    });
  }

  /* --------------------------
     SMOOTH ANCHOR OFFSET
  -------------------------- */
  function initAnchors() {
    $$('a[href^="#"]').forEach(a => {
      a.addEventListener('click', (e) => {
        const id = a.getAttribute('href');
        if (!id || id === '#') return;
        const target = document.querySelector(id);
        if (!target) return;
        e.preventDefault();
        const top = target.getBoundingClientRect().top + window.scrollY - 90;
        window.scrollTo({ top, behavior: prefersReduced ? 'auto' : 'smooth' });
      });
    });
  }

  function initYouTubeCards() {
    $$('.work-card-video-trigger').forEach(trigger => {
      trigger.addEventListener('click', () => {
        const id = trigger.dataset.youtubeId;
        if (!id) return;
        if (location.protocol === 'file:') {
          if (trigger.querySelector('.work-card-video-notice')) return;
          const notice = document.createElement('span');
          notice.className = 'work-card-video-notice';
          notice.textContent = currentLang === 'mm'
            ? 'ဗီဒီယိုကို ဒီမှာ ကြည့်ရန် start.bat ဖြင့် ဖွင့်ပါ။'
            : 'Run start.bat to play videos here.';
          trigger.appendChild(notice);
          return;
        }
        const iframe = document.createElement('iframe');
        iframe.className = trigger.className.replace('work-card-video-trigger', '').trim();
        iframe.src = 'https://www.youtube.com/embed/' + id + '?autoplay=1&rel=0';
        iframe.title = trigger.dataset.youtubeTitle || 'YouTube video';
        iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
        iframe.referrerPolicy = 'strict-origin-when-cross-origin';
        iframe.allowFullscreen = true;
        trigger.replaceWith(iframe);
      });
    });
  }

  /* --------------------------
      INIT
  -------------------------- */
  function forceRevealAll() {
    document.documentElement.classList.remove('motion-ready');
    const els = $$('.reveal,.reveal-left,.reveal-right,.service-card,.work-card,.process-card,.team-card,.team-quote,.timeline-item,.pillar,.contact-channel,.stat,.feature-list-item,.hero-eyebrow,.hero-brand,.hero-subtitle,.hero-actions,.hero-stats,.hero-scroll,.breadcrumb,.page-hero .eyebrow,.page-hero .hero-subtitle');
    els.forEach(el => { el.style.opacity = '1'; el.style.transform = 'none'; el.style.filter = 'none'; });
    $$('.char', document).forEach(c => { c.style.opacity = '1'; c.style.transform = 'none'; });
    const wrap = $('#logo-3d-wrap');
    if (wrap) { wrap.style.opacity = '1'; wrap.style.transform = 'none'; wrap.style.filter = 'none'; }
    $$('.logo-reveal-ring,.logo-reveal-sweep,.logo-reveal-glow').forEach(el => { el.style.opacity = ''; });
  }

  function init() {
    initYouTubeCards();
    initActiveNav();
    initLang();
    prepareKinetic();

    const canAnimate = hasGSAP && hasST && !prefersReduced;
    if (canAnimate) {
      document.documentElement.classList.add('motion-ready');
      try { gsap.config({ nullTargetWarn: false }); } catch (e) {}
    } else {
      forceRevealAll();
    }

    // Failsafe: never leave content hidden
    setTimeout(() => {
      // if hero title chars are still invisible, reveal everything
      const heroChar = document.querySelector('.hero-title .char');
      const hidden = heroChar && window.getComputedStyle(heroChar).opacity === '0';
      const anyReveal = document.querySelector('.reveal, .reveal-left, .reveal-right, .team-quote');
      const hiddenReveal = anyReveal && window.getComputedStyle(anyReveal).opacity === '0';
      if (hidden || hiddenReveal) forceRevealAll();
    }, 2600);

    try {
      if (document.body.classList.contains('page-home')) {
        initLogoReveal();
      } else {
        animateInnerHero();
      }
      initLiquidDistortion();
      initParallax();
      initGlassMorph();
      initReveals();
      animateKineticInView();
      initMagnetic();
    } catch (err) {
      console.warn('Animation init error:', err);
      forceRevealAll();
    }

    initContactForm();
    initAnchors();

    window.addEventListener('load', () => {
      try { if (hasST) ScrollTrigger.refresh(); } catch (e) {}
      positionSpotlightToActive();
    });
  }

  function animateInnerHero() {
    if (prefersReduced || !hasGSAP) return;
    const eyebrow = $('.page-hero .eyebrow');
    const title = $('.page-hero .hero-title');
    const sub = $('.page-hero .hero-subtitle');
    const breadcrumb = $('.breadcrumb');
    const chars = title ? $$('.char', title) : [];
    if (title) title.dataset.animated = 'true';

    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    if (breadcrumb) { gsap.set(breadcrumb, {opacity:0, y:16}); tl.to(breadcrumb, {opacity:1, y:0, duration:0.7}, 0.1); }
    if (eyebrow) { gsap.set(eyebrow, {opacity:0, y:16}); tl.to(eyebrow, {opacity:1, y:0, duration:0.7}, 0.2); }
    if (chars.length) { gsap.set(chars, {yPercent:120, opacity:0, rotateX:-50}); tl.to(chars, {yPercent:0, opacity:1, rotateX:0, duration:1, ease:'power4.out', stagger:0.014}, 0.35); }
    else if (title) { gsap.set(title, {opacity:0, y:30}); tl.to(title, {opacity:1, y:0, duration:0.9}, 0.35); }
    if (sub) { gsap.set(sub, {opacity:0, y:24}); tl.to(sub, {opacity:1, y:0, duration:0.9}, 0.7); }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();

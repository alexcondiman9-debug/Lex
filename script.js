const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ---- 1. Dark mode: follows the system, remembers your choice ----
    const THEME_KEY = 'portfolio-theme';
    const themeBtn = document.getElementById('theme-btn');
    function setTheme(theme) {
      const isDark = theme === 'dark';
      document.body.dataset.theme = theme;
      themeBtn.textContent = isDark ? '☀️ Light mode' : '🌙 Dark mode';
      themeBtn.setAttribute('aria-pressed', String(isDark));
    }
    let savedTheme = null;
    try { savedTheme = localStorage.getItem(THEME_KEY); } catch (e) { /* storage blocked */ }
    setTheme(savedTheme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
    themeBtn.addEventListener('click', () => {
      const next = document.body.dataset.theme === 'dark' ? 'light' : 'dark';
      setTheme(next);
      try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* optional */ }
    });

    // ---- 2. Mobile menu ----
    const menuBtn = document.getElementById('menu-btn');
    const navLinks = document.getElementById('nav-links');
    menuBtn.addEventListener('click', () => {
      const open = navLinks.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
    navLinks.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
      navLinks.classList.remove('open');
      menuBtn.setAttribute('aria-expanded', 'false');
    }));

    // ---- 3. Ripple + magnetic hover on buttons ----
    document.querySelectorAll('button, .btn').forEach(el => {
      el.addEventListener('click', (event) => {
        if (reduceMotion || el.classList.contains('details-btn')) return;
        const rect = el.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);
        const ripple = document.createElement('span');
        ripple.className = 'ripple';
        ripple.style.width = ripple.style.height = size + 'px';
        const x = event.clientX ? event.clientX - rect.left : rect.width / 2;
        const y = event.clientY ? event.clientY - rect.top : rect.height / 2;
        ripple.style.left = (x - size / 2) + 'px';
        ripple.style.top = (y - size / 2) + 'px';
        el.appendChild(ripple);
        ripple.addEventListener('animationend', () => ripple.remove());
      });
    });
    if (!reduceMotion) {
      document.querySelectorAll('.magnetic').forEach(el => {
        el.addEventListener('mousemove', (e) => {
          const r = el.getBoundingClientRect();
          const dx = (e.clientX - r.left - r.width / 2) * .16;
          const dy = (e.clientY - r.top - r.height / 2) * .2;
          el.style.transform = `translate(${dx}px, ${dy}px)`;
        });
        el.addEventListener('mouseleave', () => { el.style.transform = ''; });
      });
    }

    // ---- 4. Rotating role text ----
    if (!reduceMotion) {
      const items = [...document.querySelectorAll('.rotator-item')];
      let roleIndex = 0;
      setInterval(() => {
        items[roleIndex].classList.remove('is-active');
        roleIndex = (roleIndex + 1) % items.length;
        items[roleIndex].classList.add('is-active');
      }, 2800);
    }

    // ---- 5. Reusable "restart a CSS animation" helper ----
    function replay(el, className) {
      el.classList.remove(className);
      void el.offsetWidth;             // force reflow so the animation restarts
      el.classList.add(className);
      el.onanimationend = () => { el.classList.remove(className); el.onanimationend = null; };
    }

    // ---- 6. Scroll reveal with stagger + skill bars + number counters ----
    document.querySelectorAll('#skills-panel .chip').forEach((chip, i) => chip.style.setProperty('--i', i));
    document.querySelectorAll('.project-card').forEach((card, i) => card.style.setProperty('--delay', (i % 3) * 90 + 'ms'));
    document.querySelectorAll('.timeline-item').forEach((item, i) => item.style.setProperty('--delay', i * 110 + 'ms'));

    function animateCounter(el) {
      const target = Number(el.dataset.count);
      if (reduceMotion) { el.textContent = target; return; }
      const duration = 1300;
      const start = performance.now();
      function step(now) {
        const p = Math.min((now - start) / duration, 1);
        el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }

    if ('IntersectionObserver' in window) {
      if (!reduceMotion) document.body.classList.add('js-reveal');
      const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('visible');
          revealObserver.unobserve(entry.target);
        });
      }, { threshold: 0.1 });
      document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

      const extras = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          if (entry.target.id === 'stats') entry.target.querySelectorAll('.counter').forEach(animateCounter);
          if (entry.target.id === 'skill-bars') {
            entry.target.querySelectorAll('.bar i').forEach((bar, i) => {
              setTimeout(() => { bar.style.width = bar.dataset.level + '%'; }, reduceMotion ? 0 : i * 140);
            });
          }
          extras.unobserve(entry.target);
        });
      }, { threshold: 0.35 });
      extras.observe(document.getElementById('stats'));
      extras.observe(document.getElementById('skill-bars'));
    } else {
      document.querySelectorAll('.counter').forEach(animateCounter);
      document.querySelectorAll('.bar i').forEach(bar => { bar.style.width = bar.dataset.level + '%'; });
    }

    // ---- 7. Project filters (animated entrance) ----
    const filters = document.querySelectorAll('.filter');
    const cards = document.querySelectorAll('.project-card');
    filters.forEach(button => button.addEventListener('click', () => {
      const chosen = button.dataset.filter;
      filters.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
      cards.forEach(card => {
        const show = chosen === 'all' || card.dataset.category === chosen;
        card.classList.toggle('is-hidden', !show);
        if (show && !reduceMotion) replay(card, 'card-in');
      });
    }));

    // ---- 8. 3D tilt + cursor glare on project cards ----
    if (!reduceMotion && matchMedia('(pointer: fine)').matches) {
      cards.forEach(card => {
        card.addEventListener('mousemove', (e) => {
          const r = card.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width - .5;
          const py = (e.clientY - r.top) / r.height - .5;
          card.style.transform = `perspective(900px) rotateX(${-py * 7}deg) rotateY(${px * 7}deg) translateY(-6px)`;
          card.style.setProperty('--mx', (px + .5) * 100 + '%');
          card.style.setProperty('--my', (py + .5) * 100 + '%');
        });
        card.addEventListener('mouseleave', () => { card.style.transform = ''; });
      });
    }

    // ---- 9. Project details modal ----
    const modal = document.getElementById('project-modal');
    const modalClose = document.getElementById('modal-close');
    let lastFocused = null;
    let closeTimer = null;

    function openModal(card) {
      clearTimeout(closeTimer);          // cancel a pending close if reopened quickly
      lastFocused = document.activeElement;
      document.getElementById('modal-thumb').replaceChildren(card.querySelector('.thumb').cloneNode(true));
      const meta = card.querySelectorAll('.project-meta span');
      document.getElementById('modal-category').textContent = meta[0].textContent + ' · ' + meta[1].textContent;
      document.getElementById('modal-title').textContent = card.querySelector('h3').textContent;
      document.getElementById('modal-desc').textContent = card.querySelector('.project-body p').textContent;
      document.getElementById('modal-tags').replaceChildren(
        ...[...card.querySelectorAll('.tag')].map(t => { const s = document.createElement('span'); s.className = 'tag'; s.textContent = t.textContent; return s; })
      );
      document.getElementById('modal-links').replaceChildren(
        ...[...card.querySelectorAll('.project-links a')].map(a => a.cloneNode(true))
      );
      modal.hidden = false;
      document.body.classList.add('modal-open');
      requestAnimationFrame(() => modal.classList.add('open'));
      modalClose.focus();
    }
    function closeModal() {
      modal.classList.remove('open');
      document.body.classList.remove('modal-open');
      closeTimer = setTimeout(() => { modal.hidden = true; if (lastFocused) lastFocused.focus(); }, 300);
    }
    document.querySelectorAll('.details-btn').forEach(btn => {
      btn.addEventListener('click', () => openModal(btn.closest('.project-card')));
    });
    modal.querySelectorAll('[data-close]').forEach(el => el.addEventListener('click', closeModal));
    document.addEventListener('keydown', (e) => {
      if (modal.hidden) return;
      if (e.key === 'Escape') closeModal();
      if (e.key === 'Tab') {  // simple focus trap
        const focusables = [...modal.querySelectorAll('a[href], button')];
        const first = focusables[0], last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    // ---- 10. Scroll-linked effects: progress bar, timeline fill, back-to-top ----
    const progressBar = document.getElementById('scroll-progress');
    const backToTop = document.getElementById('back-to-top');
    const timeline = document.getElementById('timeline');
    let ticking = false;
    function onScroll() {
      const max = document.documentElement.scrollHeight - innerHeight;
      progressBar.style.width = (max > 0 ? (scrollY / max) * 100 : 0) + '%';
      backToTop.classList.toggle('show', scrollY > 500);
      const r = timeline.getBoundingClientRect();
      const p = (innerHeight * .75 - r.top) / r.height;
      timeline.style.setProperty('--fill', Math.max(0, Math.min(100, p * 100)) + '%');
      ticking = false;
    }
    addEventListener('scroll', () => {
      if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
    }, { passive: true });
    onScroll();
    backToTop.addEventListener('click', () => scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }));

    // ---- 11. Copy email + current year ----
    const EMAIL = 'hello@example.com';  // ✏️ EDIT: your email
    document.getElementById('copy-email').addEventListener('click', async () => {
      const status = document.getElementById('copy-status');
      try {
        await navigator.clipboard.writeText(EMAIL);
        status.textContent = `Copied ${EMAIL} to your clipboard!`;
      } catch (e) {
        status.textContent = `Email me at ${EMAIL}`;
      }
    });
    document.getElementById('year').textContent = new Date().getFullYear();

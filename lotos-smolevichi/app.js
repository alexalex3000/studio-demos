document.addEventListener('DOMContentLoaded', () => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isDesktop = window.innerWidth > 900;
  if (window.Lenis && window.gsap && window.ScrollTrigger && !reduced) {
    gsap.registerPlugin(ScrollTrigger);
    const lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    gsap.to('#scroll-progress', { width: '100%', ease: 'none', scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: true } });
    gsap.from('.w-in', { yPercent: 115, duration: 0.85, stagger: 0.08, ease: 'power4.out' });
    gsap.from('.hero-fade', { y: 18, opacity: 0, duration: 0.7, stagger: 0.08, delay: 0.16, ease: 'power3.out' });
    gsap.fromTo('.morph-frame', { scale: 0.94, borderRadius: '28px' }, {
      scale: 1, borderRadius: '10px', ease: 'none',
      scrollTrigger: { trigger: '.morph-frame', start: 'top 90%', end: 'center 45%', scrub: true }
    });
    if (isDesktop) gsap.to('.hero-img', { yPercent: -10, ease: 'none', scrollTrigger: { trigger: '.morph-frame', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.to('.divider-line', { scaleX: 1, duration: 0.8, ease: 'power2.out', scrollTrigger: { trigger: '.manifesto', start: 'top 80%', toggleActions: 'play none none reverse' } });
    document.querySelectorAll('.counter').forEach((el) => {
      const target = Number(el.dataset.target);
      gsap.fromTo(el, { innerText: 0 }, { innerText: target, duration: 1.0, snap: { innerText: 1 }, scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
    });
    gsap.to('.scroll-fill', {
      backgroundSize: '100% 100%, 100% 100%', ease: 'none',
      scrollTrigger: { trigger: '.scroll-fill', start: 'top 85%', end: 'bottom 45%', scrub: true }
    });

    // Sticky Split-Narrative Step Sync
    const fill = document.getElementById('lt-step-fill');
    document.querySelectorAll('.s-card').forEach((card) => {
      ScrollTrigger.create({
        trigger: card, start: 'top 65%', end: 'bottom 35%',
        onEnter: () => {
          document.querySelectorAll('.s-card').forEach((c) => c.classList.remove('active-step'));
          card.classList.add('active-step');
          if (fill) fill.style.width = `${Number(card.dataset.step) * 33.3}%`;
        },
        onEnterBack: () => {
          document.querySelectorAll('.s-card').forEach((c) => c.classList.remove('active-step'));
          card.classList.add('active-step');
          if (fill) fill.style.width = `${Number(card.dataset.step) * 33.3}%`;
        }
      });
    });

    const m1 = document.querySelector('.m1'), m2 = document.querySelector('.m2'), band = document.querySelector('.dual-m');
    if (m1 && m2) {
      let lx = 0, rx = -300, b = 0, skew = 0;
      ScrollTrigger.create({ onUpdate: (s) => { const v = s.getVelocity(); b = Math.min(8, Math.abs(v) / 320); if (isDesktop) skew = Math.max(-2.5, Math.min(2.5, v / 450)); } });
      gsap.ticker.add(() => {
        lx -= 0.7 + b; rx += 0.55 + b * 0.8; b *= 0.92; skew *= 0.88;
        if (Math.abs(lx) >= m1.scrollWidth / 2) lx = 0;
        if (rx >= 0) rx = -m2.scrollWidth / 2;
        m1.style.transform = `translate3d(${lx}px,0,0)`; m2.style.transform = `translate3d(${rx}px,0,0)`;
        if (band && isDesktop) band.style.transform = `skewY(${skew}deg)`;
      });
    }
  }
  if (isDesktop && !reduced) {
    document.querySelectorAll('[data-tilt]').forEach((c) => {
      c.addEventListener('mousemove', (e) => {
        const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
        c.style.transform = `rotateX(${((y / r.height) - 0.5) * -9}deg) rotateY(${((x / r.width) - 0.5) * 9}deg) translateY(-4px)`;
        c.style.setProperty('--gx', `${x}px`); c.style.setProperty('--gy', `${y}px`);
      });
      c.addEventListener('mouseleave', () => { c.style.transform = ''; });
    });
    document.querySelectorAll('.magnetic').forEach((btn) => {
      btn.addEventListener('mousemove', (e) => {
        const r = btn.getBoundingClientRect();
        btn.style.transform = `translate(${(e.clientX - (r.left + r.width / 2)) * 0.18}px, ${(e.clientY - (r.top + r.height / 2)) * 0.18}px)`;
      });
      btn.addEventListener('mouseleave', () => { btn.style.transform = ''; });
    });
  }
  const lt = { p: 32, n: 'Стрижка + укладка' };
  const tot = document.getElementById('lt-tot'), desc = document.getElementById('lt-desc'), cb = document.getElementById('lt-brow'), note = document.getElementById('lead-note');
  function upd() {
    tot.textContent = lt.p + (cb.checked ? 25 : 0);
    const txt = `${lt.n}${cb.checked ? ' + брови' : ''}`; desc.textContent = txt; if (note) note.value = txt;
  }
  document.getElementById('lt-t').addEventListener('click', (e) => {
    const b = e.target.closest('.pill'); if (!b) return;
    document.querySelectorAll('#lt-t .pill').forEach((x) => x.classList.remove('active'));
    b.classList.add('active'); lt.p = Number(b.dataset.p); lt.n = b.dataset.n; upd();
  });
  cb.addEventListener('change', upd); upd();
  document.querySelectorAll('.faq-trigger').forEach((btn) => btn.addEventListener('click', () => {
    const it = btn.closest('.faq-item'), o = it.classList.toggle('open');
    btn.setAttribute('aria-expanded', String(o)); btn.querySelector('span:last-child').textContent = o ? '−' : '+';
  }));
  const ph = document.getElementById('lead-phone');
  ph.addEventListener('input', () => {
    let d = ph.value.replace(/\D/g, ''); if (d.startsWith('80')) d = '375' + d.slice(2); if (!d.startsWith('375') && d.length) d = '375' + d;
    d = d.slice(0, 12); let out = d.length ? '+375' : '';
    if (d.length > 3) out += ' (' + d.slice(3, 5); if (d.length >= 5) out += ') '; if (d.length > 5) out += d.slice(5, 8);
    if (d.length > 8) out += '-' + d.slice(8, 10); if (d.length > 10) out += '-' + d.slice(10, 12); ph.value = out;
  });
  const form = document.getElementById('lead-form'), fb = document.getElementById('form-feedback');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (ph.value.replace(/\D/g, '').length < 12) { fb.textContent = 'Введите номер +375 (XX) XXX-XX-XX.'; fb.style.color = '#b91c1c'; return; }
    fb.textContent = 'Заявка принята (демо-режим). Для записи звоните +375 (33) 685-80-81.'; fb.style.color = '#15803d'; form.reset(); upd();
  });
  const modal = document.getElementById('privacy-modal');
  [document.getElementById('open-privacy'), document.getElementById('footer-privacy')].forEach((b) => b && b.addEventListener('click', () => { modal.hidden = false; }));
  document.getElementById('close-privacy').addEventListener('click', () => { modal.hidden = true; });
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.hidden = true; });
});

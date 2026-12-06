document.addEventListener('DOMContentLoaded', () => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isDesktop = window.innerWidth > 900;

  if (window.Lenis && window.gsap && window.ScrollTrigger && !reduced) {
    gsap.registerPlugin(ScrollTrigger);
    const lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);

    gsap.to('#scroll-progress', {
      width: '100%', ease: 'none',
      scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: true }
    });

    // Split-word kinetic hero reveal + curtain image zoom
    gsap.from('.word-inner', { yPercent: 115, duration: 0.85, stagger: 0.09, ease: 'power4.out' });
    gsap.from('.hero-fade', { y: 18, opacity: 0, duration: 0.7, stagger: 0.08, delay: 0.2, ease: 'power3.out' });
    gsap.from('.curtain-frame', { clipPath: 'inset(0 0 100% 0)', duration: 1.0, ease: 'power4.out' });
    gsap.from('.hero-img', { scale: 1.14, duration: 1.2, ease: 'power3.out' });

    if (isDesktop) {
      gsap.to('.hero-img', {
        yPercent: -10, ease: 'none',
        scrollTrigger: { trigger: '.curtain-frame', start: 'top bottom', end: 'bottom top', scrub: true }
      });
    }

    // SVG stroke-draw animations
    document.querySelectorAll('.draw-path, .draw-line').forEach((path) => {
      const len = path.getTotalLength();
      path.style.strokeDasharray = len;
      path.style.strokeDashoffset = len;
      gsap.to(path, {
        strokeDashoffset: 0,
        ease: 'none',
        scrollTrigger: { trigger: path.closest('section'), start: 'top 78%', end: 'center 55%', scrub: true }
      });
    });

    // Dual-row opposite velocity marquee
    const leftRow = document.querySelector('.marquee-left');
    const rightRow = document.querySelector('.marquee-right');
    if (leftRow && rightRow) {
      let lx = 0, rx = -300, boost = 0;
      ScrollTrigger.create({ onUpdate: (s) => { boost = Math.min(8, Math.abs(s.getVelocity()) / 320); } });
      gsap.ticker.add(() => {
        lx -= 0.7 + boost;
        rx += 0.55 + boost * 0.8;
        boost *= 0.92;
        if (Math.abs(lx) >= leftRow.scrollWidth / 2) lx = 0;
        if (rx >= 0) rx = -rightRow.scrollWidth / 2;
        leftRow.style.transform = `translate3d(${lx}px,0,0)`;
        rightRow.style.transform = `translate3d(${rx}px,0,0)`;
      });
    }
  }

  // 3D Perspective Card Tilt + Magnetic buttons on desktop
  if (isDesktop && !reduced) {
    document.querySelectorAll('[data-tilt]').forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        const r = card.getBoundingClientRect();
        const x = e.clientX - r.left;
        const y = e.clientY - r.top;
        const rx = ((y / r.height) - 0.5) * -9;
        const ry = ((x / r.width) - 0.5) * 9;
        card.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg) translateY(-4px)`;
        card.style.setProperty('--gx', `${x}px`);
        card.style.setProperty('--gy', `${y}px`);
      });
      card.addEventListener('mouseleave', () => {
        card.style.transform = 'rotateX(0deg) rotateY(0deg) translateY(0)';
      });
    });

    document.querySelectorAll('.magnetic').forEach((btn) => {
      btn.addEventListener('mousemove', (e) => {
        const r = btn.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) * 0.18;
        const dy = (e.clientY - (r.top + r.height / 2)) * 0.18;
        btn.style.transform = `translate(${dx}px, ${dy}px)`;
      });
      btn.addEventListener('mouseleave', () => { btn.style.transform = ''; });
    });
  }

  // Interactive Calculator
  const state = { base: 520, name: 'Кухня на заказ', meters: 3.2, mult: 1, tier: 'Стандарт (ЛДСП + базовая фурнитура)' };
  const range = document.getElementById('olimp-meters');
  const mVal = document.getElementById('olimp-meters-val');
  const totalEl = document.getElementById('olimp-total');
  const descEl = document.getElementById('olimp-desc');
  const noteInput = document.getElementById('lead-note');

  function updateCalc() {
    const total = Math.round(state.base * state.meters * state.mult);
    totalEl.textContent = total.toLocaleString('ru-RU');
    const txt = `${state.name} · ${state.meters.toFixed(1)} м · ${state.tier}`;
    descEl.textContent = txt;
    if (noteInput) noteInput.value = txt;
  }
  document.getElementById('olimp-type').addEventListener('click', (e) => {
    const b = e.target.closest('.chip');
    if (!b) return;
    document.querySelectorAll('#olimp-type .chip').forEach((x) => x.classList.remove('active'));
    b.classList.add('active');
    state.base = Number(b.dataset.base);
    state.name = b.dataset.name;
    updateCalc();
  });
  document.getElementById('olimp-tier').addEventListener('click', (e) => {
    const b = e.target.closest('.chip');
    if (!b) return;
    document.querySelectorAll('#olimp-tier .chip').forEach((x) => x.classList.remove('active'));
    b.classList.add('active');
    state.mult = Number(b.dataset.mult);
    state.tier = b.dataset.tier;
    updateCalc();
  });
  range.addEventListener('input', () => {
    state.meters = Number(range.value);
    mVal.textContent = state.meters.toFixed(1);
    updateCalc();
  });
  updateCalc();

  // FAQ
  document.querySelectorAll('.faq-trigger').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      const open = item.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(open));
      btn.querySelector('span:last-child').textContent = open ? '−' : '+';
    });
  });

  // +375 mask
  const phoneInput = document.getElementById('lead-phone');
  function maskPhone(val) {
    let d = val.replace(/\D/g, '');
    if (d.startsWith('80')) d = '375' + d.slice(2);
    if (!d.startsWith('375') && d.length > 0) d = '375' + d;
    d = d.slice(0, 12);
    if (!d.length) return '';
    let out = '+375';
    if (d.length > 3) out += ' (' + d.slice(3, 5);
    if (d.length >= 5) out += ') ';
    if (d.length > 5) out += d.slice(5, 8);
    if (d.length > 8) out += '-' + d.slice(8, 10);
    if (d.length > 10) out += '-' + d.slice(10, 12);
    return out;
  }
  phoneInput.addEventListener('input', () => { phoneInput.value = maskPhone(phoneInput.value); });

  const form = document.getElementById('lead-form');
  const feedback = document.getElementById('form-feedback');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (phoneInput.value.replace(/\D/g, '').length < 12) {
      feedback.textContent = 'Введите номер в формате +375 (XX) XXX-XX-XX.';
      feedback.style.color = '#b91c1c';
      return;
    }
    feedback.textContent = 'Заявка принята (демо-режим). Для записи на замер звоните +375 (29) 686-51-73.';
    feedback.style.color = '#15803d';
    form.reset();
    updateCalc();
  });

  const modal = document.getElementById('privacy-modal');
  [document.getElementById('open-privacy'), document.getElementById('footer-privacy')].forEach((b) => {
    b && b.addEventListener('click', () => { modal.hidden = false; });
  });
  document.getElementById('close-privacy').addEventListener('click', () => { modal.hidden = true; });
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.hidden = true; });
});

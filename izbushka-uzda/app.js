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
    gsap.from('.w-in', { yPercent: 115, duration: 0.85, stagger: 0.08, ease: 'power4.out' });
    gsap.from('.hero-fade', { y: 18, opacity: 0, duration: 0.7, stagger: 0.08, delay: 0.18, ease: 'power3.out' });
    gsap.from('.hero-bg', { scale: 1.12, duration: 1.2, ease: 'power3.out' });
    if (isDesktop) {
      gsap.to('.hero-bg', {
        yPercent: -10, ease: 'none',
        scrollTrigger: { trigger: '.tavern-hero', start: 'top top', end: 'bottom top', scrub: true }
      });
    }
    document.querySelectorAll('.draw-ornament').forEach((path) => {
      const len = path.getTotalLength();
      path.style.strokeDasharray = len;
      path.style.strokeDashoffset = len;
      gsap.to(path, {
        strokeDashoffset: 0, ease: 'none',
        scrollTrigger: { trigger: path.closest('section'), start: 'top 80%', end: 'center 58%', scrub: true }
      });
    });

    const tL = document.querySelector('.t-left');
    const tR = document.querySelector('.t-right');
    if (tL && tR) {
      let lx = 0, rx = -300, boost = 0;
      ScrollTrigger.create({ onUpdate: (s) => { boost = Math.min(8, Math.abs(s.getVelocity()) / 320); } });
      gsap.ticker.add(() => {
        lx -= 0.7 + boost; rx += 0.55 + boost * 0.8; boost *= 0.92;
        if (Math.abs(lx) >= tL.scrollWidth / 2) lx = 0;
        if (rx >= 0) rx = -tR.scrollWidth / 2;
        tL.style.transform = `translate3d(${lx}px,0,0)`;
        tR.style.transform = `translate3d(${rx}px,0,0)`;
      });
    }
  }

  if (isDesktop && !reduced) {
    document.querySelectorAll('[data-tilt]').forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        const r = card.getBoundingClientRect();
        const x = e.clientX - r.left, y = e.clientY - r.top;
        card.style.transform = `rotateX(${((y / r.height) - 0.5) * -9}deg) rotateY(${((x / r.width) - 0.5) * 9}deg) translateY(-4px)`;
        card.style.setProperty('--gx', `${x}px`);
        card.style.setProperty('--gy', `${y}px`);
      });
      card.addEventListener('mouseleave', () => { card.style.transform = ''; });
    });
    document.querySelectorAll('.magnetic').forEach((btn) => {
      btn.addEventListener('mousemove', (e) => {
        const r = btn.getBoundingClientRect();
        btn.style.transform = `translate(${(e.clientX - (r.left + r.width / 2)) * 0.18}px, ${(e.clientY - (r.top + r.height / 2)) * 0.18}px)`;
      });
      btn.addEventListener('mouseleave', () => { btn.style.transform = ''; });
    });
  }

  const state = { per: 28, name: 'Семейный ужин', guests: 8 };
  const range = document.getElementById('iz-guests');
  const gVal = document.getElementById('iz-guests-val');
  const totalEl = document.getElementById('iz-total');
  const descEl = document.getElementById('iz-desc');
  const verCb = document.getElementById('iz-veranda');
  const noteInput = document.getElementById('lead-note');

  function updateIz() {
    const total = Math.round(state.per * state.guests + (verCb.checked ? 20 : 0));
    totalEl.textContent = total.toLocaleString('ru-RU');
    const txt = `${state.name} · ${state.guests} персон${verCb.checked ? ' · Веранда' : ''}`;
    descEl.textContent = txt;
    if (noteInput) noteInput.value = txt;
  }
  document.getElementById('iz-format').addEventListener('click', (e) => {
    const b = e.target.closest('.c-pill');
    if (!b) return;
    document.querySelectorAll('#iz-format .c-pill').forEach((x) => x.classList.remove('active'));
    b.classList.add('active');
    state.per = Number(b.dataset.per);
    state.name = b.dataset.name;
    updateIz();
  });
  range.addEventListener('input', () => { state.guests = Number(range.value); gVal.textContent = state.guests; updateIz(); });
  verCb.addEventListener('change', updateIz);
  updateIz();

  document.querySelectorAll('.faq-trigger').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      const open = item.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(open));
      btn.querySelector('span:last-child').textContent = open ? '−' : '+';
    });
  });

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
      feedback.style.color = '#f87171';
      return;
    }
    feedback.textContent = 'Бронь принята (демо-режим). Для быстрого заказа звоните +375 (29) 546-37-00.';
    feedback.style.color = '#4ade80';
    form.reset();
    updateIz();
  });

  const modal = document.getElementById('privacy-modal');
  [document.getElementById('open-privacy'), document.getElementById('footer-privacy')].forEach((b) => {
    b && b.addEventListener('click', () => { modal.hidden = false; });
  });
  document.getElementById('close-privacy').addEventListener('click', () => { modal.hidden = true; });
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.hidden = true; });
});

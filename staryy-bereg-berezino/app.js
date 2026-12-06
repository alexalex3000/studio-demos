document.addEventListener('DOMContentLoaded', () => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isDesktop = window.innerWidth > 900;

  if (window.Lenis && window.gsap && window.ScrollTrigger && !reduced) {
    gsap.registerPlugin(ScrollTrigger);
    const lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);

    gsap.to('#scroll-progress', {
      width: '100%', ease: 'none',
      scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: true }
    });
    gsap.from('.hero-reveal', { y: 20, opacity: 0, duration: 0.75, stagger: 0.08, ease: 'power3.out' });
    if (isDesktop) {
      gsap.to('.hero-bg-img', {
        yPercent: -10, ease: 'none',
        scrollTrigger: { trigger: '.velvet-hero', start: 'top top', end: 'bottom top', scrub: true }
      });
    }
    gsap.to('.gold-line', {
      scaleX: 1, ease: 'none',
      scrollTrigger: { trigger: '.velvet-steps', start: 'top 84%', end: 'bottom 70%', scrub: true }
    });
    const track = document.querySelector('.marquee-track');
    if (track) {
      let x = 0, boost = 0;
      ScrollTrigger.create({ onUpdate: (s) => { boost = Math.min(7, Math.abs(s.getVelocity()) / 360); } });
      gsap.ticker.add(() => {
        x -= 0.65 + boost; boost *= 0.92;
        if (Math.abs(x) >= track.scrollWidth / 2) x = 0;
        track.style.transform = `translate3d(${x}px,0,0)`;
      });
    }
  }

  if (isDesktop && !reduced) {
    document.querySelectorAll('.spotlight-card').forEach((c) => {
      c.addEventListener('mousemove', (e) => {
        const r = c.getBoundingClientRect();
        c.style.setProperty('--mx', `${e.clientX - r.left}px`);
        c.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
    });
  }

  // Banquet Calculator
  const state = { per: 65, name: 'Юбилей / День рождения', guests: 25 };
  const range = document.getElementById('v-guests');
  const out = document.getElementById('v-guests-out');
  const totalEl = document.getElementById('v-total');
  const perEl = document.getElementById('v-per');
  const descEl = document.getElementById('v-desc');
  const noteInput = document.getElementById('lead-note');

  function recalc() {
    const extras = [...document.querySelectorAll('.v-extra:checked')].reduce((a, b) => a + Number(b.value), 0);
    const total = Math.round(state.per * state.guests + extras);
    totalEl.textContent = total.toLocaleString('ru-RU');
    perEl.textContent = `${Math.round(total / state.guests)} BYN`;
    const txt = `${state.name} · ${state.guests} гостей`;
    descEl.textContent = txt;
    if (noteInput) noteInput.value = txt;
  }
  document.getElementById('event-pills').addEventListener('click', (e) => {
    const b = e.target.closest('.v-pill');
    if (!b) return;
    document.querySelectorAll('.v-pill').forEach((x) => x.classList.remove('active'));
    b.classList.add('active');
    state.per = Number(b.dataset.per);
    state.name = b.dataset.name;
    recalc();
  });
  range.addEventListener('input', () => {
    state.guests = Number(range.value);
    out.textContent = state.guests;
    recalc();
  });
  document.querySelectorAll('.v-extra').forEach((c) => c.addEventListener('change', recalc));
  recalc();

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
      feedback.style.color = '#f87171';
      return;
    }
    feedback.textContent = 'Запрос отправлен (демо-режим). Для бронирования даты звоните +375 (29) 165-22-12.';
    feedback.style.color = '#4ade80';
    form.reset();
    recalc();
  });

  const modal = document.getElementById('privacy-modal');
  [document.getElementById('open-privacy'), document.getElementById('footer-privacy')].forEach((b) => {
    b && b.addEventListener('click', () => { modal.hidden = false; });
  });
  document.getElementById('close-privacy').addEventListener('click', () => { modal.hidden = true; });
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.hidden = true; });
});

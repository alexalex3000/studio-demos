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
    gsap.from('.hero-reveal', { y: 20, opacity: 0, duration: 0.7, stagger: 0.08, ease: 'power3.out' });
    gsap.from('.arch-frame', { clipPath: 'inset(0 0 100% 0)', duration: 0.9, ease: 'power3.out' });

    if (isDesktop) {
      gsap.to('.arch-photo', {
        yPercent: -10, ease: 'none',
        scrollTrigger: { trigger: '.arch-frame', start: 'top bottom', end: 'bottom top', scrub: true }
      });
    }
    gsap.to('.line-progress', {
      scaleX: 1, ease: 'none',
      scrollTrigger: { trigger: '.steps-row', start: 'top 84%', end: 'bottom 70%', scrub: true }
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
    document.querySelectorAll('.spotlight-card').forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - r.left}px`);
        card.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
    });
  }

  // Interactive Evening Builder
  const state = { base: 24, name: 'Пицца + закуски', guests: 4 };
  const range = document.getElementById('guests-range');
  const guestsVal = document.getElementById('guests-val');
  const totalEl = document.getElementById('kraft-total');
  const perGuestEl = document.getElementById('kraft-per-guest');
  const descEl = document.getElementById('kraft-desc');
  const noteInput = document.getElementById('lead-note');

  function recalc() {
    const extras = [...document.querySelectorAll('.extra-cb:checked')].reduce((acc, el) => acc + Number(el.value), 0);
    const total = Math.round(state.base + state.guests * 6 + extras);
    totalEl.textContent = total;
    perGuestEl.textContent = `${(total / state.guests).toFixed(1)} BYN`;
    const txt = `${state.name} · ${state.guests} гостей`;
    descEl.textContent = txt;
    if (noteInput) noteInput.value = txt;
  }

  document.querySelector('.b-pills').addEventListener('click', (e) => {
    const btn = e.target.closest('.b-pill');
    if (!btn) return;
    document.querySelectorAll('.b-pill').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    state.base = Number(btn.dataset.base);
    state.name = btn.dataset.name;
    recalc();
  });
  range.addEventListener('input', () => {
    state.guests = Number(range.value);
    guestsVal.textContent = state.guests;
    recalc();
  });
  document.querySelectorAll('.extra-cb').forEach((cb) => cb.addEventListener('change', recalc));
  recalc();

  // FAQ
  document.querySelectorAll('.faq-trigger').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      const open = item.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(open));
      btn.querySelector('.faq-icon').textContent = open ? '−' : '+';
    });
  });

  // +375 phone mask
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
      feedback.textContent = 'Проверьте номер телефона (+375 XX XXX-XX-XX).';
      feedback.style.color = '#b91c1c';
      return;
    }
    feedback.textContent = 'Бронь отправлена (демо-режим). Для быстрого заказа позвоните по номеру +375 (29) 696-88-15.';
    feedback.style.color = '#15803d';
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

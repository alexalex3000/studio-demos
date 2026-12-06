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
    gsap.from('.brass-frame', { clipPath: 'inset(0 0 100% 0)', duration: 0.9, ease: 'power3.out' });
    if (isDesktop) {
      gsap.to('.atelier-photo', {
        yPercent: -10, ease: 'none',
        scrollTrigger: { trigger: '.brass-frame', start: 'top bottom', end: 'bottom top', scrub: true }
      });
    }
    gsap.to('.craft-line', {
      scaleX: 1, ease: 'none',
      scrollTrigger: { trigger: '.craft-grid', start: 'top 84%', end: 'bottom 70%', scrub: true }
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

  // Atelier Calculator
  const state = { price: 15, days: '1–2 дня', name: 'Подгонка по фигуре', mult: 1, fab: 'Хлопок / лен / трикотаж' };
  const totalEl = document.getElementById('at-total');
  const daysEl = document.getElementById('at-days');
  const sumEl = document.getElementById('at-summary');
  const urgentCb = document.getElementById('urgent-cb');
  const noteInput = document.getElementById('lead-note');

  function updateAt() {
    const urgentMult = urgentCb.checked ? 1.3 : 1;
    const total = Math.round(state.price * state.mult * urgentMult);
    totalEl.textContent = total;
    daysEl.textContent = urgentCb.checked ? 'В день обращения / 1 день' : state.days;
    const txt = `${state.name} · ${state.fab}${urgentCb.checked ? ' · Срочно' : ''}`;
    sumEl.textContent = txt;
    if (noteInput) noteInput.value = txt;
  }

  document.getElementById('work-pills').addEventListener('click', (e) => {
    const b = e.target.closest('.at-pill');
    if (!b) return;
    document.querySelectorAll('#work-pills .at-pill').forEach((x) => x.classList.remove('active'));
    b.classList.add('active');
    state.price = Number(b.dataset.price);
    state.days = b.dataset.days;
    state.name = b.dataset.name;
    updateAt();
  });
  document.getElementById('fabric-pills').addEventListener('click', (e) => {
    const b = e.target.closest('.at-pill');
    if (!b) return;
    document.querySelectorAll('#fabric-pills .at-pill').forEach((x) => x.classList.remove('active'));
    b.classList.add('active');
    state.mult = Number(b.dataset.mult);
    state.fab = b.dataset.fab;
    updateAt();
  });
  urgentCb.addEventListener('change', updateAt);
  updateAt();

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
    feedback.textContent = 'Заявка отправлена (демо-режим). Для уточнения времени примерки звоните +375 (29) 123-72-75.';
    feedback.style.color = '#15803d';
    form.reset();
    updateAt();
  });

  const modal = document.getElementById('privacy-modal');
  [document.getElementById('open-privacy'), document.getElementById('footer-privacy')].forEach((b) => {
    b && b.addEventListener('click', () => { modal.hidden = false; });
  });
  document.getElementById('close-privacy').addEventListener('click', () => { modal.hidden = true; });
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.hidden = true; });
});

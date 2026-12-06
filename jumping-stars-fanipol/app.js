document.addEventListener('DOMContentLoaded', () => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isDesktop = window.innerWidth > 900;

  // Lenis + GSAP ScrollTrigger sync
  if (window.Lenis && window.gsap && window.ScrollTrigger && !reduced) {
    gsap.registerPlugin(ScrollTrigger);
    const lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);

    // Top scroll progress
    gsap.to('#scroll-progress', {
      width: '100%',
      ease: 'none',
      scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: true }
    });

    // Hero entrance
    gsap.from('.hero-reveal', { y: 24, opacity: 0, duration: 0.75, stagger: 0.08, ease: 'power3.out' });
    gsap.from('.hero-media-frame', { clipPath: 'inset(0 0 100% 0)', duration: 0.9, ease: 'power3.out' });

    if (isDesktop) {
      gsap.to('.hero-photo', {
        yPercent: -12,
        ease: 'none',
        scrollTrigger: { trigger: '.hero-media-frame', start: 'top bottom', end: 'bottom top', scrub: true }
      });
    }

    // Section headers
    document.querySelectorAll('.reveal-head').forEach((el) => {
      gsap.from(el, {
        y: 22, opacity: 0, duration: 0.6,
        scrollTrigger: { trigger: el, start: 'top 86%', toggleActions: 'play none none reverse' }
      });
    });

    // Process progress bar
    gsap.to('.process-line-fill', {
      scaleX: 1, ease: 'none',
      scrollTrigger: { trigger: '.process-grid', start: 'top 82%', end: 'bottom 70%', scrub: true }
    });

    // Velocity-reactive marquee
    const track = document.querySelector('.marquee-track');
    if (track) {
      let x = 0;
      let boost = 0;
      ScrollTrigger.create({
        onUpdate: (self) => { boost = Math.min(8, Math.abs(self.getVelocity()) / 350); }
      });
      gsap.ticker.add(() => {
        x -= 0.7 + boost;
        boost *= 0.92;
        if (Math.abs(x) >= track.scrollWidth / 2) x = 0;
        track.style.transform = `translate3d(${x}px, 0, 0)`;
      });
    }
  }

  // Spotlight hover on desktop
  if (isDesktop && !reduced) {
    document.querySelectorAll('.spotlight-card').forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - r.left}px`);
        card.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
    });
  }

  // Interactive Calculator
  const state = { price: 16, kcal: 750, label: 'Джампинг-фитнес', count: 8, discount: 0.85, slot: 'Вечер (18:30–21:30)' };
  const totalEl = document.getElementById('calc-total');
  const summaryEl = document.getElementById('calc-summary');
  const perVisitEl = document.getElementById('calc-per-visit');
  const kcalEl = document.getElementById('calc-kcal');
  const noteInput = document.getElementById('lead-note');

  function updateCalc() {
    const total = Math.round(state.price * state.count * state.discount);
    const perVisit = (total / state.count).toFixed(1);
    const totalKcal = (state.kcal * state.count).toLocaleString('ru-RU');
    totalEl.textContent = total;
    perVisitEl.textContent = `${perVisit} BYN`;
    kcalEl.textContent = `~${totalKcal} ккал`;
    const summaryText = `${state.label} · ${state.count} зан. · ${state.slot}`;
    summaryEl.textContent = summaryText;
    if (noteInput) noteInput.value = summaryText;
  }

  document.querySelectorAll('.pill-group').forEach((group) => {
    group.addEventListener('click', (e) => {
      const btn = e.target.closest('.pill-btn');
      if (!btn) return;
      group.querySelectorAll('.pill-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const g = group.dataset.group;
      if (g === 'direction') {
        state.price = Number(btn.dataset.price);
        state.kcal = Number(btn.dataset.kcal);
        state.label = btn.dataset.label;
      } else if (g === 'pack') {
        state.count = Number(btn.dataset.count);
        state.discount = Number(btn.dataset.discount);
      } else if (g === 'slot') {
        state.slot = btn.dataset.slot;
      }
      updateCalc();
    });
  });
  updateCalc();

  // FAQ Accordion
  document.querySelectorAll('.faq-trigger').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      const isOpen = item.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(isOpen));
      btn.querySelector('.faq-plus').textContent = isOpen ? '−' : '+';
    });
  });

  // +375 Belarus phone mask
  const phoneInput = document.getElementById('lead-phone');
  function formatByPhone(val) {
    let digits = val.replace(/\D/g, '');
    if (digits.startsWith('80')) digits = '375' + digits.slice(2);
    if (!digits.startsWith('375') && digits.length > 0) digits = '375' + digits;
    digits = digits.slice(0, 12);
    if (!digits.length) return '';
    let out = '+375';
    if (digits.length > 3) out += ' (' + digits.slice(3, 5);
    if (digits.length >= 5) out += ') ';
    if (digits.length > 5) out += digits.slice(5, 8);
    if (digits.length > 8) out += '-' + digits.slice(8, 10);
    if (digits.length > 10) out += '-' + digits.slice(10, 12);
    return out;
  }
  phoneInput.addEventListener('input', () => { phoneInput.value = formatByPhone(phoneInput.value); });

  // Form submit
  const form = document.getElementById('lead-form');
  const feedback = document.getElementById('form-feedback');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const digits = phoneInput.value.replace(/\D/g, '');
    if (digits.length < 12) {
      feedback.textContent = 'Введите корректный номер в формате +375 (XX) XXX-XX-XX.';
      feedback.style.color = '#b91c1c';
      return;
    }
    feedback.textContent = 'Заявка принята! В демо-режиме звонок не инициируется — для реальной записи используйте телефон или Viber.';
    feedback.style.color = '#15803d';
    form.reset();
    updateCalc();
  });

  // Privacy modal
  const modal = document.getElementById('privacy-modal');
  const openBtns = [document.getElementById('open-privacy'), document.getElementById('footer-privacy')];
  openBtns.forEach((b) => b && b.addEventListener('click', () => { modal.hidden = false; }));
  document.getElementById('close-privacy').addEventListener('click', () => { modal.hidden = true; });
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.hidden = true; });
});

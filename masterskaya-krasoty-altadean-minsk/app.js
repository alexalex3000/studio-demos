(() => {
  const CAT_PRICES = { hair: 45, color: 95, nails: 50, men: 35 };
  const CAT_LABELS = { hair: 'Стрижка и укладка', color: 'Окрашивание', nails: 'Маникюр гель-лак', men: 'Мужская / детская стрижка' };
  const LEN_PRICES = { base: 0, mid: 15, long: 30 };
  const LEN_LABELS = { base: 'Стандарт', mid: 'Средняя длина', long: 'Длинные / густые' };

  const state = { cat: 'hair', len: 'base', brows: false, care: false, displayTotal: 45 };
  const sumCat = document.getElementById('sumCat');
  const sumLen = document.getElementById('sumLen');
  const sumExtra = document.getElementById('sumExtra');
  const sumTotal = document.getElementById('sumTotal');
  const addBrows = document.getElementById('addBrows');
  const addCare = document.getElementById('addCare');
  const clientPhone = document.getElementById('clientPhone');
  const consentCheck = document.getElementById('consentCheck');
  const orderFeedback = document.getElementById('orderFeedback');

  function computeTotal() {
    return (CAT_PRICES[state.cat] || 45) + (LEN_PRICES[state.len] || 0) + (state.brows ? 25 : 0) + (state.care ? 30 : 0);
  }

  function animateTotal(target) {
    if (typeof window.gsap === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      state.displayTotal = target; sumTotal.textContent = String(target); return;
    }
    const obj = { val: state.displayTotal };
    window.gsap.to(obj, {
      val: target, duration: 0.45, ease: 'power2.out',
      onUpdate: () => { sumTotal.textContent = String(Math.round(obj.val)); },
      onComplete: () => { state.displayTotal = target; }
    });
  }

  function syncSummary() {
    sumCat.textContent = CAT_LABELS[state.cat];
    sumLen.textContent = LEN_LABELS[state.len];
    const extras = [];
    if (state.brows) extras.push('Брови');
    if (state.care) extras.push('Уход');
    sumExtra.textContent = extras.length ? extras.join(' + ') : 'Без доп. процедур';
    animateTotal(computeTotal());
  }

  document.getElementById('catChips').addEventListener('click', (e) => {
    const c = e.target.closest('.chip'); if (!c) return;
    state.cat = c.getAttribute('data-cat');
    document.querySelectorAll('#catChips .chip').forEach((x) => x.classList.toggle('active', x === c));
    syncSummary();
  });

  document.getElementById('lenChips').addEventListener('click', (e) => {
    const c = e.target.closest('.chip'); if (!c) return;
    state.len = c.getAttribute('data-len');
    document.querySelectorAll('#lenChips .chip').forEach((x) => x.classList.toggle('active', x === c));
    syncSummary();
  });

  addBrows.addEventListener('change', () => { state.brows = addBrows.checked; syncSummary(); });
  addCare.addEventListener('change', () => { state.care = addCare.checked; syncSummary(); });

  document.querySelectorAll('.pick-service').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.cat = btn.getAttribute('data-cat') || 'hair';
      document.querySelectorAll('#catChips .chip').forEach((x) => x.classList.toggle('active', x.getAttribute('data-cat') === state.cat));
      syncSummary();
      document.getElementById('builder').scrollIntoView({ behavior: 'smooth' });
    });
  });

  function formatByPhone(rawValue) {
    let digits = rawValue.replace(/\D/g, '');
    if (!digits) return '';
    if (digits.startsWith('80') && digits.length > 2) digits = '375' + digits.slice(2);
    else if (!digits.startsWith('375')) digits = '375' + digits;
    digits = digits.slice(0, 12);
    const nsn = digits.slice(3);
    let out = '+375';
    if (nsn.length > 0) out += ' (' + nsn.slice(0, 2);
    if (nsn.length >= 2) out += ')';
    if (nsn.length > 2) out += ' ' + nsn.slice(2, 5);
    if (nsn.length > 5) out += '-' + nsn.slice(5, 7);
    if (nsn.length > 7) out += '-' + nsn.slice(7, 9);
    return out;
  }
  clientPhone.addEventListener('input', () => { clientPhone.value = formatByPhone(clientPhone.value); });

  document.getElementById('orderForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('clientName').value.trim();
    const digits = clientPhone.value.replace(/\D/g, '');
    if (!name) { orderFeedback.className = 'order-feedback show error'; orderFeedback.textContent = 'Пожалуйста, укажите ваше имя.'; return; }
    if (digits.length !== 12 || !digits.startsWith('375')) { orderFeedback.className = 'order-feedback show error'; orderFeedback.textContent = 'Введите телефон в формате +375 (XX) XXX-XX-XX.'; return; }
    if (!consentCheck.checked) { orderFeedback.className = 'order-feedback show error'; orderFeedback.textContent = 'Подтвердите согласие на обработку персональных данных (Закон РБ № 99-З).'; return; }
    const num = Math.floor(1000 + Math.random() * 9000);
    const note = window.SITE_CONFIG && window.SITE_CONFIG.demoMode ? ' Демо-режим: заявка отправляется администратору в Telegram.' : '';
    orderFeedback.className = 'order-feedback show';
    orderFeedback.innerHTML = `<strong>Заявка №${num} принята!</strong> ${name}, выбрано: ${CAT_LABELS[state.cat]} (от ${computeTotal()} BYN). Перезвоним на <strong>${clientPhone.value}</strong>.${note}`;
  });

  document.getElementById('faqList').addEventListener('click', (e) => {
    const t = e.target.closest('.faq-trigger'); if (!t) return;
    t.setAttribute('aria-expanded', String(t.closest('.faq-item').classList.toggle('open')));
  });

  const privacyModal = document.getElementById('privacyModal');
  const openModal = () => { privacyModal.hidden = false; privacyModal.classList.add('open'); };
  const closeModal = () => { privacyModal.classList.remove('open'); privacyModal.hidden = true; };
  document.getElementById('openPrivacyBtn').addEventListener('click', openModal);
  document.getElementById('footerPrivacyBtn').addEventListener('click', openModal);
  document.getElementById('closePrivacyBtn').addEventListener('click', closeModal);
  privacyModal.addEventListener('click', (e) => { if (e.target === privacyModal) closeModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && privacyModal.classList.contains('open')) closeModal(); });

  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (canHover && !reducedMotion) {
    document.querySelectorAll('.spotlight-card').forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - r.left}px`);
        card.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
    });
    document.querySelectorAll('.magnetic').forEach((btn) => {
      btn.addEventListener('mousemove', (e) => {
        const r = btn.getBoundingClientRect();
        btn.style.transform = `translate3d(${((e.clientX - (r.left + r.width / 2)) * 0.16).toFixed(1)}px, ${((e.clientY - (r.top + r.height / 2)) * 0.2).toFixed(1)}px, 0)`;
      });
      btn.addEventListener('mouseleave', () => { btn.style.transform = 'translate3d(0,0,0)'; });
    });
  }

  function initMotion() {
    if (reducedMotion || typeof window.gsap === 'undefined' || typeof window.ScrollTrigger === 'undefined') return;
    const { gsap, ScrollTrigger } = window;
    gsap.registerPlugin(ScrollTrigger);
    if (typeof window.Lenis !== 'undefined') {
      const lenis = new window.Lenis({ duration: 1.15, smoothWheel: true, touchMultiplier: 1.4 });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((time) => { lenis.raf(time * 1000); });
      gsap.ticker.lagSmoothing(0);
    }
    gsap.to('#scroll-progress', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: document.documentElement, start: 'top top', end: 'bottom bottom', scrub: true } });
    gsap.timeline({ defaults: { ease: 'power3.out' } })
      .from('.hero-stagger', { y: 26, opacity: 0, duration: 0.72, stagger: 0.08, clearProps: 'opacity,transform' })
      .from('.hero-rule', { scaleX: 0, duration: 0.65, clearProps: 'transform' }, '-=0.45')
      .from('.hero-reveal', { clipPath: 'inset(12% 0% 12% 0% round 220px 220px 24px 24px)', duration: 0.95, clearProps: 'clipPath' }, '-=0.7')
      .from('.hero-img-zoom', { scale: 1.12, duration: 1.1, clearProps: 'transform' }, '-=0.95')
      .from('.hero-float-card', { y: 20, opacity: 0, duration: 0.6, clearProps: 'opacity,transform' }, '-=0.5');

    const marqueeTrack = document.getElementById('marqueeTrack');
    if (marqueeTrack) {
      const mTween = gsap.to(marqueeTrack, { xPercent: -50, repeat: -1, duration: 24, ease: 'none' });
      ScrollTrigger.create({
        trigger: document.body, start: 'top top', end: 'bottom bottom',
        onUpdate: (self) => { gsap.to(mTween, { timeScale: 1 + Math.min(4.5, Math.abs(self.getVelocity()) / 420), duration: 0.25, overwrite: true }); }
      });
    }
    document.querySelectorAll('.section-title-wrap, .section-subtitle').forEach((el) => {
      gsap.from(el, { y: 28, opacity: 0, duration: 0.7, ease: 'power2.out', clearProps: 'opacity,transform', scrollTrigger: { trigger: el, start: 'top 86%', toggleActions: 'play none none reverse' } });
    });
    document.querySelectorAll('.scrub-reveal').forEach((f) => {
      gsap.from(f, { clipPath: 'inset(14% 0% 14% 0% round 24px)', duration: 0.9, ease: 'power3.out', clearProps: 'clipPath', scrollTrigger: { trigger: f, start: 'top 85%', toggleActions: 'play none none reverse' } });
    });
    document.querySelectorAll('.scrub-parallax').forEach((img) => {
      gsap.fromTo(img, { yPercent: -6, scale: 1.08 }, { yPercent: 6, scale: 1.0, ease: 'none', scrollTrigger: { trigger: img.closest('.reveal-frame'), start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    const processFill = document.getElementById('processLineFill');
    if (processFill) gsap.to(processFill, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.process-wrap', start: 'top 80%', end: 'bottom 60%', scrub: true } });
    document.querySelectorAll('.counter').forEach((el) => {
      const target = Number(el.getAttribute('data-target')) || 0;
      const obj = { val: 0 };
      gsap.to(obj, { val: target, duration: 1.1, ease: 'power2.out', onUpdate: () => { el.textContent = String(Math.round(obj.val)); }, scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    });
    [
      { s: '.services-grid .stagger-card', t: '.services-grid' },
      { s: '.craft-list .stagger-item', t: '.craft-list' },
      { s: '.process-grid .stagger-card', t: '.process-grid' },
      { s: '#orderForm .stagger-form', t: '#orderForm' },
      { s: '#faqList .stagger-item', t: '#faqList' }
    ].forEach(({ s, t }) => {
      const nodes = document.querySelectorAll(s);
      if (nodes.length) gsap.from(nodes, { y: 26, opacity: 0, duration: 0.65, stagger: 0.09, ease: 'power2.out', clearProps: 'opacity,transform', scrollTrigger: { trigger: t, start: 'top 85%', toggleActions: 'play none none reverse' } });
    });
    gsap.matchMedia().add('(min-width: 901px)', () => {
      gsap.to('.hero-parallax-card', { y: -24, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
      gsap.to('.desktop-counter-scrub', { y: -18, ease: 'none', scrollTrigger: { trigger: '#builder', start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  }

  syncSummary();
  initMotion();
})();

(() => {
  const CATALOG = {
    dogs: [
      { id: 'dog-spitz', tag: 'Хит салона', title: 'Стрижка шпица', desc: 'Вычесывание шерсти, купание, сушка и укладка, стрижка, подрезание когтей и чистка ушей.', priceLabel: '70–90 BYN', duration: '~90–120 мин', pricesBySize: { small: '70–80', medium: '80–90', large: 'от 90' } },
      { id: 'dog-york', tag: 'Комплекс + парфюм', title: 'Стрижка йорка', desc: 'Стрижка, купание в три этапа, подрезание когтей, чистка ушей и лёгкий парфюм.', priceLabel: '70–80 BYN', duration: '~90 мин', pricesBySize: { small: '70–80', medium: '75–80', large: '80' } },
      { id: 'dog-poodle', tag: 'Породный уход', title: 'Стрижка пуделя', desc: 'От 80 до 120 BYN в зависимости от размера питомца и выбранной стрижки.', priceLabel: '80–120 BYN', duration: '~100–130 мин', pricesBySize: { small: 'от 80', medium: '95–110', large: 'до 120' } },
      { id: 'dog-large', tag: 'Крупные породы', title: 'Вычесывание и купание крупных пород, экспресс-линька', desc: 'Глубокое вычёсывание подшёрстка, купание и сушка мощным компрессором.', priceLabel: '90–160 BYN', duration: '~120–150 мин', pricesBySize: { small: 'от 90', medium: '90–120', large: '120–160' } }
    ],
    cats: [
      { id: 'cat-short', tag: 'Короткая шерсть', title: 'Экспресс-линька для короткошерстных котов', desc: 'Вычесывание, купание с маской для лучшего отхождения шерсти, когти и уши.', priceLabel: '80–90 BYN', duration: '~75–90 мин', pricesBySize: { small: '80–90', medium: '80–90', large: '80–90' } },
      { id: 'cat-long', tag: 'Длинная шерсть', title: 'Экспресс-линька для длинношерстных котов', desc: 'Вычесывание в несколько этапов, удаление колтунов, купание, сушка, когти и уши.', priceLabel: '85–100 BYN', duration: '~90–110 мин', pricesBySize: { small: '85–100', medium: '85–100', large: '85–100' } },
      { id: 'cat-mainecoon', tag: 'Мейн-куны', title: 'Экспресс-линька для мейн-кунов', desc: 'Многоэтапное вычесывание, обезжиривающая маска, купание в 3 этапа, сушка, когти и уши.', priceLabel: '100–120 BYN', duration: '~110–130 мин', pricesBySize: { small: '100–120', medium: '100–120', large: '100–120' } }
    ],
    hygiene: [
      { id: 'hyg-claws', tag: 'Быстрый визит', title: 'Подрезание когтей', desc: 'Для собак до 8 кг — 10 BYN, более 8 кг — 15 BYN.', priceLabel: '10–15 BYN', duration: '~15 мин', pricesBySize: { small: '10', medium: '15', large: '15' } }
    ]
  };
  const ALL = [...CATALOG.dogs, ...CATALOG.cats, ...CATALOG.hygiene];
  const state = { tab: 'dogs', pet: 'dog', size: 'small', serviceId: 'dog-spitz' };

  const servicesGrid = document.getElementById('servicesGrid');
  const serviceSelect = document.getElementById('serviceSelect');
  const sizeGroup = document.getElementById('sizeGroup');
  const stepServiceLabel = document.getElementById('stepServiceLabel');
  const sumPet = document.getElementById('sumPet');
  const sumService = document.getElementById('sumService');
  const sumDuration = document.getElementById('sumDuration');
  const sumPrice = document.getElementById('sumPrice');
  const clientPhone = document.getElementById('clientPhone');
  const consentCheck = document.getElementById('consentCheck');
  const orderFeedback = document.getElementById('orderFeedback');

  function renderServices() {
    const items = CATALOG[state.tab] || [];
    servicesGrid.innerHTML = items.map((s) => `
      <article class="service-card spotlight-card">
        <div>
          <span class="service-tag">${s.tag}</span>
          <h3>${s.title}</h3>
          <p>${s.desc}</p>
        </div>
        <div class="service-meta">
          <span class="service-price">${s.priceLabel}</span>
          <button type="button" class="btn btn-secondary btn-sm pick-service" data-id="${s.id}">Выбрать</button>
        </div>
      </article>
    `).join('');
    bindSpotlightCards();
  }

  function populateSelect() {
    const opts = state.pet === 'cat' ? [...CATALOG.cats, ...CATALOG.hygiene] : [...CATALOG.dogs, ...CATALOG.hygiene];
    serviceSelect.innerHTML = opts.map((s) => `<option value="${s.id}">${s.title} (${s.priceLabel})</option>`).join('');
    if (!opts.some((s) => s.id === state.serviceId)) state.serviceId = opts[0].id;
    serviceSelect.value = state.serviceId;
  }

  function syncSummary() {
    const svc = ALL.find((s) => s.id === state.serviceId) || ALL[0];
    const sizeNames = { small: 'до 8 кг', medium: '8–20 кг', large: 'более 20 кг' };
    sumPet.textContent = state.pet === 'cat' ? 'Кошка' : `Собака (${sizeNames[state.size]})`;
    sumService.textContent = svc.title;
    sumDuration.textContent = svc.duration;
    sumPrice.textContent = svc.pricesBySize[state.pet === 'cat' ? 'small' : state.size];
  }

  function setPet(pet) {
    state.pet = pet;
    document.querySelectorAll('#petTypeChips .chip').forEach((c) => c.classList.toggle('active', c.getAttribute('data-pet') === pet));
    const isDog = pet === 'dog';
    sizeGroup.style.display = isDog ? 'block' : 'none';
    stepServiceLabel.textContent = isDog ? '3. Выберите услугу' : '2. Выберите услугу';
    populateSelect();
    syncSummary();
  }

  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach((b) => { b.classList.remove('active'); b.setAttribute('aria-selected', 'false'); });
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      state.tab = btn.getAttribute('data-category');
      renderServices();
    });
  });

  servicesGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('.pick-service');
    if (!btn) return;
    const id = btn.getAttribute('data-id');
    if (id.startsWith('cat-')) setPet('cat');
    else if (id.startsWith('dog-')) setPet('dog');
    state.serviceId = id;
    populateSelect();
    serviceSelect.value = id;
    syncSummary();
    document.getElementById('builder').scrollIntoView({ behavior: 'smooth' });
  });

  document.getElementById('petTypeChips').addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (chip) setPet(chip.getAttribute('data-pet'));
  });

  document.getElementById('petSizeChips').addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    state.size = chip.getAttribute('data-size');
    document.querySelectorAll('#petSizeChips .chip').forEach((c) => c.classList.toggle('active', c === chip));
    syncSummary();
  });

  serviceSelect.addEventListener('change', () => { state.serviceId = serviceSelect.value; syncSummary(); });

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
    const breed = document.getElementById('petBreed').value.trim();
    const digits = clientPhone.value.replace(/\D/g, '');
    if (!name) { orderFeedback.className = 'order-feedback show error'; orderFeedback.textContent = 'Пожалуйста, укажите ваше имя.'; return; }
    if (digits.length !== 12 || !digits.startsWith('375')) { orderFeedback.className = 'order-feedback show error'; orderFeedback.textContent = 'Введите телефон в формате +375 (XX) XXX-XX-XX.'; return; }
    if (!consentCheck.checked) { orderFeedback.className = 'order-feedback show error'; orderFeedback.textContent = 'Подтвердите согласие на обработку персональных данных (Закон РБ № 99-З).'; return; }
    const num = Math.floor(1000 + Math.random() * 9000);
    const note = window.SITE_CONFIG && window.SITE_CONFIG.demoMode ? ' Демо-режим: в боевом сайте заявка сразу приходит мастеру в Telegram.' : '';
    orderFeedback.className = 'order-feedback show';
    orderFeedback.innerHTML = `<strong>Заявка №${num} принята!</strong> ${name}, записали: ${sumService.textContent}${breed ? ` (${breed})` : ''}, ориентировочно ${sumPrice.textContent} BYN. Перезвоним на <strong>${clientPhone.value}</strong>.${note}`;
  });

  document.getElementById('faqList').addEventListener('click', (e) => {
    const trigger = e.target.closest('.faq-trigger');
    if (!trigger) return;
    const item = trigger.closest('.faq-item');
    trigger.setAttribute('aria-expanded', String(item.classList.toggle('open')));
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
  function bindSpotlightCards() {
    if (!canHover || reducedMotion) return;
    document.querySelectorAll('.spotlight-card').forEach((card) => {
      if (card.dataset.spotBound) return;
      card.dataset.spotBound = '1';
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
        card.style.setProperty('--my', `${e.clientY - rect.top}px`);
      });
    });
  }
  if (canHover && !reducedMotion) {
    document.querySelectorAll('.magnetic').forEach((btn) => {
      btn.addEventListener('mousemove', (e) => {
        const rect = btn.getBoundingClientRect();
        btn.style.transform = `translate3d(${((e.clientX - (rect.left + rect.width / 2)) * 0.16).toFixed(1)}px, ${((e.clientY - (rect.top + rect.height / 2)) * 0.2).toFixed(1)}px, 0)`;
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
      .from('.hero-reveal', { clipPath: 'inset(12% 0% 12% 0% round 22px)', duration: 0.95, clearProps: 'clipPath' }, '-=0.7')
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
      gsap.from(f, { clipPath: 'inset(14% 0% 14% 0% round 22px)', duration: 0.9, ease: 'power3.out', clearProps: 'clipPath', scrollTrigger: { trigger: f, start: 'top 85%', toggleActions: 'play none none reverse' } });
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

  renderServices();
  populateSelect();
  syncSummary();
  bindSpotlightCards();
  initMotion();
})();

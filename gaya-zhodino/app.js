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
    gsap.from('.oval-stage', { clipPath: 'inset(0 0 100% 0)', duration: 0.9, ease: 'power3.out' });
    if (isDesktop) {
      gsap.to('.oval-photo', {
        yPercent: -10, ease: 'none',
        scrollTrigger: { trigger: '.oval-stage', start: 'top bottom', end: 'bottom top', scrub: true }
      });
    }
    gsap.to('.thin-progress', {
      scaleX: 1, ease: 'none',
      scrollTrigger: { trigger: '.airy-steps', start: 'top 84%', end: 'bottom 70%', scrub: true }
    });
    const track = document.querySelector('.marquee-track');
    if (track) {
      let x = 0, boost = 0;
      ScrollTrigger.create({ onUpdate: (s) => { boost = Math.min(7, Math.abs(s.getVelocity()) / 360); } });
      gsap.ticker.add(() => {
        x -= 0.6 + boost; boost *= 0.92;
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

  // Tabbed service matrix
  const catalog = {
    hair: [
      { title: 'Женская и мужская стрижка', desc: 'Подбор формы по типу лица и укладка', price: 'от 25 BYN' },
      { title: 'Уход «Счастье для волос»', desc: 'Глубокое восстановление и блеск по длине', price: 'от 65 BYN' },
      { title: 'Окрашивание и тонирование', desc: 'Однотонное окрашивание и уход за цветом', price: 'от 75 BYN' },
      { title: 'Укладка и причёски', desc: 'Дневные, вечерние и торжественные образы', price: 'от 40 BYN' }
    ],
    nails: [
      { title: 'Маникюр + покрытие Shellac', desc: 'Комбинированный или классический уход', price: 'от 42 BYN' },
      { title: 'Наращивание ногтей', desc: 'Моделирование длины и аккуратной архитектуры', price: 'от 55 BYN' },
      { title: 'Укрепление биогелем', desc: 'Защита тонкой ногтевой пластины без утяжеления', price: 'от 45 BYN' },
      { title: 'Снятие и дизайн', desc: 'Бережное снятие покрытия и деликатный акцент', price: 'от 10 BYN' }
    ],
    pedicure: [
      { title: 'Классический / аппаратный педикюр', desc: 'Обработка стоп, пальцев и увлажняющий уход', price: 'от 45 BYN' },
      { title: 'Педикюр + Shellac', desc: 'Полная обработка и стойкое глянцевое покрытие', price: 'от 55 BYN' }
    ],
    wax: [
      { title: 'Депиляция деликатных зон', desc: 'Мягкие составы и успокаивающий уход после процедуры', price: 'от 25 BYN' },
      { title: 'Депиляция рук и ног', desc: 'Быстрая процедура с гладким результатом до 3 недель', price: 'от 30 BYN' }
    ]
  };
  const matrixEl = document.getElementById('tab-matrix');
  function renderTab(key) {
    matrixEl.innerHTML = catalog[key].map((item) => `
      <div class="matrix-row">
        <div><h3>${item.title}</h3><p>${item.desc}</p></div>
        <div class="matrix-price">${item.price}</div>
      </div>
    `).join('');
  }
  document.querySelector('.tabs-bar').addEventListener('click', (e) => {
    const btn = e.target.closest('.tab-btn');
    if (!btn) return;
    document.querySelectorAll('.tab-btn').forEach((b) => { b.classList.remove('active'); b.setAttribute('aria-selected', 'false'); });
    btn.classList.add('active');
    btn.setAttribute('aria-selected', 'true');
    renderTab(btn.dataset.tab);
  });
  renderTab('hair');

  // Visit Estimator
  const est = { price: 35, time: 60, name: 'Женская стрижка + укладка' };
  const totalEl = document.getElementById('gaya-total');
  const timeEl = document.getElementById('gaya-time');
  const sumEl = document.getElementById('gaya-summary');
  const noteInput = document.getElementById('lead-note');
  function updateEst() {
    let addPrice = 0, addMins = 0;
    document.querySelectorAll('.addon-cb:checked').forEach((cb) => {
      addPrice += Number(cb.value);
      addMins += Number(cb.dataset.mins);
    });
    totalEl.textContent = est.price + addPrice;
    timeEl.textContent = est.time + addMins;
    sumEl.textContent = est.name;
    if (noteInput) noteInput.value = `${est.name} (~${est.price + addPrice} BYN)`;
  }
  document.getElementById('est-main').addEventListener('click', (e) => {
    const btn = e.target.closest('.est-chip');
    if (!btn) return;
    document.querySelectorAll('.est-chip').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    est.price = Number(btn.dataset.price);
    est.time = Number(btn.dataset.time);
    est.name = btn.dataset.name;
    updateEst();
  });
  document.querySelectorAll('.addon-cb').forEach((cb) => cb.addEventListener('change', updateEst));
  updateEst();

  // FAQ
  document.querySelectorAll('.faq-trigger').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      const open = item.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(open));
      btn.querySelector('span:last-child').textContent = open ? '−' : '+';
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
      feedback.textContent = 'Введите номер в формате +375 (XX) XXX-XX-XX.';
      feedback.style.color = '#b91c1c';
      return;
    }
    feedback.textContent = 'Заявка принята (демо-режим). Для реальной записи позвоните +375 (29) 622-53-99.';
    feedback.style.color = '#15803d';
    form.reset();
    updateEst();
  });

  const modal = document.getElementById('privacy-modal');
  [document.getElementById('open-privacy'), document.getElementById('footer-privacy')].forEach((b) => {
    b && b.addEventListener('click', () => { modal.hidden = false; });
  });
  document.getElementById('close-privacy').addEventListener('click', () => { modal.hidden = true; });
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.hidden = true; });
});

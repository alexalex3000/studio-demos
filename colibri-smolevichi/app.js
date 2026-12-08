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
    if (isDesktop) gsap.to('.hero-img', { yPercent: -10, ease: 'none', scrollTrigger: { trigger: '.full-hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.scroll-fill', { backgroundSize: '100% 100%, 100% 100%', ease: 'none', scrollTrigger: { trigger: '.scroll-fill', start: 'top 85%', end: 'bottom 45%', scrub: true } });
  }
  const data = {
    hair: [
      { n: 'Женская / мужская стрижка', d: 'Подбор формы и укладка', p: 'от 25 BYN' },
      { n: 'Окрашивание волос', d: 'Однотонное и сложные техники', p: 'от 75 BYN' }
    ],
    nails: [
      { n: 'Маникюр с покрытием', d: 'Комбинированный уход и гель-лак', p: 'от 42 BYN' },
      { n: 'Наращивание ногтей', d: 'Моделирование длины и формы', p: 'от 55 BYN' }
    ],
    face: [
      { n: 'Коррекция бровей', d: 'Оформление и окрашивание', p: '25 BYN' },
      { n: 'Наращивание ресниц', d: 'Классика и объёмы', p: 'от 50 BYN' },
      { n: 'Уход за лицом', d: 'Косметологические процедуры', p: 'от 55 BYN' }
    ]
  };
  const listEl = document.getElementById('cb-list'), note = document.getElementById('lead-note');
  function render(k) {
    listEl.innerHTML = data[k].map((x) => `<button type="button" class="t-row" data-n="${x.n}"><div><h3>${x.n}</h3><p>${x.d}</p></div><strong>${x.p}</strong></button>`).join('');
  }
  document.querySelector('.tab-bar').addEventListener('click', (e) => {
    const t = e.target.closest('.tab'); if (!t) return;
    document.querySelectorAll('.tab').forEach((x) => { x.classList.remove('active'); x.setAttribute('aria-selected', 'false'); });
    t.classList.add('active'); t.setAttribute('aria-selected', 'true'); render(t.dataset.k);
  });
  listEl.addEventListener('click', (e) => {
    const r = e.target.closest('.t-row'); if (!r) return;
    if (note) note.value = r.dataset.n;
    document.getElementById('booking').scrollIntoView({ behavior: 'smooth' });
  });
  render('hair');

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
    if (ph.value.replace(/\D/g, '').length < 12) { fb.textContent = 'Введите номер +375 (XX) XXX-XX-XX.'; fb.style.color = '#f87171'; return; }
    fb.textContent = 'Заявка принята (демо-режим). Для записи звоните +375 (33) 363-98-15.'; fb.style.color = '#4ade80'; form.reset();
  });
  const modal = document.getElementById('privacy-modal');
  [document.getElementById('open-privacy'), document.getElementById('footer-privacy')].forEach((b) => b && b.addEventListener('click', () => { modal.hidden = false; }));
  document.getElementById('close-privacy').addEventListener('click', () => { modal.hidden = true; });
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.hidden = true; });
});

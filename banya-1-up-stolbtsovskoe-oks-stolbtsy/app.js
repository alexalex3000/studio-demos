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
    gsap.from('.hero-fade', { y: 18, opacity: 0, duration: 0.7, stagger: 0.08, delay: 0.16, ease: 'power3.out' });
    gsap.fromTo('.morph-frame', { scale: 0.94, borderRadius: '28px' }, {
      scale: 1, borderRadius: '10px', ease: 'none',
      scrollTrigger: { trigger: '.morph-frame', start: 'top 90%', end: 'center 45%', scrub: true }
    });
    gsap.to('.divider-line', { scaleX: 1, duration: 0.8, ease: 'power2.out', scrollTrigger: { trigger: '.manifesto', start: 'top 80%', toggleActions: 'play none none reverse' } });
    document.querySelectorAll('.counter').forEach((el) => {
      const target = Number(el.dataset.target);
      gsap.fromTo(el, { innerText: 0 }, { innerText: target, duration: 1.0, snap: { innerText: 1 }, scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
    });
    gsap.to('.scroll-fill', {
      backgroundSize: '100% 100%, 100% 100%', ease: 'none',
      scrollTrigger: { trigger: '.scroll-fill', start: 'top 85%', end: 'bottom 45%', scrub: true }
    });
    ScrollTrigger.batch('.batch-grid .card', {
      start: 'top 86%',
      onEnter: (els) => gsap.fromTo(els, { y: 26, scale: 0.97 }, { y: 0, scale: 1, duration: 0.6, stagger: 0.09, ease: 'power3.out' })
    });
    const m1 = document.querySelector('.m1'), m2 = document.querySelector('.m2'), band = document.querySelector('.dual-m');
    if (m1 && m2) {
      let lx = 0, rx = -300, b = 0, skew = 0;
      ScrollTrigger.create({ onUpdate: (s) => { const v = s.getVelocity(); b = Math.min(8, Math.abs(v) / 320); if (isDesktop) skew = Math.max(-2.5, Math.min(2.5, v / 450)); } });
      gsap.ticker.add(() => {
        lx -= 0.7 + b; rx += 0.55 + b * 0.8; b *= 0.92; skew *= 0.88;
        if (Math.abs(lx) >= m1.scrollWidth / 2) lx = 0;
        if (rx >= 0) rx = -m2.scrollWidth / 2;
        m1.style.transform = `translate3d(${lx}px,0,0)`; m2.style.transform = `translate3d(${rx}px,0,0)`;
        if (band && isDesktop) band.style.transform = `skewY(${skew}deg)`;
      });
    }
  }
  if (isDesktop && !reduced) {
    document.querySelectorAll('[data-tilt]').forEach((c) => {
      c.addEventListener('mousemove', (e) => {
        const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
        c.style.transform = `rotateX(${((y / r.height) - 0.5) * -9}deg) rotateY(${((x / r.width) - 0.5) * 9}deg) translateY(-4px)`;
        c.style.setProperty('--gx', `${x}px`); c.style.setProperty('--gy', `${y}px`);
      });
      c.addEventListener('mouseleave', () => { c.style.transform = ''; });
    });
    document.querySelectorAll('.magnetic').forEach((btn) => {
      btn.addEventListener('mousemove', (e) => {
        const r = btn.getBoundingClientRect();
        btn.style.transform = `translate(${(e.clientX - (r.left + r.width / 2)) * 0.18}px, ${(e.clientY - (r.top + r.height / 2)) * 0.18}px)`;
      });
      btn.addEventListener('mouseleave', () => { btn.style.transform = ''; });
    });
  }
  const rg = document.getElementById('bn-g'), gv = document.getElementById('bn-g-val'), tot = document.getElementById('bn-tot'), desc = document.getElementById('bn-desc'), cb = document.getElementById('bn-ven'), note = document.getElementById('lead-note');
  function upd() {
    const g = Number(rg.value); gv.textContent = g;
    tot.textContent = g * (12 + (cb.checked ? 8 : 0));
    const txt = `${g} чел.${cb.checked ? ' + веник' : ''}`; desc.textContent = txt; if (note) note.value = txt;
  }
  rg.addEventListener('input', upd); cb.addEventListener('change', upd); upd();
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
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const nm = document.getElementById('lead-name').value.trim();
    const consent = document.getElementById('lead-consent');
    if (!nm) { fb.textContent = 'Укажите ваше имя.'; fb.style.color = '#b91c1c'; return; }
    if (ph.value.replace(/\D/g, '').length < 12) { fb.textContent = 'Введите номер +375 (XX) XXX-XX-XX.'; fb.style.color = '#b91c1c'; return; }
    if (consent && !consent.checked) { fb.textContent = 'Подтвердите согласие по Закону РБ № 99-З.'; fb.style.color = '#b91c1c'; return; }
    if (window.SITE_CONFIG && window.SITE_CONFIG.demoMode === false) {
      try {
        const res = await fetch('./lead.php', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: nm, phone: ph.value, note: note ? note.value : '' })
        });
        const data = await res.json();
        if (!res.ok || !data.ok) throw new Error(data.error || 'Ошибка отправки');
        fb.textContent = 'Заявка отправлена! Ожидайте звонка.'; fb.style.color = '#15803d'; form.reset(); upd();
      } catch (err) {
        fb.textContent = 'Не удалось отправить форму. Позвоните +375 (25) 508-07-96.'; fb.style.color = '#b91c1c';
      }
      return;
    }
    fb.textContent = 'Запрос принят (демо-режим). Для уточнения графика звоните +375 (25) 508-07-96.'; fb.style.color = '#15803d'; form.reset(); upd();
  });
  const modal = document.getElementById('privacy-modal');
  [document.getElementById('open-privacy'), document.getElementById('footer-privacy')].forEach((b) => b && b.addEventListener('click', () => { modal.hidden = false; }));
  document.getElementById('close-privacy').addEventListener('click', () => { modal.hidden = true; });
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.hidden = true; });
});

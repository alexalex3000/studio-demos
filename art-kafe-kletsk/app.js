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
    gsap.from('.curtain', { clipPath: 'inset(0 0 100% 0)', duration: 0.95, ease: 'power4.out' });
    gsap.from('.hero-img', { scale: 1.12, duration: 1.15, ease: 'power3.out' });
    if (isDesktop) gsap.to('.hero-img', { yPercent: -10, ease: 'none', scrollTrigger: { trigger: '.curtain', start: 'top bottom', end: 'bottom top', scrub: true } });
    document.querySelectorAll('.draw-p').forEach((p) => {
      const len = p.getTotalLength(); p.style.strokeDasharray = len; p.style.strokeDashoffset = len;
      gsap.to(p, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: p.closest('section'), start: 'top 80%', end: 'center 58%', scrub: true } });
    });
    const mL = document.querySelector('.m-l'), mR = document.querySelector('.m-r');
    if (mL && mR) {
      let lx = 0, rx = -300, b = 0;
      ScrollTrigger.create({ onUpdate: (s) => { b = Math.min(8, Math.abs(s.getVelocity()) / 320); } });
      gsap.ticker.add(() => {
        lx -= 0.7 + b; rx += 0.55 + b * 0.8; b *= 0.92;
        if (Math.abs(lx) >= mL.scrollWidth / 2) lx = 0;
        if (rx >= 0) rx = -mR.scrollWidth / 2;
        mL.style.transform = `translate3d(${lx}px,0,0)`; mR.style.transform = `translate3d(${rx}px,0,0)`;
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
  const ak = { price: 18, name: 'Большая пицца', qty: 2 };
  const range = document.getElementById('ak-qty'), val = document.getElementById('ak-qty-val'), tot = document.getElementById('ak-total'), desc = document.getElementById('ak-desc'), cb = document.getElementById('ak-drinks'), note = document.getElementById('lead-note');
  function upd() {
    const t = Math.round((ak.price + (cb.checked ? 7 : 0)) * ak.qty);
    tot.textContent = t; const txt = `${ak.name} · ${ak.qty} шт.${cb.checked ? ' · +напитки' : ''}`;
    desc.textContent = txt; if (note) note.value = txt;
  }
  document.getElementById('ak-main').addEventListener('click', (e) => {
    const b = e.target.closest('.pill'); if (!b) return;
    document.querySelectorAll('#ak-main .pill').forEach((x) => x.classList.remove('active'));
    b.classList.add('active'); ak.price = Number(b.dataset.price); ak.name = b.dataset.name; upd();
  });
  range.addEventListener('input', () => { ak.qty = Number(range.value); val.textContent = ak.qty; upd(); });
  cb.addEventListener('change', upd); upd();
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
    if (ph.value.replace(/\D/g, '').length < 12) { fb.textContent = 'Введите номер +375 (XX) XXX-XX-XX.'; fb.style.color = '#b91c1c'; return; }
    fb.textContent = 'Заявка принята (демо-режим). Для заказа звоните +375 (17) 936-44-99.'; fb.style.color = '#15803d'; form.reset(); upd();
  });
  const modal = document.getElementById('privacy-modal');
  [document.getElementById('open-privacy'), document.getElementById('footer-privacy')].forEach((b) => b && b.addEventListener('click', () => { modal.hidden = false; }));
  document.getElementById('close-privacy').addEventListener('click', () => { modal.hidden = true; });
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.hidden = true; });
});

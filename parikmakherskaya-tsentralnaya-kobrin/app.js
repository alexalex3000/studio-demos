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
    gsap.fromTo('.morph-frame', { scale: 0.95, borderRadius: '28px' }, { scale: 1, borderRadius: '0px', ease: 'none', scrollTrigger: { trigger: '.morph-frame', start: 'top 90%', end: 'center 45%', scrub: true } });
    if (isDesktop) gsap.to('.hero-img', { yPercent: -10, ease: 'none', scrollTrigger: { trigger: '.morph-frame', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.to('.divider-line', { scaleX: 1, duration: 0.8, scrollTrigger: { trigger: '.quote-sec', start: 'top 80%', toggleActions: 'play none none reverse' } });
    gsap.to('.scroll-fill', { backgroundSize: '100% 100%, 100% 100%', ease: 'none', scrollTrigger: { trigger: '.scroll-fill', start: 'top 85%', end: 'bottom 45%', scrub: true } });
    ScrollTrigger.batch('.ledger-row', { start: 'top 88%', onEnter: (els) => gsap.fromTo(els, { y: 18 }, { y: 0, duration: 0.45, stagger: 0.06 }) });
  }
  const pick = document.getElementById('ck-pick'), note = document.getElementById('lead-note');
  document.getElementById('ck-list').addEventListener('click', (e) => {
    const r = e.target.closest('.ledger-row'); if (!r) return;
    document.querySelectorAll('.ledger-row').forEach((x) => x.classList.remove('active'));
    r.classList.add('active'); pick.textContent = `${r.dataset.n} · ${r.dataset.p} BYN`; if (note) note.value = r.dataset.n;
  });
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
    fb.textContent = 'Заявка принята (демо-режим). Для записи звоните +375 (29) 725-53-93.'; fb.style.color = '#15803d'; form.reset();
  });
  const modal = document.getElementById('privacy-modal');
  [document.getElementById('open-privacy'), document.getElementById('footer-privacy')].forEach((b) => b && b.addEventListener('click', () => { modal.hidden = false; }));
  document.getElementById('close-privacy').addEventListener('click', () => { modal.hidden = true; });
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.hidden = true; });
});

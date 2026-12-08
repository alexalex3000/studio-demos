document.addEventListener('DOMContentLoaded', () => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (window.Lenis && window.gsap && window.ScrollTrigger && !reduced) {
    gsap.registerPlugin(ScrollTrigger);
    const lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    gsap.to('#scroll-progress', { width: '100%', ease: 'none', scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: true } });
    gsap.from('.w-in', { yPercent: 115, duration: 0.85, stagger: 0.08, ease: 'power4.out' });
    gsap.fromTo('.morph-frame', { scale: 0.94, borderRadius: '26px' }, { scale: 1, borderRadius: '10px', ease: 'none', scrollTrigger: { trigger: '.morph-frame', start: 'top 90%', end: 'center 45%', scrub: true } });
    gsap.to('.scroll-fill-dark', { backgroundSize: '100% 100%, 100% 100%', ease: 'none', scrollTrigger: { trigger: '.scroll-fill-dark', start: 'top 85%', end: 'bottom 45%', scrub: true } });
    ScrollTrigger.batch('.story-row', { start: 'top 86%', onEnter: (els) => gsap.fromTo(els, { y: 20 }, { y: 0, duration: 0.5, stagger: 0.08 }) });
  }
  const bk = { p: 12, n: 'Общее парильное отделение', q: 2 };
  const rg = document.getElementById('bk-q'), qv = document.getElementById('bk-q-val'), tot = document.getElementById('bk-tot'), desc = document.getElementById('bk-desc'), note = document.getElementById('lead-note');
  function upd() {
    tot.textContent = bk.p * bk.q; const txt = `${bk.n} · ${bk.q}`; desc.textContent = txt; if (note) note.value = txt;
  }
  document.getElementById('bk-t').addEventListener('click', (e) => {
    const b = e.target.closest('.pill'); if (!b) return;
    document.querySelectorAll('#bk-t .pill').forEach((x) => x.classList.remove('active'));
    b.classList.add('active'); bk.p = Number(b.dataset.p); bk.n = b.dataset.n; upd();
  });
  rg.addEventListener('input', () => { bk.q = Number(rg.value); qv.textContent = bk.q; upd(); }); upd();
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
    fb.textContent = 'Запрос принят (демо-режим). Для уточнения графика звоните +375 (17) 955-54-16.'; fb.style.color = '#15803d'; form.reset(); upd();
  });
  const modal = document.getElementById('privacy-modal');
  [document.getElementById('open-privacy'), document.getElementById('footer-privacy')].forEach((b) => b && b.addEventListener('click', () => { modal.hidden = false; }));
  document.getElementById('close-privacy').addEventListener('click', () => { modal.hidden = true; });
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.hidden = true; });
});

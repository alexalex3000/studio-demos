(function () {
  'use strict';

  var cfg = window.SITE_CONFIG || {};
  var builder = cfg.builder || { formats: [], packaging: [] };

  var state = {
    formatId: (builder.formats[0] && builder.formats[0].id) || 'gift-box',
    qty: (builder.formats[0] && builder.formats[0].defaultQty) || 2,
    packIds: [],
    displayedTotal: 56
  };

  var lenisInstance = null;
  var priceRaf = null;

  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function formatByn(num) {
    return String(Math.round(num)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' BYN';
  }

  function animateTotal(el, target) {
    if (!el) return;
    if (priceRaf) cancelAnimationFrame(priceRaf);

    if (prefersReducedMotion()) {
      state.displayedTotal = target;
      el.textContent = formatByn(target);
      return;
    }

    var start = state.displayedTotal;
    var t0 = null;
    var duration = 360;

    function tick(now) {
      if (!t0) t0 = now;
      var p = Math.min(1, (now - t0) / duration);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = formatByn(start + (target - start) * eased);
      if (p < 1) {
        priceRaf = requestAnimationFrame(tick);
      } else {
        state.displayedTotal = target;
      }
    }

    priceRaf = requestAnimationFrame(tick);
  }

  function animateTextValue(el) {
    if (!el || prefersReducedMotion() || !window.gsap) return;
    var finalText = el.getAttribute('data-final-text') || el.textContent.trim();
    el.setAttribute('data-final-text', finalText);
    var match = finalText.match(/^([^0-9]*)([\d\s]+)(.*)$/);
    if (!match) return;
    var rawNum = parseInt(match[2].replace(/\s+/g, ''), 10);
    if (isNaN(rawNum) || rawNum <= 0) return;

    var obj = { val: 0 };
    window.gsap.to(obj, {
      val: rawNum,
      duration: 0.7,
      ease: 'power2.out',
      onUpdate: function () {
        el.textContent = match[1] + String(Math.round(obj.val)) + match[3];
      },
      onComplete: function () {
        el.textContent = finalText;
      }
    });
  }

  function formatRbPhone(rawValue) {
    var digits = String(rawValue || '').replace(/\D/g, '');
    if (!digits) return '';
    if (digits.indexOf('375375') === 0) digits = digits.slice(3);
    else if (digits.indexOf('80') === 0 && digits.length >= 10) digits = '375' + digits.slice(2);
    else if (digits.indexOf('375') !== 0) {
      if (digits === '3' || digits === '37' || digits === '8') return digits;
      digits = '375' + digits;
    }

    digits = digits.slice(0, 12);
    var rest = digits.indexOf('375') === 0 ? digits.slice(3) : digits;
    var out = '+375';
    if (rest.length > 0) out += ' (' + rest.slice(0, 2);
    if (rest.length >= 2) out += ')';
    if (rest.length > 2) out += ' ' + rest.slice(2, 5);
    if (rest.length > 5) out += '-' + rest.slice(5, 7);
    if (rest.length > 7) out += '-' + rest.slice(7, 9);
    return out;
  }

  function isValidRbPhone(value) {
    var digits = String(value || '').replace(/\D/g, '');
    return /^375\d{9}$/.test(digits);
  }

  function initScrollProgress() {
    var bar = document.getElementById('scroll-progress');
    if (!bar) return;
    function update() {
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      var pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
      bar.style.width = pct.toFixed(2) + '%';
    }
    window.addEventListener('scroll', update, { passive: true });
    update();
  }

  function initSmoothScroll() {
    if (prefersReducedMotion()) return;
    if (window.Lenis && window.gsap) {
      lenisInstance = new window.Lenis({
        duration: 1.15,
        easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
        smoothWheel: true
      });
      if (window.ScrollTrigger) lenisInstance.on('scroll', window.ScrollTrigger.update);
      window.gsap.ticker.add(function (time) { lenisInstance.raf(time * 1000); });
      window.gsap.ticker.lagSmoothing(0);

      document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
        anchor.addEventListener('click', function (e) {
          var id = anchor.getAttribute('href');
          if (!id || id === '#') return;
          var target = document.querySelector(id);
          if (target) {
            e.preventDefault();
            lenisInstance.scrollTo(target, { offset: -76 });
          }
        });
      });
    }
  }

  function initMobileMenu() {
    var btn = document.getElementById('menu-toggle');
    var drawer = document.getElementById('mobile-drawer');
    if (!btn || !drawer) return;
    btn.addEventListener('click', function () {
      var opened = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', opened ? 'false' : 'true');
      drawer.hidden = opened;
    });
    drawer.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        btn.setAttribute('aria-expanded', 'false');
        drawer.hidden = true;
      });
    });
  }

  function getFormat() {
    return builder.formats.find(function (f) { return f.id === state.formatId; }) || builder.formats[0];
  }

  function updateReceipt() {
    var fmt = getFormat();
    if (!fmt) return null;

    var extras = 0;
    var packNames = [];
    builder.packaging.forEach(function (p) {
      if (p.price === 0 || state.packIds.indexOf(p.id) !== -1) {
        if (p.price > 0) {
          extras += p.price;
          packNames.push(p.label);
        }
      }
    });

    var total = Math.round(fmt.unitPrice * state.qty + extras);

    var elFmt = document.getElementById('receipt-format');
    var elQty = document.getElementById('receipt-qty');
    var elPack = document.getElementById('receipt-pack');
    var elNote = document.getElementById('receipt-note');
    var elDays = document.getElementById('receipt-days');
    var elTotal = document.getElementById('receipt-total');
    var elBadge = document.getElementById('builder-qty-val');
    var elUnit = document.getElementById('builder-unit');

    if (elFmt) elFmt.textContent = fmt.label;
    if (elQty) elQty.textContent = state.qty + ' ' + fmt.unitName;
    if (elPack) elPack.textContent = packNames.length ? packNames.join(', ') : 'Крафт-коробка с окном и лентой';
    if (elNote) elNote.textContent = fmt.note;
    if (elDays) elDays.textContent = state.packIds.indexOf('rush') !== -1 ? '48 часов (срочно)' : fmt.leadDays;
    if (elBadge) elBadge.textContent = String(state.qty);
    if (elUnit) elUnit.textContent = fmt.unitName;

    animateTotal(elTotal, total);
    return { fmt: fmt, total: total, packNames: packNames };
  }

  function renderBuilder() {
    var fmtWrap = document.getElementById('builder-formats');
    var packWrap = document.getElementById('builder-packs');
    var range = document.getElementById('builder-qty-range');
    if (!fmtWrap || !packWrap) return;

    var activeFmt = getFormat();
    if (range && activeFmt) {
      range.min = activeFmt.minQty;
      range.max = activeFmt.maxQty;
      range.step = activeFmt.step;
      range.value = state.qty;
    }

    fmtWrap.innerHTML = '';
    builder.formats.forEach(function (fmt) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'format-btn' + (fmt.id === state.formatId ? ' is-active' : '');
      var s = document.createElement('strong');
      s.textContent = fmt.label;
      var sp = document.createElement('span');
      sp.textContent = fmt.unitPrice + ' BYN / ' + fmt.unitName + ' · ' + fmt.leadDays;
      btn.appendChild(s);
      btn.appendChild(sp);
      btn.addEventListener('click', function () {
        state.formatId = fmt.id;
        state.qty = fmt.defaultQty;
        renderBuilder();
      });
      fmtWrap.appendChild(btn);
    });

    packWrap.innerHTML = '';
    builder.packaging.forEach(function (p) {
      if (p.price === 0) return;
      var lbl = document.createElement('label');
      lbl.className = 'pack-item';
      var left = document.createElement('span');
      left.className = 'pack-left';
      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = state.packIds.indexOf(p.id) !== -1;
      cb.addEventListener('change', function () {
        if (cb.checked) state.packIds.push(p.id);
        else state.packIds = state.packIds.filter(function (id) { return id !== p.id; });
        updateReceipt();
      });
      var txt = document.createElement('span');
      txt.textContent = p.label;
      left.appendChild(cb);
      left.appendChild(txt);

      var pr = document.createElement('strong');
      pr.textContent = '+' + p.price + ' BYN';
      lbl.appendChild(left);
      lbl.appendChild(pr);
      packWrap.appendChild(lbl);
    });

    updateReceipt();
  }

  function initBuilderEvents() {
    var range = document.getElementById('builder-qty-range');
    var minus = document.getElementById('qty-minus');
    var plus = document.getElementById('qty-plus');
    var applyBtn = document.getElementById('apply-box-btn');

    if (range) {
      range.addEventListener('input', function () {
        state.qty = Number(range.value);
        updateReceipt();
      });
    }
    if (minus) {
      minus.addEventListener('click', function () {
        var fmt = getFormat();
        state.qty = Math.max(fmt.minQty, state.qty - fmt.step);
        if (range) range.value = state.qty;
        updateReceipt();
      });
    }
    if (plus) {
      plus.addEventListener('click', function () {
        var fmt = getFormat();
        state.qty = Math.min(fmt.maxQty, state.qty + fmt.step);
        if (range) range.value = state.qty;
        updateReceipt();
      });
    }
    if (applyBtn) {
      applyBtn.addEventListener('click', function () {
        var res = updateReceipt();
        var serviceInput = document.getElementById('lead-service');
        var formSec = document.getElementById('lead-form-section');
        if (serviceInput && res) {
          serviceInput.value = res.fmt.label + ' (' + state.qty + ' ' + res.fmt.unitName + ') — ~' + res.total + ' BYN';
        }
        if (formSec) {
          if (lenisInstance) lenisInstance.scrollTo(formSec, { offset: -76 });
          else formSec.scrollIntoView({ behavior: 'smooth' });
        }
      });
    }
  }

  function renderTastingAndFaqs() {
    var tastingWrap = document.getElementById('tasting-list');
    if (tastingWrap) {
      tastingWrap.innerHTML = '';
      (cfg.tastingNotes || []).forEach(function (note) {
        var row = document.createElement('article');
        row.className = 'tasting-item';
        row.innerHTML = '<span class="tasting-idx">' + note.index + '</span><div><h3>' + note.title + '</h3><p>' + note.desc + '</p></div>';
        tastingWrap.appendChild(row);
      });
    }

    var faqWrap = document.getElementById('faq-list');
    if (faqWrap) {
      faqWrap.innerHTML = '';
      (cfg.faqs || []).forEach(function (item, idx) {
        var art = document.createElement('article');
        art.className = 'faq-item' + (idx === 0 ? ' is-open' : '');
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'faq-btn';
        btn.setAttribute('aria-expanded', idx === 0 ? 'true' : 'false');
        btn.innerHTML = '<span>' + item.q + '</span><span>+</span>';
        var panel = document.createElement('div');
        panel.className = 'faq-panel';
        panel.textContent = item.a;
        btn.addEventListener('click', function () {
          var open = btn.getAttribute('aria-expanded') === 'true';
          btn.setAttribute('aria-expanded', open ? 'false' : 'true');
          art.classList.toggle('is-open', !open);
        });
        art.appendChild(btn);
        art.appendChild(panel);
        faqWrap.appendChild(art);
      });
    }
  }

  function initFormsAndModal() {
    document.querySelectorAll('[data-phone-rb]').forEach(function (input) {
      input.addEventListener('focus', function () { if (!input.value) input.value = '+375 ('; });
      input.addEventListener('blur', function () {
        if (input.value.replace(/\D/g, '').length <= 3) input.value = '';
      });
      input.addEventListener('input', function () { input.value = formatRbPhone(input.value); });
    });

    var modal = document.getElementById('privacy-modal');
    if (modal) {
      function openModal() {
        modal.hidden = false;
        document.body.style.overflow = 'hidden';
        if (lenisInstance) lenisInstance.stop();
      }
      function closeModal() {
        modal.hidden = true;
        document.body.style.overflow = '';
        if (lenisInstance) lenisInstance.start();
      }
      document.querySelectorAll('[data-open-privacy]').forEach(function (b) { b.addEventListener('click', openModal); });
      modal.querySelectorAll('[data-close-privacy]').forEach(function (b) { b.addEventListener('click', closeModal); });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && !modal.hidden) closeModal();
      });
    }

    var form = document.getElementById('lead-form');
    var statusEl = document.getElementById('lead-form-status');
    if (!form) return;

    function setStatus(txt, type) {
      if (!statusEl) return;
      statusEl.textContent = txt;
      statusEl.className = 'ws-form-status' + (type ? ' is-' + type : '');
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var honeypot = form.querySelector('[name="website"]');
      if (honeypot && honeypot.value.trim()) return;

      var nameEl = form.querySelector('[name="name"]');
      var phoneEl = form.querySelector('[name="phone"]');
      var consentEl = form.querySelector('[name="consent"]');

      if (!nameEl || nameEl.value.trim().length < 2) {
        setStatus('Укажите ваше имя (минимум 2 символа).', 'error');
        if (nameEl) nameEl.focus();
        return;
      }
      if (!phoneEl || !isValidRbPhone(phoneEl.value)) {
        setStatus('Введите корректный номер РБ в формате +375 (XX) XXX-XX-XX.', 'error');
        phoneEl.focus();
        return;
      }
      if (consentEl && !consentEl.checked) {
        setStatus('Подтвердите согласие на обработку персональных данных (Закон РБ № 99-З).', 'error');
        consentEl.focus();
        return;
      }

      setStatus(
        'Демо-режим: заказ для пряничной «Сделай кусь!» проверен! В рабочей версии сайта он сразу отправляется мастеру.',
        'success'
      );
      form.reset();
    });
  }

  function initSpotlightAndMagnetics() {
    if (prefersReducedMotion()) return;
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return;

    document.querySelectorAll('.spotlight-card').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', (e.clientX - rect.left) + 'px');
        card.style.setProperty('--my', (e.clientY - rect.top) + 'px');
      });
    });

    if (window.gsap) {
      document.querySelectorAll('.btn-magnetic').forEach(function (btn) {
        btn.addEventListener('pointermove', function (e) {
          var rect = btn.getBoundingClientRect();
          var x = (e.clientX - rect.left - rect.width / 2) * 0.16;
          var y = (e.clientY - rect.top - rect.height / 2) * 0.22;
          window.gsap.to(btn, { x: x, y: y, duration: 0.28, ease: 'power2.out' });
        });
        btn.addEventListener('pointerleave', function () {
          window.gsap.to(btn, { x: 0, y: 0, duration: 0.45, ease: 'elastic.out(1, 0.5)' });
        });
      });
    }
  }

  function initMotion() {
    if (!window.gsap || prefersReducedMotion()) return;
    var gsap = window.gsap;
    var ST = window.ScrollTrigger;
    if (ST) gsap.registerPlugin(ST);

    var heroTl = gsap.timeline({ defaults: { ease: 'power4.out' } });
    heroTl
      .from('.hero-top-meta > span:first-child', { y: -14, opacity: 0, duration: 0.5, clearProps: 'all' })
      .from('.meta-line', { scaleX: 0, transformOrigin: 'left center', duration: 0.8, clearProps: 'all' }, '-=0.35')
      .from('.hero-title', { y: 42, opacity: 0, duration: 0.9, clearProps: 'all' }, '-=0.55')
      .from('.hero-lead, .hero-actions', { y: 24, opacity: 0, duration: 0.65, stagger: 0.1, clearProps: 'all' }, '-=0.55')
      .from('.hero-art-svg', {
        clipPath: 'inset(100% 0% 0% 0%)',
        scale: 1.08,
        duration: 1.0,
        ease: 'power4.inOut',
        clearProps: 'all'
      }, '-=0.8');

    document.querySelectorAll('.sig-num').forEach(animateTextValue);

    var marqueeTrack = document.querySelector('.marquee-track');
    var marqueeTween = null;
    if (marqueeTrack) {
      marqueeTrack.style.animation = 'none';
      marqueeTween = gsap.to(marqueeTrack, { xPercent: -50, duration: 26, ease: 'none', repeat: -1 });
    }

    if (!ST) return;

    gsap.to('.hero-art-svg', {
      scale: 1.05,
      ease: 'none',
      scrollTrigger: { trigger: '.hero-editorial', start: 'top top', end: 'bottom top', scrub: true }
    });

    if (marqueeTween) {
      ST.create({
        onUpdate: function (self) {
          var boost = 1 + Math.min(3.5, Math.abs(self.getVelocity()) / 450);
          gsap.to(marqueeTween, { timeScale: boost, duration: 0.25, overwrite: true });
          gsap.to(marqueeTween, { timeScale: 1, duration: 0.9, delay: 0.15, overwrite: 'auto' });
        }
      });
    }

    document.querySelectorAll('.section').forEach(function (sec) {
      var eye = sec.querySelector('.eyebrow-serif');
      var title = sec.querySelector('.section-title');
      var lead = sec.querySelector('.section-lead, .contact-lead');
      var tl = gsap.timeline({
        scrollTrigger: { trigger: sec, start: 'top 86%', toggleActions: 'play none none reverse' }
      });
      if (eye) tl.from(eye, { x: -24, opacity: 0, duration: 0.45, ease: 'power3.out', clearProps: 'all' });
      if (title) tl.from(title, { y: 34, opacity: 0, duration: 0.7, ease: 'power3.out', clearProps: 'all' }, '-=0.3');
      if (lead) tl.from(lead, { y: 20, opacity: 0, duration: 0.55, ease: 'power3.out', clearProps: 'all' }, '-=0.4');
    });

    gsap.from('.craft-visual', {
      clipPath: 'inset(0% 100% 0% 0%)',
      opacity: 0,
      duration: 0.95,
      ease: 'power4.inOut',
      clearProps: 'all',
      scrollTrigger: { trigger: '.craft-visual', start: 'top 88%', toggleActions: 'play none none reverse' }
    });

    gsap.from('.builder-receipt', {
      x: 34,
      opacity: 0,
      duration: 0.75,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.builder-receipt', start: 'top 88%', toggleActions: 'play none none reverse' }
    });

    gsap.fromTo('#process-line-fill', { scaleX: 0 }, {
      scaleX: 1,
      ease: 'none',
      scrollTrigger: { trigger: '#process-track', start: 'top 82%', end: 'bottom 45%', scrub: true }
    });

    gsap.from('.process-step', {
      y: 32,
      opacity: 0,
      duration: 0.6,
      stagger: 0.1,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '#process-track', start: 'top 88%', toggleActions: 'play none none reverse' }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initScrollProgress();
    initSmoothScroll();
    initMobileMenu();
    renderBuilder();
    initBuilderEvents();
    renderTastingAndFaqs();
    initFormsAndModal();
    initSpotlightAndMagnetics();
    initMotion();
  });
})();

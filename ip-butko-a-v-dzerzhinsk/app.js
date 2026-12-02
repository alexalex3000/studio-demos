(function () {
  'use strict';

  var cfg = window.SITE_CONFIG || {};
  var estCfg = cfg.estimator || { devices: [] };
  var ledgerItems = cfg.priceLedger || [];

  var firstDevice = estCfg.devices[0] || { id: 'tv', symptoms: [] };
  var firstSym = firstDevice.symptoms[0] || { id: 'tv-backlight', min: 95, max: 165 };

  var state = {
    deviceId: firstDevice.id,
    symptomId: firstSym.id,
    displayedMin: firstSym.min,
    displayedMax: firstSym.max
  };

  var rangeRaf = null;
  var lenisInstance = null;

  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function animateRange(el, targetMin, targetMax) {
    if (!el) return;
    if (rangeRaf) cancelAnimationFrame(rangeRaf);

    if (prefersReducedMotion()) {
      state.displayedMin = targetMin;
      state.displayedMax = targetMax;
      el.textContent = Math.round(targetMin) + ' – ' + Math.round(targetMax) + ' BYN';
      return;
    }

    var startMin = state.displayedMin;
    var startMax = state.displayedMax;
    var startTime = null;
    var duration = 380;

    function tick(now) {
      if (!startTime) startTime = now;
      var progress = Math.min(1, (now - startTime) / duration);
      var eased = 1 - Math.pow(1 - progress, 3);
      var curMin = startMin + (targetMin - startMin) * eased;
      var curMax = startMax + (targetMax - startMax) * eased;
      el.textContent = Math.round(curMin) + ' – ' + Math.round(curMax) + ' BYN';
      if (progress < 1) {
        rangeRaf = requestAnimationFrame(tick);
      } else {
        state.displayedMin = targetMin;
        state.displayedMax = targetMax;
      }
    }

    rangeRaf = requestAnimationFrame(tick);
  }

  function animateTextValue(el) {
    if (!el || prefersReducedMotion() || !window.gsap) return;
    var finalText = el.getAttribute('data-final-text') || el.textContent.trim();
    el.setAttribute('data-final-text', finalText);

    var match = finalText.match(/^([^0-9]*)(\d+(?:[.,]\d+)?)(.*)$/);
    if (!match) return;

    var prefix = match[1];
    var rawNum = match[2].replace(',', '.');
    var target = parseFloat(rawNum);
    if (isNaN(target) || target < 0) return;

    var obj = { val: 0 };
    if (el._countTween) el._countTween.kill();
    el._countTween = window.gsap.to(obj, {
      val: target,
      duration: 0.7,
      ease: 'power2.out',
      onUpdate: function () {
        el.textContent = prefix + Math.round(obj.val) + match[3];
      },
      onComplete: function () {
        el.textContent = finalText;
        el._countTween = null;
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
      if (digits.indexOf('80') === 0 && digits.length < 10) return digits;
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
    return /^375(25|29|33|44|17|15|16|21|22|23)\d{7}$/.test(digits) || /^375\d{9}$/.test(digits);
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
        duration: 1.1,
        easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
        smoothWheel: true
      });
      if (window.ScrollTrigger) {
        lenisInstance.on('scroll', window.ScrollTrigger.update);
      }
      window.gsap.ticker.add(function (time) {
        lenisInstance.raf(time * 1000);
      });
      window.gsap.ticker.lagSmoothing(0);

      document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
        anchor.addEventListener('click', function (e) {
          var targetId = anchor.getAttribute('href');
          if (!targetId || targetId === '#') return;
          var targetEl = document.querySelector(targetId);
          if (targetEl) {
            e.preventDefault();
            lenisInstance.scrollTo(targetEl, { offset: -74 });
          }
        });
      });
    }
  }

  function initMobileMenu() {
    var toggle = document.getElementById('menu-toggle');
    var drawer = document.getElementById('mobile-drawer');
    if (!toggle || !drawer) return;

    function setOpen(open) {
      drawer.hidden = !open;
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open && window.gsap && !prefersReducedMotion()) {
        window.gsap.fromTo(
          drawer.querySelectorAll('a'),
          { y: 12, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.3, stagger: 0.04, ease: 'power2.out', clearProps: 'all' }
        );
      }
    }

    toggle.addEventListener('click', function () { setOpen(drawer.hidden); });
    drawer.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () { setOpen(false); });
    });
  }

  function getSelection() {
    var dev = estCfg.devices.find(function (d) { return d.id === state.deviceId; }) || estCfg.devices[0];
    var sym = dev.symptoms.find(function (s) { return s.id === state.symptomId; }) || dev.symptoms[0];
    return { device: dev, symptom: sym };
  }

  function renderEstimator() {
    var tabsEl = document.getElementById('device-tabs');
    var listEl = document.getElementById('symptom-list');
    if (!tabsEl || !listEl || !estCfg.devices.length) return;

    tabsEl.innerHTML = estCfg.devices.map(function (d) {
      var active = d.id === state.deviceId ? ' is-active' : '';
      return '<button type="button" role="tab" aria-selected="' + (d.id === state.deviceId) + '" class="device-tab-btn' + active + '" data-device-id="' + d.id + '">' + d.label + '</button>';
    }).join('');

    var sel = getSelection();
    listEl.innerHTML = sel.device.symptoms.map(function (s) {
      var active = s.id === state.symptomId ? ' is-active' : '';
      return '<button type="button" class="symptom-btn' + active + '" data-symptom-id="' + s.id + '">' +
        '<span class="symptom-top"><span>' + s.title + '</span><span class="symptom-price">' + s.min + '–' + s.max + ' BYN</span></span>' +
        '<span class="symptom-note">' + s.note + '</span>' +
      '</button>';
    }).join('');

    tabsEl.querySelectorAll('[data-device-id]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var newId = btn.getAttribute('data-device-id');
        var dev = estCfg.devices.find(function (d) { return d.id === newId; });
        state.deviceId = newId;
        if (dev && dev.symptoms[0]) state.symptomId = dev.symptoms[0].id;
        renderEstimator();
        updateLedger();
        if (window.gsap && !prefersReducedMotion()) {
          window.gsap.fromTo(
            document.querySelectorAll('.symptom-btn'),
            { y: 10, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.28, stagger: 0.04, ease: 'power2.out', clearProps: 'all' }
          );
        }
      });
    });

    listEl.querySelectorAll('[data-symptom-id]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.symptomId = btn.getAttribute('data-symptom-id');
        renderEstimator();
        updateLedger();
      });
    });
  }

  function updateLedger() {
    var sel = getSelection();
    var rangeEl = document.getElementById('ledger-range');
    var metaEl = document.getElementById('ledger-meta');

    animateRange(rangeEl, sel.symptom.min, sel.symptom.max);
    if (metaEl) {
      metaEl.innerHTML =
        '<div class="ledger-row"><span>Категория</span><strong>' + sel.device.label + '</strong></div>' +
        '<div class="ledger-row"><span>Срок работы</span><strong>' + sel.symptom.time + '</strong></div>' +
        '<div class="ledger-row"><span>Диагностика</span><strong>0 BYN (при ремонте)</strong></div>';
    }
  }

  function initApplyEstimate() {
    var btn = document.getElementById('apply-calc-btn');
    var input = document.getElementById('lead-service');
    var formSection = document.getElementById('lead-form-section');
    if (!btn || !input) return;

    btn.addEventListener('click', function () {
      var sel = getSelection();
      input.value = sel.device.label + ': ' + sel.symptom.title + ' (' + sel.symptom.min + '–' + sel.symptom.max + ' BYN)';
      if (lenisInstance && formSection) {
        lenisInstance.scrollTo(formSection, { offset: -74 });
      } else if (formSection) {
        formSection.scrollIntoView({ behavior: 'smooth' });
      }
      setTimeout(function () {
        var nameEl = document.getElementById('lead-name');
        if (nameEl) nameEl.focus();
      }, 450);
    });
  }

  function renderPriceLedger() {
    var box = document.getElementById('price-ledger-rows');
    if (!box) return;
    box.innerHTML = ledgerItems.map(function (item) {
      return '<div class="ledger-tr">' +
        '<span class="tr-name">' + item.name + '</span>' +
        '<span class="tr-time">' + item.time + '</span>' +
        '<span class="tr-price">' + item.price + '</span>' +
      '</div>';
    }).join('');
  }

  function initPhoneAndForm() {
    document.querySelectorAll('[data-phone-rb]').forEach(function (input) {
      input.addEventListener('focus', function () {
        if (!input.value) input.value = '+375 (';
      });
      input.addEventListener('blur', function () {
        if (input.value.replace(/\D/g, '').length <= 3) input.value = '';
      });
      input.addEventListener('input', function () {
        input.value = formatRbPhone(input.value);
      });
    });

    var modal = document.getElementById('privacy-modal');
    if (modal) {
      var openModal = function () { modal.hidden = false; document.body.style.overflow = 'hidden'; };
      var closeModal = function () { modal.hidden = true; document.body.style.overflow = ''; };
      document.querySelectorAll('[data-open-privacy]').forEach(function (b) { b.addEventListener('click', openModal); });
      modal.querySelectorAll('[data-close-privacy]').forEach(function (b) { b.addEventListener('click', closeModal); });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && !modal.hidden) closeModal();
      });
    }

    var form = document.getElementById('lead-form');
    var statusEl = document.getElementById('lead-form-status');
    if (!form) return;

    function setStatus(text, type) {
      if (!statusEl) return;
      statusEl.textContent = text;
      statusEl.className = 'ws-form-status' + (type ? ' is-' + type : '');
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var honeypot = form.querySelector('[name="website"]');
      if (honeypot && honeypot.value.trim() !== '') return;

      var nameEl = form.querySelector('[name="name"]');
      var phoneEl = form.querySelector('[name="phone"]');
      var consentEl = form.querySelector('[name="consent"]');
      var nameVal = nameEl ? nameEl.value.trim() : '';
      var phoneVal = phoneEl ? phoneEl.value.trim() : '';

      if (nameVal.length < 2) {
        setStatus('Укажите ваше имя (минимум 2 символа).', 'error');
        if (nameEl) nameEl.focus();
        return;
      }
      if (!isValidRbPhone(phoneVal)) {
        setStatus('Введите корректный номер РБ в формате +375 (XX) XXX-XX-XX.', 'error');
        if (phoneEl) phoneEl.focus();
        return;
      }
      if (consentEl && !consentEl.checked) {
        setStatus('Подтвердите согласие на обработку персональных данных (Закон РБ № 99-З).', 'error');
        consentEl.focus();
        return;
      }

      if (cfg.demoMode !== false) {
        setStatus('Демо-режим: заявка успешно проверена! В рабочей версии сайта она поступает мастеру для согласования времени.', 'success');
        form.reset();
        return;
      }
    });
  }

  function initInteractiveSpotlightAndMagnetics() {
    if (prefersReducedMotion()) return;
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return;

    document.querySelectorAll('.hero-frame, .calc-ledger, .review-card').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', (e.clientX - rect.left) + 'px');
        card.style.setProperty('--my', (e.clientY - rect.top) + 'px');
      });
    });

    if (window.gsap) {
      document.querySelectorAll('.btn-copper').forEach(function (btn) {
        btn.addEventListener('pointermove', function (e) {
          var rect = btn.getBoundingClientRect();
          var x = (e.clientX - rect.left - rect.width / 2) * 0.16;
          var y = (e.clientY - rect.top - rect.height / 2) * 0.22;
          window.gsap.to(btn, { x: x, y: y, duration: 0.25, ease: 'power2.out' });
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
      .from('.hero-top-meta', { y: -14, opacity: 0, duration: 0.55, clearProps: 'all' })
      .from('.meta-line', { scaleX: 0, transformOrigin: 'left center', duration: 0.75, clearProps: 'all' }, '-=0.35')
      .from('.hero-title', { y: 36, opacity: 0, duration: 0.85, clearProps: 'all' }, '-=0.55')
      .from('.hero-copy > *', { y: 22, opacity: 0, duration: 0.65, stagger: 0.08, clearProps: 'all' }, '-=0.55')
      .from('.hero-frame', { clipPath: 'inset(100% 0% 0% 0%)', opacity: 0, duration: 0.95, ease: 'power4.inOut', clearProps: 'all' }, '-=0.7')
      .from('.hero-plaque', { y: 18, opacity: 0, duration: 0.55, clearProps: 'all' }, '-=0.4');

    document.querySelectorAll('.sig-num').forEach(animateTextValue);

    var marqueeTrack = document.querySelector('.marquee-track');
    var marqueeTween = null;
    if (marqueeTrack) {
      marqueeTween = gsap.to(marqueeTrack, { xPercent: -50, duration: 28, ease: 'none', repeat: -1 });
    }

    if (!ST) return;

    if (window.innerWidth > 900) {
      gsap.to('.hero-frame img', {
        scale: 1.08,
        ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
      });
    }

    if (marqueeTween) {
      ST.create({
        onUpdate: function (self) {
          var boost = 1 + Math.min(3.4, Math.abs(self.getVelocity()) / 420);
          gsap.to(marqueeTween, { timeScale: boost, duration: 0.25, overwrite: true });
          gsap.to(marqueeTween, { timeScale: 1, duration: 0.85, delay: 0.15, overwrite: 'auto' });
        }
      });
    }

    document.querySelectorAll('.section').forEach(function (sec) {
      var eye = sec.querySelector('.eyebrow-mono');
      var title = sec.querySelector('.section-title');
      var lead = sec.querySelector('.section-lead');
      var tl = gsap.timeline({
        scrollTrigger: { trigger: sec, start: 'top 86%', toggleActions: 'play none none reverse' }
      });
      if (eye) tl.from(eye, { x: -24, opacity: 0, duration: 0.45, ease: 'power3.out', clearProps: 'all' });
      if (title) tl.from(title, { y: 34, opacity: 0, duration: 0.65, ease: 'power3.out', clearProps: 'all' }, '-=0.3');
      if (lead) tl.from(lead, { y: 20, opacity: 0, duration: 0.55, ease: 'power3.out', clearProps: 'all' }, '-=0.4');
    });

    gsap.from('.calc-ledger', {
      x: 34,
      opacity: 0,
      duration: 0.75,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.calc-ledger', start: 'top 88%', toggleActions: 'play none none reverse' }
    });

    gsap.from('.bench-photo', {
      clipPath: 'inset(0% 100% 0% 0%)',
      opacity: 0,
      duration: 0.9,
      ease: 'power4.inOut',
      clearProps: 'all',
      scrollTrigger: { trigger: '.bench-photo', start: 'top 88%', toggleActions: 'play none none reverse' }
    });

    gsap.fromTo('#process-line-fill', { scaleX: 0 }, {
      scaleX: 1,
      ease: 'none',
      scrollTrigger: { trigger: '#process-track', start: 'top 82%', end: 'bottom 45%', scrub: true }
    });

    gsap.from('.step-card', {
      y: 28,
      opacity: 0,
      duration: 0.6,
      stagger: 0.1,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '#process-track', start: 'top 88%', toggleActions: 'play none none reverse' }
    });

    gsap.from('.review-card, .faq-item', {
      y: 22,
      opacity: 0,
      duration: 0.55,
      stagger: 0.08,
      ease: 'power2.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.reviews-faq-grid', start: 'top 88%', toggleActions: 'play none none reverse' }
    });

    gsap.from('.contact-form-card', {
      y: 32,
      opacity: 0,
      duration: 0.7,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.contact-grid', start: 'top 88%', toggleActions: 'play none none reverse' }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initScrollProgress();
    initSmoothScroll();
    initMobileMenu();
    renderEstimator();
    updateLedger();
    initApplyEstimate();
    renderPriceLedger();
    initPhoneAndForm();
    initInteractiveSpotlightAndMagnetics();
    initMotion();
  });
})();

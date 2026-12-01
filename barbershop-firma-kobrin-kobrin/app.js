(function () {
  'use strict';

  var estState = {
    service: 'Мужская стрижка',
    basePrice: 35,
    duration: '50 мин',
    tier: 'Мастер',
    tierExtra: 0,
    slot: 'Утро (10:00–13:00)',
    displayedTotal: 35
  };

  var priceRaf = null;
  var lenisInstance = null;

  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function animateTotal(el, target) {
    if (!el) return;
    if (priceRaf) cancelAnimationFrame(priceRaf);
    if (prefersReducedMotion()) {
      estState.displayedTotal = target;
      el.textContent = target + ' BYN';
      return;
    }
    var start = estState.displayedTotal;
    var startTime = null;
    var duration = 340;
    function tick(now) {
      if (!startTime) startTime = now;
      var progress = Math.min(1, (now - startTime) / duration);
      var eased = 1 - Math.pow(1 - progress, 3);
      var cur = Math.round(start + (target - start) * eased);
      el.textContent = cur + ' BYN';
      if (progress < 1) {
        priceRaf = requestAnimationFrame(tick);
      } else {
        estState.displayedTotal = target;
        el.textContent = target + ' BYN';
      }
    }
    priceRaf = requestAnimationFrame(tick);
  }

  function animateTextValue(el) {
    if (!el || prefersReducedMotion() || !window.gsap) return;
    var finalText = el.getAttribute('data-final-text') || el.textContent.trim();
    el.setAttribute('data-final-text', finalText);
    var match = finalText.match(/^([^0-9]*)(\d+(?:[.,]\d+)?)(.*)$/);
    if (!match) return;
    var target = parseFloat(match[2].replace(',', '.'));
    if (isNaN(target) || target <= 0) return;
    var obj = { val: 0 };
    window.gsap.to(obj, {
      val: target,
      duration: 0.75,
      ease: 'power2.out',
      onUpdate: function () {
        el.textContent = match[1] + Math.round(obj.val) + match[3];
      },
      onComplete: function () {
        el.textContent = finalText;
      }
    });
  }

  function updateEstimatorUI() {
    var total = estState.basePrice + estState.tierExtra;
    var svcEl = document.getElementById('est-service');
    var tierEl = document.getElementById('est-tier');
    var slotEl = document.getElementById('est-slot');
    var durEl = document.getElementById('est-duration');
    var totalEl = document.getElementById('est-total');

    if (svcEl) svcEl.textContent = estState.service;
    if (tierEl) tierEl.textContent = estState.tier;
    if (slotEl) slotEl.textContent = estState.slot;
    if (durEl) durEl.textContent = estState.duration;
    animateTotal(totalEl, total);
  }

  function initEstimator() {
    var serviceBtns = document.querySelectorAll('.service-cell');
    serviceBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        serviceBtns.forEach(function (b) {
          b.classList.remove('is-active');
        });
        btn.classList.add('is-active');
        estState.service = btn.getAttribute('data-service') || 'Мужская стрижка';
        estState.basePrice = parseFloat(btn.getAttribute('data-base') || '35') || 35;
        estState.duration = btn.getAttribute('data-duration') || '50 мин';
        updateEstimatorUI();
      });
    });

    var tierBtns = document.querySelectorAll('#tier-row .opt-btn');
    tierBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        tierBtns.forEach(function (b) {
          b.classList.remove('is-active');
        });
        btn.classList.add('is-active');
        estState.tier = btn.getAttribute('data-tier') || 'Мастер';
        estState.tierExtra = parseFloat(btn.getAttribute('data-extra') || '0') || 0;
        updateEstimatorUI();
      });
    });

    var slotBtns = document.querySelectorAll('#slot-row .opt-btn');
    slotBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        slotBtns.forEach(function (b) {
          b.classList.remove('is-active');
        });
        btn.classList.add('is-active');
        estState.slot = btn.getAttribute('data-slot') || 'Утро (10:00–13:00)';
        updateEstimatorUI();
      });
    });

    var applyBtn = document.getElementById('apply-estimator-btn');
    if (applyBtn) {
      applyBtn.addEventListener('click', function () {
        var total = estState.basePrice + estState.tierExtra;
        var leadService = document.getElementById('lead-service');
        if (leadService) {
          leadService.value = estState.service + ' · ' + estState.tier + ' · ' + estState.slot + ' — ' + total + ' BYN';
        }
        var section = document.getElementById('lead-form-section');
        if (section) {
          if (lenisInstance) {
            lenisInstance.scrollTo(section, { offset: -70 });
          } else {
            section.scrollIntoView({ behavior: 'smooth' });
          }
        }
        var nameInput = document.getElementById('lead-name');
        if (nameInput) nameInput.focus();
      });
    }

    updateEstimatorUI();
  }

  function formatRbPhone(rawValue) {
    var digits = String(rawValue || '').replace(/\D/g, '');
    if (!digits) return '';
    if (digits.indexOf('80') === 0 && digits.length >= 10) {
      digits = '375' + digits.slice(2);
    } else if (digits.indexOf('375') !== 0) {
      if (digits.indexOf('37') !== 0 && digits.indexOf('3') !== 0) {
        digits = '375' + digits;
      }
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

  function initFormsAndModal() {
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
      function openModal(e) {
        if (e) {
          e.preventDefault();
          e.stopPropagation();
        }
        modal.hidden = false;
        document.body.style.overflow = 'hidden';
        if (lenisInstance) lenisInstance.stop();
        if (window.gsap && !prefersReducedMotion()) {
          window.gsap.fromTo(
            '.ws-modal-dialog',
            { y: 24, opacity: 0, scale: 0.97 },
            { y: 0, opacity: 1, scale: 1, duration: 0.35, ease: 'power3.out', clearProps: 'all' }
          );
        }
      }
      function closeModal() {
        modal.hidden = true;
        document.body.style.overflow = '';
        if (lenisInstance) lenisInstance.start();
      }
      document.querySelectorAll('[data-open-privacy]').forEach(function (btn) {
        btn.addEventListener('click', openModal);
      });
      modal.querySelectorAll('[data-close-privacy]').forEach(function (btn) {
        btn.addEventListener('click', closeModal);
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && !modal.hidden) closeModal();
      });
    }

    var form = document.getElementById('lead-form');
    var statusEl = document.getElementById('lead-form-status');
    if (!form || !statusEl) return;

    function setStatus(text, type) {
      statusEl.textContent = text;
      statusEl.className = 'ws-form-status' + (type ? ' is-' + type : '');
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var nameInput = form.querySelector('[name="name"]');
      var phoneInput = form.querySelector('[name="phone"]');
      var consentInput = form.querySelector('[name="consent"]');
      var honeypot = form.querySelector('[name="website"]');

      if (honeypot && honeypot.value.trim() !== '') return;

      if (!nameInput || nameInput.value.trim().length < 2) {
        setStatus('Укажите ваше имя (минимум 2 символа).', 'error');
        if (nameInput) nameInput.focus();
        return;
      }

      if (!phoneInput || !isValidRbPhone(phoneInput.value)) {
        setStatus('Введите корректный номер РБ в формате +375 (XX) XXX-XX-XX.', 'error');
        if (phoneInput) phoneInput.focus();
        return;
      }

      if (consentInput && !consentInput.checked) {
        setStatus('Подтвердите согласие на обработку персональных данных.', 'error');
        consentInput.focus();
        return;
      }

      var cfg = window.SITE_CONFIG || { demoMode: true };
      if (cfg.demoMode) {
        setStatus(
          'Демо-режим: заявка успешно проверена! В рабочей версии запись мгновенно уходит администратору.',
          'success'
        );
        form.reset();
        return;
      }
    });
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
        duration: 1.05,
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
            lenisInstance.scrollTo(targetEl, { offset: -70 });
          }
        });
      });
    }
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
          var x = (e.clientX - rect.left - rect.width / 2) * 0.14;
          var y = (e.clientY - rect.top - rect.height / 2) * 0.2;
          window.gsap.to(btn, { x: x, y: y, duration: 0.26, ease: 'power2.out' });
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
      .from('.index-meta', { y: -12, opacity: 0, duration: 0.5, clearProps: 'all' })
      .from('.hero-hairline', { scaleX: 0, transformOrigin: 'left center', duration: 0.75, clearProps: 'all' }, '-=0.35')
      .from('.hero-index-col h1', { y: 36, opacity: 0, duration: 0.85, clearProps: 'all' }, '-=0.55')
      .from('.hero-desc, .hero-btn-row, .hero-spec-strip', { y: 24, opacity: 0, duration: 0.65, stagger: 0.09, clearProps: 'all' }, '-=0.55')
      .from('.tools-img-wrap', {
        clipPath: 'inset(100% 0% 0% 0%)',
        opacity: 0,
        duration: 0.95,
        ease: 'power4.inOut',
        clearProps: 'all'
      }, '-=0.75')
      .from('.tools-img-wrap img', { scale: 1.16, duration: 1.05, ease: 'power3.out', clearProps: 'transform' }, '-=0.95')
      .from('.tools-caption', { y: 16, opacity: 0, duration: 0.5, clearProps: 'all' }, '-=0.45');

    document.querySelectorAll('.kpi-num').forEach(animateTextValue);

    var marqueeTrack = document.querySelector('.marquee-track');
    var marqueeTween = null;
    if (marqueeTrack) {
      marqueeTween = gsap.to(marqueeTrack, {
        xPercent: -50,
        duration: 28,
        ease: 'none',
        repeat: -1
      });
    }

    if (!ST) return;

    gsap.fromTo('.tools-img-wrap img', { yPercent: -5, scale: 1.06 }, {
      yPercent: 5,
      scale: 1,
      ease: 'none',
      scrollTrigger: { trigger: '.hero-grid-section', start: 'top top', end: 'bottom top', scrub: true }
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

    gsap.from('.service-cell', {
      y: 22,
      opacity: 0,
      duration: 0.5,
      stagger: 0.07,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.estimator-matrix', start: 'top 88%', toggleActions: 'play none none reverse' }
    });

    gsap.from('.summary-panel', {
      x: 32,
      opacity: 0,
      duration: 0.65,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.estimator-matrix', start: 'top 88%', toggleActions: 'play none none reverse' }
    });

    gsap.fromTo('#process-line-fill', { scaleX: 0 }, {
      scaleX: 1,
      ease: 'none',
      scrollTrigger: { trigger: '#process-track', start: 'top 88%', end: 'bottom 45%', scrub: true }
    });

    gsap.from('.standard-cell', {
      y: 28,
      opacity: 0,
      duration: 0.55,
      stagger: 0.1,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.standards-grid', start: 'top 88%', toggleActions: 'play none none reverse' }
    });

    gsap.from('.reviews-grid > *', {
      y: 28,
      opacity: 0,
      duration: 0.6,
      stagger: 0.1,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.reviews-grid', start: 'top 88%', toggleActions: 'play none none reverse' }
    });

    gsap.from('.lead-form-box', {
      y: 30,
      opacity: 0,
      duration: 0.65,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.lead-split', start: 'top 88%', toggleActions: 'play none none reverse' }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initScrollProgress();
    initSmoothScroll();
    initEstimator();
    initFormsAndModal();
    initSpotlightAndMagnetics();
    initMotion();
  });
})();

(function () {
  'use strict';

  var bouquetState = {
    occasion: 'На день рождения',
    occasionExtra: 0,
    size: 'M',
    basePrice: 95,
    addon: 'Крафт-лента бесплатно',
    addonExtra: 0,
    displayedTotal: 95
  };

  var SIZE_NAMES = {
    S: 'S (Камерный)',
    M: 'M (Классика)',
    L: 'L (Вау-объём)'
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
      bouquetState.displayedTotal = target;
      el.textContent = target + ' BYN';
      return;
    }
    var start = bouquetState.displayedTotal;
    var startTime = null;
    var duration = 360;
    function tick(now) {
      if (!startTime) startTime = now;
      var progress = Math.min(1, (now - startTime) / duration);
      var eased = 1 - Math.pow(1 - progress, 3);
      var cur = Math.round(start + (target - start) * eased);
      el.textContent = cur + ' BYN';
      if (progress < 1) {
        priceRaf = requestAnimationFrame(tick);
      } else {
        bouquetState.displayedTotal = target;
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

  function updateSummary() {
    var total = bouquetState.basePrice + bouquetState.occasionExtra + bouquetState.addonExtra;
    var occEl = document.getElementById('sum-occasion');
    var sizeEl = document.getElementById('sum-size');
    var addonEl = document.getElementById('sum-addon');
    var totalEl = document.getElementById('sum-total');

    if (occEl) occEl.textContent = bouquetState.occasion;
    if (sizeEl) sizeEl.textContent = SIZE_NAMES[bouquetState.size] || bouquetState.size;
    if (addonEl) addonEl.textContent = bouquetState.addon;
    animateTotal(totalEl, total);
  }

  function initConfigurator() {
    var occBtns = document.querySelectorAll('#occasion-chips .chip-btn');
    occBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        occBtns.forEach(function (b) {
          b.classList.remove('is-active');
        });
        btn.classList.add('is-active');
        bouquetState.occasion = btn.getAttribute('data-occasion') || 'На день рождения';
        bouquetState.occasionExtra = parseFloat(btn.getAttribute('data-extra') || '0') || 0;
        updateSummary();
      });
    });

    var sizeBtns = document.querySelectorAll('#size-cards .size-card');
    sizeBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        sizeBtns.forEach(function (b) {
          b.classList.remove('is-active');
        });
        btn.classList.add('is-active');
        bouquetState.size = btn.getAttribute('data-size') || 'M';
        bouquetState.basePrice = parseFloat(btn.getAttribute('data-base') || '95') || 95;
        updateSummary();
      });
    });

    var addonBtns = document.querySelectorAll('#addon-chips .chip-btn');
    addonBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        addonBtns.forEach(function (b) {
          b.classList.remove('is-active');
        });
        btn.classList.add('is-active');
        bouquetState.addon = btn.getAttribute('data-addon') || 'Крафт-лента бесплатно';
        bouquetState.addonExtra = parseFloat(btn.getAttribute('data-extra') || '0') || 0;
        updateSummary();
      });
    });

    document.querySelectorAll('.preset-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var occ = btn.getAttribute('data-occasion');
        var sz = btn.getAttribute('data-size');
        occBtns.forEach(function (b) {
          var match = b.getAttribute('data-occasion') === occ;
          b.classList.toggle('is-active', match);
          if (match) {
            bouquetState.occasion = occ;
            bouquetState.occasionExtra = parseFloat(b.getAttribute('data-extra') || '0') || 0;
          }
        });
        sizeBtns.forEach(function (b) {
          var match = b.getAttribute('data-size') === sz;
          b.classList.toggle('is-active', match);
          if (match) {
            bouquetState.size = sz;
            bouquetState.basePrice = parseFloat(b.getAttribute('data-base') || '95') || 95;
          }
        });
        updateSummary();
        if (window.gsap && !prefersReducedMotion()) {
          window.gsap.fromTo('#conf-summary', { scale: 0.98 }, { scale: 1, duration: 0.32, ease: 'power2.out', clearProps: 'transform' });
        }
        var conf = document.getElementById('configurator');
        if (conf) {
          if (lenisInstance) {
            lenisInstance.scrollTo(conf, { offset: -70 });
          } else {
            conf.scrollIntoView({ behavior: 'smooth' });
          }
        }
      });
    });

    var applyBtn = document.getElementById('apply-bouquet-btn');
    if (applyBtn) {
      applyBtn.addEventListener('click', function () {
        var total = bouquetState.basePrice + bouquetState.occasionExtra + bouquetState.addonExtra;
        var serviceInput = document.getElementById('lead-service');
        if (serviceInput) {
          serviceInput.value = 'Букет ' + bouquetState.size + ' · ' + bouquetState.occasion + ' · ' + bouquetState.addon + ' — ' + total + ' BYN';
        }
        var formSec = document.getElementById('lead-form-section');
        if (formSec) {
          if (lenisInstance) {
            lenisInstance.scrollTo(formSec, { offset: -70 });
          } else {
            formSec.scrollIntoView({ behavior: 'smooth' });
          }
        }
        var nameInput = document.getElementById('lead-name');
        if (nameInput) nameInput.focus();
      });
    }

    updateSummary();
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
          'Демо-режим: заявка успешно проверена! В рабочей версии заказ сразу передаётся флористу.',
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
      .from('.hero-loc', { y: -12, opacity: 0, duration: 0.5, clearProps: 'all' })
      .from('.hero-rule', { scaleX: 0, transformOrigin: 'left center', duration: 0.75, clearProps: 'all' }, '-=0.35')
      .from('.hero-text h1', { y: 36, opacity: 0, duration: 0.85, clearProps: 'all' }, '-=0.55')
      .from('.hero-lead, .hero-actions, .hero-metrics', { y: 24, opacity: 0, duration: 0.65, stagger: 0.09, clearProps: 'all' }, '-=0.55')
      .from('.hero-figure', {
        clipPath: 'inset(100% 0% 0% 0%)',
        opacity: 0,
        duration: 0.95,
        ease: 'power4.inOut',
        clearProps: 'all'
      }, '-=0.75')
      .from('.hero-figure img', { scale: 1.16, duration: 1.05, ease: 'power3.out', clearProps: 'transform' }, '-=0.95');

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

    gsap.fromTo('.hero-figure img', { yPercent: -5, scale: 1.06 }, {
      yPercent: 5,
      scale: 1,
      ease: 'none',
      scrollTrigger: { trigger: '.hero-fullbleed', start: 'top top', end: 'bottom top', scrub: true }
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

    gsap.fromTo('#process-line-fill', { scaleY: 0 }, {
      scaleY: 1,
      ease: 'none',
      scrollTrigger: { trigger: '#process-track', start: 'top 85%', end: 'bottom 55%', scrub: true }
    });

    gsap.from('.guide-step', {
      x: 18,
      opacity: 0,
      duration: 0.5,
      stagger: 0.1,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '#process-track', start: 'top 88%', toggleActions: 'play none none reverse' }
    });

    gsap.from('.bouquet-card', {
      y: 28,
      opacity: 0,
      duration: 0.6,
      stagger: 0.1,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.bouquet-feed', start: 'top 88%', toggleActions: 'play none none reverse' }
    });

    gsap.from('.conf-controls', {
      x: -26,
      opacity: 0,
      duration: 0.65,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.conf-box', start: 'top 88%', toggleActions: 'play none none reverse' }
    });

    gsap.from('.conf-summary', {
      x: 26,
      opacity: 0,
      duration: 0.65,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.conf-box', start: 'top 88%', toggleActions: 'play none none reverse' }
    });

    gsap.from('.delivery-card, .floral-review', {
      y: 28,
      opacity: 0,
      duration: 0.6,
      stagger: 0.1,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.delivery-grid', start: 'top 88%', toggleActions: 'play none none reverse' }
    });

    gsap.from('.lead-card', {
      y: 30,
      opacity: 0,
      duration: 0.65,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.lead-grid', start: 'top 88%', toggleActions: 'play none none reverse' }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initScrollProgress();
    initSmoothScroll();
    initConfigurator();
    initFormsAndModal();
    initSpotlightAndMagnetics();
    initMotion();
  });
})();

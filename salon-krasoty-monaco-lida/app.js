(function () {
  'use strict';

  var lenisInstance = null;
  var displayedPrice = 45;
  var priceRaf = null;

  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  /* --- Полоса прогресса скролла --- */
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

  /* --- Lenis Smooth Scroll + Anchor integration --- */
  function initSmoothScroll() {
    if (prefersReducedMotion()) return;

    if (window.Lenis && window.gsap) {
      lenisInstance = new window.Lenis({
        duration: 1.15,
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

  function scrollToElement(el) {
    if (!el) return;
    if (lenisInstance) {
      lenisInstance.scrollTo(el, { offset: -70 });
    } else {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }

  /* --- Счётчики чисел --- */
  function animatePrice(el, targetValue) {
    if (!el) return;
    if (priceRaf) cancelAnimationFrame(priceRaf);

    if (targetValue <= 0) {
      displayedPrice = 0;
      el.textContent = '0 BYN';
      return;
    }

    if (prefersReducedMotion()) {
      displayedPrice = targetValue;
      el.textContent = 'от ' + Math.round(targetValue) + ' BYN';
      return;
    }

    var startValue = displayedPrice;
    var startTime = null;
    var duration = 420;

    function tick(now) {
      if (!startTime) startTime = now;
      var progress = Math.min(1, (now - startTime) / duration);
      var eased = 1 - Math.pow(1 - progress, 3);
      var current = Math.round(startValue + (targetValue - startValue) * eased);
      el.textContent = 'от ' + current + ' BYN';
      if (progress < 1) {
        priceRaf = requestAnimationFrame(tick);
      } else {
        displayedPrice = targetValue;
      }
    }

    priceRaf = requestAnimationFrame(tick);
  }

  function animateTextValue(el) {
    if (!el || prefersReducedMotion() || !window.gsap) return;
    var finalText = el.getAttribute('data-final-text') || el.textContent.trim();
    el.setAttribute('data-final-text', finalText);

    var match = finalText.match(/^([^0-9]*)([\d\s]+(?:[.,]\d+)?)(.*)$/);
    if (!match) return;

    var prefix = match[1];
    var target = parseFloat(match[2].replace(/\s+/g, '').replace(',', '.'));
    if (isNaN(target) || target <= 0) return;

    var suffix = match[3];
    var obj = { val: 0 };
    window.gsap.to(obj, {
      val: target,
      duration: 0.75,
      ease: 'power2.out',
      onUpdate: function () {
        el.textContent = prefix + Math.round(obj.val) + suffix;
      },
      onComplete: function () {
        el.textContent = finalText;
      }
    });
  }

  /* --- Маска телефона РБ (+375) --- */
  function formatRbPhone(rawValue) {
    var digits = String(rawValue || '').replace(/\D/g, '');
    if (!digits) return '';

    if (digits.indexOf('80') === 0 && digits.length >= 10) {
      digits = '375' + digits.slice(2);
    } else if (digits.indexOf('375') !== 0) {
      if (digits.indexOf('37') === 0 || digits.indexOf('3') === 0) {
        // пользователь начал вводить 375 с начала
      } else {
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

  function initRbPhoneMasks() {
    var inputs = document.querySelectorAll('[data-phone-rb]');
    inputs.forEach(function (input) {
      input.addEventListener('focus', function () {
        if (!input.value) input.value = '+375 (';
      });
      input.addEventListener('blur', function () {
        var digits = input.value.replace(/\D/g, '');
        if (digits.length <= 3) input.value = '';
      });
      input.addEventListener('input', function () {
        input.value = formatRbPhone(input.value);
      });
    });
  }

  /* --- Модальное окно Политики конфиденциальности --- */
  function initPrivacyModal() {
    var modal = document.getElementById('privacy-modal');
    if (!modal) return;

    var openers = document.querySelectorAll('[data-open-privacy]');
    var closers = modal.querySelectorAll('[data-close-privacy]');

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

    openers.forEach(function (btn) { btn.addEventListener('click', openModal); });
    closers.forEach(function (btn) { btn.addEventListener('click', closeModal); });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !modal.hidden) closeModal();
    });
  }

  /* --- Валидация и отправка формы --- */
  function setStatus(statusEl, text, type) {
    if (!statusEl) return;
    statusEl.textContent = text;
    statusEl.className = 'ws-form-status' + (type ? ' is-' + type : '');
  }

  function initLeadForm() {
    var form = document.getElementById('lead-form');
    if (!form) return;

    var statusEl = document.getElementById('lead-form-status');
    var siteCfg = window.SITE_CONFIG || {};
    var isDemo = typeof siteCfg.demoMode === 'boolean' ? siteCfg.demoMode : true;

    form.addEventListener('submit', function (event) {
      event.preventDefault();

      var nameInput = form.querySelector('[name="name"]');
      var phoneInput = form.querySelector('[name="phone"]');
      var consentInput = form.querySelector('[name="consent"]');
      var honeypot = form.querySelector('[name="website"]');

      if (honeypot && honeypot.value.trim() !== '') return;

      var nameVal = nameInput ? nameInput.value.trim() : '';
      var phoneVal = phoneInput ? phoneInput.value.trim() : '';

      if (nameVal.length < 2) {
        setStatus(statusEl, 'Укажите ваше имя (минимум 2 символа).', 'error');
        if (nameInput) nameInput.focus();
        return;
      }

      if (!isValidRbPhone(phoneVal)) {
        setStatus(statusEl, 'Введите корректный номер РБ в формате +375 (XX) XXX-XX-XX.', 'error');
        if (phoneInput) phoneInput.focus();
        return;
      }

      if (consentInput && !consentInput.checked) {
        setStatus(statusEl, 'Подтвердите согласие на обработку персональных данных.', 'error');
        consentInput.focus();
        return;
      }

      if (isDemo) {
        setStatus(
          statusEl,
          'Демо-режим: заявка успешно проверена! Администратор «Monaco» перезвонит на указанный номер в Лиде.',
          'success'
        );
        form.reset();
        return;
      }

      var submitBtn = form.querySelector('[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;
      setStatus(statusEl, 'Отправляем заявку...', '');

      fetch(form.getAttribute('action') || 'send.php', {
        method: 'POST',
        body: new FormData(form)
      })
        .then(function (res) { return res.json(); })
        .then(function (data) {
          if (data && data.ok) {
            setStatus(statusEl, data.message || 'Заявка отправлена! Мы скоро свяжемся с вами.', 'success');
            form.reset();
          } else {
            setStatus(statusEl, (data && data.message) || 'Не удалось отправить заявку. Позвоните нам.', 'error');
          }
        })
        .catch(function () {
          setStatus(statusEl, 'Ошибка сети. Пожалуйста, позвоните по номеру +375 (44) 748-10-60.', 'error');
        })
        .finally(function () {
          if (submitBtn) submitBtn.disabled = false;
        });
    });
  }

  /* --- Табы меню услуг с анимацией переключения --- */
  function initServiceTabs() {
    var tabButtons = document.querySelectorAll('.tab-btn');
    var panels = document.querySelectorAll('.tab-panel');
    if (!tabButtons.length) return;

    tabButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var target = btn.getAttribute('data-tab');
        var activePanel = null;

        tabButtons.forEach(function (b) {
          var active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-selected', active ? 'true' : 'false');
        });

        panels.forEach(function (panel) {
          var show = panel.id === 'panel-' + target;
          panel.hidden = !show;
          panel.classList.toggle('is-active', show);
          if (show) activePanel = panel;
        });

        if (activePanel && window.gsap && !prefersReducedMotion()) {
          window.gsap.fromTo(
            activePanel.querySelectorAll('.menu-row'),
            { y: 16, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.38, stagger: 0.06, ease: 'power3.out', clearProps: 'all' }
          );
        }
      });
    });

    var pickButtons = document.querySelectorAll('[data-pick-service]');
    var serviceInput = document.getElementById('lead-service');
    var formSection = document.getElementById('lead-form-section');

    pickButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var val = btn.getAttribute('data-pick-service') || '';
        if (serviceInput) serviceInput.value = val;
        scrollToElement(formSection);
      });
    });
  }

  /* --- Калькулятор времени и стоимости визита --- */
  function formatDuration(minutes) {
    if (!minutes) return '0 мин';
    var hours = Math.floor(minutes / 60);
    var mins = minutes % 60;
    if (hours === 0) return mins + ' мин';
    var padded = mins < 10 ? '0' + mins : String(mins);
    return hours + ' ч ' + padded + ' мин';
  }

  function initEstimator() {
    var container = document.getElementById('estimator-options');
    var durationEl = document.getElementById('est-duration');
    var totalEl = document.getElementById('est-total');
    var applyBtn = document.getElementById('est-apply-btn');
    var serviceInput = document.getElementById('lead-service');
    var formSection = document.getElementById('lead-form-section');
    if (!container || !durationEl || !totalEl) return;

    var checkboxes = container.querySelectorAll('input[type="checkbox"]');
    var lengthRadios = document.querySelectorAll('input[name="hair-length"]');

    function recalculate(shouldAnimate) {
      var multiplier = 1;
      lengthRadios.forEach(function (radio) {
        if (radio.checked) multiplier = parseFloat(radio.value) || 1;
      });

      var totalPrice = 0;
      var totalMinutes = 0;
      var selectedLabels = [];

      checkboxes.forEach(function (box) {
        if (!box.checked) return;
        var basePrice = parseFloat(box.getAttribute('data-price')) || 0;
        var baseMinutes = parseInt(box.getAttribute('data-minutes'), 10) || 0;
        var isScalable = box.getAttribute('data-scale') === '1';
        var factor = isScalable ? multiplier : 1;

        totalPrice += Math.round(basePrice * factor);
        totalMinutes += Math.round(baseMinutes * (isScalable && multiplier > 1 ? 1.15 : 1));
        selectedLabels.push(box.getAttribute('data-label') || '');
      });

      durationEl.textContent = formatDuration(totalMinutes);
      if (shouldAnimate) {
        animatePrice(totalEl, totalPrice);
      } else {
        displayedPrice = totalPrice;
        totalEl.textContent = totalPrice > 0 ? 'от ' + totalPrice + ' BYN' : '0 BYN';
      }

      return {
        labels: selectedLabels,
        duration: formatDuration(totalMinutes),
        total: totalPrice
      };
    }

    checkboxes.forEach(function (box) {
      box.addEventListener('change', function () { recalculate(true); });
    });
    lengthRadios.forEach(function (radio) {
      radio.addEventListener('change', function () { recalculate(true); });
    });

    if (applyBtn) {
      applyBtn.addEventListener('click', function () {
        var result = recalculate(false);
        if (serviceInput) {
          serviceInput.value = result.labels.length
            ? result.labels.join(' + ') + ' (~' + result.duration + ', от ' + result.total + ' BYN)'
            : 'Консультация по процедурам';
        }
        scrollToElement(formSection);
      });
    }

    recalculate(false);
  }

  /* --- Аккордеон FAQ --- */
  function initFaq() {
    var triggers = document.querySelectorAll('.faq-trigger');
    triggers.forEach(function (trigger) {
      trigger.addEventListener('click', function () {
        var expanded = trigger.getAttribute('aria-expanded') === 'true';
        var item = trigger.closest('.faq-item');
        var answer = item ? item.querySelector('.faq-answer') : null;
        var icon = trigger.querySelector('.faq-icon');

        trigger.setAttribute('aria-expanded', expanded ? 'false' : 'true');
        if (answer) answer.hidden = expanded;
        if (icon) icon.textContent = expanded ? '+' : '−';
      });
    });
  }

  /* --- Десктопный Spotlight Glow + Магнитные CTA --- */
  function initInteractiveSpotlightAndMagnetics() {
    if (prefersReducedMotion()) return;
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return;

    document.querySelectorAll('.lookbook-frame, .estimator-box, .review-item, .form-card').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', (e.clientX - rect.left) + 'px');
        card.style.setProperty('--my', (e.clientY - rect.top) + 'px');
      });
    });

    if (window.gsap) {
      document.querySelectorAll('.btn-primary').forEach(function (btn) {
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

  /* --- Полная хореография GSAP + ScrollTrigger (Voyex Motion Suite) --- */
  function initMotion() {
    if (!window.gsap || prefersReducedMotion()) return;

    var gsap = window.gsap;
    var ST = window.ScrollTrigger;
    if (ST) gsap.registerPlugin(ST);

    // 1. Hero Entrance Timeline
    var heroTl = gsap.timeline({ defaults: { ease: 'power4.out' } });
    heroTl
      .from('.editorial-kicker', { y: -14, opacity: 0, duration: 0.6, clearProps: 'all' })
      .from('.editorial-rule', { scaleX: 0, transformOrigin: 'left center', duration: 0.85, clearProps: 'all' }, '-=0.4')
      .from('.hero-title', { y: 44, opacity: 0, duration: 0.9, clearProps: 'all' }, '-=0.6')
      .from('.hero-lead, .hero-cta-row, .hero-facts', { y: 28, opacity: 0, duration: 0.72, stagger: 0.1, clearProps: 'all' }, '-=0.6')
      .from('.lookbook-frame', {
        clipPath: 'inset(100% 0% 0% 0%)',
        opacity: 0,
        duration: 1.0,
        ease: 'power4.inOut',
        clearProps: 'all'
      }, '-=0.8')
      .from('.lookbook-frame img', { scale: 1.16, duration: 1.15, ease: 'power3.out', clearProps: 'transform' }, '-=0.95')
      .from('.lookbook-caption', { y: 16, opacity: 0, duration: 0.55, clearProps: 'all' }, '-=0.45');

    document.querySelectorAll('.kpi-num').forEach(animateTextValue);

    // 2. Kinetic Marquee + Scroll Velocity Boost
    var marqueeTrack = document.querySelector('.marquee-track');
    var marqueeTween = null;
    if (marqueeTrack) {
      marqueeTrack.style.animation = 'none';
      marqueeTween = gsap.to(marqueeTrack, {
        xPercent: -50,
        duration: 28,
        ease: 'none',
        repeat: -1
      });
    }

    if (!ST) return;

    if (marqueeTween) {
      ST.create({
        onUpdate: function (self) {
          var boost = 1 + Math.min(3.5, Math.abs(self.getVelocity()) / 450);
          gsap.to(marqueeTween, { timeScale: boost, duration: 0.25, overwrite: true });
          gsap.to(marqueeTween, { timeScale: 1, duration: 0.9, delay: 0.15, overwrite: 'auto' });
        }
      });
    }

    // Hero lookbook scrub parallax
    if (window.innerWidth > 960) {
      gsap.to('.lookbook-frame', {
        yPercent: -8,
        ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
      });
    }

    // Section reveals
    document.querySelectorAll('.gs-reveal').forEach(function (el) {
      gsap.from(el, {
        y: 32,
        opacity: 0,
        duration: 0.7,
        ease: 'power3.out',
        clearProps: 'all',
        scrollTrigger: { trigger: el, start: 'top 88%', toggleActions: 'play none none reverse' }
      });
    });

    // Services tab buttons & rows
    gsap.from('.tab-btn', {
      y: 18,
      opacity: 0,
      duration: 0.5,
      stagger: 0.07,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.tabs-bar', start: 'top 90%', toggleActions: 'play none none reverse' }
    });

    gsap.from('#panel-haircuts .menu-row', {
      y: 22,
      opacity: 0,
      duration: 0.55,
      stagger: 0.08,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '#tab-panels', start: 'top 88%', toggleActions: 'play none none reverse' }
    });

    // Craft photo clipPath + inner scrub parallax & progress hairline
    gsap.from('.craft-photo-wrap', {
      clipPath: 'inset(0% 100% 0% 0%)',
      opacity: 0,
      duration: 0.95,
      ease: 'power4.inOut',
      clearProps: 'all',
      scrollTrigger: { trigger: '.craft-photo-wrap', start: 'top 88%', toggleActions: 'play none none reverse' }
    });

    gsap.fromTo('.craft-photo-wrap img', { yPercent: -7, scale: 1.1 }, {
      yPercent: 7,
      scale: 1.0,
      ease: 'none',
      scrollTrigger: { trigger: '.craft-photo-wrap', start: 'top bottom', end: 'bottom top', scrub: true }
    });

    gsap.fromTo('#atelier-line-fill', { scaleX: 0 }, {
      scaleX: 1,
      ease: 'none',
      scrollTrigger: { trigger: '#atelier-line-track', start: 'top 85%', end: 'bottom 45%', scrub: true }
    });

    gsap.from('.estimator-box', {
      x: 40,
      opacity: 0,
      duration: 0.78,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.estimator-box', start: 'top 88%', toggleActions: 'play none none reverse' }
    });

    // Reviews & FAQ stagger
    gsap.from('.review-item', {
      x: -30,
      opacity: 0,
      duration: 0.65,
      stagger: 0.12,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.reviews-stack', start: 'top 88%', toggleActions: 'play none none reverse' }
    });

    gsap.from('.faq-item', {
      x: 26,
      opacity: 0,
      duration: 0.55,
      stagger: 0.08,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.faq-list', start: 'top 88%', toggleActions: 'play none none reverse' }
    });

    // Form card & fields
    gsap.from('.form-card', {
      y: 40,
      scale: 0.97,
      opacity: 0,
      duration: 0.78,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.form-card', start: 'top 88%', toggleActions: 'play none none reverse' }
    });

    gsap.from('.ws-form .ws-field, .ws-form .ws-consent, .ws-form .ws-submit-btn', {
      y: 16,
      opacity: 0,
      duration: 0.48,
      stagger: 0.07,
      ease: 'power2.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.form-card', start: 'top 84%', toggleActions: 'play none none reverse' }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initScrollProgress();
    initSmoothScroll();
    initRbPhoneMasks();
    initPrivacyModal();
    initLeadForm();
    initServiceTabs();
    initEstimator();
    initFaq();
    initInteractiveSpotlightAndMagnetics();
    initMotion();
  });
})();

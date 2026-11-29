(function () {
  'use strict';

  var TEXTURES = {
    matte: { label: 'Матовый', rate: 18 },
    satin: { label: 'Сатин', rate: 20 },
    gloss: { label: 'Глянец', rate: 21 },
    shadow: { label: 'Теневой профиль', rate: 32 }
  };

  var LIGHT_PRICE = 14;
  var CHANDELIER_PRICE = 20;

  function formatRbPhone(rawValue) {
    var digits = String(rawValue || '').replace(/\D/g, '');
    if (!digits) return '';
    if (digits.indexOf('80') === 0 && digits.length >= 10) {
      digits = '375' + digits.slice(2);
    } else if (digits.indexOf('375') !== 0) {
      if (!(digits.indexOf('37') === 0 || digits.indexOf('3') === 0)) {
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

  function initCeilingCalculator() {
    var areaRange = document.getElementById('calc-area-range');
    var areaInput = document.getElementById('calc-area-input');
    var textureButtons = document.querySelectorAll('[data-texture]');
    var lightsDec = document.getElementById('lights-dec');
    var lightsInc = document.getElementById('lights-inc');
    var lightsValEl = document.getElementById('lights-val');
    var chandDec = document.getElementById('chand-dec');
    var chandInc = document.getElementById('chand-inc');
    var chandValEl = document.getElementById('chand-val');
    var totalEl = document.getElementById('calc-total-byn');
    var breakdownEl = document.getElementById('calc-breakdown');
    var applyBtn = document.getElementById('calc-apply-btn');
    var serviceInput = document.getElementById('lead-service');

    if (!areaRange || !areaInput || !totalEl) return;

    var state = {
      area: 18,
      texture: 'shadow',
      lights: 6,
      chandeliers: 1
    };

    function clampArea(val) {
      var n = parseInt(val, 10);
      if (isNaN(n)) n = 18;
      return Math.max(6, Math.min(80, n));
    }

    function computeTotal() {
      var tex = TEXTURES[state.texture] || TEXTURES.matte;
      var canvasCost = state.area * tex.rate;
      var lightsCost = state.lights * LIGHT_PRICE;
      var chandCost = state.chandeliers * CHANDELIER_PRICE;
      return {
        tex: tex,
        total: canvasCost + lightsCost + chandCost
      };
    }

    function render() {
      areaRange.value = String(state.area);
      areaInput.value = String(state.area);
      lightsValEl.textContent = String(state.lights);
      chandValEl.textContent = String(state.chandeliers);

      textureButtons.forEach(function (btn) {
        btn.classList.toggle('is-active', btn.getAttribute('data-texture') === state.texture);
      });

      var res = computeTotal();
      totalEl.textContent = '~' + res.total + ' BYN';
      breakdownEl.textContent =
        state.area + ' м² × ' + res.tex.rate + ' BYN (' + res.tex.label + ') + ' +
        state.lights + ' светильн. + ' + state.chandeliers + ' люстр.';
    }

    areaRange.addEventListener('input', function () {
      state.area = clampArea(areaRange.value);
      render();
    });

    areaInput.addEventListener('change', function () {
      state.area = clampArea(areaInput.value);
      render();
    });

    textureButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.texture = btn.getAttribute('data-texture');
        render();
      });
    });

    lightsDec.addEventListener('click', function () {
      state.lights = Math.max(0, state.lights - 1);
      render();
    });

    lightsInc.addEventListener('click', function () {
      state.lights = Math.min(24, state.lights + 1);
      render();
    });

    chandDec.addEventListener('click', function () {
      state.chandeliers = Math.max(0, state.chandeliers - 1);
      render();
    });

    chandInc.addEventListener('click', function () {
      state.chandeliers = Math.min(4, state.chandeliers + 1);
      render();
    });

    if (applyBtn && serviceInput) {
      applyBtn.addEventListener('click', function () {
        var res = computeTotal();
        serviceInput.value =
          'Расчёт потолка: ' + state.area + ' м², ' + res.tex.label +
          ', светильников: ' + state.lights + ', люстр: ' + state.chandeliers +
          ' (~' + res.total + ' BYN)';
        var orderEl = document.getElementById('order');
        if (orderEl) orderEl.scrollIntoView({ behavior: 'smooth' });
        var nameInput = document.getElementById('lead-name');
        if (nameInput) nameInput.focus();
      });
    }

    render();
  }

  function initRbPhoneMasks() {
    var inputs = document.querySelectorAll('[data-phone-rb]');
    inputs.forEach(function (input) {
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
  }

  function initPrivacyModal() {
    var modal = document.getElementById('privacy-modal');
    if (!modal) return;
    var openers = document.querySelectorAll('[data-open-privacy]');
    var closers = modal.querySelectorAll('[data-close-privacy]');

    function openModal() {
      modal.hidden = false;
      document.body.style.overflow = 'hidden';
    }
    function closeModal() {
      modal.hidden = true;
      document.body.style.overflow = '';
    }

    openers.forEach(function (btn) {
      btn.addEventListener('click', openModal);
    });
    closers.forEach(function (btn) {
      btn.addEventListener('click', closeModal);
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !modal.hidden) closeModal();
    });
  }

  function initLeadForm() {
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

      var nameVal = nameInput ? nameInput.value.trim() : '';
      var phoneVal = phoneInput ? phoneInput.value.trim() : '';

      if (nameVal.length < 2) {
        setStatus('Укажите ваше имя (минимум 2 символа).', 'error');
        if (nameInput) nameInput.focus();
        return;
      }

      if (!isValidRbPhone(phoneVal)) {
        setStatus('Введите корректный номер РБ в формате +375 (XX) XXX-XX-XX.', 'error');
        if (phoneInput) phoneInput.focus();
        return;
      }

      if (consentInput && !consentInput.checked) {
        setStatus('Подтвердите согласие на обработку персональных данных.', 'error');
        consentInput.focus();
        return;
      }

      var cfg = window.SITE_CONFIG || {};
      if (cfg.demoMode !== false) {
        setStatus(
          'Демо-режим: расчёт и заявка на замер проверены! В рабочей версии сайта они мгновенно уходят в Telegram мастера.',
          'success'
        );
        form.reset();
      }
    });
  }

  function initAnimations() {
    if (!window.gsap) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (window.ScrollTrigger) {
      window.gsap.registerPlugin(window.ScrollTrigger);
    }

    window.gsap.from('.hero-left > *, .hero-calc', {
      y: 16,
      opacity: 0,
      duration: 0.45,
      stagger: 0.06,
      ease: 'power2.out',
      clearProps: 'all'
    });

    if (window.ScrollTrigger) {
      window.gsap.utils.toArray('.matrix-cell, .spec-col, .review-row').forEach(function (el) {
        window.gsap.from(el, {
          y: 14,
          opacity: 0,
          duration: 0.4,
          ease: 'power2.out',
          clearProps: 'all',
          scrollTrigger: {
            trigger: el,
            start: 'top 90%',
            once: true
          }
        });
      });
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    initCeilingCalculator();
    initRbPhoneMasks();
    initPrivacyModal();
    initLeadForm();
    initAnimations();
  });
})();

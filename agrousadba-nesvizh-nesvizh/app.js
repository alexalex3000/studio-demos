(function () {
  'use strict';

  var FORMATS = {
    couple: { label: 'Сутки на двоих', base: 140, unit: 'сутки' },
    family: { label: 'Семейный отдых (до 6 гостей)', base: 240, unit: 'сутки' },
    banquet: { label: 'Банкет или компания (до 16 гостей)', base: 420, unit: 'сутки' }
  };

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

  function initStayEstimator() {
    var formatBtns = document.querySelectorAll('[data-stay-format]');
    var nightsDec = document.getElementById('nights-dec');
    var nightsInc = document.getElementById('nights-inc');
    var nightsValEl = document.getElementById('nights-val');
    var addonChecks = document.querySelectorAll('[data-addon-price]');
    var totalEl = document.getElementById('stay-total-byn');
    var noteEl = document.getElementById('stay-total-note');
    var applyBtn = document.getElementById('stay-apply-btn');
    var serviceInput = document.getElementById('lead-service');

    if (!formatBtns.length || !totalEl) return;

    var state = {
      format: 'family',
      nights: 2
    };

    function calc() {
      var fmt = FORMATS[state.format] || FORMATS.family;
      var total = fmt.base * state.nights;
      var addons = [];

      addonChecks.forEach(function (chk) {
        if (chk.checked) {
          var addCost = parseInt(chk.getAttribute('data-addon-price'), 10) || 0;
          total += addCost;
          addons.push(chk.getAttribute('data-addon-label'));
        }
      });

      return { fmt: fmt, total: total, addons: addons };
    }

    function render() {
      formatBtns.forEach(function (btn) {
        btn.classList.toggle('is-active', btn.getAttribute('data-stay-format') === state.format);
      });
      nightsValEl.textContent = String(state.nights);

      var res = calc();
      totalEl.textContent = '~' + res.total + ' BYN';
      var addonText = res.addons.length ? ' + ' + res.addons.join(', ') : '';
      noteEl.textContent = res.fmt.label + ', ' + state.nights + ' сут.' + addonText;
    }

    formatBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.format = btn.getAttribute('data-stay-format');
        render();
      });
    });

    nightsDec.addEventListener('click', function () {
      state.nights = Math.max(1, state.nights - 1);
      render();
    });

    nightsInc.addEventListener('click', function () {
      state.nights = Math.min(14, state.nights + 1);
      render();
    });

    addonChecks.forEach(function (chk) {
      chk.addEventListener('change', render);
    });

    if (applyBtn && serviceInput) {
      applyBtn.addEventListener('click', function () {
        var res = calc();
        var addonText = res.addons.length ? '; доп.: ' + res.addons.join(', ') : '';
        serviceInput.value = res.fmt.label + ', ' + state.nights + ' сут.' + addonText + ' (~' + res.total + ' BYN)';
        var bookingEl = document.getElementById('booking');
        if (bookingEl) bookingEl.scrollIntoView({ behavior: 'smooth' });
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
          'Демо-режим: запрос на бронь дат проверен! В рабочей версии сайта хозяин усадьбы сразу получит уведомление.',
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

    window.gsap.from('.hero-content > *', {
      y: 20,
      opacity: 0,
      duration: 0.6,
      stagger: 0.09,
      ease: 'power2.out',
      clearProps: 'all'
    });

    if (window.ScrollTrigger) {
      window.gsap.utils.toArray('.spread-photo, .stay-calc, .tariff-card, .guest-quote').forEach(function (el) {
        window.gsap.from(el, {
          y: 16,
          opacity: 0,
          duration: 0.48,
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
    initStayEstimator();
    initRbPhoneMasks();
    initPrivacyModal();
    initLeadForm();
    initAnimations();
  });
})();

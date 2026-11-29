(function () {
  'use strict';

  var CASES = {
    therapy: {
      label: 'Терапия и лечение',
      symptoms: [
        {
          id: 'caries',
          name: 'Кариес или скол пломбы',
          summary: 'Аккуратное лечение с местной анестезией и фотополимерной реставрацией.',
          price: 'от 95 BYN',
          duration: '40–60 минут'
        },
        {
          id: 'pain',
          name: 'Острая боль / каналы',
          summary: 'Диагностика, снятие острой боли и эндодонтическое лечение каналов.',
          price: 'от 140 BYN',
          duration: '60–90 минут'
        }
      ]
    },
    hygiene: {
      label: 'Профессиональная чистка',
      symptoms: [
        {
          id: 'stone',
          name: 'Зубной камень и налёт',
          summary: 'Ультразвуковое снятие отложений, полировка пастой и реминерализация эмали.',
          price: 'от 110 BYN',
          duration: '45–50 минут'
        },
        {
          id: 'sensitivity',
          name: 'Чувствительность и дёсны',
          summary: 'Деликатная чистка с защитным покрытием фторлаком и подбором домашнего ухода.',
          price: 'от 125 BYN',
          duration: '50 минут'
        }
      ]
    },
    prosthetics: {
      label: 'Протезирование',
      symptoms: [
        {
          id: 'crown',
          name: 'Коронка на зуб',
          summary: 'Подготовка зуба и изготовление металлокерамической или циркониевой коронки.',
          price: 'от 360 BYN',
          duration: '2–3 визита'
        },
        {
          id: 'bridge',
          name: 'Восстановление ряда',
          summary: 'Составление плана съёмного или мостовидного протезирования по слепкам.',
          price: 'от 490 BYN',
          duration: 'от 7 дней'
        }
      ]
    },
    consult: {
      label: 'Консультация',
      symptoms: [
        {
          id: 'checkup',
          name: 'Плановый осмотр',
          summary: 'Осмотр полости рта, оценка состояния старых пломб и письменный план в BYN.',
          price: 'от 25 BYN',
          duration: '25 минут'
        },
        {
          id: 'second',
          name: 'План лечения / второе мнение',
          summary: 'Разбор сложного случая и пошаговая смета без навязанных процедур.',
          price: 'от 35 BYN',
          duration: '35 минут'
        }
      ]
    }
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

  function initEstimator() {
    var tabButtons = document.querySelectorAll('[data-est-direction]');
    var symptomHost = document.getElementById('est-symptoms');
    var titleEl = document.getElementById('est-result-title');
    var descEl = document.getElementById('est-result-desc');
    var priceEl = document.getElementById('est-result-price');
    var timeEl = document.getElementById('est-result-time');
    var applyBtn = document.getElementById('est-apply-btn');
    var serviceInput = document.getElementById('lead-service');

    if (!tabButtons.length || !symptomHost) return;

    var currentDir = 'therapy';
    var currentSymIdx = 0;

    function render() {
      var dirData = CASES[currentDir];
      var sym = dirData.symptoms[currentSymIdx] || dirData.symptoms[0];

      tabButtons.forEach(function (btn) {
        btn.classList.toggle('is-active', btn.getAttribute('data-est-direction') === currentDir);
      });

      symptomHost.innerHTML = '';
      dirData.symptoms.forEach(function (item, idx) {
        var chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'symptom-chip' + (idx === currentSymIdx ? ' is-active' : '');
        chip.textContent = item.name;
        chip.addEventListener('click', function () {
          currentSymIdx = idx;
          render();
        });
        symptomHost.appendChild(chip);
      });

      titleEl.textContent = dirData.label + ' — ' + sym.name;
      descEl.textContent = sym.summary;
      priceEl.textContent = sym.price;
      timeEl.textContent = 'Ориентир по времени: ' + sym.duration;
    }

    tabButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        currentDir = btn.getAttribute('data-est-direction');
        currentSymIdx = 0;
        render();
      });
    });

    if (applyBtn && serviceInput) {
      applyBtn.addEventListener('click', function () {
        var dirData = CASES[currentDir];
        var sym = dirData.symptoms[currentSymIdx] || dirData.symptoms[0];
        serviceInput.value = dirData.label + ': ' + sym.name + ' (' + sym.price + ')';
        var formEl = document.getElementById('appointment');
        if (formEl) {
          formEl.scrollIntoView({ behavior: 'smooth' });
        }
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
          'Демо-режим: заявка успешно проверена! В рабочей версии сайта администратор клиники получит её для обратного звонка.',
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

    window.gsap.from('.hero-copy > *', {
      y: 18,
      opacity: 0,
      duration: 0.55,
      stagger: 0.08,
      ease: 'power2.out',
      clearProps: 'all'
    });

    if (window.ScrollTrigger) {
      window.gsap.utils.toArray('.ledger-group, .review-item, .protocol-step').forEach(function (el) {
        window.gsap.from(el, {
          y: 16,
          opacity: 0,
          duration: 0.45,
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
    initEstimator();
    initRbPhoneMasks();
    initPrivacyModal();
    initLeadForm();
    initAnimations();
  });
})();

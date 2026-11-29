(function () {
  'use strict';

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

  function initRbPhoneMasks() {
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
  }

  function initPrivacyModal() {
    var modal = document.getElementById('privacy-modal');
    if (!modal) return;
    function openModal() {
      modal.hidden = false;
      document.body.style.overflow = 'hidden';
    }
    function closeModal() {
      modal.hidden = true;
      document.body.style.overflow = '';
    }
    document.querySelectorAll('[data-open-privacy]').forEach(function (btn) {
      btn.addEventListener('click', openModal);
    });
    modal.querySelectorAll('[data-close-privacy]').forEach(function (btn) {
      btn.addEventListener('click', closeModal);
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !modal.hidden) closeModal();
    });
  }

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
          'Демо-режим: запрос успешно проверен! В рабочей версии сайта он мгновенно поступает юристу-медиатору.',
          'success'
        );
        form.reset();
      }
    });
  }

  function initEstimator() {
    var topicBtns = document.querySelectorAll('.est-btn');
    var depthBtns = document.querySelectorAll('.depth-btn');
    var metaEl = document.getElementById('est-meta');
    var descEl = document.getElementById('est-desc');
    var totalEl = document.getElementById('est-total');
    var applyBtn = document.getElementById('est-apply-btn');
    var serviceInput = document.getElementById('lead-service');
    var consultSection = document.getElementById('consultation');

    if (!totalEl || !descEl || !metaEl) return;

    var state = {
      topic: 'Медиация и семейные споры',
      base: 90,
      mult: 1,
      depthLabel: 'Первичная консультация (45 мин)',
      term: 'в день обращения'
    };

    function render() {
      var price = Math.round((state.base * state.mult) / 5) * 5;
      metaEl.textContent = 'Срок подготовки: ' + state.term;
      descEl.textContent = state.topic + ' — ' + state.depthLabel;
      totalEl.textContent = 'от ' + price;
      return state.topic + ' (' + state.depthLabel + ', от ' + price + ' BYN)';
    }

    topicBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        topicBtns.forEach(function (b) { b.classList.remove('is-active'); });
        btn.classList.add('is-active');
        state.topic = btn.getAttribute('data-topic') || 'Медиация и семейные споры';
        state.base = Number(btn.getAttribute('data-base') || 90);
        render();
      });
    });

    depthBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        depthBtns.forEach(function (b) { b.classList.remove('is-active'); });
        btn.classList.add('is-active');
        state.mult = Number(btn.getAttribute('data-mult') || 1);
        state.depthLabel = btn.getAttribute('data-label') || 'Первичная консультация';
        state.term = btn.getAttribute('data-term') || 'в день обращения';
        render();
      });
    });

    if (applyBtn) {
      applyBtn.addEventListener('click', function () {
        var text = render();
        if (serviceInput) serviceInput.value = text;
        if (consultSection) consultSection.scrollIntoView({ behavior: 'smooth' });
      });
    }

    render();
  }

  function initAnimations() {
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !window.gsap) return;

    if (window.ScrollTrigger) {
      window.gsap.registerPlugin(window.ScrollTrigger);
    }

    window.gsap.utils.toArray('.legal-reveal').forEach(function (el) {
      window.gsap.from(el, {
        y: 18,
        opacity: 0,
        duration: 0.48,
        ease: 'power2.out',
        clearProps: 'opacity,transform',
        scrollTrigger: window.ScrollTrigger
          ? { trigger: el, start: 'top 90%', once: true }
          : undefined
      });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initRbPhoneMasks();
    initPrivacyModal();
    initLeadForm();
    initEstimator();
    initAnimations();
  });
})();

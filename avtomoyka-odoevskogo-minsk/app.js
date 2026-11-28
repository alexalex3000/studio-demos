(function () {
  'use strict';

  var cfg = window.SITE_CONFIG || {};

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderServices() {
    var container = document.getElementById('services-grid');
    if (!container || !Array.isArray(cfg.services)) return;

    container.innerHTML = cfg.services
      .map(function (item) {
        return (
          '<article class="service-card">' +
          '  <div class="service-thumb">' +
          '    <img src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(item.alt) + '" loading="lazy" />' +
          '    <span class="service-tag">' + escapeHtml(item.tag) + '</span>' +
          '  </div>' +
          '  <div class="service-body">' +
          '    <div class="service-top">' +
          '      <h3 class="service-title">' + escapeHtml(item.title) + '</h3>' +
          '      <span class="service-price">' + escapeHtml(item.price) + '</span>' +
          '    </div>' +
          '    <div class="service-meta">' +
          '      <span>Время: ' + escapeHtml(item.time) + '</span>' +
          '      <span>• ' + escapeHtml(item.oldNote) + '</span>' +
          '    </div>' +
          '    <p class="service-desc">' + escapeHtml(item.desc) + '</p>' +
          '    <button type="button" class="btn btn-primary service-btn" data-select-service="' + escapeHtml(item.title) + '">' +
          '      Записаться' +
          '    </button>' +
          '  </div>' +
          '</article>'
        );
      })
      .join('');
  }

  function renderPriceList() {
    var container = document.getElementById('extra-price-list');
    if (!container || !Array.isArray(cfg.extraPriceList)) return;

    container.innerHTML = cfg.extraPriceList
      .map(function (row) {
        return (
          '<div class="price-row">' +
          '  <span class="price-row-name">' + escapeHtml(row.name) + '</span>' +
          '  <span class="price-row-right">' +
          '    <span class="price-row-time">' + escapeHtml(row.duration) + '</span>' +
          '    <span class="price-row-cost">' + escapeHtml(row.price) + '</span>' +
          '  </span>' +
          '</div>'
        );
      })
      .join('');
  }

  function renderReviews() {
    var container = document.getElementById('reviews-grid');
    if (!container || !Array.isArray(cfg.reviews)) return;

    container.innerHTML = cfg.reviews
      .map(function (rev) {
        return (
          '<article class="review-card">' +
          '  <div class="review-head">' +
          '    <div>' +
          '      <div class="review-author">' + escapeHtml(rev.author) + '</div>' +
          '      <div class="review-meta">' + escapeHtml(rev.meta) + '</div>' +
          '    </div>' +
          '    <span class="review-score" aria-label="Оценка ' + escapeHtml(rev.rating) + '">' +
          '      ★ ' + escapeHtml(rev.rating) +
          '    </span>' +
          '  </div>' +
          '  <p class="review-text">' + escapeHtml(rev.text) + '</p>' +
          '</article>'
        );
      })
      .join('');
  }

  function renderFaq() {
    var container = document.getElementById('faq-list');
    if (!container || !Array.isArray(cfg.faqs)) return;

    container.innerHTML = cfg.faqs
      .map(function (faq, idx) {
        return (
          '<details class="faq-item"' + (idx === 0 ? ' open' : '') + '>' +
          '  <summary>' + escapeHtml(faq.q) + '</summary>' +
          '  <p class="faq-answer">' + escapeHtml(faq.a) + '</p>' +
          '</details>'
        );
      })
      .join('');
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
    return /^375\d{9}$/.test(digits);
  }

  function initServiceSelectButtons() {
    document.addEventListener('click', function (event) {
      var btn = event.target.closest('[data-select-service]');
      if (!btn) return;
      var serviceName = btn.getAttribute('data-select-service');
      var serviceInput = document.getElementById('lead-service');
      var bookingSection = document.getElementById('booking');
      if (serviceInput) {
        serviceInput.value = serviceName;
      }
      if (bookingSection) {
        bookingSection.scrollIntoView({ behavior: 'smooth' });
      }
      var nameInput = document.getElementById('lead-name');
      if (nameInput) {
        setTimeout(function () {
          nameInput.focus();
        }, 350);
      }
    });
  }

  function initPhoneMask() {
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
      if (event.key === 'Escape' && !modal.hidden) {
        closeModal();
      }
    });
  }

  function initLeadForm() {
    var form = document.getElementById('lead-form');
    if (!form) return;
    var statusEl = document.getElementById('lead-form-status');
    var isDemo = typeof cfg.demoMode === 'boolean' ? cfg.demoMode : true;

    function setStatus(text, type) {
      if (!statusEl) return;
      statusEl.textContent = text;
      statusEl.className = 'ws-form-status' + (type ? ' is-' + type : '');
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();

      var honeypot = form.querySelector('[name="website"]');
      if (honeypot && honeypot.value.trim() !== '') return;

      var nameInput = form.querySelector('[name="name"]');
      var phoneInput = form.querySelector('[name="phone"]');
      var consentInput = form.querySelector('[name="consent"]');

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

      if (isDemo) {
        setStatus(
          'Заявка проверена (демо-режим)! После запуска сайта на хостинге она мгновенно придёт администратору мойки в Telegram.',
          'success'
        );
        form.reset();
        return;
      }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    renderServices();
    renderPriceList();
    renderReviews();
    renderFaq();
    initServiceSelectButtons();
    initPhoneMask();
    initPrivacyModal();
    initLeadForm();
  });
})();

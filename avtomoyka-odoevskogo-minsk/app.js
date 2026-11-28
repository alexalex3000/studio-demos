(function () {
  'use strict';

  var cfg = window.SITE_CONFIG || {};
  var activeClass = (cfg.vehicleClasses && cfg.vehicleClasses[0]) || { id: 'sedan', label: 'Седан', factor: 1 };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function calcPrice(baseByn, factor) {
    return Math.round((baseByn * factor) / 1) + ' BYN';
  }

  function renderSwitcher() {
    var box = document.getElementById('class-switcher');
    if (!box || !Array.isArray(cfg.vehicleClasses)) return;

    box.innerHTML = cfg.vehicleClasses
      .map(function (cls) {
        var active = cls.id === activeClass.id ? ' is-active' : '';
        return (
          '<button type="button" class="class-btn' + active + '" role="tab" aria-selected="' +
          (cls.id === activeClass.id ? 'true' : 'false') + '" data-class-id="' + escapeHtml(cls.id) + '">' +
          escapeHtml(cls.label) +
          '</button>'
        );
      })
      .join('');
  }

  function renderPriceMatrix() {
    var container = document.getElementById('price-matrix');
    if (!container || !Array.isArray(cfg.priceItems)) return;

    container.innerHTML = cfg.priceItems
      .map(function (item) {
        var priceText = 'от ' + calcPrice(item.baseByn, activeClass.factor);
        return (
          '<div class="matrix-row">' +
          '  <div>' +
          '    <div class="matrix-title">' + escapeHtml(item.name) + '</div>' +
          '    <div class="matrix-desc">' + escapeHtml(item.desc) + '</div>' +
          '  </div>' +
          '  <span class="matrix-time">' + escapeHtml(item.duration) + '</span>' +
          '  <span class="matrix-price">' + escapeHtml(priceText) + '</span>' +
          '  <button type="button" class="matrix-book" data-pick-service="' + escapeHtml(item.name) + ' (' + escapeHtml(activeClass.label) + ', ' + escapeHtml(priceText) + ')">Выбрать</button>' +
          '</div>'
        );
      })
      .join('');
  }

  function renderReviewsAndFaq() {
    var qEl = document.getElementById('quotes-stream');
    if (qEl && Array.isArray(cfg.reviews)) {
      qEl.innerHTML = cfg.reviews
        .map(function (r) {
          return (
            '<blockquote class="quote-item">' +
            '  <p>«' + escapeHtml(r.text) + '»</p>' +
            '  <div class="quote-author">' + escapeHtml(r.author) + '</div>' +
            '  <div class="quote-tag">' + escapeHtml(r.tag) + '</div>' +
            '</blockquote>'
          );
        })
        .join('');
    }

    var fEl = document.getElementById('faq-accordion');
    if (fEl && Array.isArray(cfg.faqs)) {
      fEl.innerHTML = cfg.faqs
        .map(function (f, i) {
          return (
            '<details' + (i === 0 ? ' open' : '') + '>' +
            '  <summary>' + escapeHtml(f.q) + '</summary>' +
            '  <p>' + escapeHtml(f.a) + '</p>' +
            '</details>'
          );
        })
        .join('');
    }
  }

  function initInteractiveCalculator() {
    document.addEventListener('click', function (event) {
      var clsBtn = event.target.closest('[data-class-id]');
      if (clsBtn && Array.isArray(cfg.vehicleClasses)) {
        var id = clsBtn.getAttribute('data-class-id');
        var found = cfg.vehicleClasses.find(function (c) { return c.id === id; });
        if (found) {
          activeClass = found;
          renderSwitcher();
          renderPriceMatrix();
        }
        return;
      }

      var pickBtn = event.target.closest('[data-pick-service]');
      if (pickBtn) {
        var serviceInput = document.getElementById('lead-service');
        var booking = document.getElementById('booking');
        if (serviceInput) serviceInput.value = pickBtn.getAttribute('data-pick-service');
        if (booking) booking.scrollIntoView({ behavior: 'smooth' });
        var nameInput = document.getElementById('lead-name');
        if (nameInput) setTimeout(function () { nameInput.focus(); }, 300);
      }
    });
  }

  function formatRbPhone(rawValue) {
    var digits = String(rawValue || '').replace(/\D/g, '');
    if (!digits) return '';
    if (digits.indexOf('80') === 0 && digits.length >= 10) digits = '375' + digits.slice(2);
    else if (digits.indexOf('375') !== 0 && digits.indexOf('37') !== 0 && digits.indexOf('3') !== 0) digits = '375' + digits;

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

  function initPhoneMask() {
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
    function openModal() { modal.hidden = false; document.body.style.overflow = 'hidden'; }
    function closeModal() { modal.hidden = true; document.body.style.overflow = ''; }
    document.querySelectorAll('[data-open-privacy]').forEach(function (b) { b.addEventListener('click', openModal); });
    modal.querySelectorAll('[data-close-privacy]').forEach(function (b) { b.addEventListener('click', closeModal); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !modal.hidden) closeModal(); });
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
      var hp = form.querySelector('[name="website"]');
      if (hp && hp.value.trim() !== '') return;

      var nameInput = form.querySelector('[name="name"]');
      var phoneInput = form.querySelector('[name="phone"]');
      var consentInput = form.querySelector('[name="consent"]');

      if (!nameInput || nameInput.value.trim().length < 2) {
        setStatus('Укажите ваше имя (минимум 2 символа).', 'error');
        if (nameInput) nameInput.focus();
        return;
      }
      if (!phoneInput || !/^375\d{9}$/.test(phoneInput.value.replace(/\D/g, ''))) {
        setStatus('Введите номер в формате +375 (XX) XXX-XX-XX.', 'error');
        if (phoneInput) phoneInput.focus();
        return;
      }
      if (consentInput && !consentInput.checked) {
        setStatus('Подтвердите согласие на обработку персональных данных.', 'error');
        consentInput.focus();
        return;
      }

      if (isDemo) {
        setStatus('Заявка проверена (демо-режим)! В рабочей версии она сразу приходит администратору в Telegram.', 'success');
        form.reset();
      }
    });
  }

  function initAnimations() {
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !window.gsap) return;

    if (window.ScrollTrigger) {
      window.gsap.registerPlugin(window.ScrollTrigger);
    }

    window.gsap.from('.gs-hero', {
      y: 26,
      opacity: 0,
      duration: 0.85,
      stagger: 0.12,
      ease: 'power3.out',
      clearProps: 'transform,opacity'
    });

    if (window.ScrollTrigger) {
      window.gsap.utils.toArray('.gs-reveal').forEach(function (el) {
        window.gsap.from(el, {
          y: 28,
          opacity: 0,
          duration: 0.65,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: el,
            start: 'top 86%',
            once: true
          }
        });
      });

      window.gsap.utils.toArray('.parallax-img').forEach(function (img) {
        window.gsap.to(img, {
          yPercent: -7,
          ease: 'none',
          scrollTrigger: {
            trigger: img.parentElement,
            scrub: 0.6
          }
        });
      });
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    renderSwitcher();
    renderPriceMatrix();
    renderReviewsAndFaq();
    initInteractiveCalculator();
    initPhoneMask();
    initPrivacyModal();
    initLeadForm();
    initAnimations();
  });
})();

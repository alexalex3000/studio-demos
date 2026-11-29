(function () {
  'use strict';

  var cfg = window.SITE_CONFIG || {};
  var activeCategory = 'all';
  var activeTier = 'master';

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderServices() {
    var tabsEl = document.getElementById('cat-tabs');
    var tableEl = document.getElementById('rates-table');
    var categories = Array.isArray(cfg.categories) ? cfg.categories : [];
    var items = Array.isArray(cfg.services) ? cfg.services : [];

    if (tabsEl) {
      tabsEl.innerHTML = categories
        .map(function (c) {
          var cls = c.id === activeCategory ? 'cat-tab is-active' : 'cat-tab';
          return '<button type="button" class="' + cls + '" data-cat-tab="' + escapeHtml(c.id) + '">' + escapeHtml(c.label) + '</button>';
        })
        .join('');
    }

    if (tableEl) {
      var filtered = items.filter(function (item) {
        return activeCategory === 'all' || item.category === activeCategory;
      });
      var tierLabel = activeTier === 'top' ? 'Топ-мастер' : 'Мастер';

      tableEl.innerHTML = filtered
        .map(function (item) {
          var price = activeTier === 'top' ? item.topPrice : item.masterPrice;
          var priceText = 'от ' + price + ' BYN';
          var payload = item.name + ' — ' + tierLabel + ' (' + priceText + ')';
          return (
            '<div class="rate-row">' +
            '  <div>' +
            '    <span class="rate-name">' + escapeHtml(item.name) + '</span>' +
            '    <span class="rate-note">' + escapeHtml(item.note) + '</span>' +
            '  </div>' +
            '  <span class="rate-time">' + escapeHtml(item.duration) + '</span>' +
            '  <div class="rate-right">' +
            '    <span class="rate-price">' + escapeHtml(priceText) + '</span>' +
            '    <button type="button" class="rate-pick" data-pick-service="' + escapeHtml(payload) + '">Выбрать</button>' +
            '  </div>' +
            '</div>'
          );
        })
        .join('');
    }
  }

  function renderReviewsAndFaq() {
    var reviewsEl = document.getElementById('reviews-stack');
    if (reviewsEl && Array.isArray(cfg.reviews)) {
      reviewsEl.innerHTML = cfg.reviews
        .map(function (r) {
          return (
            '<article class="review-item">' +
            '  <p>«' + escapeHtml(r.text) + '»</p>' +
            '  <div class="review-meta">' +
            '    <strong>' + escapeHtml(r.author) + '</strong>' +
            '    <span>' + escapeHtml(r.source) + ' · ★ ' + escapeHtml(r.rating) + '</span>' +
            '  </div>' +
            '</article>'
          );
        })
        .join('');
    }

    var faqEl = document.getElementById('faq-list');
    if (faqEl && Array.isArray(cfg.faqs)) {
      faqEl.innerHTML = cfg.faqs
        .map(function (f, idx) {
          return (
            '<details' + (idx === 0 ? ' open' : '') + '>' +
            '  <summary>' + escapeHtml(f.q) + '</summary>' +
            '  <p>' + escapeHtml(f.a) + '</p>' +
            '</details>'
          );
        })
        .join('');
    }
  }

  function initControls() {
    document.addEventListener('click', function (e) {
      var tierBtn = e.target.closest('[data-tier]');
      if (tierBtn) {
        activeTier = tierBtn.getAttribute('data-tier');
        document.querySelectorAll('[data-tier]').forEach(function (b) {
          b.classList.toggle('is-active', b === tierBtn);
        });
        renderServices();
        return;
      }

      var catBtn = e.target.closest('[data-cat-tab]');
      if (catBtn) {
        activeCategory = catBtn.getAttribute('data-cat-tab');
        renderServices();
        return;
      }

      var pickBtn = e.target.closest('[data-pick-service]');
      if (pickBtn) {
        var svcInput = document.getElementById('lead-service');
        var bookingEl = document.getElementById('booking');
        if (svcInput) svcInput.value = pickBtn.getAttribute('data-pick-service');
        if (bookingEl) bookingEl.scrollIntoView({ behavior: 'smooth' });
        var nameInput = document.getElementById('lead-name');
        if (nameInput) setTimeout(function () { nameInput.focus(); }, 320);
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
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !modal.hidden) closeModal();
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
      var hp = form.querySelector('[name="website"]');
      if (hp && hp.value.trim() !== '') return;

      var nameEl = form.querySelector('[name="name"]');
      var phoneEl = form.querySelector('[name="phone"]');
      var consentEl = form.querySelector('[name="consent"]');

      if (!nameEl || nameEl.value.trim().length < 2) {
        setStatus('Укажите ваше имя (минимум 2 символа).', 'error');
        if (nameEl) nameEl.focus();
        return;
      }
      if (!phoneEl || !/^375\d{9}$/.test(phoneEl.value.replace(/\D/g, ''))) {
        setStatus('Введите корректный номер РБ: +375 (XX) XXX-XX-XX.', 'error');
        if (phoneEl) phoneEl.focus();
        return;
      }
      if (consentEl && !consentEl.checked) {
        setStatus('Подтвердите согласие на обработку персональных данных.', 'error');
        consentEl.focus();
        return;
      }

      if (isDemo) {
        setStatus('Заявка проверена (демо-режим)! Администратор салона «Бывшие» свяжется с вами для подтверждения времени.', 'success');
        form.reset();
      }
    });
  }

  function initMotion() {
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !window.gsap) return;
    if (window.ScrollTrigger) window.gsap.registerPlugin(window.ScrollTrigger);

    window.gsap.from('.gs-cover', {
      y: 22,
      opacity: 0,
      duration: 0.75,
      stagger: 0.1,
      ease: 'power2.out',
      clearProps: 'transform,opacity'
    });

    if (window.ScrollTrigger) {
      window.gsap.utils.toArray('.gs-fade').forEach(function (el) {
        window.gsap.from(el, {
          y: 24,
          opacity: 0,
          duration: 0.65,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: el, start: 'top 86%', once: true }
        });
      });
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    renderServices();
    renderReviewsAndFaq();
    initControls();
    initPhoneMask();
    initPrivacyModal();
    initLeadForm();
    initMotion();
  });
})();

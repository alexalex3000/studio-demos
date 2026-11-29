(function () {
  'use strict';

  var cfg = window.SITE_CONFIG || {};
  var categories = Array.isArray(cfg.catalogCategories) ? cfg.catalogCategories : [];
  var services = Array.isArray(cfg.services) ? cfg.services : [];
  var activeCat = 'all';
  var searchQuery = '';

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderCatalog() {
    var tabsEl = document.getElementById('catalog-tabs');
    var gridEl = document.getElementById('catalog-grid');

    if (tabsEl) {
      tabsEl.innerHTML = categories
        .map(function (c) {
          var cls = c.id === activeCat ? 'cat-tab is-active' : 'cat-tab';
          return '<button type="button" class="' + cls + '" data-cat-id="' + escapeHtml(c.id) + '">' + escapeHtml(c.label) + '</button>';
        })
        .join('');
    }

    var q = searchQuery.trim().toLowerCase();
    var filtered = services.filter(function (s) {
      var catOk = activeCat === 'all' || s.category === activeCat;
      if (!catOk) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().indexOf(q) !== -1 ||
        s.note.toLowerCase().indexOf(q) !== -1 ||
        s.categoryLabel.toLowerCase().indexOf(q) !== -1
      );
    });

    if (gridEl) {
      if (filtered.length === 0) {
        gridEl.innerHTML = '<div class="catalog-empty">По вашему запросу услуги не найдены. Очистите строку поиска или выберите другую категорию.</div>';
        return;
      }

      gridEl.innerHTML = filtered
        .map(function (s) {
          var payload = s.name + ' (' + s.price + ')';
          return (
            '<article class="catalog-card">' +
            '  <div>' +
            '    <span class="cat-badge">' + escapeHtml(s.categoryLabel) + '</span>' +
            '    <h3 class="cat-name">' + escapeHtml(s.name) + '</h3>' +
            '    <p class="cat-note">' + escapeHtml(s.note) + '</p>' +
            '  </div>' +
            '  <div class="cat-card-foot">' +
            '    <div class="cat-price-wrap">' +
            '      <span class="cat-price">' + escapeHtml(s.price) + '</span>' +
            '      <span class="cat-time">' + escapeHtml(s.time) + '</span>' +
            '    </div>' +
            '    <button type="button" class="cat-book-btn" data-pick-service="' + escapeHtml(payload) + '">Записаться</button>' +
            '  </div>' +
            '</article>'
          );
        })
        .join('');
    }
  }

  function renderReviewsAndFaq() {
    var revEl = document.getElementById('reviews-row');
    if (revEl && Array.isArray(cfg.reviews)) {
      revEl.innerHTML = cfg.reviews
        .map(function (r) {
          return (
            '<blockquote class="mag-review">' +
            '  <p>«' + escapeHtml(r.text) + '»</p>' +
            '  <footer><strong>' + escapeHtml(r.author) + '</strong><span>' + escapeHtml(r.meta) + ' · ★ ' + escapeHtml(r.rating) + '</span></footer>' +
            '</blockquote>'
          );
        })
        .join('');
    }

    var faqEl = document.getElementById('faq-stack');
    if (faqEl && Array.isArray(cfg.faqs)) {
      faqEl.innerHTML = cfg.faqs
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

  function initEvents() {
    document.addEventListener('click', function (e) {
      var catBtn = e.target.closest('[data-cat-id]');
      if (catBtn) {
        activeCat = catBtn.getAttribute('data-cat-id');
        renderCatalog();
        return;
      }

      var pickBtn = e.target.closest('[data-pick-service]');
      if (pickBtn) {
        var svcInput = document.getElementById('lead-service');
        var bookingEl = document.getElementById('booking');
        if (svcInput) svcInput.value = pickBtn.getAttribute('data-pick-service');
        if (bookingEl) bookingEl.scrollIntoView({ behavior: 'smooth' });
        var nameInput = document.getElementById('lead-name');
        if (nameInput) setTimeout(function () { nameInput.focus(); }, 300);
      }
    });

    var searchInput = document.getElementById('catalog-search');
    if (searchInput) {
      searchInput.addEventListener('input', function () {
        searchQuery = searchInput.value;
        renderCatalog();
      });
    }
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
        setStatus('Демо-режим: заявка на обратный звонок салона «Ева» проверена! Администратор перезвонит в рабочие часы.', 'success');
        form.reset();
      }
    });
  }

  function initMotion() {
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !window.gsap) return;
    if (window.ScrollTrigger) window.gsap.registerPlugin(window.ScrollTrigger);

    window.gsap.fromTo('.gs-eva-hero',
      { y: 14, opacity: 0.45 },
      { y: 0, opacity: 1, duration: 0.55, ease: 'power2.out', clearProps: 'transform,opacity' }
    );

    if (window.ScrollTrigger) {
      window.gsap.utils.toArray('.gs-eva-reveal').forEach(function (el) {
        window.ScrollTrigger.create({
          trigger: el,
          start: 'top 95%',
          once: true,
          onEnter: function () {
            window.gsap.fromTo(el,
              { y: 18, opacity: 0.4 },
              { y: 0, opacity: 1, duration: 0.5, ease: 'power2.out', clearProps: 'transform,opacity' }
            );
          }
        });
      });
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    renderCatalog();
    renderReviewsAndFaq();
    initEvents();
    initPhoneMask();
    initPrivacyModal();
    initLeadForm();
    initMotion();
  });
})();

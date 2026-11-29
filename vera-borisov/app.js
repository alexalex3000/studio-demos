(function () {
  'use strict';

  var cfg = window.SITE_CONFIG || {};
  var lengths = Array.isArray(cfg.hairLengths) ? cfg.hairLengths : [];
  var activeLengthId = lengths[1] ? lengths[1].id : (lengths[0] ? lengths[0].id : 'medium');
  var hasDensityAddon = false;

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getActiveLength() {
    for (var i = 0; i < lengths.length; i += 1) {
      if (lengths[i].id === activeLengthId) return lengths[i];
    }
    return lengths[0] || { id: 'medium', label: 'Средние', hint: '', multiplierNote: '' };
  }

  function renderCalculator() {
    var switcherEl = document.getElementById('length-switcher');
    var hintEl = document.getElementById('length-hint-text');
    var badgeEl = document.getElementById('active-length-badge');
    var rowsEl = document.getElementById('hair-service-rows');
    var currentLen = getActiveLength();

    if (switcherEl) {
      switcherEl.innerHTML = lengths
        .map(function (item) {
          var cls = item.id === currentLen.id ? 'length-btn is-active' : 'length-btn';
          var checked = item.id === currentLen.id ? 'true' : 'false';
          return (
            '<button type="button" class="' + cls + '" role="radio" aria-checked="' + checked + '" data-length-id="' + escapeHtml(item.id) + '">' +
            '  <span>' +
            '    <strong>' + escapeHtml(item.label) + '</strong>' +
            '    <small>' + escapeHtml(item.hint) + '</small>' +
            '  </span>' +
            '  <span class="length-dot" aria-hidden="true"></span>' +
            '</button>'
          );
        })
        .join('');
    }

    if (hintEl) {
      hintEl.textContent = currentLen.label + ' волосы (' + currentLen.hint + '): ' + currentLen.multiplierNote + (hasDensityAddon ? ' + 15 BYN на окрашивание/уход.' : '.');
    }

    if (badgeEl) {
      badgeEl.textContent = currentLen.label + ' волосы' + (hasDensityAddon ? ' + густота' : '');
    }

    if (rowsEl && Array.isArray(cfg.hairServices)) {
      rowsEl.innerHTML = cfg.hairServices
        .map(function (svc) {
          var basePrice = svc.prices && typeof svc.prices[currentLen.id] === 'number' ? svc.prices[currentLen.id] : 0;
          var isColorOrCare = svc.name.indexOf('Окраш') !== -1 || svc.name.indexOf('окраш') !== -1 || svc.name.indexOf('Тонирование') !== -1 || svc.name.indexOf('восстановление') !== -1;
          var total = basePrice + (hasDensityAddon && isColorOrCare ? 15 : 0);
          var time = svc.time && svc.time[currentLen.id] ? svc.time[currentLen.id] : 'по записи';
          var labelText = svc.name + ' (' + currentLen.label.toLowerCase() + (hasDensityAddon && isColorOrCare ? ', густые' : '') + ') — ' + total + ' BYN';

          return (
            '<div class="service-row">' +
            '  <div>' +
            '    <span class="service-name">' + escapeHtml(svc.name) + '</span>' +
            '    <span class="service-note">' + escapeHtml(svc.note) + '</span>' +
            '  </div>' +
            '  <div class="service-meta">' +
            '    <span class="service-price">' + escapeHtml(String(total)) + ' BYN</span>' +
            '    <span class="service-time">' + escapeHtml(time) + '</span>' +
            '  </div>' +
            '  <button type="button" class="pick-btn" data-pick-service="' + escapeHtml(labelText) + '">Выбрать</button>' +
            '</div>'
          );
        })
        .join('');
    }
  }

  function renderExtraAndSocial() {
    var extraEl = document.getElementById('extra-service-rows');
    if (extraEl && Array.isArray(cfg.extraServices)) {
      extraEl.innerHTML = cfg.extraServices
        .map(function (svc) {
          var payload = svc.name + ' — ' + svc.price;
          return (
            '<div class="service-row">' +
            '  <div>' +
            '    <span class="service-name">' + escapeHtml(svc.name) + '</span>' +
            '  </div>' +
            '  <div class="service-meta">' +
            '    <span class="service-price">' + escapeHtml(svc.price) + '</span>' +
            '    <span class="service-time">' + escapeHtml(svc.time) + '</span>' +
            '  </div>' +
            '  <button type="button" class="pick-btn" data-pick-service="' + escapeHtml(payload) + '">Выбрать</button>' +
            '</div>'
          );
        })
        .join('');
    }

    var revEl = document.getElementById('reviews-grid');
    if (revEl && Array.isArray(cfg.reviews)) {
      revEl.innerHTML = cfg.reviews
        .map(function (r) {
          return (
            '<blockquote class="review-card">' +
            '  <p>«' + escapeHtml(r.text) + '»</p>' +
            '  <footer><strong>' + escapeHtml(r.author) + '</strong><span>' + escapeHtml(r.meta) + ' · ★ ' + escapeHtml(r.rating) + '</span></footer>' +
            '</blockquote>'
          );
        })
        .join('');
    }

    var faqEl = document.getElementById('faq-list');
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
      var lenBtn = e.target.closest('[data-length-id]');
      if (lenBtn) {
        activeLengthId = lenBtn.getAttribute('data-length-id');
        renderCalculator();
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

    var addonEl = document.getElementById('density-addon');
    if (addonEl) {
      addonEl.addEventListener('change', function () {
        hasDensityAddon = Boolean(addonEl.checked);
        renderCalculator();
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
        setStatus('Демо-режим: заявка в салон «Вера» проверена! В рабочей версии она сразу поступает администратору.', 'success');
        form.reset();
      }
    });
  }

  function initMotion() {
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !window.gsap) return;
    if (window.ScrollTrigger) window.gsap.registerPlugin(window.ScrollTrigger);

    window.gsap.fromTo('.gs-vera-hero',
      { y: 14, opacity: 0.45 },
      { y: 0, opacity: 1, duration: 0.55, stagger: 0.07, ease: 'power2.out', clearProps: 'transform,opacity' }
    );

    if (window.ScrollTrigger) {
      window.gsap.utils.toArray('.gs-vera-reveal').forEach(function (el) {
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
    renderCalculator();
    renderExtraAndSocial();
    initEvents();
    initPhoneMask();
    initPrivacyModal();
    initLeadForm();
    initMotion();
  });
})();

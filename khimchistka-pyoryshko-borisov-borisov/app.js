(function () {
  'use strict';

  var cfg = window.SITE_CONFIG || {};
  var types = Array.isArray(cfg.estimatorTypes) ? cfg.estimatorTypes : [];
  var extras = Array.isArray(cfg.estimatorExtras) ? cfg.estimatorExtras : [];
  var selectedTypeId = types[0] ? types[0].id : 'sofa';
  var selectedVariantId = types[0] && types[0].variants[0] ? types[0].variants[0].id : '';
  var selectedExtras = {};

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getActiveType() {
    for (var i = 0; i < types.length; i += 1) {
      if (types[i].id === selectedTypeId) return types[i];
    }
    return types[0] || { id: '', label: '', variants: [] };
  }

  function getActiveVariant(typeObj) {
    var list = typeObj.variants || [];
    for (var i = 0; i < list.length; i += 1) {
      if (list[i].id === selectedVariantId) return list[i];
    }
    return list[0] || { id: '', label: '', price: 0, time: '' };
  }

  function renderEstimator() {
    var typesEl = document.getElementById('est-types');
    var variantsEl = document.getElementById('est-variants');
    var extrasEl = document.getElementById('est-extras');
    var totalEl = document.getElementById('est-total');

    var activeType = getActiveType();
    var activeVariant = getActiveVariant(activeType);
    selectedVariantId = activeVariant.id;

    if (typesEl) {
      typesEl.innerHTML = types
        .map(function (t) {
          var cls = t.id === activeType.id ? 'est-type-btn is-active' : 'est-type-btn';
          return '<button type="button" class="' + cls + '" data-est-type="' + escapeHtml(t.id) + '">' + escapeHtml(t.label) + '</button>';
        })
        .join('');
    }

    if (variantsEl) {
      variantsEl.innerHTML = (activeType.variants || [])
        .map(function (v) {
          var cls = v.id === activeVariant.id ? 'est-variant is-active' : 'est-variant';
          return (
            '<button type="button" class="' + cls + '" data-est-variant="' + escapeHtml(v.id) + '">' +
            '  <span><strong>' + escapeHtml(v.label) + '</strong><small>Ориентировочно: ' + escapeHtml(v.time) + '</small></span>' +
            '  <span class="est-variant-price">от ' + escapeHtml(v.price) + ' BYN</span>' +
            '</button>'
          );
        })
        .join('');
    }

    if (extrasEl) {
      extrasEl.innerHTML = extras
        .map(function (ex) {
          var checked = selectedExtras[ex.id] ? ' checked' : '';
          return (
            '<label class="est-extra-row">' +
            '  <span class="est-extra-left">' +
            '    <input type="checkbox" data-est-extra="' + escapeHtml(ex.id) + '"' + checked + ' />' +
            '    <span>' + escapeHtml(ex.label) + '</span>' +
            '  </span>' +
            '  <span class="est-variant-price">+' + escapeHtml(ex.price) + ' BYN</span>' +
            '</label>'
          );
        })
        .join('');
    }

    var total = Number(activeVariant.price || 0);
    extras.forEach(function (ex) {
      if (selectedExtras[ex.id]) total += Number(ex.price || 0);
    });

    if (totalEl) {
      totalEl.textContent = 'от ' + total + ' BYN';
    }
  }

  function renderPricesAndTrust() {
    var pricesEl = document.getElementById('prices-columns');
    if (pricesEl && Array.isArray(cfg.priceGroups)) {
      pricesEl.innerHTML = cfg.priceGroups
        .map(function (g) {
          var lines = (g.items || [])
            .map(function (it) {
              return (
                '<div class="price-line">' +
                '  <span>' + escapeHtml(it.name) + '</span>' +
                '  <span class="price-val">' + escapeHtml(it.price) + '</span>' +
                '</div>'
              );
            })
            .join('');
          return '<div class="price-col"><h3>' + escapeHtml(g.title) + '</h3><div class="price-list">' + lines + '</div></div>';
        })
        .join('');
    }

    var reviewsEl = document.getElementById('reviews-row');
    if (reviewsEl && Array.isArray(cfg.reviews)) {
      reviewsEl.innerHTML = cfg.reviews
        .map(function (r) {
          return (
            '<article class="review-card">' +
            '  <p>«' + escapeHtml(r.text) + '»</p>' +
            '  <strong>' + escapeHtml(r.author) + '</strong>' +
            '  <span>' + escapeHtml(r.meta) + ' · ★ ' + escapeHtml(r.rating) + '</span>' +
            '</article>'
          );
        })
        .join('');
    }

    var faqEl = document.getElementById('faq-block');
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

  function initEstimatorEvents() {
    document.addEventListener('click', function (e) {
      var typeBtn = e.target.closest('[data-est-type]');
      if (typeBtn) {
        selectedTypeId = typeBtn.getAttribute('data-est-type');
        var nextType = getActiveType();
        selectedVariantId = nextType.variants[0] ? nextType.variants[0].id : '';
        renderEstimator();
        return;
      }

      var varBtn = e.target.closest('[data-est-variant]');
      if (varBtn) {
        selectedVariantId = varBtn.getAttribute('data-est-variant');
        renderEstimator();
        return;
      }

      var applyBtn = e.target.closest('[data-apply-estimate]');
      if (applyBtn) {
        var activeType = getActiveType();
        var activeVariant = getActiveVariant(activeType);
        var total = Number(activeVariant.price || 0);
        var addonNames = [];
        extras.forEach(function (ex) {
          if (selectedExtras[ex.id]) {
            total += Number(ex.price || 0);
            addonNames.push(ex.label);
          }
        });
        var summaryText = activeType.label + ': ' + activeVariant.label;
        if (addonNames.length) summaryText += ' + ' + addonNames.join(', ');
        summaryText += ' (расчёт от ' + total + ' BYN)';

        var svcInput = document.getElementById('lead-service');
        var bookingEl = document.getElementById('booking');
        if (svcInput) svcInput.value = summaryText;
        if (bookingEl) bookingEl.scrollIntoView({ behavior: 'smooth' });
        var nameInput = document.getElementById('lead-name');
        if (nameInput) setTimeout(function () { nameInput.focus(); }, 320);
      }
    });

    document.addEventListener('change', function (e) {
      var extraCheck = e.target.closest('[data-est-extra]');
      if (extraCheck) {
        var id = extraCheck.getAttribute('data-est-extra');
        selectedExtras[id] = extraCheck.checked;
        renderEstimator();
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
        setStatus('Заявка проверена (демо-режим)! Мастер химчистки «Пёрышко» уточнит детали и время выезда.', 'success');
        form.reset();
      }
    });
  }

  function initMotion() {
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !window.gsap) return;
    if (window.ScrollTrigger) window.gsap.registerPlugin(window.ScrollTrigger);

    window.gsap.from('.gs-first', {
      y: 20,
      opacity: 0,
      duration: 0.7,
      stagger: 0.1,
      ease: 'power2.out',
      clearProps: 'transform,opacity'
    });

    if (window.ScrollTrigger) {
      window.gsap.utils.toArray('.gs-band').forEach(function (el) {
        window.gsap.from(el, {
          y: 22,
          opacity: 0,
          duration: 0.6,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: el, start: 'top 86%', once: true }
        });
      });
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    renderEstimator();
    renderPricesAndTrust();
    initEstimatorEvents();
    initPhoneMask();
    initPrivacyModal();
    initLeadForm();
    initMotion();
  });
})();

(function () {
  'use strict';

  var cfg = window.SITE_CONFIG || {};
  var petGroups = Array.isArray(cfg.petGroups) ? cfg.petGroups : [];
  var activePet = petGroups[0] ? petGroups[0].id : 'dogs';

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderPetServices() {
    var tabsEl = document.getElementById('pet-tabs');
    var summaryEl = document.getElementById('pet-summary');
    var ledgerEl = document.getElementById('vet-ledger');

    var currentGroup = petGroups[0] || { id: '', label: '', summary: '', rows: [] };
    for (var i = 0; i < petGroups.length; i += 1) {
      if (petGroups[i].id === activePet) {
        currentGroup = petGroups[i];
        break;
      }
    }

    if (tabsEl) {
      tabsEl.innerHTML = petGroups
        .map(function (g) {
          var cls = g.id === currentGroup.id ? 'pet-tab is-active' : 'pet-tab';
          return '<button type="button" class="' + cls + '" data-pet-tab="' + escapeHtml(g.id) + '">' + escapeHtml(g.label) + '</button>';
        })
        .join('');
    }

    if (summaryEl) {
      summaryEl.textContent = currentGroup.summary || '';
    }

    if (ledgerEl) {
      ledgerEl.innerHTML = (currentGroup.rows || [])
        .map(function (r) {
          var payload = currentGroup.label + ': ' + r.name + ' (' + r.price + ')';
          return (
            '<div class="vet-row">' +
            '  <div>' +
            '    <span class="vet-row-name">' + escapeHtml(r.name) + '</span>' +
            '    <span class="vet-row-note">' + escapeHtml(r.note) + '</span>' +
            '  </div>' +
            '  <span class="vet-row-time">' + escapeHtml(r.time) + '</span>' +
            '  <div class="vet-row-right">' +
            '    <span class="vet-row-price">' + escapeHtml(r.price) + '</span>' +
            '    <button type="button" class="vet-pick-btn" data-pick-service="' + escapeHtml(payload) + '">Записать</button>' +
            '  </div>' +
            '</div>'
          );
        })
        .join('');
    }
  }

  function renderReviewsAndFaq() {
    var revEl = document.getElementById('reviews-list');
    if (revEl && Array.isArray(cfg.reviews)) {
      revEl.innerHTML = cfg.reviews
        .map(function (r) {
          return (
            '<blockquote class="vet-review">' +
            '  <p>«' + escapeHtml(r.text) + '»</p>' +
            '  <footer><strong>' + escapeHtml(r.author) + '</strong><span>' + escapeHtml(r.meta) + ' · ★ ' + escapeHtml(r.rating) + '</span></footer>' +
            '</blockquote>'
          );
        })
        .join('');
    }

    var faqEl = document.getElementById('faq-box');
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

  function initClinicEvents() {
    document.addEventListener('click', function (e) {
      var petBtn = e.target.closest('[data-pet-tab]');
      if (petBtn) {
        activePet = petBtn.getAttribute('data-pet-tab');
        renderPetServices();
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
        setStatus('Запись проверена (демо-режим)! Дежурный врач клиники «Земский Доктор» перезвонит вам.', 'success');
        form.reset();
      }
    });
  }

  function initMotion() {
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !window.gsap) return;
    if (window.ScrollTrigger) window.gsap.registerPlugin(window.ScrollTrigger);

    window.gsap.from('.gs-clinic-hero', {
      y: 20,
      opacity: 0,
      duration: 0.75,
      stagger: 0.1,
      ease: 'power2.out',
      clearProps: 'transform,opacity'
    });

    if (window.ScrollTrigger) {
      window.gsap.utils.toArray('.gs-stage').forEach(function (el) {
        window.gsap.from(el, {
          y: 22,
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
    renderPetServices();
    renderReviewsAndFaq();
    initClinicEvents();
    initPhoneMask();
    initPrivacyModal();
    initLeadForm();
    initMotion();
  });
})();

(function () {
  'use strict';

  var cfg = window.SITE_CONFIG || {};
  var symptoms = Array.isArray(cfg.symptoms) ? cfg.symptoms : [];
  var activeSymptom = symptoms[0] || {};
  var diagSize = 'small';

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function adjustedPrice(baseStr) {
    if (diagSize === 'small') return baseStr;
    return String(baseStr || '').replace(/\d+/, function (num) {
      return String(Math.round(parseInt(num, 10) * 1.35));
    });
  }

  function renderSymptoms() {
    var tabsEl = document.getElementById('symptom-tabs');
    var cardEl = document.getElementById('symptom-card');
    if (tabsEl) {
      tabsEl.innerHTML = symptoms
        .map(function (s) {
          var on = s.id === activeSymptom.id ? ' is-active' : '';
          return '<button type="button" class="sym-tab' + on + '" data-sym-id="' + escapeHtml(s.id) + '">' + escapeHtml(s.tab) + '</button>';
        })
        .join('');
    }
    if (cardEl && activeSymptom.title) {
      var price = adjustedPrice(activeSymptom.price);
      var sizeLabel = diagSize === 'small' ? '32–43"' : '49–55+"';
      cardEl.innerHTML =
        '<div>' +
        '  <h3>' + escapeHtml(activeSymptom.title) + '</h3>' +
        '  <p><strong>Вероятная причина:</strong> ' + escapeHtml(activeSymptom.cause) + '</p>' +
        '  <p>' + escapeHtml(activeSymptom.advice) + '</p>' +
        '</div>' +
        '<div class="symptom-meta">' +
        '  <span class="symptom-price">' + escapeHtml(price) + '</span>' +
        '  <span>Диагональ ' + sizeLabel + ' · Срок: ' + escapeHtml(activeSymptom.duration) + '</span>' +
        '  <button type="button" class="symptom-pick" data-pick-service="' + escapeHtml(activeSymptom.tab + ' (' + sizeLabel + ', ' + price + ')') + '">Записаться с этим симптомом</button>' +
        '</div>';
    }
  }

  function renderLedger() {
    var box = document.getElementById('price-ledger');
    if (!box || !Array.isArray(cfg.priceList)) return;
    box.innerHTML = cfg.priceList
      .map(function (row) {
        return (
          '<div class="ledger-line">' +
          '  <span>' + escapeHtml(row.name) + '</span>' +
          '  <span class="ledger-time">' + escapeHtml(row.duration) + '</span>' +
          '  <span class="ledger-cost">' + escapeHtml(row.price) + '</span>' +
          '  <button type="button" class="ledger-btn" data-pick-service="' + escapeHtml(row.name + ' (' + row.price + ')') + '">Выбрать</button>' +
          '</div>'
        );
      })
      .join('');
  }

  function renderReviewsAndFaq() {
    var rBox = document.getElementById('reviews-stream');
    if (rBox && Array.isArray(cfg.reviews)) {
      rBox.innerHTML = cfg.reviews
        .map(function (r) {
          return (
            '<article class="rev-row">' +
            '  <div class="rev-top"><strong>' + escapeHtml(r.author) + '</strong><span>' + escapeHtml(r.meta) + ' · ★ ' + escapeHtml(r.rating) + '</span></div>' +
            '  <p>«' + escapeHtml(r.text) + '»</p>' +
            '</article>'
          );
        })
        .join('');
    }
    var fBox = document.getElementById('faq-list');
    if (fBox && Array.isArray(cfg.faqs)) {
      fBox.innerHTML = cfg.faqs
        .map(function (f, i) {
          return '<details' + (i === 0 ? ' open' : '') + '><summary>' + escapeHtml(f.q) + '</summary><p>' + escapeHtml(f.a) + '</p></details>';
        })
        .join('');
    }
  }

  function initInteractions() {
    document.addEventListener('click', function (e) {
      var sizeBtn = e.target.closest('[data-diag-size]');
      if (sizeBtn) {
        diagSize = sizeBtn.getAttribute('data-diag-size');
        document.querySelectorAll('[data-diag-size]').forEach(function (b) {
          b.classList.toggle('is-active', b.getAttribute('data-diag-size') === diagSize);
        });
        renderSymptoms();
        return;
      }

      var symBtn = e.target.closest('[data-sym-id]');
      if (symBtn) {
        var found = symptoms.find(function (s) { return s.id === symBtn.getAttribute('data-sym-id'); });
        if (found) {
          activeSymptom = found;
          renderSymptoms();
        }
        return;
      }

      var pickBtn = e.target.closest('[data-pick-service]');
      if (pickBtn) {
        var inp = document.getElementById('lead-service');
        var bk = document.getElementById('booking');
        if (inp) inp.value = pickBtn.getAttribute('data-pick-service');
        if (bk) bk.scrollIntoView({ behavior: 'smooth' });
        var nm = document.getElementById('lead-name');
        if (nm) setTimeout(function () { nm.focus(); }, 300);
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
      input.addEventListener('focus', function () { if (!input.value) input.value = '+375 ('; });
      input.addEventListener('blur', function () { if (input.value.replace(/\D/g, '').length <= 3) input.value = ''; });
      input.addEventListener('input', function () { input.value = formatRbPhone(input.value); });
    });
  }

  function initPrivacyModal() {
    var modal = document.getElementById('privacy-modal');
    if (!modal) return;
    function openM() { modal.hidden = false; document.body.style.overflow = 'hidden'; }
    function closeM() { modal.hidden = true; document.body.style.overflow = ''; }
    document.querySelectorAll('[data-open-privacy]').forEach(function (b) { b.addEventListener('click', openM); });
    modal.querySelectorAll('[data-close-privacy]').forEach(function (b) { b.addEventListener('click', closeM); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !modal.hidden) closeM(); });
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
      var n = form.querySelector('[name="name"]');
      var p = form.querySelector('[name="phone"]');
      var c = form.querySelector('[name="consent"]');
      if (!n || n.value.trim().length < 2) { setStatus('Укажите ваше имя (минимум 2 символа).', 'error'); if (n) n.focus(); return; }
      if (!p || !/^375\d{9}$/.test(p.value.replace(/\D/g, ''))) { setStatus('Введите корректный номер РБ: +375 (XX) XXX-XX-XX.', 'error'); if (p) p.focus(); return; }
      if (c && !c.checked) { setStatus('Подтвердите согласие на обработку персональных данных.', 'error'); c.focus(); return; }
      if (isDemo) { setStatus('Заявка проверена (демо-режим)! В рабочей версии она уходит в Telegram мастера.', 'success'); form.reset(); }
    });
  }

  function initAnimations() {
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !window.gsap) return;
    if (window.ScrollTrigger) window.gsap.registerPlugin(window.ScrollTrigger);
    window.gsap.from('.gs-hero', { y: 20, opacity: 0, duration: 0.75, stagger: 0.1, ease: 'power2.out', clearProps: 'transform,opacity' });
    if (window.ScrollTrigger) {
      window.gsap.utils.toArray('.gs-reveal').forEach(function (el) {
        window.gsap.from(el, { y: 22, opacity: 0, duration: 0.6, ease: 'power2.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: el, start: 'top 86%', once: true } });
      });
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    renderSymptoms();
    renderLedger();
    renderReviewsAndFaq();
    initInteractions();
    initPhoneMask();
    initPrivacyModal();
    initLeadForm();
    initAnimations();
  });
})();

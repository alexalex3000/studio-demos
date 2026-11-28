(function () {
  'use strict';

  var cfg = window.SITE_CONFIG || {};
  var groups = Array.isArray(cfg.ledgerGroups) ? cfg.ledgerGroups : [];
  var activeGroup = 'all';

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderMenu() {
    var tabsEl = document.getElementById('menu-tabs');
    var listEl = document.getElementById('menu-ledger');
    var tabs = [{ id: 'all', label: 'Все направления' }].concat(
      groups.map(function (g, i) { return { id: String(i), label: g.group }; })
    );

    if (tabsEl) {
      tabsEl.innerHTML = tabs
        .map(function (t) {
          var on = t.id === activeGroup ? ' is-active' : '';
          return '<button type="button" class="menu-tab' + on + '" data-menu-tab="' + t.id + '">' + escapeHtml(t.label) + '</button>';
        })
        .join('');
    }

    if (listEl) {
      var rows = [];
      groups.forEach(function (g, idx) {
        if (activeGroup === 'all' || activeGroup === String(idx)) {
          (g.rows || []).forEach(function (r) { rows.push(r); });
        }
      });

      listEl.innerHTML = rows
        .map(function (r) {
          return (
            '<div class="menu-row">' +
            '  <span class="menu-row-title">' + escapeHtml(r.name) + '</span>' +
            '  <span class="menu-row-time">' + escapeHtml(r.time) + '</span>' +
            '  <div class="menu-row-right">' +
            '    <span class="menu-row-price">' + escapeHtml(r.price) + '</span>' +
            '    <button type="button" class="menu-row-btn" data-pick-service="' + escapeHtml(r.name + ' (' + r.price + ')') + '">Заказать звонок</button>' +
            '  </div>' +
            '</div>'
          );
        })
        .join('');
    }
  }

  function renderQuotesAndFaq() {
    var qBox = document.getElementById('editorial-quotes');
    if (qBox && Array.isArray(cfg.reviews)) {
      qBox.innerHTML = cfg.reviews
        .map(function (r) {
          return (
            '<blockquote class="quote-col">' +
            '  <p>«' + escapeHtml(r.text) + '»</p>' +
            '  <strong>' + escapeHtml(r.author) + '</strong>' +
            '  <span>' + escapeHtml(r.meta) + ' · ★ ' + escapeHtml(r.rating) + '</span>' +
            '</blockquote>'
          );
        })
        .join('');
    }

    var fBox = document.getElementById('faq-atelier');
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
      var tab = e.target.closest('[data-menu-tab]');
      if (tab) {
        activeGroup = tab.getAttribute('data-menu-tab');
        renderMenu();
        return;
      }

      var pick = e.target.closest('[data-pick-service]');
      if (pick) {
        var inp = document.getElementById('lead-service');
        var bk = document.getElementById('booking');
        if (inp) inp.value = pick.getAttribute('data-pick-service');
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
      if (isDemo) { setStatus('Заявка проверена (демо-режим)! Дежурный мастер перезвонит вам в рабочее время.', 'success'); form.reset(); }
    });
  }

  function initAnimations() {
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !window.gsap) return;
    if (window.ScrollTrigger) window.gsap.registerPlugin(window.ScrollTrigger);
    window.gsap.from('.gs-hero', { y: 24, opacity: 0, duration: 0.8, stagger: 0.12, ease: 'power2.out', clearProps: 'transform,opacity' });
    if (window.ScrollTrigger) {
      window.gsap.utils.toArray('.gs-reveal').forEach(function (el) {
        window.gsap.from(el, { y: 24, opacity: 0, duration: 0.65, ease: 'power2.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: el, start: 'top 86%', once: true } });
      });
      window.gsap.utils.toArray('.parallax-img').forEach(function (img) {
        window.gsap.to(img, { yPercent: -6, ease: 'none', scrollTrigger: { trigger: img.parentElement, scrub: 0.6 } });
      });
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    renderMenu();
    renderQuotesAndFaq();
    initInteractions();
    initPhoneMask();
    initPrivacyModal();
    initLeadForm();
    initAnimations();
  });
})();

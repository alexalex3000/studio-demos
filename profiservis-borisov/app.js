(function () {
  'use strict';

  var cfg = window.SITE_CONFIG || {};
  var estList = Array.isArray(cfg.estimator) ? cfg.estimator : [];
  var activeDev = estList[0] || { id: 'phone', label: 'Смартфон', faults: [] };
  var activeFault = (activeDev.faults && activeDev.faults[0]) || { name: '', time: '', price: '' };
  var activeFilter = 'all';
  var searchQuery = '';

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderEstimator() {
    var devBox = document.getElementById('est-devices');
    var faultBox = document.getElementById('est-faults');
    var priceEl = document.getElementById('est-price');
    var timeEl = document.getElementById('est-time');

    if (devBox) {
      devBox.innerHTML = estList
        .map(function (d) {
          var on = d.id === activeDev.id ? ' is-active' : '';
          return '<button type="button" class="est-tab' + on + '" data-est-dev="' + escapeHtml(d.id) + '">' + escapeHtml(d.label) + '</button>';
        })
        .join('');
    }

    if (faultBox && Array.isArray(activeDev.faults)) {
      faultBox.innerHTML = activeDev.faults
        .map(function (f, i) {
          var on = f.name === activeFault.name ? ' is-active' : '';
          return (
            '<button type="button" class="est-fault' + on + '" data-est-fault="' + i + '">' +
            '  <span>' + escapeHtml(f.name) + '</span>' +
            '  <span>' + escapeHtml(f.price) + '</span>' +
            '</button>'
          );
        })
        .join('');
    }

    if (priceEl) priceEl.textContent = activeFault.price || '—';
    if (timeEl) timeEl.textContent = activeFault.time ? 'Срок: ' + activeFault.time : '';
  }

  function renderPriceMatrix() {
    var filterBox = document.getElementById('price-filters');
    var tableBox = document.getElementById('swiss-table');
    var cats = [
      { id: 'all', label: 'Все' },
      { id: 'phone', label: 'Телефоны' },
      { id: 'laptop', label: 'Ноутбуки' },
      { id: 'home', label: 'Техника и ТВ' }
    ];

    if (filterBox) {
      filterBox.innerHTML = cats
        .map(function (c) {
          var on = c.id === activeFilter ? ' is-active' : '';
          return '<button type="button" class="filter-btn' + on + '" data-cat-filter="' + c.id + '">' + c.label + '</button>';
        })
        .join('');
    }

    if (tableBox && Array.isArray(cfg.priceRows)) {
      var q = searchQuery.trim().toLowerCase();
      var rows = cfg.priceRows.filter(function (row) {
        var matchCat = activeFilter === 'all' || row.cat === activeFilter;
        var matchSearch = !q || row.title.toLowerCase().indexOf(q) !== -1;
        return matchCat && matchSearch;
      });

      if (!rows.length) {
        tableBox.innerHTML = '<div class="swiss-row"><span class="swiss-name">Ничего не найдено по вашему запросу — опишите поломку в форме ниже.</span></div>';
        return;
      }

      tableBox.innerHTML = rows
        .map(function (r) {
          return (
            '<div class="swiss-row">' +
            '  <span class="swiss-name">' + escapeHtml(r.title) + '</span>' +
            '  <span class="swiss-time">' + escapeHtml(r.time) + '</span>' +
            '  <span class="swiss-price">' + escapeHtml(r.price) + '</span>' +
            '  <button type="button" class="swiss-pick" data-pick-service="' + escapeHtml(r.title) + ' (' + escapeHtml(r.price) + ')">Выбрать</button>' +
            '</div>'
          );
        })
        .join('');
    }
  }

  function renderReceiptsAndFaq() {
    var rBox = document.getElementById('receipts-grid');
    if (rBox && Array.isArray(cfg.reviews)) {
      rBox.innerHTML = cfg.reviews
        .map(function (r) {
          return (
            '<article class="receipt-card">' +
            '  <div class="receipt-head"><span>КВИТАНЦИЯ ' + escapeHtml(r.id) + '</span><span>★ 5.0</span></div>' +
            '  <p>«' + escapeHtml(r.text) + '»</p>' +
            '  <div class="receipt-foot"><strong>' + escapeHtml(r.author) + '</strong> · ' + escapeHtml(r.device) + '</div>' +
            '</article>'
          );
        })
        .join('');
    }

    var fBox = document.getElementById('faq-rows');
    if (fBox && Array.isArray(cfg.faqs)) {
      fBox.innerHTML = cfg.faqs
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

  function initInteractions() {
    document.addEventListener('click', function (e) {
      var devBtn = e.target.closest('[data-est-dev]');
      if (devBtn) {
        var found = estList.find(function (d) { return d.id === devBtn.getAttribute('data-est-dev'); });
        if (found) {
          activeDev = found;
          activeFault = found.faults[0] || { name: '', time: '', price: '' };
          renderEstimator();
        }
        return;
      }

      var faultBtn = e.target.closest('[data-est-fault]');
      if (faultBtn) {
        var idx = parseInt(faultBtn.getAttribute('data-est-fault'), 10);
        if (activeDev.faults && activeDev.faults[idx]) {
          activeFault = activeDev.faults[idx];
          renderEstimator();
        }
        return;
      }

      var lockBtn = e.target.closest('#est-lock-btn');
      if (lockBtn) {
        var input = document.getElementById('lead-service');
        var booking = document.getElementById('booking');
        if (input) input.value = activeDev.label + ': ' + activeFault.name + ' (' + activeFault.price + ')';
        if (booking) booking.scrollIntoView({ behavior: 'smooth' });
        var nameIn = document.getElementById('lead-name');
        if (nameIn) setTimeout(function () { nameIn.focus(); }, 300);
        return;
      }

      var catBtn = e.target.closest('[data-cat-filter]');
      if (catBtn) {
        activeFilter = catBtn.getAttribute('data-cat-filter');
        renderPriceMatrix();
        return;
      }

      var pickBtn = e.target.closest('[data-pick-service]');
      if (pickBtn) {
        var sIn = document.getElementById('lead-service');
        var bk = document.getElementById('booking');
        if (sIn) sIn.value = pickBtn.getAttribute('data-pick-service');
        if (bk) bk.scrollIntoView({ behavior: 'smooth' });
        var nm = document.getElementById('lead-name');
        if (nm) setTimeout(function () { nm.focus(); }, 300);
      }
    });

    var searchEl = document.getElementById('price-search');
    if (searchEl) {
      searchEl.addEventListener('input', function () {
        searchQuery = searchEl.value;
        renderPriceMatrix();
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

      if (!n || n.value.trim().length < 2) {
        setStatus('Укажите ваше имя (минимум 2 символа).', 'error');
        if (n) n.focus();
        return;
      }
      if (!p || !/^375\d{9}$/.test(p.value.replace(/\D/g, ''))) {
        setStatus('Введите корректный номер РБ: +375 (XX) XXX-XX-XX.', 'error');
        if (p) p.focus();
        return;
      }
      if (c && !c.checked) {
        setStatus('Подтвердите согласие на обработку персональных данных.', 'error');
        c.focus();
        return;
      }
      if (isDemo) {
        setStatus('Заявка проверена (демо-режим)! В рабочей версии она уходит в Telegram мастера.', 'success');
        form.reset();
      }
    });
  }

  function initAnimations() {
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !window.gsap) return;
    if (window.ScrollTrigger) window.gsap.registerPlugin(window.ScrollTrigger);

    window.gsap.from('.gs-hero', {
      y: 22,
      opacity: 0,
      duration: 0.75,
      stagger: 0.1,
      ease: 'power2.out',
      clearProps: 'transform,opacity'
    });

    if (window.ScrollTrigger) {
      window.gsap.utils.toArray('.gs-reveal').forEach(function (el) {
        window.gsap.from(el, {
          y: 24,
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
    renderPriceMatrix();
    renderReceiptsAndFaq();
    initInteractions();
    initPhoneMask();
    initPrivacyModal();
    initLeadForm();
    initAnimations();
  });
})();

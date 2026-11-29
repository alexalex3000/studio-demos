(function () {
  'use strict';

  var cfg = window.SITE_CONFIG || {};
  var items = Array.isArray(cfg.comboItems) ? cfg.comboItems : [];
  var activeCategory = 'Все';
  var selectedIds = {};

  items.forEach(function (item) {
    if (item.defaultSelected) selectedIds[item.id] = true;
  });

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatDuration(mins) {
    if (mins <= 0) return '0 мин';
    var h = Math.floor(mins / 60);
    var m = mins % 60;
    if (h === 0) return m + ' мин';
    if (m === 0) return h + ' ч';
    return h + ' ч ' + m + ' мин';
  }

  function pluralProcedures(n) {
    var mod10 = n % 10;
    var mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return n + ' процедура';
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return n + ' процедуры';
    return n + ' процедур';
  }

  function getCategories() {
    var cats = ['Все'];
    items.forEach(function (it) {
      if (cats.indexOf(it.category) === -1) cats.push(it.category);
    });
    return cats;
  }

  function renderComboBuilder() {
    var filtersEl = document.getElementById('combo-filters');
    var listEl = document.getElementById('combo-list');
    var ticketCountEl = document.getElementById('ticket-count');
    var ticketItemsEl = document.getElementById('ticket-items');
    var ticketTimeEl = document.getElementById('ticket-time');
    var ticketPriceEl = document.getElementById('ticket-price');

    if (filtersEl) {
      filtersEl.innerHTML = getCategories()
        .map(function (cat) {
          var cls = cat === activeCategory ? 'filter-tab is-active' : 'filter-tab';
          return '<button type="button" class="' + cls + '" data-cat-filter="' + escapeHtml(cat) + '">' + escapeHtml(cat) + '</button>';
        })
        .join('');
    }

    var visible = items.filter(function (it) {
      return activeCategory === 'Все' || it.category === activeCategory;
    });

    if (listEl) {
      listEl.innerHTML = visible
        .map(function (it) {
          var isSel = Boolean(selectedIds[it.id]);
          return (
            '<div class="combo-row' + (isSel ? ' is-selected' : '') + '" role="checkbox" aria-checked="' + (isSel ? 'true' : 'false') + '" tabindex="0" data-toggle-combo="' + escapeHtml(it.id) + '">' +
            '  <span class="combo-check" aria-hidden="true">' + (isSel ? '✓' : '') + '</span>' +
            '  <div>' +
            '    <span class="combo-cat">' + escapeHtml(it.category) + '</span>' +
            '    <span class="combo-name">' + escapeHtml(it.name) + '</span>' +
            '    <span class="combo-note">' + escapeHtml(it.note) + '</span>' +
            '  </div>' +
            '  <div class="combo-metrics">' +
            '    <strong>' + escapeHtml(String(it.price)) + ' BYN</strong>' +
            '    <span>' + escapeHtml(String(it.minutes)) + ' мин</span>' +
            '  </div>' +
            '</div>'
          );
        })
        .join('');
    }

    var chosen = items.filter(function (it) {
      return Boolean(selectedIds[it.id]);
    });
    var totalMoney = 0;
    var totalMinutes = 0;
    chosen.forEach(function (it) {
      totalMoney += it.price;
      totalMinutes += it.minutes;
    });

    if (ticketCountEl) ticketCountEl.textContent = pluralProcedures(chosen.length);
    if (ticketTimeEl) ticketTimeEl.textContent = formatDuration(totalMinutes);
    if (ticketPriceEl) ticketPriceEl.textContent = totalMoney + ' BYN';

    if (ticketItemsEl) {
      if (chosen.length === 0) {
        ticketItemsEl.innerHTML = '<p class="ticket-empty">Выберите от одной процедуры в списке слева, чтобы рассчитать время и сумму в BYN.</p>';
      } else {
        ticketItemsEl.innerHTML = chosen
          .map(function (it) {
            return (
              '<div class="ticket-item">' +
              '  <span>' + escapeHtml(it.name) + '</span>' +
              '  <div class="ticket-item-meta">' +
              '    <strong>' + escapeHtml(String(it.price)) + ' BYN</strong>' +
              '    <button type="button" class="ticket-remove" aria-label="Убрать ' + escapeHtml(it.name) + '" data-remove-combo="' + escapeHtml(it.id) + '">×</button>' +
              '  </div>' +
              '</div>'
            );
          })
          .join('');
      }
    }
  }

  function renderReviewsAndFaq() {
    var revEl = document.getElementById('reviews-cards');
    if (revEl && Array.isArray(cfg.reviews)) {
      revEl.innerHTML = cfg.reviews
        .map(function (r) {
          return (
            '<blockquote class="arch-review">' +
            '  <p>«' + escapeHtml(r.text) + '»</p>' +
            '  <footer><strong>' + escapeHtml(r.author) + '</strong><span>' + escapeHtml(r.meta) + ' · ★ ' + escapeHtml(r.rating) + '</span></footer>' +
            '</blockquote>'
          );
        })
        .join('');
    }

    var faqEl = document.getElementById('faq-grid');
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

  function toggleItem(id) {
    if (selectedIds[id]) delete selectedIds[id];
    else selectedIds[id] = true;
    renderComboBuilder();
  }

  function initEvents() {
    document.addEventListener('click', function (e) {
      var catBtn = e.target.closest('[data-cat-filter]');
      if (catBtn) {
        activeCategory = catBtn.getAttribute('data-cat-filter');
        renderComboBuilder();
        return;
      }

      var rmBtn = e.target.closest('[data-remove-combo]');
      if (rmBtn) {
        delete selectedIds[rmBtn.getAttribute('data-remove-combo')];
        renderComboBuilder();
        return;
      }

      var row = e.target.closest('[data-toggle-combo]');
      if (row) {
        toggleItem(row.getAttribute('data-toggle-combo'));
      }
    });

    document.addEventListener('keydown', function (e) {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.hasAttribute('data-toggle-combo')) {
        e.preventDefault();
        toggleItem(e.target.getAttribute('data-toggle-combo'));
      }
    });

    var applyBtn = document.getElementById('apply-combo-btn');
    if (applyBtn) {
      applyBtn.addEventListener('click', function () {
        var chosen = items.filter(function (it) { return Boolean(selectedIds[it.id]); });
        var total = 0;
        var mins = 0;
        var names = chosen.map(function (it) {
          total += it.price;
          mins += it.minutes;
          return it.name;
        });

        var svcInput = document.getElementById('lead-service');
        var bookingEl = document.getElementById('booking');
        if (svcInput) {
          svcInput.value = names.length
            ? names.join(' + ') + ' (' + total + ' BYN, ~' + formatDuration(mins) + ')'
            : 'Консультация по услугам студии';
        }
        if (bookingEl) bookingEl.scrollIntoView({ behavior: 'smooth' });
        var nameInput = document.getElementById('lead-name');
        if (nameInput) setTimeout(function () { nameInput.focus(); }, 300);
      });
    }

    var clearBtn = document.getElementById('clear-combo-btn');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        selectedIds = {};
        renderComboBuilder();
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
        setStatus('Демо-режим: заявка в студию «Wo-Men» проверена! В боевой версии она уходит в Telegram администратора.', 'success');
        form.reset();
      }
    });
  }

  function initMotion() {
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !window.gsap) return;
    if (window.ScrollTrigger) window.gsap.registerPlugin(window.ScrollTrigger);

    window.gsap.fromTo('.gs-women-hero',
      { y: 14, opacity: 0.45 },
      { y: 0, opacity: 1, duration: 0.55, stagger: 0.06, ease: 'power2.out', clearProps: 'transform,opacity' }
    );

    if (window.ScrollTrigger) {
      window.gsap.utils.toArray('.gs-women-reveal').forEach(function (el) {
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
    renderComboBuilder();
    renderReviewsAndFaq();
    initEvents();
    initPhoneMask();
    initPrivacyModal();
    initLeadForm();
    initMotion();
  });
})();

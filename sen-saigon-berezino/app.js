(function () {
  'use strict';

  function formatRbPhone(rawValue) {
    var digits = String(rawValue || '').replace(/\D/g, '');
    if (!digits) return '';
    if (digits.indexOf('80') === 0 && digits.length >= 10) {
      digits = '375' + digits.slice(2);
    } else if (digits.indexOf('375') !== 0) {
      if (digits.indexOf('37') !== 0 && digits.indexOf('3') !== 0) {
        digits = '375' + digits;
      }
    }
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

  function isValidRbPhone(value) {
    var digits = String(value || '').replace(/\D/g, '');
    return /^375(25|29|33|44|17|15|16|21|22|23)\d{7}$/.test(digits) || /^375\d{9}$/.test(digits);
  }

  function initRbPhoneMasks() {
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
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !modal.hidden) closeModal();
    });
  }

  function setStatus(statusEl, text, type) {
    if (!statusEl) return;
    statusEl.textContent = text;
    statusEl.className = 'ws-form-status' + (type ? ' is-' + type : '');
  }

  function initLeadForm() {
    var form = document.getElementById('lead-form');
    if (!form) return;
    var statusEl = document.getElementById('lead-form-status');
    var siteCfg = window.SITE_CONFIG || {};
    var isDemo = typeof siteCfg.demoMode === 'boolean' ? siteCfg.demoMode : true;

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var nameInput = form.querySelector('[name="name"]');
      var phoneInput = form.querySelector('[name="phone"]');
      var consentInput = form.querySelector('[name="consent"]');
      var honeypot = form.querySelector('[name="website"]');

      if (honeypot && honeypot.value.trim() !== '') return;

      var nameVal = nameInput ? nameInput.value.trim() : '';
      var phoneVal = phoneInput ? phoneInput.value.trim() : '';

      if (nameVal.length < 2) {
        setStatus(statusEl, 'Укажите ваше имя (минимум 2 символа).', 'error');
        if (nameInput) nameInput.focus();
        return;
      }
      if (!isValidRbPhone(phoneVal)) {
        setStatus(statusEl, 'Введите корректный номер РБ в формате +375 (XX) XXX-XX-XX.', 'error');
        if (phoneInput) phoneInput.focus();
        return;
      }
      if (consentInput && !consentInput.checked) {
        setStatus(statusEl, 'Подтвердите согласие на обработку персональных данных.', 'error');
        consentInput.focus();
        return;
      }

      if (isDemo) {
        setStatus(
          statusEl,
          'Демо-режим: заявка успешно проверена! В рабочей версии сайта она мгновенно уходит в кафе.',
          'success'
        );
        form.reset();
      }
    });
  }

  function initMenuAndTray() {
    var filterBtns = document.querySelectorAll('.filter-chip');
    var cards = document.querySelectorAll('.dish-card');
    var trayList = document.getElementById('tray-list');
    var trayTotalEl = document.getElementById('tray-total');
    var transferBtn = document.getElementById('transfer-tray-btn');
    var serviceInput = document.getElementById('lead-service');
    var orderSection = document.getElementById('order-form');

    var cart = {};

    filterBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var cat = btn.getAttribute('data-cat');
        filterBtns.forEach(function (b) { b.classList.remove('is-active'); });
        btn.classList.add('is-active');
        cards.forEach(function (card) {
          var cardCat = card.getAttribute('data-category');
          if (cat === 'all' || cat === cardCat) {
            card.classList.remove('is-hidden');
          } else {
            card.classList.add('is-hidden');
          }
        });
      });
    });

    function updateTrayUI() {
      if (!trayList || !trayTotalEl) return;
      var keys = Object.keys(cart).filter(function (k) { return cart[k].qty > 0; });

      trayList.textContent = '';
      if (!keys.length) {
        var emptyLi = document.createElement('li');
        emptyLi.className = 'tray-empty';
        emptyLi.textContent = 'Пока ничего не выбрано — можно выбрать блюда слева или просто забронировать столик.';
        trayList.appendChild(emptyLi);
        trayTotalEl.textContent = '0.00 BYN';
        return '';
      }

      var total = 0;
      var summaryParts = [];
      keys.forEach(function (key) {
        var item = cart[key];
        var sub = item.qty * item.price;
        total += sub;
        summaryParts.push(item.title + ' ×' + item.qty);

        var li = document.createElement('li');
        var nameSpan = document.createElement('span');
        nameSpan.textContent = item.title + ' × ' + item.qty;
        var priceSpan = document.createElement('strong');
        priceSpan.textContent = sub.toFixed(2) + ' BYN';
        li.appendChild(nameSpan);
        li.appendChild(priceSpan);
        trayList.appendChild(li);
      });

      trayTotalEl.textContent = total.toFixed(2) + ' BYN';
      return summaryParts.join(', ') + ' (итого ' + total.toFixed(2) + ' BYN)';
    }

    cards.forEach(function (card) {
      var id = card.getAttribute('data-id');
      var title = card.getAttribute('data-title');
      var price = Number(card.getAttribute('data-price') || 0);
      var qtyEl = card.querySelector('.qty-val');
      var incBtn = card.querySelector('[data-action="inc"]');
      var decBtn = card.querySelector('[data-action="dec"]');

      cart[id] = { title: title, price: price, qty: 0 };

      if (incBtn) {
        incBtn.addEventListener('click', function () {
          cart[id].qty += 1;
          if (qtyEl) qtyEl.textContent = String(cart[id].qty);
          updateTrayUI();
        });
      }

      if (decBtn) {
        decBtn.addEventListener('click', function () {
          if (cart[id].qty > 0) {
            cart[id].qty -= 1;
            if (qtyEl) qtyEl.textContent = String(cart[id].qty);
            updateTrayUI();
          }
        });
      }
    });

    if (transferBtn) {
      transferBtn.addEventListener('click', function () {
        var summary = updateTrayUI();
        if (serviceInput && summary) {
          serviceInput.value = summary;
        }
        if (orderSection) {
          orderSection.scrollIntoView({ behavior: 'smooth' });
        }
      });
    }
  }

  function initAnimations() {
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !window.gsap) return;

    if (window.ScrollTrigger) {
      window.gsap.registerPlugin(window.ScrollTrigger);
    }

    window.gsap.utils.toArray('.gsap-rise').forEach(function (el) {
      window.gsap.from(el, {
        y: 20,
        opacity: 0,
        duration: 0.5,
        ease: 'power2.out',
        clearProps: 'opacity,transform',
        scrollTrigger: window.ScrollTrigger
          ? { trigger: el, start: 'top 90%', once: true }
          : undefined
      });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initRbPhoneMasks();
    initPrivacyModal();
    initLeadForm();
    initMenuAndTray();
    initAnimations();
  });
})();

(function () {
  'use strict';

  var cfg = window.SITE_CONFIG || {};
  var menuCategories = cfg.menuCategories || [];
  var est = cfg.estimator || { formats: [], guests: [], quickPicks: [] };
  var faqs = cfg.faqs || [];

  var state = {
    activeCategory: (menuCategories[0] && menuCategories[0].id) || 'pizza',
    formatId: (est.formats[0] && est.formats[0].id) || 'hall',
    guestId: (est.guests[0] && est.guests[0].id) || 'g2',
    selectedIds: ['pizza-krynachka', 'snack-wings', 'drink-mors'],
    displayedPrice: 47
  };

  var priceRaf = null;
  var lenisInstance = null;

  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function formatByn(num) {
    return String(Math.round(num)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' BYN';
  }

  function animatePrice(el, targetValue) {
    if (!el) return;
    if (priceRaf) cancelAnimationFrame(priceRaf);

    if (prefersReducedMotion()) {
      state.displayedPrice = targetValue;
      el.textContent = formatByn(targetValue);
      return;
    }

    var startValue = state.displayedPrice;
    var startTime = null;
    var duration = 420;

    function tick(now) {
      if (!startTime) startTime = now;
      var progress = Math.min(1, (now - startTime) / duration);
      var eased = 1 - Math.pow(1 - progress, 3);
      var current = startValue + (targetValue - startValue) * eased;
      el.textContent = formatByn(current);
      if (progress < 1) {
        priceRaf = requestAnimationFrame(tick);
      } else {
        state.displayedPrice = targetValue;
      }
    }

    priceRaf = requestAnimationFrame(tick);
  }

  function animateTextValue(el) {
    if (!el || prefersReducedMotion()) return;
    var finalText = el.getAttribute('data-final-text') || el.textContent.trim();
    el.setAttribute('data-final-text', finalText);

    var match = finalText.match(/^([^0-9]*)([\d\s]+(?:[.,]\d+)?)(.*)$/);
    if (!match) return;

    var prefix = match[1];
    var target = parseFloat(match[2].replace(/\s+/g, '').replace(',', '.'));
    if (isNaN(target) || target <= 0) return;

    var suffix = match[3];
    var obj = { val: 0 };
    if (window.gsap) {
      window.gsap.to(obj, {
        val: target,
        duration: 0.7,
        ease: 'power2.out',
        onUpdate: function () {
          el.textContent = prefix + Math.round(obj.val) + suffix;
        },
        onComplete: function () {
          el.textContent = finalText;
        }
      });
    }
  }

  function initScrollProgress() {
    var bar = document.getElementById('scroll-progress');
    if (!bar) return;

    function update() {
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      var pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
      bar.style.width = pct.toFixed(2) + '%';
    }

    window.addEventListener('scroll', update, { passive: true });
    update();
  }

  function initSmoothScroll() {
    if (prefersReducedMotion()) return;

    if (window.Lenis && window.gsap) {
      lenisInstance = new window.Lenis({
        duration: 1.1,
        easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
        smoothWheel: true
      });

      if (window.ScrollTrigger) {
        lenisInstance.on('scroll', window.ScrollTrigger.update);
      }

      window.gsap.ticker.add(function (time) {
        lenisInstance.raf(time * 1000);
      });
      window.gsap.ticker.lagSmoothing(0);

      document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
        anchor.addEventListener('click', function (e) {
          var targetId = anchor.getAttribute('href');
          if (!targetId || targetId === '#') return;
          var targetEl = document.querySelector(targetId);
          if (targetEl) {
            e.preventDefault();
            lenisInstance.scrollTo(targetEl, { offset: -74 });
          }
        });
      });
    }
  }

  function initMobileMenu() {
    var toggle = document.getElementById('menu-toggle');
    var drawer = document.getElementById('mobile-drawer');
    if (!toggle || !drawer) return;

    function setOpen(open) {
      drawer.hidden = !open;
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    }

    toggle.addEventListener('click', function () {
      setOpen(drawer.hidden);
    });

    drawer.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        setOpen(false);
      });
    });
  }

  function findDishById(id) {
    for (var i = 0; i < menuCategories.length; i++) {
      var items = menuCategories[i].items || [];
      for (var j = 0; j < items.length; j++) {
        if (items[j].id === id) return items[j];
      }
    }
    for (var k = 0; k < est.quickPicks.length; k++) {
      if (est.quickPicks[k].id === id) {
        return { id: est.quickPicks[k].id, name: est.quickPicks[k].label, price: est.quickPicks[k].price };
      }
    }
    return null;
  }

  function toggleSelectedDish(id) {
    var idx = state.selectedIds.indexOf(id);
    if (idx === -1) {
      state.selectedIds.push(id);
    } else {
      state.selectedIds.splice(idx, 1);
    }
    renderMenu(false);
    renderEstimator();
  }

  function renderMenu(withTransition) {
    var tabsWrap = document.getElementById('menu-tabs');
    var noteEl = document.getElementById('menu-category-note');
    var gridEl = document.getElementById('menu-grid');
    if (!tabsWrap || !gridEl) return;

    tabsWrap.innerHTML = '';
    menuCategories.forEach(function (cat) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'menu-tab-btn' + (cat.id === state.activeCategory ? ' is-active' : '');
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', cat.id === state.activeCategory ? 'true' : 'false');
      btn.textContent = cat.label;
      btn.addEventListener('click', function () {
        if (state.activeCategory === cat.id) return;
        state.activeCategory = cat.id;
        renderMenu(true);
      });
      tabsWrap.appendChild(btn);
    });

    var activeCat = menuCategories.filter(function (c) { return c.id === state.activeCategory; })[0] || menuCategories[0];
    if (!activeCat) return;

    function fillMenu() {
      if (noteEl) noteEl.textContent = activeCat.note || '';
      gridEl.innerHTML = '';
      (activeCat.items || []).forEach(function (item) {
        var isSel = state.selectedIds.indexOf(item.id) !== -1;
        var card = document.createElement('article');
        card.className = 'menu-item spotlight-card';
        card.innerHTML =
          '<div>' +
            '<div class="menu-item-top">' +
              '<h3 class="menu-item-name"></h3>' +
              '<span class="menu-item-price tabular"></span>' +
            '</div>' +
            '<p class="menu-item-desc"></p>' +
          '</div>' +
          '<div class="menu-item-foot">' +
            '<span class="menu-item-spec"></span>' +
            '<button type="button" class="menu-add-btn' + (isSel ? ' is-selected' : '') + '">' +
              (isSel ? 'В заказе ✓' : '+ В заказ') +
            '</button>' +
          '</div>';

        card.querySelector('.menu-item-name').textContent = item.name;
        card.querySelector('.menu-item-price').textContent = item.price + ' BYN';
        card.querySelector('.menu-item-desc').textContent = item.desc;
        card.querySelector('.menu-item-spec').textContent = item.spec;
        card.querySelector('.menu-add-btn').addEventListener('click', function () {
          toggleSelectedDish(item.id);
        });
        gridEl.appendChild(card);
      });
      bindSpotlightCards();
    }

    if (withTransition && window.gsap && !prefersReducedMotion()) {
      window.gsap.to(gridEl, {
        opacity: 0,
        y: 8,
        duration: 0.16,
        onComplete: function () {
          fillMenu();
          window.gsap.fromTo(gridEl, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.28, ease: 'power2.out', clearProps: 'all' });
        }
      });
    } else {
      fillMenu();
    }
  }

  function computeEstimator() {
    var formatObj = est.formats.filter(function (f) { return f.id === state.formatId; })[0] || est.formats[0];
    var guestObj = est.guests.filter(function (g) { return g.id === state.guestId; })[0] || est.guests[0];
    var subtotal = 0;
    var dishNames = [];

    state.selectedIds.forEach(function (id) {
      var dish = findDishById(id);
      if (dish) {
        subtotal += Number(dish.price || 0);
        dishNames.push(dish.name);
      }
    });

    var deliveryCost = 0;
    if (formatObj && formatObj.extra > 0 && subtotal > 0 && subtotal < 45) {
      deliveryCost = formatObj.extra;
    }

    return {
      formatObj: formatObj,
      guestObj: guestObj,
      subtotal: subtotal,
      deliveryCost: deliveryCost,
      total: subtotal + deliveryCost,
      dishNames: dishNames
    };
  }

  function renderEstimator() {
    var formatsWrap = document.getElementById('calc-formats');
    var guestsWrap = document.getElementById('calc-guests');
    var picksWrap = document.getElementById('calc-picks');
    var ledgerRows = document.getElementById('ledger-rows');
    var totalEl = document.getElementById('calc-total');
    if (!formatsWrap || !guestsWrap || !picksWrap || !ledgerRows) return;

    formatsWrap.innerHTML = '';
    est.formats.forEach(function (fmt) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'calc-chip' + (fmt.id === state.formatId ? ' is-active' : '');
      btn.innerHTML = '<strong></strong><span></span>';
      btn.querySelector('strong').textContent = fmt.label;
      btn.querySelector('span').textContent = fmt.note;
      btn.addEventListener('click', function () {
        state.formatId = fmt.id;
        renderEstimator();
      });
      formatsWrap.appendChild(btn);
    });

    guestsWrap.innerHTML = '';
    est.guests.forEach(function (g) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'calc-chip' + (g.id === state.guestId ? ' is-active' : '');
      btn.innerHTML = '<strong></strong><span></span>';
      btn.querySelector('strong').textContent = g.label;
      btn.querySelector('span').textContent = g.multNote;
      btn.addEventListener('click', function () {
        state.guestId = g.id;
        renderEstimator();
      });
      guestsWrap.appendChild(btn);
    });

    picksWrap.innerHTML = '';
    est.quickPicks.forEach(function (pick) {
      var checked = state.selectedIds.indexOf(pick.id) !== -1;
      var label = document.createElement('label');
      label.className = 'pick-item' + (checked ? ' is-checked' : '');
      label.innerHTML =
        '<input type="checkbox" ' + (checked ? 'checked' : '') + ' />' +
        '<span class="pick-name"></span>' +
        '<span class="pick-price tabular"></span>';
      label.querySelector('.pick-name').textContent = pick.label;
      label.querySelector('.pick-price').textContent = pick.price + ' BYN';
      label.querySelector('input').addEventListener('change', function () {
        toggleSelectedDish(pick.id);
      });
      picksWrap.appendChild(label);
    });

    var summary = computeEstimator();
    ledgerRows.innerHTML = '';
    var rowsData = [
      ['Формат', summary.formatObj ? summary.formatObj.label : 'В зале'],
      ['Компания', summary.guestObj ? summary.guestObj.label : '1–2 гостя'],
      ['Выбрано позиций', summary.dishNames.length ? summary.dishNames.length + ' шт. (' + summary.dishNames.slice(0, 3).join(', ') + (summary.dishNames.length > 3 ? '…' : '') + ')' : 'Не выбраны (подскажем по звонку)'],
      ['Доставка', summary.formatObj && summary.formatObj.id === 'delivery' ? (summary.deliveryCost > 0 ? summary.deliveryCost + ' BYN' : '0 BYN (от 45 BYN бесплатно)') : '0 BYN']
    ];
    rowsData.forEach(function (r) {
      var div = document.createElement('div');
      div.className = 'ledger-row';
      div.innerHTML = '<span></span><strong></strong>';
      div.querySelector('span').textContent = r[0];
      div.querySelector('strong').textContent = r[1];
      ledgerRows.appendChild(div);
    });

    animatePrice(totalEl, summary.total);
  }

  function initApplyEstimator() {
    var btn = document.getElementById('apply-calc-btn');
    var serviceInput = document.getElementById('lead-service');
    var targetSec = document.getElementById('lead-form-section');
    if (!btn || !serviceInput) return;

    btn.addEventListener('click', function () {
      var summary = computeEstimator();
      var dishesText = summary.dishNames.length ? summary.dishNames.join(', ') : 'подбор меню по телефону';
      serviceInput.value = (summary.formatObj ? summary.formatObj.label : 'Заказ') +
        ' (' + (summary.guestObj ? summary.guestObj.label : '') + '): ' +
        dishesText + ' — итог ' + formatByn(summary.total);

      if (lenisInstance) {
        lenisInstance.scrollTo(targetSec, { offset: -74 });
      } else if (targetSec) {
        targetSec.scrollIntoView({ behavior: 'smooth' });
      }
      setTimeout(function () {
        var nameInput = document.getElementById('lead-name');
        if (nameInput) nameInput.focus();
      }, 450);
    });
  }

  function renderFaqs() {
    var list = document.getElementById('faq-list');
    if (!list) return;
    list.innerHTML = '';

    faqs.forEach(function (item, index) {
      var wrap = document.createElement('article');
      wrap.className = 'faq-item';
      wrap.innerHTML =
        '<button type="button" class="faq-trigger" aria-expanded="' + (index === 0 ? 'true' : 'false') + '">' +
          '<span></span>' +
          '<span aria-hidden="true">' + (index === 0 ? '−' : '+') + '</span>' +
        '</button>' +
        '<div class="faq-panel"' + (index === 0 ? '' : ' hidden') + '></div>';

      var btn = wrap.querySelector('.faq-trigger');
      var panel = wrap.querySelector('.faq-panel');
      var icon = btn.querySelectorAll('span')[1];
      btn.querySelectorAll('span')[0].textContent = item.q;
      panel.textContent = item.a;

      btn.addEventListener('click', function () {
        var isOpen = btn.getAttribute('aria-expanded') === 'true';
        btn.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
        panel.hidden = isOpen;
        icon.textContent = isOpen ? '+' : '−';
      });
      list.appendChild(wrap);
    });
  }

  function formatRbPhone(rawValue) {
    var digits = String(rawValue || '').replace(/\D/g, '');
    if (!digits) return '';

    if (digits.indexOf('80') === 0 && digits.length >= 10) {
      digits = '375' + digits.slice(2);
    } else if (digits.indexOf('375') !== 0) {
      if (digits === '3' || digits === '37' || digits === '8') return digits;
      digits = '375' + digits;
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
    var statusEl = document.getElementById('lead-form-status');
    if (!form) return;

    function setStatus(text, type) {
      if (!statusEl) return;
      statusEl.textContent = text;
      statusEl.className = 'ws-form-status' + (type ? ' is-' + type : '');
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var nameInput = form.querySelector('[name="name"]');
      var phoneInput = form.querySelector('[name="phone"]');
      var consentInput = form.querySelector('[name="consent"]');
      var honeypot = form.querySelector('[name="website"]');

      if (honeypot && honeypot.value.trim() !== '') return;

      var nameVal = nameInput ? nameInput.value.trim() : '';
      var phoneVal = phoneInput ? phoneInput.value.trim() : '';

      if (nameVal.length < 2) {
        setStatus('Укажите ваше имя (минимум 2 символа).', 'error');
        if (nameInput) nameInput.focus();
        return;
      }
      if (!isValidRbPhone(phoneVal)) {
        setStatus('Введите корректный номер РБ в формате +375 (XX) XXX-XX-XX.', 'error');
        if (phoneInput) phoneInput.focus();
        return;
      }
      if (consentInput && !consentInput.checked) {
        setStatus('Подтвердите согласие на обработку персональных данных (Закон РБ № 99-З).', 'error');
        consentInput.focus();
        return;
      }

      if (cfg.demoMode !== false) {
        setStatus('Демо-режим: заявка успешно проверена! В рабочей версии сайта она сразу поступает администратору кафе.', 'success');
        form.reset();
        return;
      }
    });
  }

  function bindSpotlightCards() {
    if (prefersReducedMotion()) return;
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return;

    document.querySelectorAll('.spotlight-card, .hero-frame').forEach(function (card) {
      if (card.dataset.spotlightBound) return;
      card.dataset.spotlightBound = '1';
      card.addEventListener('pointermove', function (e) {
        var rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', (e.clientX - rect.left) + 'px');
        card.style.setProperty('--my', (e.clientY - rect.top) + 'px');
      });
    });
  }

  function initMagnetics() {
    if (!window.gsap || prefersReducedMotion()) return;
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return;

    document.querySelectorAll('.magnetic-cta').forEach(function (btn) {
      btn.addEventListener('pointermove', function (e) {
        var rect = btn.getBoundingClientRect();
        var x = (e.clientX - rect.left - rect.width / 2) * 0.14;
        var y = (e.clientY - rect.top - rect.height / 2) * 0.2;
        window.gsap.to(btn, { x: x, y: y, duration: 0.25, ease: 'power2.out' });
      });
      btn.addEventListener('pointerleave', function () {
        window.gsap.to(btn, { x: 0, y: 0, duration: 0.45, ease: 'elastic.out(1, 0.5)' });
      });
    });
  }

  function initMotion() {
    if (!window.gsap || prefersReducedMotion()) return;

    var gsap = window.gsap;
    var ST = window.ScrollTrigger;
    if (ST) gsap.registerPlugin(ST);

    var heroTl = gsap.timeline({ defaults: { ease: 'power4.out' } });
    heroTl
      .from('.hero-top-meta', { y: -14, opacity: 0, duration: 0.55, clearProps: 'all' })
      .from('.meta-line', { scaleX: 0, transformOrigin: 'left center', duration: 0.75, clearProps: 'all' }, '-=0.35')
      .from('.hero-title', { y: 38, opacity: 0, duration: 0.85, clearProps: 'all' }, '-=0.55')
      .from('.hero-lead, .hero-ctas', { y: 24, opacity: 0, duration: 0.65, stagger: 0.08, clearProps: 'all' }, '-=0.55')
      .from('.hero-frame', { clipPath: 'inset(100% 0% 0% 0%)', opacity: 0, duration: 0.95, ease: 'power4.inOut', clearProps: 'all' }, '-=0.75')
      .from('.hero-plaque', { y: 18, opacity: 0, duration: 0.55, clearProps: 'all' }, '-=0.45');

    document.querySelectorAll('.kpi-num').forEach(animateTextValue);

    var marqueeTrack = document.querySelector('.marquee-track');
    var marqueeTween = null;
    if (marqueeTrack) {
      marqueeTween = gsap.to(marqueeTrack, {
        xPercent: -50,
        duration: 28,
        ease: 'none',
        repeat: -1
      });
    }

    if (!ST) return;

    if (marqueeTween) {
      ST.create({
        onUpdate: function (self) {
          var boost = 1 + Math.min(3.5, Math.abs(self.getVelocity()) / 450);
          gsap.to(marqueeTween, { timeScale: boost, duration: 0.25, overwrite: true });
          gsap.to(marqueeTween, { timeScale: 1, duration: 0.9, delay: 0.15, overwrite: 'auto' });
        }
      });
    }

    document.querySelectorAll('.section').forEach(function (sec) {
      var head = sec.querySelector('.section-head');
      if (!head) return;
      gsap.from(head.children, {
        y: 26,
        opacity: 0,
        duration: 0.65,
        stagger: 0.1,
        ease: 'power3.out',
        clearProps: 'all',
        scrollTrigger: { trigger: sec, start: 'top 86%', toggleActions: 'play none none reverse' }
      });
    });

    gsap.from('.story-photo', {
      clipPath: 'inset(0% 100% 0% 0%)',
      opacity: 0,
      duration: 0.95,
      ease: 'power4.inOut',
      clearProps: 'all',
      scrollTrigger: { trigger: '.story-photo', start: 'top 88%', toggleActions: 'play none none reverse' }
    });

    gsap.fromTo('#process-line-fill', { scaleX: 0 }, {
      scaleX: 1,
      ease: 'none',
      scrollTrigger: { trigger: '#process-track', start: 'top 84%', end: 'bottom 52%', scrub: true }
    });

    gsap.from('.process-step', {
      y: 30,
      opacity: 0,
      duration: 0.6,
      stagger: 0.12,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '#process-track', start: 'top 88%', toggleActions: 'play none none reverse' }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initScrollProgress();
    initSmoothScroll();
    initMobileMenu();
    renderMenu(false);
    renderEstimator();
    initApplyEstimator();
    renderFaqs();
    initPhoneMask();
    initPrivacyModal();
    initLeadForm();
    bindSpotlightCards();
    initMagnetics();
    initMotion();
  });
})();

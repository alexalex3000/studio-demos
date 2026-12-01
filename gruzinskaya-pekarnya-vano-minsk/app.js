(function () {
  'use strict';

  var cfg = window.SITE_CONFIG || {};
  var menuTabs = cfg.menuTabs || [];
  var presets = cfg.presets || [];
  var faqs = cfg.faqs || [];

  var state = {
    tabIndex: 0,
    cart: { adjar: 1, megrul: 1, 'shoti-puri': 1 },
    displayedTotal: 0
  };

  var priceRaf = null;
  var lenisInstance = null;

  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function formatByn(num) {
    return num.toFixed(2).replace(/\.00$/, '') + ' BYN';
  }

  function getAllItemsMap() {
    var map = {};
    menuTabs.forEach(function (tab) {
      tab.items.forEach(function (item) {
        map[item.id] = item;
      });
    });
    return map;
  }

  function animateTotal(el, target) {
    if (!el) return;
    if (priceRaf) cancelAnimationFrame(priceRaf);

    if (prefersReducedMotion()) {
      state.displayedTotal = target;
      el.textContent = formatByn(target);
      return;
    }

    var start = state.displayedTotal;
    var startTime = null;
    var duration = 380;

    function tick(now) {
      if (!startTime) startTime = now;
      var p = Math.min(1, (now - startTime) / duration);
      var eased = 1 - Math.pow(1 - p, 3);
      var cur = start + (target - start) * eased;
      el.textContent = formatByn(cur);
      if (p < 1) {
        priceRaf = requestAnimationFrame(tick);
      } else {
        state.displayedTotal = target;
        el.textContent = formatByn(target);
      }
    }

    priceRaf = requestAnimationFrame(tick);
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
        duration: 1.15,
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
            lenisInstance.scrollTo(targetEl, { offset: -70 });
          }
        });
      });
    }
  }

  function initMobileMenu() {
    var toggle = document.getElementById('menu-toggle');
    var drawer = document.getElementById('mobile-drawer');
    if (!toggle || !drawer) return;

    toggle.addEventListener('click', function () {
      var open = drawer.hidden;
      drawer.hidden = !open;
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    drawer.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        drawer.hidden = true;
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  function renderPresets() {
    var bar = document.getElementById('presets-bar');
    if (!bar) return;
    bar.innerHTML = '';
    presets.forEach(function (preset) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset-btn';
      btn.textContent = 'Набор: ' + preset.label;
      btn.addEventListener('click', function () {
        state.cart = Object.assign({}, preset.items);
        renderMenu(false);
        renderCart();
      });
      bar.appendChild(btn);
    });
  }

  function renderMenu(withAnim) {
    var tabsEl = document.getElementById('menu-tabs');
    var noteEl = document.getElementById('menu-tab-note');
    var gridEl = document.getElementById('menu-items-grid');
    if (!tabsEl || !gridEl || menuTabs.length === 0) return;

    tabsEl.innerHTML = '';
    menuTabs.forEach(function (tab, idx) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'menu-tab-btn' + (idx === state.tabIndex ? ' is-active' : '');
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', idx === state.tabIndex ? 'true' : 'false');
      btn.textContent = tab.label;
      btn.addEventListener('click', function () {
        if (state.tabIndex === idx) return;
        state.tabIndex = idx;
        renderMenu(true);
      });
      tabsEl.appendChild(btn);
    });

    var activeTab = menuTabs[state.tabIndex];
    if (noteEl) noteEl.textContent = activeTab.note;

    gridEl.innerHTML = '';
    activeTab.items.forEach(function (item) {
      var qty = state.cart[item.id] || 0;
      var card = document.createElement('article');
      card.className = 'dish-card';
      card.innerHTML =
        '<div>' +
          '<div class="dish-top"><h3>' + item.name + '</h3><span class="dish-weight">' + item.weight + '</span></div>' +
          '<p class="dish-desc">' + item.desc + '</p>' +
        '</div>' +
        '<div class="dish-bottom">' +
          '<span class="dish-price">' + formatByn(item.price) + '</span>' +
          '<div class="qty-stepper">' +
            '<button type="button" class="qty-btn" data-act="minus" aria-label="Убрать ' + item.name + '">−</button>' +
            '<span class="qty-val">' + qty + '</span>' +
            '<button type="button" class="qty-btn" data-act="plus" aria-label="Добавить ' + item.name + '">+</button>' +
          '</div>' +
        '</div>';

      card.querySelector('[data-act="minus"]').addEventListener('click', function () {
        if ((state.cart[item.id] || 0) > 0) {
          state.cart[item.id] -= 1;
          if (state.cart[item.id] <= 0) delete state.cart[item.id];
          renderMenu(false);
          renderCart();
        }
      });

      card.querySelector('[data-act="plus"]').addEventListener('click', function () {
        state.cart[item.id] = (state.cart[item.id] || 0) + 1;
        renderMenu(false);
        renderCart();
      });

      gridEl.appendChild(card);
    });

    if (withAnim && window.gsap && !prefersReducedMotion()) {
      window.gsap.fromTo(
        gridEl.children,
        { y: 16, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.36, stagger: 0.06, ease: 'power2.out', clearProps: 'all' }
      );
    }
  }

  function renderCart() {
    var map = getAllItemsMap();
    var listEl = document.getElementById('box-items-list');
    var countEl = document.getElementById('box-count');
    var totalEl = document.getElementById('box-total-price');
    var serviceInput = document.getElementById('lead-service');

    var totalQty = 0;
    var totalSum = 0;
    var lines = [];
    var textParts = [];

    Object.keys(state.cart).forEach(function (id) {
      var qty = state.cart[id];
      var item = map[id];
      if (!item || qty <= 0) return;
      var lineSum = item.price * qty;
      totalQty += qty;
      totalSum += lineSum;
      lines.push('<li><span>' + item.name + ' × ' + qty + '</span><span>' + formatByn(lineSum) + '</span></li>');
      textParts.push(item.name + ' × ' + qty);
    });

    if (countEl) countEl.textContent = totalQty + ' шт.';
    animateTotal(totalEl, totalSum);

    if (listEl) {
      listEl.innerHTML = lines.length ? lines.join('') : '<li><span>Коробка пока пуста — выберите выпечку слева</span><span>0 BYN</span></li>';
    }

    if (serviceInput && !serviceInput.dataset.userEdited) {
      serviceInput.value = textParts.length
        ? textParts.join(', ') + ' — итого ' + formatByn(totalSum)
        : '';
    }
  }

  function initBoxActions() {
    var transferBtn = document.getElementById('transfer-box-btn');
    var clearBtn = document.getElementById('clear-box-btn');
    var serviceInput = document.getElementById('lead-service');
    var formSec = document.getElementById('lead-form-section');

    if (serviceInput) {
      serviceInput.addEventListener('input', function () {
        serviceInput.dataset.userEdited = '1';
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        state.cart = {};
        if (serviceInput) delete serviceInput.dataset.userEdited;
        renderMenu(false);
        renderCart();
      });
    }

    if (transferBtn && formSec) {
      transferBtn.addEventListener('click', function () {
        if (serviceInput) delete serviceInput.dataset.userEdited;
        renderCart();
        if (lenisInstance) lenisInstance.scrollTo(formSec, { offset: -70 });
        else formSec.scrollIntoView({ behavior: 'smooth' });
        var nameEl = document.getElementById('lead-name');
        if (nameEl) setTimeout(function () { nameEl.focus(); }, 450);
      });
    }
  }

  function renderFaqs() {
    var list = document.getElementById('faq-list');
    if (!list) return;
    list.innerHTML = '';
    faqs.forEach(function (item, idx) {
      var wrap = document.createElement('div');
      wrap.className = 'faq-item';
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'faq-trigger';
      btn.setAttribute('aria-expanded', idx === 0 ? 'true' : 'false');
      btn.innerHTML = '<span>' + item.q + '</span><span>' + (idx === 0 ? '−' : '+') + '</span>';

      var panel = document.createElement('div');
      panel.className = 'faq-panel';
      panel.hidden = idx !== 0;
      panel.textContent = item.a;

      btn.addEventListener('click', function () {
        var isOpen = !panel.hidden;
        panel.hidden = isOpen;
        btn.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
        btn.lastElementChild.textContent = isOpen ? '+' : '−';
      });

      wrap.appendChild(btn);
      wrap.appendChild(panel);
      list.appendChild(wrap);
    });
  }

  function formatRbPhone(rawValue) {
    var digits = String(rawValue || '').replace(/\D/g, '');
    if (!digits) return '';
    if (digits.indexOf('80') === 0 && digits.length >= 10) {
      digits = '375' + digits.slice(2);
    } else if (digits.indexOf('375') !== 0) {
      if (digits !== '3' && digits !== '37') digits = '375' + digits;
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
    document.querySelectorAll('[data-open-privacy]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        modal.hidden = false;
        document.body.style.overflow = 'hidden';
      });
    });
    modal.querySelectorAll('[data-close-privacy]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        modal.hidden = true;
        document.body.style.overflow = '';
      });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !modal.hidden) {
        modal.hidden = true;
        document.body.style.overflow = '';
      }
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
      var honeypot = form.querySelector('[name="website"]');
      if (honeypot && honeypot.value.trim() !== '') return;

      var nameInput = form.querySelector('[name="name"]');
      var phoneInput = form.querySelector('[name="phone"]');
      var consentInput = form.querySelector('[name="consent"]');

      if (!nameInput || nameInput.value.trim().length < 2) {
        setStatus('Укажите ваше имя (минимум 2 символа).', 'error');
        if (nameInput) nameInput.focus();
        return;
      }
      if (!phoneInput || !isValidRbPhone(phoneInput.value)) {
        setStatus('Введите корректный номер РБ в формате +375 (XX) XXX-XX-XX.', 'error');
        if (phoneInput) phoneInput.focus();
        return;
      }
      if (consentInput && !consentInput.checked) {
        setStatus('Подтвердите согласие на обработку персональных данных.', 'error');
        consentInput.focus();
        return;
      }

      setStatus(
        'Демо-режим: предзаказ успешно проверен! В рабочей версии сайта он сразу поступит в пекарню «Вано» в Лошице.',
        'success'
      );
      form.reset();
    });
  }

  function initSpotlightAndMagnetics() {
    if (prefersReducedMotion()) return;
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return;

    document.querySelectorAll('.spotlight-card').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', (e.clientX - rect.left) + 'px');
        card.style.setProperty('--my', (e.clientY - rect.top) + 'px');
      });
    });

    if (window.gsap) {
      document.querySelectorAll('.magnetic-btn').forEach(function (btn) {
        btn.addEventListener('pointermove', function (e) {
          var rect = btn.getBoundingClientRect();
          var x = (e.clientX - rect.left - rect.width / 2) * 0.16;
          var y = (e.clientY - rect.top - rect.height / 2) * 0.22;
          window.gsap.to(btn, { x: x, y: y, duration: 0.28, ease: 'power2.out' });
        });
        btn.addEventListener('pointerleave', function () {
          window.gsap.to(btn, { x: 0, y: 0, duration: 0.45, ease: 'elastic.out(1, 0.5)' });
        });
      });
    }
  }

  function initMotion() {
    if (!window.gsap || prefersReducedMotion()) return;
    var gsap = window.gsap;
    var ST = window.ScrollTrigger;
    if (ST) gsap.registerPlugin(ST);

    var heroTl = gsap.timeline({ defaults: { ease: 'power4.out' } });
    heroTl
      .from('.poster-top-bar', { y: -12, opacity: 0, duration: 0.55, clearProps: 'all' })
      .from('.poster-rule', { scaleX: 0, transformOrigin: 'left center', duration: 0.75, clearProps: 'all' }, '-=0.35')
      .from('.poster-title', { y: 36, opacity: 0, duration: 0.85, clearProps: 'all' }, '-=0.55')
      .from('.poster-lead, .poster-cta, .poster-stats', { y: 24, opacity: 0, duration: 0.65, stagger: 0.08, clearProps: 'all' }, '-=0.55')
      .from('.poster-art', { clipPath: 'inset(100% 0% 0% 0%)', opacity: 0, duration: 0.95, ease: 'power4.inOut', clearProps: 'all' }, '-=0.75')
      .from('.hearth-canvas svg', { scale: 1.12, duration: 1.0, ease: 'power3.out', clearProps: 'transform' }, '-=0.85');

    var marqueeTrack = document.querySelector('.marquee-track');
    var marqueeTween = null;
    if (marqueeTrack) {
      marqueeTween = gsap.to(marqueeTrack, { xPercent: -50, duration: 24, ease: 'none', repeat: -1 });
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
      if (head) {
        gsap.from(head.children, {
          y: 26,
          opacity: 0,
          duration: 0.65,
          stagger: 0.1,
          ease: 'power3.out',
          clearProps: 'all',
          scrollTrigger: { trigger: sec, start: 'top 86%', toggleActions: 'play none none reverse' }
        });
      }
    });

    gsap.from('#process-line-fill', {
      scaleX: 0,
      ease: 'none',
      scrollTrigger: { trigger: '#process-track', start: 'top 82%', end: 'bottom 45%', scrub: true }
    });

    gsap.from('.process-step', {
      y: 32,
      opacity: 0,
      duration: 0.65,
      stagger: 0.12,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '#process-track', start: 'top 86%', toggleActions: 'play none none reverse' }
    });

    gsap.from('.order-box-card', {
      x: 34,
      opacity: 0,
      duration: 0.75,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.builder-layout', start: 'top 86%', toggleActions: 'play none none reverse' }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initScrollProgress();
    initSmoothScroll();
    initMobileMenu();
    renderPresets();
    renderMenu(false);
    renderCart();
    initBoxActions();
    renderFaqs();
    initPhoneMask();
    initPrivacyModal();
    initLeadForm();
    initSpotlightAndMagnetics();
    initMotion();
  });
})();

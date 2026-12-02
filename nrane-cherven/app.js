(function () {
  'use strict';

  var cfg = window.SITE_CONFIG || {};
  var categories = cfg.menuCategories || [];
  var formats = cfg.serviceFormats || [];

  var state = {
    activeCatId: (categories[0] && categories[0].id) || 'mangal',
    formatId: (formats[0] && formats[0].id) || 'delivery',
    cart: {
      'pork-neck': 1,
      'acharuli': 1
    },
    displayedTotal: 0
  };

  var totalRaf = null;
  var lenisInstance = null;

  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function formatByn(num) {
    return String(Math.round(num)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' BYN';
  }

  function findMenuItem(itemId) {
    for (var i = 0; i < categories.length; i += 1) {
      var list = categories[i].items || [];
      for (var j = 0; j < list.length; j += 1) {
        if (list[j].id === itemId) return list[j];
      }
    }
    return null;
  }

  function animateTotal(el, targetValue) {
    if (!el) return;
    if (totalRaf) cancelAnimationFrame(totalRaf);

    if (prefersReducedMotion()) {
      state.displayedTotal = targetValue;
      el.textContent = formatByn(targetValue);
      return;
    }

    var startValue = state.displayedTotal;
    var startTime = null;
    var duration = 380;

    function tick(now) {
      if (!startTime) startTime = now;
      var progress = Math.min(1, (now - startTime) / duration);
      var eased = 1 - Math.pow(1 - progress, 3);
      var current = startValue + (targetValue - startValue) * eased;
      el.textContent = formatByn(current);
      if (progress < 1) {
        totalRaf = requestAnimationFrame(tick);
      } else {
        state.displayedTotal = targetValue;
      }
    }

    totalRaf = requestAnimationFrame(tick);
  }

  function animateTextValue(el) {
    if (!el || prefersReducedMotion()) return;
    var finalText = el.getAttribute('data-final-text') || el.textContent.trim();
    el.setAttribute('data-final-text', finalText);

    var match = finalText.match(/^([^0-9]*)([\d\s]+)(.*)$/);
    if (!match) return;

    var prefix = match[1];
    var target = parseInt(match[2].replace(/\s+/g, ''), 10);
    var suffix = match[3];
    if (isNaN(target) || target <= 0) return;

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
            lenisInstance.scrollTo(targetEl, { offset: -72 });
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
      if (open && window.gsap && !prefersReducedMotion()) {
        window.gsap.fromTo(
          drawer.querySelectorAll('a'),
          { y: 12, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.3, stagger: 0.04, ease: 'power2.out', clearProps: 'all' }
        );
      }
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

  function renderMenuTabs() {
    var wrap = document.getElementById('menu-tabs');
    if (!wrap) return;

    wrap.innerHTML = '';
    categories.forEach(function (cat) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'menu-tab-btn' + (cat.id === state.activeCatId ? ' is-active' : '');
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', cat.id === state.activeCatId ? 'true' : 'false');
      btn.textContent = cat.label;
      btn.addEventListener('click', function () {
        if (state.activeCatId === cat.id) return;
        state.activeCatId = cat.id;
        renderMenuTabs();
        renderMenuList(true);
      });
      wrap.appendChild(btn);
    });
  }

  function renderMenuList(withTransition) {
    var leadEl = document.getElementById('menu-category-lead');
    var listEl = document.getElementById('menu-list');
    if (!listEl) return;

    var cat = categories.filter(function (c) { return c.id === state.activeCatId; })[0] || categories[0];
    if (!cat) return;

    function fill() {
      if (leadEl) leadEl.textContent = cat.lead;
      listEl.innerHTML = '';

      (cat.items || []).forEach(function (item) {
        var qty = state.cart[item.id] || 0;
        var row = document.createElement('article');
        row.className = 'menu-item-row spotlight-card';
        row.innerHTML =
          '<div>' +
            '<div class="menu-item-top">' +
              '<h3>' + item.name + '</h3>' +
              '<span class="menu-item-weight">' + item.weight + '</span>' +
            '</div>' +
            '<p class="menu-item-desc">' + item.desc + '</p>' +
          '</div>' +
          '<div class="menu-item-controls">' +
            '<span class="menu-item-price">' + item.price + ' BYN</span>' +
            '<div class="qty-stepper">' +
              '<button type="button" class="qty-btn" data-act="dec" aria-label="Убрать порцию">−</button>' +
              '<span class="qty-val">' + qty + '</span>' +
              '<button type="button" class="qty-btn" data-act="inc" aria-label="Добавить порцию">+</button>' +
            '</div>' +
          '</div>';

        row.querySelector('[data-act="dec"]').addEventListener('click', function () {
          var cur = state.cart[item.id] || 0;
          if (cur > 0) {
            state.cart[item.id] = cur - 1;
            if (state.cart[item.id] === 0) delete state.cart[item.id];
            renderMenuList(false);
            renderOrderLedger();
          }
        });

        row.querySelector('[data-act="inc"]').addEventListener('click', function () {
          state.cart[item.id] = (state.cart[item.id] || 0) + 1;
          renderMenuList(false);
          renderOrderLedger();
        });

        listEl.appendChild(row);
      });

      bindSpotlightCards();
    }

    if (withTransition && window.gsap && !prefersReducedMotion()) {
      window.gsap.to(listEl, {
        opacity: 0,
        y: 8,
        duration: 0.16,
        onComplete: function () {
          fill();
          window.gsap.fromTo(
            listEl,
            { opacity: 0, y: 12 },
            { opacity: 1, y: 0, duration: 0.28, ease: 'power2.out', clearProps: 'all' }
          );
        }
      });
    } else {
      fill();
    }
  }

  function renderOrderLedger() {
    var formatWrap = document.getElementById('format-switch');
    var itemsWrap = document.getElementById('order-items');
    var subtotalEl = document.getElementById('order-subtotal');
    var deliveryEl = document.getElementById('order-delivery');
    var totalEl = document.getElementById('order-total');

    if (formatWrap) {
      formatWrap.innerHTML = '';
      formats.forEach(function (fmt) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'format-btn' + (fmt.id === state.formatId ? ' is-active' : '');
        btn.setAttribute('role', 'radio');
        btn.setAttribute('aria-checked', fmt.id === state.formatId ? 'true' : 'false');
        btn.innerHTML = '<span>' + fmt.label + '</span><small>' + fmt.note + '</small>';
        btn.addEventListener('click', function () {
          state.formatId = fmt.id;
          renderOrderLedger();
        });
        formatWrap.appendChild(btn);
      });
    }

    var subtotal = 0;
    var lines = [];
    Object.keys(state.cart).forEach(function (id) {
      var qty = state.cart[id];
      if (!qty) return;
      var item = findMenuItem(id);
      if (!item) return;
      var sum = item.price * qty;
      subtotal += sum;
      lines.push({ name: item.name, qty: qty, sum: sum });
    });

    if (itemsWrap) {
      itemsWrap.innerHTML = '';
      if (lines.length === 0) {
        itemsWrap.innerHTML = '<p class="order-empty">Добавьте блюда из меню слева кнопкой «+».</p>';
      } else {
        lines.forEach(function (line) {
          var div = document.createElement('div');
          div.className = 'order-line';
          div.innerHTML = '<span>' + line.name + ' × ' + line.qty + '</span><strong>' + line.sum + ' BYN</strong>';
          itemsWrap.appendChild(div);
        });
      }
    }

    var activeFormat = formats.filter(function (f) { return f.id === state.formatId; })[0] || formats[0];
    var deliveryFee = 0;
    if (activeFormat && activeFormat.fee > 0 && subtotal > 0) {
      deliveryFee = subtotal >= activeFormat.freeThreshold ? 0 : activeFormat.fee;
    }
    var total = subtotal + deliveryFee;

    if (subtotalEl) subtotalEl.textContent = formatByn(subtotal);
    if (deliveryEl) {
      deliveryEl.textContent = subtotal === 0
        ? '0 BYN'
        : (deliveryFee === 0 ? 'Бесплатно' : formatByn(deliveryFee));
    }
    animateTotal(totalEl, total);
  }

  function initOrderAction() {
    var btn = document.getElementById('apply-order-btn');
    if (!btn) return;

    btn.addEventListener('click', function () {
      var activeFormat = formats.filter(function (f) { return f.id === state.formatId; })[0] || formats[0];
      var parts = [];
      var subtotal = 0;
      Object.keys(state.cart).forEach(function (id) {
        var qty = state.cart[id];
        var item = findMenuItem(id);
        if (qty && item) {
          parts.push(item.name + ' × ' + qty);
          subtotal += item.price * qty;
        }
      });

      var deliveryFee = (activeFormat && activeFormat.fee > 0 && subtotal > 0 && subtotal < activeFormat.freeThreshold)
        ? activeFormat.fee
        : 0;
      var total = subtotal + deliveryFee;

      var summary = parts.length
        ? (activeFormat.label + ': ' + parts.join(', ') + ' — Итого ' + formatByn(total))
        : (activeFormat.label + ' — нужна консультация по меню');

      var serviceInput = document.getElementById('lead-service');
      if (serviceInput) serviceInput.value = summary;

      var target = document.getElementById('lead-form-section');
      if (target) {
        if (lenisInstance) {
          lenisInstance.scrollTo(target, { offset: -64 });
        } else {
          target.scrollIntoView({ behavior: 'smooth' });
        }
      }

      setTimeout(function () {
        var nameInput = document.getElementById('lead-name');
        if (nameInput) nameInput.focus();
      }, 480);
    });
  }

  function renderFaqs() {
    var wrap = document.getElementById('faq-list');
    var faqs = cfg.faqs || [];
    if (!wrap) return;

    wrap.innerHTML = '';
    faqs.forEach(function (item, idx) {
      var isOpen = idx === 0;
      var article = document.createElement('article');
      article.className = 'faq-item' + (isOpen ? ' is-open' : '');

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'faq-btn';
      btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      btn.innerHTML = '<span>' + item.q + '</span><span class="faq-icon" aria-hidden="true">+</span>';

      var collapse = document.createElement('div');
      collapse.className = 'faq-collapse';
      var panel = document.createElement('div');
      panel.className = 'faq-panel';
      var inner = document.createElement('div');
      inner.className = 'faq-panel-inner';
      inner.textContent = item.a;

      panel.appendChild(inner);
      collapse.appendChild(panel);
      btn.addEventListener('click', function () {
        var opened = btn.getAttribute('aria-expanded') === 'true';
        btn.setAttribute('aria-expanded', opened ? 'false' : 'true');
        article.classList.toggle('is-open', !opened);
      });

      article.appendChild(btn);
      article.appendChild(collapse);
      wrap.appendChild(article);
    });
  }

  function formatRbPhone(rawValue) {
    var digits = String(rawValue || '').replace(/\D/g, '');
    if (!digits) return '';

    if (digits.indexOf('375375') === 0) {
      digits = digits.slice(3);
    } else if (digits.indexOf('80') === 0 && digits.length >= 10) {
      digits = '375' + digits.slice(2);
    } else if (digits.indexOf('375') !== 0) {
      if (digits === '3' || digits === '37' || digits === '8') return digits;
      if (digits.indexOf('80') === 0 && digits.length < 10) return digits;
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
        var digits = input.value.replace(/\D/g, '');
        if (digits.length <= 3) input.value = '';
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
      if (lenisInstance) lenisInstance.stop();
      if (window.gsap && !prefersReducedMotion()) {
        window.gsap.fromTo(
          '.ws-modal-dialog',
          { y: 24, opacity: 0, scale: 0.97 },
          { y: 0, opacity: 1, scale: 1, duration: 0.32, ease: 'power3.out', clearProps: 'all' }
        );
      }
    }

    function closeModal() {
      modal.hidden = true;
      document.body.style.overflow = '';
      if (lenisInstance) lenisInstance.start();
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

  function setFormStatus(el, text, type) {
    if (!el) return;
    el.textContent = text;
    el.className = 'ws-form-status' + (type ? ' is-' + type : '');
  }

  function initLeadForm() {
    var form = document.getElementById('lead-form');
    if (!form) return;

    var statusEl = document.getElementById('lead-form-status');
    var submitBtn = form.querySelector('[type="submit"]');
    var isDemo = typeof cfg.demoMode === 'boolean' ? cfg.demoMode : true;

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
        setFormStatus(statusEl, 'Укажите ваше имя (минимум 2 символа).', 'error');
        if (nameInput) nameInput.focus();
        return;
      }

      if (!isValidRbPhone(phoneVal)) {
        setFormStatus(statusEl, 'Введите корректный номер РБ в формате +375 (XX) XXX-XX-XX.', 'error');
        if (phoneInput) phoneInput.focus();
        return;
      }

      if (consentInput && !consentInput.checked) {
        setFormStatus(statusEl, 'Подтвердите согласие на обработку персональных данных (Закон РБ № 99-З).', 'error');
        consentInput.focus();
        return;
      }

      if (isDemo) {
        setFormStatus(
          statusEl,
          'Демо-режим: заявка успешно проверена! В рабочей версии сайта она мгновенно передаётся администратору кафе.',
          'success'
        );
        form.reset();
        return;
      }

      if (submitBtn) submitBtn.disabled = true;
      setFormStatus(statusEl, 'Отправляем заявку...', '');
      fetch(form.getAttribute('action') || 'send.php', {
        method: 'POST',
        body: new FormData(form)
      })
        .then(function (r) { return r.json(); })
        .then(function (data) {
          if (data && data.ok) {
            setFormStatus(statusEl, data.message || 'Заявка отправлена! Мы скоро перезвоним.', 'success');
            form.reset();
          } else {
            setFormStatus(statusEl, (data && data.message) || 'Не удалось отправить заявку.', 'error');
          }
        })
        .catch(function () {
          setFormStatus(statusEl, 'Ошибка сети. Пожалуйста, позвоните по номеру +375 (29) 624-38-09.', 'error');
        })
        .finally(function () {
          if (submitBtn) submitBtn.disabled = false;
        });
    });
  }

  function bindSpotlightCards() {
    if (prefersReducedMotion()) return;
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return;

    document.querySelectorAll('.hero-frame, .order-ledger, .spotlight-card').forEach(function (card) {
      if (card.dataset.spotlightBound === '1') return;
      card.dataset.spotlightBound = '1';
      card.addEventListener('pointermove', function (e) {
        var rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', (e.clientX - rect.left) + 'px');
        card.style.setProperty('--my', (e.clientY - rect.top) + 'px');
      });
    });
  }

  function initMagnetics() {
    if (prefersReducedMotion() || !window.gsap) return;
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return;

    document.querySelectorAll('.btn-magnetic').forEach(function (btn) {
      btn.addEventListener('pointermove', function (e) {
        var rect = btn.getBoundingClientRect();
        var x = (e.clientX - rect.left - rect.width / 2) * 0.16;
        var y = (e.clientY - rect.top - rect.height / 2) * 0.22;
        window.gsap.to(btn, { x: x, y: y, duration: 0.26, ease: 'power2.out' });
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

    // 1. Hero timeline
    var heroTl = gsap.timeline({ defaults: { ease: 'power4.out' } });
    heroTl
      .from('.hero-meta', { y: -14, opacity: 0, duration: 0.6, clearProps: 'all' })
      .from('.meta-line', { scaleX: 0, transformOrigin: 'left center', duration: 0.8, clearProps: 'all' }, '-=0.4')
      .from('.hero-title', { y: 42, opacity: 0, duration: 0.9, clearProps: 'all' }, '-=0.6')
      .from('.hero-subtitle, .hero-cta-row', { y: 26, opacity: 0, duration: 0.7, stagger: 0.1, clearProps: 'all' }, '-=0.6')
      .from('.hero-rule', { scaleX: 0, transformOrigin: 'left center', duration: 0.75, clearProps: 'all' }, '-=0.5')
      .from('.hero-frame', {
        clipPath: 'inset(100% 0% 0% 0%)',
        opacity: 0,
        duration: 1.0,
        ease: 'power4.inOut',
        clearProps: 'all'
      }, '-=0.75')
      .from('.hero-frame svg', { scale: 1.12, duration: 1.1, ease: 'power3.out', clearProps: 'transform' }, '-=0.95');

    document.querySelectorAll('.kpi-num').forEach(animateTextValue);

    // 2. Kinetic marquee with scroll velocity boost
    var marqueeTrack = document.querySelector('.marquee-track');
    var marqueeTween = null;
    if (marqueeTrack) {
      marqueeTween = gsap.to(marqueeTrack, {
        xPercent: -50,
        duration: 26,
        ease: 'none',
        repeat: -1
      });
    }

    if (!ST) return;

    if (marqueeTween) {
      ST.create({
        onUpdate: function (self) {
          var boost = 1 + Math.min(3.2, Math.abs(self.getVelocity()) / 420);
          gsap.to(marqueeTween, { timeScale: boost, duration: 0.25, overwrite: true });
          gsap.to(marqueeTween, { timeScale: 1, duration: 0.85, delay: 0.15, overwrite: 'auto' });
        }
      });
    }

    // 3. Section headings
    document.querySelectorAll('.section').forEach(function (sec) {
      var kicker = sec.querySelector('.section-kicker');
      var title = sec.querySelector('.section-title');
      var tl = gsap.timeline({
        scrollTrigger: { trigger: sec, start: 'top 86%', toggleActions: 'play none none reverse' }
      });
      if (kicker) tl.from(kicker, { x: -24, opacity: 0, duration: 0.48, ease: 'power3.out', clearProps: 'all' });
      if (title) tl.from(title, { y: 34, opacity: 0, duration: 0.72, ease: 'power3.out', clearProps: 'all' }, '-=0.3');
    });

    // 4. Split cards & craft illustration
    gsap.from('.craft-art-card', {
      clipPath: 'inset(0% 100% 0% 0%)',
      opacity: 0,
      duration: 0.9,
      ease: 'power4.inOut',
      clearProps: 'all',
      scrollTrigger: { trigger: '.craft-art-card', start: 'top 88%', toggleActions: 'play none none reverse' }
    });
    gsap.from('.editorial-note', {
      y: 30,
      opacity: 0,
      duration: 0.65,
      stagger: 0.1,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.split-list', start: 'top 88%', toggleActions: 'play none none reverse' }
    });

    // 5. Menu & order ledger
    gsap.from('.menu-tab-btn', {
      y: 18,
      opacity: 0,
      duration: 0.45,
      stagger: 0.06,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.menu-tabs', start: 'top 90%', toggleActions: 'play none none reverse' }
    });
    gsap.from('.order-ledger', {
      y: 30,
      opacity: 0,
      duration: 0.75,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.order-ledger', start: 'top 88%', toggleActions: 'play none none reverse' }
    });

    // 6. Process scrub line & steps
    gsap.fromTo('#process-line-fill', { scaleX: 0 }, {
      scaleX: 1,
      ease: 'none',
      scrollTrigger: { trigger: '#process-track', start: 'top 84%', end: 'bottom 45%', scrub: true }
    });
    gsap.from('.process-step', {
      y: 34,
      opacity: 0,
      duration: 0.6,
      stagger: 0.1,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '#process-track', start: 'top 88%', toggleActions: 'play none none reverse' }
    });
    gsap.from('.review-quote', {
      y: 26,
      opacity: 0,
      duration: 0.6,
      stagger: 0.12,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.reviews-column', start: 'top 88%', toggleActions: 'play none none reverse' }
    });
    gsap.from('.contact-form-card', {
      y: 36,
      opacity: 0,
      duration: 0.75,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.contact-form-card', start: 'top 88%', toggleActions: 'play none none reverse' }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initScrollProgress();
    initSmoothScroll();
    initMobileMenu();
    renderMenuTabs();
    renderMenuList(false);
    renderOrderLedger();
    initOrderAction();
    renderFaqs();
    initPhoneMask();
    initPrivacyModal();
    initLeadForm();
    bindSpotlightCards();
    initMagnetics();
    initMotion();
  });
})();

(function () {
  'use strict';

  var cfg = window.SITE_CONFIG || {};
  var menuCategories = cfg.menuCategories || [];
  var estCfg = cfg.estimator || { formats: [], addons: [] };

  var state = {
    menuTabId: (menuCategories[0] && menuCategories[0].id) || 'craft',
    formatId: (estCfg.formats[0] && estCfg.formats[0].id) || 'dinner',
    addonIds: [],
    displayedPrice: (estCfg.formats[0] && estCfg.formats[0].basePrice) || 85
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
      el.textContent = 'от ' + formatByn(targetValue);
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
      el.textContent = 'от ' + formatByn(current);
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
    var rawNum = match[2].replace(/\s+/g, '').replace(',', '.');
    var target = parseFloat(rawNum);
    if (isNaN(target) || target <= 0) return;

    var decimals = rawNum.indexOf('.') !== -1 ? rawNum.split('.')[1].length : 0;
    var suffix = match[3];
    var obj = { val: 0 };

    if (window.gsap) {
      if (el._countTween) el._countTween.kill();
      el._countTween = window.gsap.to(obj, {
        val: target,
        duration: 0.65,
        ease: 'power2.out',
        onUpdate: function () {
          var formatted = decimals > 0 ? obj.val.toFixed(decimals) : String(Math.round(obj.val));
          el.textContent = prefix + formatted + suffix;
        },
        onComplete: function () {
          el.textContent = finalText;
          el._countTween = null;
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
    }

    document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
      anchor.addEventListener('click', function (e) {
        var targetId = anchor.getAttribute('href');
        if (!targetId || targetId === '#') return;
        var targetEl = document.querySelector(targetId);
        if (targetEl) {
          e.preventDefault();
          if (lenisInstance) {
            lenisInstance.scrollTo(targetEl, { offset: -74 });
          } else {
            targetEl.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
          }
        }
      });
    });
  }

  function initMobileMenu() {
    var toggle = document.getElementById('menu-toggle');
    var drawer = document.getElementById('mobile-drawer');
    if (!toggle || !drawer) return;

    function setOpen(isOpen) {
      drawer.hidden = !isOpen;
      toggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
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

  function renderMenuLedger(tabId) {
    var ledger = document.getElementById('menu-ledger');
    var captionEl = document.getElementById('menu-category-caption');
    if (!ledger) return;

    var cat = menuCategories.find(function (c) { return c.id === tabId; }) || menuCategories[0];
    if (!cat) return;

    if (captionEl) captionEl.textContent = cat.caption;

    ledger.innerHTML = '';
    cat.items.forEach(function (item) {
      var card = document.createElement('article');
      card.className = 'menu-card' + (item.featured ? ' is-featured spotlight-card' : '');

      var info = document.createElement('div');
      info.className = 'menu-card-info';
      var h3 = document.createElement('h3');
      h3.textContent = item.name;
      var p = document.createElement('p');
      p.textContent = item.meta;
      info.appendChild(h3);
      info.appendChild(p);

      var price = document.createElement('div');
      price.className = 'menu-card-price';
      price.textContent = item.price;

      card.appendChild(info);
      card.appendChild(price);
      ledger.appendChild(card);
    });

    if (window.gsap && !prefersReducedMotion()) {
      window.gsap.fromTo(
        ledger.querySelectorAll('.menu-card'),
        { y: 18, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.42, stagger: 0.05, ease: 'power3.out', clearProps: 'all' }
      );
    }

    bindSpotlightCards();
  }

  function initMenuTabs() {
    var tabs = document.querySelectorAll('[data-menu-tab]');
    if (!tabs.length) return;

    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        var nextId = tab.getAttribute('data-menu-tab');
        if (!nextId || nextId === state.menuTabId) return;
        state.menuTabId = nextId;
        tabs.forEach(function (btn) {
          var active = btn.getAttribute('data-menu-tab') === nextId;
          btn.classList.toggle('is-active', active);
          btn.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        renderMenuLedger(nextId);
      });
    });

    renderMenuLedger(state.menuTabId);
  }

  function renderEstimatorControls() {
    var formatsWrap = document.getElementById('calc-formats');
    var addonsWrap = document.getElementById('calc-addons');
    if (!formatsWrap || !addonsWrap) return;

    formatsWrap.innerHTML = '';
    estCfg.formats.forEach(function (fmt) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'calc-format-btn' + (fmt.id === state.formatId ? ' is-active' : '');
      btn.setAttribute('data-format-id', fmt.id);

      var left = document.createElement('div');
      var strong = document.createElement('strong');
      strong.textContent = fmt.title;
      var span = document.createElement('span');
      span.textContent = fmt.desc;
      left.appendChild(strong);
      left.appendChild(span);

      var priceSpan = document.createElement('span');
      priceSpan.className = 'calc-format-price';
      priceSpan.textContent = fmt.badge;

      btn.appendChild(left);
      btn.appendChild(priceSpan);
      btn.addEventListener('click', function () {
        state.formatId = fmt.id;
        formatsWrap.querySelectorAll('.calc-format-btn').forEach(function (el) {
          el.classList.toggle('is-active', el.getAttribute('data-format-id') === fmt.id);
        });
        updateEstimatorSummary();
      });

      formatsWrap.appendChild(btn);
    });

    addonsWrap.innerHTML = '';
    estCfg.addons.forEach(function (addon) {
      var label = document.createElement('label');
      label.className = 'addon-item';

      var left = document.createElement('span');
      left.className = 'addon-left';

      var checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.value = addon.id;
      checkbox.addEventListener('change', function () {
        if (checkbox.checked) {
          if (state.addonIds.indexOf(addon.id) === -1) state.addonIds.push(addon.id);
        } else {
          state.addonIds = state.addonIds.filter(function (id) { return id !== addon.id; });
        }
        updateEstimatorSummary();
      });

      var txt = document.createElement('span');
      var tStrong = document.createElement('span');
      tStrong.className = 'addon-title';
      tStrong.textContent = addon.title;
      var tNote = document.createElement('span');
      tNote.className = 'addon-note';
      tNote.textContent = addon.note;
      txt.appendChild(tStrong);
      txt.appendChild(tNote);

      left.appendChild(checkbox);
      left.appendChild(txt);

      var priceEl = document.createElement('span');
      priceEl.className = 'addon-price';
      priceEl.textContent = '+' + addon.price + ' BYN';

      label.appendChild(left);
      label.appendChild(priceEl);
      addonsWrap.appendChild(label);
    });
  }

  function computeEstimate() {
    var fmt = estCfg.formats.find(function (f) { return f.id === state.formatId; }) || estCfg.formats[0];
    var total = fmt ? fmt.basePrice : 85;
    var selectedAddons = [];

    estCfg.addons.forEach(function (addon) {
      if (state.addonIds.indexOf(addon.id) !== -1) {
        total += addon.price;
        selectedAddons.push(addon.title);
      }
    });

    var guests = fmt && fmt.guests ? fmt.guests : 3;
    var perGuest = Math.round(total / guests);

    return {
      format: fmt,
      total: total,
      perGuest: perGuest,
      selectedAddons: selectedAddons
    };
  }

  function updateEstimatorSummary() {
    var result = computeEstimate();
    var titleEl = document.getElementById('ledger-title');
    var descEl = document.getElementById('ledger-desc');
    var priceEl = document.getElementById('ledger-price');
    var perGuestEl = document.getElementById('ledger-per-guest');
    var includesEl = document.getElementById('ledger-includes');

    if (titleEl && result.format) titleEl.textContent = result.format.title;
    if (descEl && result.format) descEl.textContent = result.format.desc;
    animatePrice(priceEl, result.total);
    if (perGuestEl) perGuestEl.textContent = '~ ' + formatByn(result.perGuest);

    if (includesEl && result.format) {
      includesEl.innerHTML = '';
      var lines = result.format.includes.slice();
      if (result.selectedAddons.length) {
        lines.push('Дополнительно: ' + result.selectedAddons.join(', '));
      }
      lines.forEach(function (txt) {
        var li = document.createElement('li');
        li.textContent = txt;
        includesEl.appendChild(li);
      });
    }
  }

  function initApplyEstimate() {
    var applyBtn = document.getElementById('apply-estimate-btn');
    var serviceInput = document.getElementById('lead-service');
    var targetSection = document.getElementById('lead-form-section');
    if (!applyBtn || !serviceInput) return;

    applyBtn.addEventListener('click', function () {
      var res = computeEstimate();
      var summary = (res.format ? res.format.title : 'Столик') + ' (ориентир от ' + formatByn(res.total) + ')';
      if (res.selectedAddons.length) {
        summary += ': ' + res.selectedAddons.join(', ');
      }
      serviceInput.value = summary;

      if (lenisInstance && targetSection) {
        lenisInstance.scrollTo(targetSection, { offset: -74 });
      } else if (targetSection) {
        targetSection.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      }

      setTimeout(function () {
        var nameInput = document.getElementById('lead-name');
        if (nameInput) nameInput.focus();
      }, 450);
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

  function initRbPhoneMasks() {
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
          'Демо-режим: заявка на бронь успешно проверена! В рабочей версии сайта она мгновенно уйдёт администратору зала.',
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
            setFormStatus(statusEl, data.message || 'Заявка отправлена! Перезвоним вам.', 'success');
            form.reset();
          } else {
            setFormStatus(statusEl, (data && data.message) || 'Не удалось отправить заявку.', 'error');
          }
        })
        .catch(function () {
          setFormStatus(statusEl, 'Ошибка сети при отправке. Позвоните нам по номеру +375 (29) 791-36-25.', 'error');
        })
        .finally(function () {
          if (submitBtn) submitBtn.disabled = false;
        });
    });
  }

  function bindSpotlightCards() {
    if (prefersReducedMotion()) return;
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return;

    document.querySelectorAll('.spotlight-card').forEach(function (card) {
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
    if (!window.gsap || prefersReducedMotion()) return;
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return;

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

  function initMotion() {
    if (!window.gsap || prefersReducedMotion()) return;

    var gsap = window.gsap;
    var ST = window.ScrollTrigger;
    if (ST) gsap.registerPlugin(ST);

    // 1. HERO ENTRANCE TIMELINE
    var heroTl = gsap.timeline({ defaults: { ease: 'power4.out' } });
    heroTl
      .from('.hero-top-meta', { y: -16, opacity: 0, duration: 0.6, clearProps: 'all' })
      .from('.meta-line', { scaleX: 0, transformOrigin: 'left center', duration: 0.8, clearProps: 'all' }, '-=0.4')
      .from('.hero-title', { y: 40, opacity: 0, duration: 0.9, clearProps: 'all' }, '-=0.6')
      .from('.hero-copy > *', { y: 24, opacity: 0, duration: 0.7, stagger: 0.1, clearProps: 'all' }, '-=0.6')
      .from('.hero-frame', {
        clipPath: 'inset(100% 0% 0% 0%)',
        opacity: 0,
        duration: 1.0,
        ease: 'power4.inOut',
        clearProps: 'all'
      }, '-=0.75')
      .from('.hero-art-svg', { scale: 1.08, duration: 1.15, ease: 'power3.out', clearProps: 'transform' }, '-=0.95')
      .from('.hero-plaque', { y: 18, opacity: 0, duration: 0.55, clearProps: 'all' }, '-=0.45');

    document.querySelectorAll('.kpi-num').forEach(animateTextValue);

    // Kinetic marquee with scroll velocity boost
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

    if (window.innerWidth > 900) {
      gsap.to('.hero-frame', {
        yPercent: -8,
        ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
      });
    }

    // Section titles reveal
    document.querySelectorAll('.section').forEach(function (sec) {
      var kicker = sec.querySelector('.section-kicker');
      var title = sec.querySelector('.section-title');
      var lead = sec.querySelector('.section-lead');
      var tl = gsap.timeline({
        scrollTrigger: { trigger: sec, start: 'top 86%', toggleActions: 'play none none reverse' }
      });
      if (kicker) tl.from(kicker, { x: -24, opacity: 0, duration: 0.45, ease: 'power3.out', clearProps: 'all' });
      if (title) tl.from(title, { y: 34, opacity: 0, duration: 0.7, ease: 'power3.out', clearProps: 'all' }, '-=0.3');
      if (lead) tl.from(lead, { y: 20, opacity: 0, duration: 0.55, ease: 'power3.out', clearProps: 'all' }, '-=0.4');
    });

    // Rail photo clipPath + scrub parallax
    gsap.from('.rail-photo-wrap', {
      clipPath: 'inset(0% 100% 0% 0%)',
      opacity: 0,
      duration: 0.95,
      ease: 'power4.inOut',
      clearProps: 'all',
      scrollTrigger: { trigger: '.rail-photo-wrap', start: 'top 88%', toggleActions: 'play none none reverse' }
    });
    gsap.fromTo('.rail-art-svg', { scale: 1.08 }, {
      scale: 1.0,
      ease: 'none',
      scrollTrigger: { trigger: '.rail-photo-wrap', start: 'top bottom', end: 'bottom top', scrub: true }
    });

    // Process line scrub + steps + guest notes
    gsap.fromTo('#process-line-fill', { scaleX: 0 }, {
      scaleX: 1,
      ease: 'none',
      scrollTrigger: { trigger: '#process-track', start: 'top 84%', end: 'bottom 45%', scrub: true }
    });
    gsap.from('.process-step', {
      y: 34,
      opacity: 0,
      duration: 0.65,
      stagger: 0.1,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '#process-track', start: 'top 88%', toggleActions: 'play none none reverse' }
    });
    gsap.from('.guest-note', {
      y: 28,
      opacity: 0,
      duration: 0.6,
      stagger: 0.1,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.guest-notes-grid', start: 'top 88%', toggleActions: 'play none none reverse' }
    });

    // Estimator + Form reveals
    gsap.from('.calc-format-btn, .addon-item', {
      y: 24,
      opacity: 0,
      duration: 0.55,
      stagger: 0.06,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.calc-controls', start: 'top 88%', toggleActions: 'play none none reverse' }
    });
    gsap.from('.calc-ledger', {
      x: 36,
      opacity: 0,
      duration: 0.75,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.calc-ledger', start: 'top 88%', toggleActions: 'play none none reverse' }
    });
    gsap.from('.contact-form-card', {
      y: 38,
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
    initMenuTabs();
    renderEstimatorControls();
    updateEstimatorSummary();
    initApplyEstimate();
    initRbPhoneMasks();
    initPrivacyModal();
    initLeadForm();
    bindSpotlightCards();
    initMagnetics();
    initMotion();
  });
})();

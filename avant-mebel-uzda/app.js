(function () {
  'use strict';

  var cfg = window.SITE_CONFIG || {};
  var categories = cfg.categories || [];
  var est = cfg.estimator || { sizes: [], materials: [], deliveries: [] };
  var faqs = cfg.faqs || [];

  var state = {
    activeCatId: (categories[0] && categories[0].id) || 'wardrobes',
    calcCatId: (categories[0] && categories[0].id) || 'wardrobes',
    sizeId: (est.sizes[0] && est.sizes[0].id) || 's16',
    materialId: (est.materials[0] && est.materials[0].id) || 'egger',
    deliveryId: (est.deliveries[0] && est.deliveries[0].id) || 'pickup',
    displayedPrice: 790
  };

  var priceRaf = null;
  var lenisInstance = null;

  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function formatByn(num) {
    return 'от ' + String(Math.round(num)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' BYN';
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

    var match = finalText.match(/^([^0-9]*)([\d\s]+)(.*)$/);
    if (!match) return;

    var prefix = match[1];
    var target = parseInt(match[2].replace(/\s+/g, ''), 10);
    if (isNaN(target) || target <= 0) return;

    var suffix = match[3];
    var obj = { val: 0 };
    if (window.gsap) {
      window.gsap.to(obj, {
        val: target,
        duration: 0.75,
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

  function findCategory(id) {
    return categories.filter(function (c) { return c.id === id; })[0] || categories[0];
  }

  function renderCatalog(withTransition) {
    var tabsWrap = document.getElementById('cat-tabs');
    var priceEl = document.getElementById('rail-price');
    var timeEl = document.getElementById('rail-time');
    var summaryEl = document.getElementById('rail-summary');
    var specsEl = document.getElementById('rail-specs');
    var cardsEl = document.getElementById('showroom-cards');
    if (!tabsWrap || !cardsEl) return;

    tabsWrap.innerHTML = '';
    categories.forEach(function (cat) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cat-tab-btn' + (cat.id === state.activeCatId ? ' is-active' : '');
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', cat.id === state.activeCatId ? 'true' : 'false');
      btn.textContent = cat.label;
      btn.addEventListener('click', function () {
        if (state.activeCatId === cat.id) return;
        state.activeCatId = cat.id;
        renderCatalog(true);
      });
      tabsWrap.appendChild(btn);
    });

    var activeCat = findCategory(state.activeCatId);
    if (!activeCat) return;

    function fillCatalog() {
      if (priceEl) priceEl.textContent = formatByn(activeCat.priceFrom);
      if (timeEl) timeEl.textContent = activeCat.leadTime;
      if (summaryEl) summaryEl.textContent = activeCat.summary;
      if (specsEl) {
        specsEl.innerHTML = '';
        (activeCat.specs || []).forEach(function (sp) {
          var li = document.createElement('li');
          li.textContent = sp;
          specsEl.appendChild(li);
        });
      }

      cardsEl.innerHTML = '';
      (activeCat.cards || []).forEach(function (c) {
        var card = document.createElement('article');
        card.className = 'showroom-card spotlight-card';
        card.innerHTML =
          '<div class="showroom-card-head">' +
            '<span class="showroom-card-tag"></span>' +
            '<span class="showroom-card-price tabular"></span>' +
          '</div>' +
          '<h3></h3>' +
          '<p></p>';
        card.querySelector('.showroom-card-tag').textContent = c.tag;
        card.querySelector('.showroom-card-price').textContent = c.price;
        card.querySelector('h3').textContent = c.title;
        card.querySelector('p').textContent = c.desc;
        cardsEl.appendChild(card);
      });

      bindSpotlightCards();
    }

    if (withTransition && window.gsap && !prefersReducedMotion()) {
      window.gsap.to(cardsEl, {
        opacity: 0,
        y: 8,
        duration: 0.16,
        onComplete: function () {
          fillCatalog();
          window.gsap.fromTo(cardsEl, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.28, ease: 'power2.out', clearProps: 'all' });
        }
      });
    } else {
      fillCatalog();
    }
  }

  function initJumpToCalc() {
    var btn = document.getElementById('jump-to-calc');
    var calcSec = document.getElementById('calc');
    if (!btn || !calcSec) return;

    btn.addEventListener('click', function () {
      state.calcCatId = state.activeCatId;
      renderCalculator();
      if (lenisInstance) {
        lenisInstance.scrollTo(calcSec, { offset: -74 });
      } else {
        calcSec.scrollIntoView({ behavior: 'smooth' });
      }
    });
  }

  function computeEstimate() {
    var catObj = findCategory(state.calcCatId);
    var sizeObj = est.sizes.filter(function (s) { return s.id === state.sizeId; })[0] || est.sizes[0];
    var matObj = est.materials.filter(function (m) { return m.id === state.materialId; })[0] || est.materials[0];
    var delObj = est.deliveries.filter(function (d) { return d.id === state.deliveryId; })[0] || est.deliveries[0];

    var base = catObj ? Number(catObj.priceFrom || 790) : 790;
    var sizeFactor = sizeObj ? Number(sizeObj.factor || 1) : 1;
    var matMult = matObj ? Number(matObj.mult || 1) : 1;
    var delExtra = delObj ? Number(delObj.extra || 0) : 0;

    var total = Math.round((base * sizeFactor * matMult) / 10) * 10 + delExtra;

    return {
      catObj: catObj,
      sizeObj: sizeObj,
      matObj: matObj,
      delObj: delObj,
      total: total
    };
  }

  function renderCalculator() {
    var catsWrap = document.getElementById('calc-categories');
    var sizesWrap = document.getElementById('calc-sizes');
    var matsWrap = document.getElementById('calc-materials');
    var delsWrap = document.getElementById('calc-deliveries');
    var ledgerRows = document.getElementById('ledger-rows');
    var totalEl = document.getElementById('calc-total');
    if (!catsWrap || !sizesWrap || !matsWrap || !delsWrap || !ledgerRows) return;

    catsWrap.innerHTML = '';
    categories.forEach(function (c) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'calc-btn' + (c.id === state.calcCatId ? ' is-active' : '');
      btn.innerHTML = '<strong></strong><span></span>';
      btn.querySelector('strong').textContent = c.label;
      btn.querySelector('span').textContent = 'База ' + formatByn(c.priceFrom) + ' · ' + c.leadTime;
      btn.addEventListener('click', function () {
        state.calcCatId = c.id;
        renderCalculator();
      });
      catsWrap.appendChild(btn);
    });

    sizesWrap.innerHTML = '';
    est.sizes.forEach(function (s) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'calc-btn' + (s.id === state.sizeId ? ' is-active' : '');
      btn.innerHTML = '<strong></strong><span></span>';
      btn.querySelector('strong').textContent = s.label;
      btn.querySelector('span').textContent = s.note;
      btn.addEventListener('click', function () {
        state.sizeId = s.id;
        renderCalculator();
      });
      sizesWrap.appendChild(btn);
    });

    matsWrap.innerHTML = '';
    est.materials.forEach(function (m) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'calc-btn' + (m.id === state.materialId ? ' is-active' : '');
      btn.innerHTML = '<strong></strong><span></span>';
      btn.querySelector('strong').textContent = m.label;
      btn.querySelector('span').textContent = m.note;
      btn.addEventListener('click', function () {
        state.materialId = m.id;
        renderCalculator();
      });
      matsWrap.appendChild(btn);
    });

    delsWrap.innerHTML = '';
    est.deliveries.forEach(function (d) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'calc-btn' + (d.id === state.deliveryId ? ' is-active' : '');
      btn.innerHTML = '<strong></strong><span></span>';
      btn.querySelector('strong').textContent = d.label;
      btn.querySelector('span').textContent = d.note;
      btn.addEventListener('click', function () {
        state.deliveryId = d.id;
        renderCalculator();
      });
      delsWrap.appendChild(btn);
    });

    var summary = computeEstimate();
    ledgerRows.innerHTML = '';
    var rows = [
      ['Категория', summary.catObj ? summary.catObj.label : 'Шкафы-купе'],
      ['Габарит', summary.sizeObj ? summary.sizeObj.label : '1.6 м'],
      ['Исполнение', summary.matObj ? summary.matObj.label : 'ЛДСП Egger'],
      ['Логистика', summary.delObj ? summary.delObj.label : 'Самовывоз']
    ];
    rows.forEach(function (r) {
      var row = document.createElement('div');
      row.className = 'ledger-row';
      row.innerHTML = '<span></span><strong></strong>';
      row.querySelector('span').textContent = r[0];
      row.querySelector('strong').textContent = r[1];
      ledgerRows.appendChild(row);
    });

    animatePrice(totalEl, summary.total);
  }

  function initApplyCalc() {
    var btn = document.getElementById('apply-calc-btn');
    var serviceInput = document.getElementById('lead-service');
    var formSec = document.getElementById('lead-form-section');
    if (!btn || !serviceInput) return;

    btn.addEventListener('click', function () {
      var summary = computeEstimate();
      serviceInput.value =
        (summary.catObj ? summary.catObj.label : 'Мебель') + ', ' +
        (summary.sizeObj ? summary.sizeObj.label : '') + ', ' +
        (summary.matObj ? summary.matObj.label : '') + ', ' +
        (summary.delObj ? summary.delObj.label : '') +
        ' — ориентир ' + formatByn(summary.total);

      if (lenisInstance) {
        lenisInstance.scrollTo(formSec, { offset: -74 });
      } else if (formSec) {
        formSec.scrollIntoView({ behavior: 'smooth' });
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

    faqs.forEach(function (item, idx) {
      var wrap = document.createElement('article');
      wrap.className = 'faq-item';
      wrap.innerHTML =
        '<button type="button" class="faq-trigger" aria-expanded="' + (idx === 0 ? 'true' : 'false') + '">' +
          '<span></span>' +
          '<span aria-hidden="true">' + (idx === 0 ? '−' : '+') + '</span>' +
        '</button>' +
        '<div class="faq-panel"' + (idx === 0 ? '' : ' hidden') + '></div>';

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
        setStatus('Демо-режим: заявка успешно проверена! В продакшен-версии сайта она мгновенно передаётся менеджеру салона.', 'success');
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

    gsap.from('.showroom-photo-card', {
      clipPath: 'inset(0% 100% 0% 0%)',
      opacity: 0,
      duration: 0.95,
      ease: 'power4.inOut',
      clearProps: 'all',
      scrollTrigger: { trigger: '.showroom-photo-card', start: 'top 88%', toggleActions: 'play none none reverse' }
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
      stagger: 0.1,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '#process-track', start: 'top 88%', toggleActions: 'play none none reverse' }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initScrollProgress();
    initSmoothScroll();
    initMobileMenu();
    renderCatalog(false);
    initJumpToCalc();
    renderCalculator();
    initApplyCalc();
    renderFaqs();
    initPhoneMask();
    initPrivacyModal();
    initLeadForm();
    bindSpotlightCards();
    initMagnetics();
    initMotion();
  });
})();

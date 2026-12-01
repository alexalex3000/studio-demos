(function () {
  'use strict';

  var cfg = window.SITE_CONFIG || {};
  var conf = cfg.configurator || { styles: [], sizes: [], extras: [] };
  var collections = cfg.collections || [];
  var faqs = cfg.faqs || [];

  var state = {
    collectionIndex: 0,
    styleId: (conf.styles[0] && conf.styles[0].id) || 'author',
    sizeId: (conf.sizes[1] && conf.sizes[1].id) || 'm',
    extraIds: [],
    displayedPrice: 75
  };

  var priceRaf = null;
  var lenisInstance = null;

  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function formatByn(val) {
    return Math.round(val) + ' BYN';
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
    if (!el || prefersReducedMotion() || !window.gsap) return;
    var finalText = el.getAttribute('data-final-text') || el.textContent.trim();
    el.setAttribute('data-final-text', finalText);

    var match = finalText.match(/^([^0-9]*)([\d]+)(.*)$/);
    if (!match) return;

    var prefix = match[1];
    var target = parseInt(match[2], 10);
    var suffix = match[3];
    if (isNaN(target) || target <= 0) return;

    var obj = { val: 0 };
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

  function renderCollections(withAnim) {
    var tabsEl = document.getElementById('collection-tabs');
    var stageEl = document.getElementById('collection-stage');
    if (!tabsEl || !stageEl || collections.length === 0) return;

    tabsEl.innerHTML = '';
    collections.forEach(function (col, idx) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'col-tab-btn' + (idx === state.collectionIndex ? ' is-active' : '');
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', idx === state.collectionIndex ? 'true' : 'false');
      btn.textContent = col.tab;
      btn.addEventListener('click', function () {
        if (state.collectionIndex === idx) return;
        state.collectionIndex = idx;
        renderCollections(true);
      });
      tabsEl.appendChild(btn);
    });

    var active = collections[state.collectionIndex];
    var itemsHtml = active.items.map(function (item) {
      return (
        '<article class="bouquet-row">' +
          '<div><h4>' + item.name + '</h4><p>' + item.desc + '</p></div>' +
          '<span class="bouquet-price">' + item.price + '</span>' +
        '</article>'
      );
    }).join('');

    stageEl.innerHTML =
      '<div class="stage-visual">' +
        '<div class="stage-badge-row"><span>' + active.priceFrom + '</span><span>' + active.time + '</span></div>' +
        '<div><h3>' + active.title + '</h3><p>' + active.lead + '</p></div>' +
        '<svg viewBox="0 0 360 110" fill="none" aria-hidden="true">' +
          '<path d="M12 92C70 40 130 85 185 38C240 -2 295 65 348 24" stroke="#E5D9C8" stroke-opacity="0.45" stroke-width="1.8"/>' +
          '<circle cx="96" cy="58" r="14" fill="#B94D3C"/>' +
          '<circle cx="185" cy="38" r="18" fill="#E5D9C8" fill-opacity="0.9"/>' +
          '<circle cx="282" cy="48" r="12" fill="#B94D3C" fill-opacity="0.8"/>' +
        '</svg>' +
      '</div>' +
      '<div class="stage-items">' + itemsHtml + '</div>';

    if (withAnim && window.gsap && !prefersReducedMotion()) {
      window.gsap.fromTo(
        stageEl.children,
        { y: 18, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.42, stagger: 0.08, ease: 'power2.out', clearProps: 'all' }
      );
    }
  }

  function calculateConfig() {
    var styleObj = conf.styles.find(function (s) { return s.id === state.styleId; }) || conf.styles[0];
    var sizeObj = conf.sizes.find(function (z) { return z.id === state.sizeId; }) || conf.sizes[0];
    var total = styleObj.basePrice * sizeObj.multiplier;
    var selectedExtras = conf.extras.filter(function (ex) {
      return state.extraIds.indexOf(ex.id) !== -1;
    });
    selectedExtras.forEach(function (ex) {
      total += ex.price;
    });
    return {
      style: styleObj,
      size: sizeObj,
      extras: selectedExtras,
      total: Math.round(total)
    };
  }

  function renderCalculator() {
    var stylesEl = document.getElementById('calc-styles');
    var sizesEl = document.getElementById('calc-sizes');
    var extrasEl = document.getElementById('calc-extras');
    if (!stylesEl || !sizesEl || !extrasEl) return;

    stylesEl.innerHTML = '';
    conf.styles.forEach(function (s) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-card' + (s.id === state.styleId ? ' is-active' : '');
      btn.innerHTML = '<strong>' + s.label + '</strong><span>' + s.stems + ' · от ' + s.basePrice + ' BYN</span>';
      btn.addEventListener('click', function () {
        state.styleId = s.id;
        renderCalculator();
      });
      stylesEl.appendChild(btn);
    });

    sizesEl.innerHTML = '';
    conf.sizes.forEach(function (z) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-card' + (z.id === state.sizeId ? ' is-active' : '');
      btn.innerHTML = '<strong>' + z.label + '</strong><span>' + z.desc + '</span>';
      btn.addEventListener('click', function () {
        state.sizeId = z.id;
        renderCalculator();
      });
      sizesEl.appendChild(btn);
    });

    extrasEl.innerHTML = '';
    conf.extras.forEach(function (ex) {
      var active = state.extraIds.indexOf(ex.id) !== -1;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-card' + (active ? ' is-active' : '');
      btn.innerHTML = '<strong>' + ex.label + '</strong><span>+' + ex.price + ' BYN</span>';
      btn.addEventListener('click', function () {
        var idx = state.extraIds.indexOf(ex.id);
        if (idx === -1) state.extraIds.push(ex.id);
        else state.extraIds.splice(idx, 1);
        renderCalculator();
      });
      extrasEl.appendChild(btn);
    });

    var res = calculateConfig();
    var styleNameEl = document.getElementById('ledger-style-name');
    var totalEl = document.getElementById('ledger-total');
    var summaryEl = document.getElementById('ledger-summary');
    var serviceInput = document.getElementById('lead-service');

    if (styleNameEl) styleNameEl.textContent = res.style.label;
    animatePrice(totalEl, res.total);

    if (summaryEl) {
      var rows = [
        '<li><span>Состав</span><span>' + res.style.stems + '</span></li>',
        '<li><span>Размер</span><span>' + res.size.label + '</span></li>'
      ];
      res.extras.forEach(function (ex) {
        rows.push('<li><span>' + ex.label + '</span><span>+' + ex.price + ' BYN</span></li>');
      });
      summaryEl.innerHTML = rows.join('');
    }

    var summaryText = res.style.label + ' · ' + res.size.label;
    if (res.extras.length) {
      summaryText += ' (' + res.extras.map(function (e) { return e.label; }).join(', ') + ')';
    }
    summaryText += ' — ' + res.total + ' BYN';

    if (serviceInput && !serviceInput.dataset.userEdited) {
      serviceInput.value = summaryText;
    }
  }

  function initCalculatorButton() {
    var applyBtn = document.getElementById('apply-config-btn');
    var serviceInput = document.getElementById('lead-service');
    var formSec = document.getElementById('lead-form-section');
    if (serviceInput) {
      serviceInput.addEventListener('input', function () {
        serviceInput.dataset.userEdited = '1';
      });
    }
    if (applyBtn && formSec) {
      applyBtn.addEventListener('click', function () {
        var res = calculateConfig();
        if (serviceInput) {
          delete serviceInput.dataset.userEdited;
          var txt = res.style.label + ' · ' + res.size.label;
          if (res.extras.length) {
            txt += ' (' + res.extras.map(function (e) { return e.label; }).join(', ') + ')';
          }
          serviceInput.value = txt + ' — ' + res.total + ' BYN';
        }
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
        'Демо-режим: заявка на букет успешно проверена! В рабочей версии сайта она мгновенно поступит флористу в Пинск.',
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
      .from('.hero-dateline', { y: -14, opacity: 0, duration: 0.6, clearProps: 'all' })
      .from('.rule-line', { scaleX: 0, transformOrigin: 'left center', duration: 0.8, clearProps: 'all' }, '-=0.4')
      .from('.hero-title', { y: 40, opacity: 0, duration: 0.9, clearProps: 'all' }, '-=0.6')
      .from('.hero-lead, .hero-cta, .hero-metrics', { y: 24, opacity: 0, duration: 0.7, stagger: 0.09, clearProps: 'all' }, '-=0.6')
      .from('.hero-artwork', { clipPath: 'inset(100% 0% 0% 0%)', opacity: 0, duration: 1.0, ease: 'power4.inOut', clearProps: 'all' }, '-=0.8')
      .from('.artwork-frame svg', { scale: 1.12, duration: 1.1, ease: 'power3.out', clearProps: 'transform' }, '-=0.9');

    document.querySelectorAll('.kpi-num').forEach(animateTextValue);

    var marqueeTrack = document.querySelector('.marquee-track');
    var marqueeTween = null;
    if (marqueeTrack) {
      marqueeTween = gsap.to(marqueeTrack, { xPercent: -50, duration: 26, ease: 'none', repeat: -1 });
    }

    if (!ST) return;

    if (window.innerWidth > 900) {
      gsap.to('.hero-artwork', {
        yPercent: -8,
        ease: 'none',
        scrollTrigger: { trigger: '.hero-editorial', start: 'top top', end: 'bottom top', scrub: true }
      });
    }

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
          y: 28,
          opacity: 0,
          duration: 0.7,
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
      y: 34,
      opacity: 0,
      duration: 0.65,
      stagger: 0.12,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '#process-track', start: 'top 86%', toggleActions: 'play none none reverse' }
    });

    gsap.from('.calc-ledger', {
      x: 34,
      opacity: 0,
      duration: 0.75,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.calc-grid', start: 'top 86%', toggleActions: 'play none none reverse' }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initScrollProgress();
    initSmoothScroll();
    initMobileMenu();
    renderCollections(false);
    renderCalculator();
    initCalculatorButton();
    renderFaqs();
    initPhoneMask();
    initPrivacyModal();
    initLeadForm();
    initSpotlightAndMagnetics();
    initMotion();
  });
})();

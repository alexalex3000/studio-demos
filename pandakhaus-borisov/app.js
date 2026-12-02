(function () {
  'use strict';

  var cfg = window.SITE_CONFIG || {};
  var systems = cfg.systems || [];
  var confCfg = cfg.configurator || { fabrics: [], installPricePerSash: 12 };

  var state = {
    activeSysTabId: (systems[0] && systems[0].id) || 'roller',
    calcSysId: (systems[0] && systems[0].id) || 'roller',
    sashes: 2,
    fabricId: (confCfg.fabrics[0] && confCfg.fabrics[0].id) || 'standard',
    includeInstall: true,
    displayedPrice: 120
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

    var suffix = match[3];
    var obj = { val: 0 };

    if (window.gsap) {
      if (el._countTween) el._countTween.kill();
      el._countTween = window.gsap.to(obj, {
        val: target,
        duration: 0.65,
        ease: 'power2.out',
        onUpdate: function () {
          el.textContent = prefix + String(Math.round(obj.val)) + suffix;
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
        duration: 1.08,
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
            lenisInstance.scrollTo(targetEl, { offset: -72 });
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

  function renderSystemDetails(sysId) {
    var sys = systems.find(function (s) { return s.id === sysId; }) || systems[0];
    if (!sys) return;

    var codeEl = document.getElementById('sys-code');
    var nameEl = document.getElementById('sys-name');
    var tagEl = document.getElementById('sys-tagline');
    var specsGrid = document.getElementById('sys-specs-grid');
    var notesEl = document.getElementById('sys-notes');

    if (codeEl) codeEl.textContent = sys.code;
    if (nameEl) nameEl.textContent = sys.name;
    if (tagEl) tagEl.textContent = sys.tagline;
    if (notesEl) notesEl.textContent = sys.notes;

    if (specsGrid) {
      specsGrid.innerHTML = '';
      sys.specs.forEach(function (spec) {
        var cell = document.createElement('div');
        cell.className = 'sys-spec-cell';
        var span = document.createElement('span');
        span.textContent = spec.label;
        var strong = document.createElement('strong');
        strong.textContent = spec.value;
        cell.appendChild(span);
        cell.appendChild(strong);
        specsGrid.appendChild(cell);
      });
    }

    if (window.gsap && !prefersReducedMotion()) {
      window.gsap.fromTo(
        '.system-details > *',
        { y: 14, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.36, stagger: 0.04, ease: 'power3.out', clearProps: 'all' }
      );
    }
  }

  function initSystemTabs() {
    var tabs = document.querySelectorAll('[data-sys-id]');
    if (!tabs.length) return;

    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        var nextId = tab.getAttribute('data-sys-id');
        if (!nextId || nextId === state.activeSysTabId) return;
        state.activeSysTabId = nextId;
        tabs.forEach(function (btn) {
          var active = btn.getAttribute('data-sys-id') === nextId;
          btn.classList.toggle('is-active', active);
          btn.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        renderSystemDetails(nextId);
      });
    });

    renderSystemDetails(state.activeSysTabId);
  }

  function renderConfiguratorControls() {
    var sysList = document.getElementById('calc-system-list');
    var fabricList = document.getElementById('fabric-options');
    if (!sysList || !fabricList) return;

    sysList.innerHTML = '';
    systems.forEach(function (sys) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'calc-sys-btn' + (sys.id === state.calcSysId ? ' is-active' : '');
      btn.setAttribute('data-calc-sys', sys.id);

      var strong = document.createElement('strong');
      strong.textContent = sys.name;
      var span = document.createElement('span');
      span.textContent = 'от ' + sys.basePrice + ' BYN / створка';

      btn.appendChild(strong);
      btn.appendChild(span);
      btn.addEventListener('click', function () {
        state.calcSysId = sys.id;
        sysList.querySelectorAll('.calc-sys-btn').forEach(function (el) {
          el.classList.toggle('is-active', el.getAttribute('data-calc-sys') === sys.id);
        });
        updateConfiguratorSummary();
      });

      sysList.appendChild(btn);
    });

    fabricList.innerHTML = '';
    confCfg.fabrics.forEach(function (fab) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'fabric-btn' + (fab.id === state.fabricId ? ' is-active' : '');
      btn.setAttribute('data-fabric-id', fab.id);

      var strong = document.createElement('strong');
      strong.textContent = fab.name;
      var span = document.createElement('span');
      span.textContent = fab.desc;

      btn.appendChild(strong);
      btn.appendChild(span);
      btn.addEventListener('click', function () {
        state.fabricId = fab.id;
        fabricList.querySelectorAll('.fabric-btn').forEach(function (el) {
          el.classList.toggle('is-active', el.getAttribute('data-fabric-id') === fab.id);
        });
        updateConfiguratorSummary();
      });

      fabricList.appendChild(btn);
    });

    var minusBtn = document.getElementById('sash-minus');
    var plusBtn = document.getElementById('sash-plus');
    var presets = document.querySelectorAll('[data-sashes]');
    var installCheckbox = document.getElementById('include-install');

    function setSashes(val) {
      state.sashes = Math.min(12, Math.max(1, val));
      var disp = document.getElementById('sash-count-display');
      if (disp) disp.textContent = String(state.sashes);
      presets.forEach(function (btn) {
        btn.classList.toggle('is-active', Number(btn.getAttribute('data-sashes')) === state.sashes);
      });
      updateConfiguratorSummary();
    }

    if (minusBtn) minusBtn.addEventListener('click', function () { setSashes(state.sashes - 1); });
    if (plusBtn) plusBtn.addEventListener('click', function () { setSashes(state.sashes + 1); });

    presets.forEach(function (btn) {
      btn.addEventListener('click', function () {
        setSashes(Number(btn.getAttribute('data-sashes')) || 2);
      });
    });

    if (installCheckbox) {
      installCheckbox.addEventListener('change', function () {
        state.includeInstall = !!installCheckbox.checked;
        updateConfiguratorSummary();
      });
    }
  }

  function computeConfig() {
    var sys = systems.find(function (s) { return s.id === state.calcSysId; }) || systems[0];
    var fab = confCfg.fabrics.find(function (f) { return f.id === state.fabricId; }) || confCfg.fabrics[0];
    var basePerSash = sys ? sys.basePrice : 48;
    var mult = fab ? fab.multiplier : 1;
    var itemsSum = Math.round(basePerSash * mult * state.sashes);
    var installSum = state.includeInstall ? (confCfg.installPricePerSash || 12) * state.sashes : 0;
    var total = itemsSum + installSum;

    return {
      system: sys,
      fabric: fab,
      sashes: state.sashes,
      includeInstall: state.includeInstall,
      itemsSum: itemsSum,
      installSum: installSum,
      total: total
    };
  }

  function updateConfiguratorSummary() {
    var res = computeConfig();
    var titleEl = document.getElementById('ledger-title');
    var subEl = document.getElementById('ledger-subtitle');
    var priceEl = document.getElementById('ledger-price');
    var specsEl = document.getElementById('ledger-specs');

    if (titleEl && res.system) titleEl.textContent = res.system.name;
    if (subEl && res.fabric) {
      subEl.textContent = res.sashes + ' створки · ' + res.fabric.name + (res.includeInstall ? ' · с монтажом' : ' · без монтажа');
    }

    animatePrice(priceEl, res.total);

    if (specsEl) {
      specsEl.innerHTML = '';
      var lines = [
        'Изделия (' + res.sashes + ' шт.): ~ ' + formatByn(res.itemsSum),
        res.includeInstall ? ('Монтаж мастером: ' + formatByn(res.installSum)) : 'Самостоятельный монтаж (инструкция и крепёж в комплекте)',
        'Выезд замерщика по Борисову с каталогом: 0 BYN',
        'Гарантия на механизмы и сборку: 24 месяца'
      ];
      lines.forEach(function (txt) {
        var li = document.createElement('li');
        li.textContent = txt;
        specsEl.appendChild(li);
      });
    }
  }

  function initApplyCalculator() {
    var btn = document.getElementById('apply-calc-btn');
    var serviceInput = document.getElementById('lead-service');
    var targetSection = document.getElementById('lead-form-section');
    if (!btn || !serviceInput) return;

    btn.addEventListener('click', function () {
      var res = computeConfig();
      var summary = (res.system ? res.system.name : 'Рольшторы') +
        ', ' + res.sashes + ' створки, ' +
        (res.fabric ? res.fabric.name : 'Стандарт') +
        (res.includeInstall ? ', с монтажом' : ', без монтажа') +
        ' — ориентир от ' + formatByn(res.total);
      serviceInput.value = summary;

      if (lenisInstance && targetSection) {
        lenisInstance.scrollTo(targetSection, { offset: -72 });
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
          { y: 22, opacity: 0, scale: 0.97 },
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
          'Демо-режим: заявка на замер успешно проверена! В продакшен-версии она мгновенно отправляется мастеру.',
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
            setFormStatus(statusEl, data.message || 'Заявка отправлена! Мы скоро свяжемся с вами.', 'success');
            form.reset();
          } else {
            setFormStatus(statusEl, (data && data.message) || 'Не удалось отправить заявку.', 'error');
          }
        })
        .catch(function () {
          setFormStatus(statusEl, 'Ошибка сети при отправке. Позвоните нам по номеру +375 (44) 553-27-65.', 'error');
        })
        .finally(function () {
          if (submitBtn) submitBtn.disabled = false;
        });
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

    // 1. HERO ENTRANCE TIMELINE
    var heroTl = gsap.timeline({ defaults: { ease: 'power4.out' } });
    heroTl
      .from('.hero-top-meta', { y: -14, opacity: 0, duration: 0.55, clearProps: 'all' })
      .from('.meta-line', { scaleX: 0, transformOrigin: 'left center', duration: 0.75, clearProps: 'all' }, '-=0.35')
      .from('.hero-title', { y: 36, opacity: 0, duration: 0.85, clearProps: 'all' }, '-=0.55')
      .from('.hero-copy > *', { y: 22, opacity: 0, duration: 0.65, stagger: 0.09, clearProps: 'all' }, '-=0.55')
      .from('.hero-frame', {
        clipPath: 'inset(100% 0% 0% 0%)',
        opacity: 0,
        duration: 0.95,
        ease: 'power4.inOut',
        clearProps: 'all'
      }, '-=0.7')
      .from('.arch-svg', { scale: 1.07, duration: 1.1, ease: 'power3.out', clearProps: 'transform' }, '-=0.9')
      .from('.spec-cell', { y: 18, opacity: 0, duration: 0.5, stagger: 0.08, clearProps: 'all' }, '-=0.5');

    document.querySelectorAll('.kpi-num').forEach(animateTextValue);

    // Kinetic marquee + velocity boost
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
      var kicker = sec.querySelector('.mono-kicker');
      var title = sec.querySelector('.section-title');
      var lead = sec.querySelector('.section-lead');
      var tl = gsap.timeline({
        scrollTrigger: { trigger: sec, start: 'top 86%', toggleActions: 'play none none reverse' }
      });
      if (kicker) tl.from(kicker, { x: -20, opacity: 0, duration: 0.45, ease: 'power3.out', clearProps: 'all' });
      if (title) tl.from(title, { y: 32, opacity: 0, duration: 0.68, ease: 'power3.out', clearProps: 'all' }, '-=0.28');
      if (lead) tl.from(lead, { y: 18, opacity: 0, duration: 0.55, ease: 'power3.out', clearProps: 'all' }, '-=0.38');
    });

    gsap.from('.sys-tab', {
      y: 20,
      opacity: 0,
      duration: 0.5,
      stagger: 0.07,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.systems-tabs', start: 'top 90%', toggleActions: 'play none none reverse' }
    });

    gsap.from('.calc-sys-btn, .fabric-btn', {
      y: 22,
      opacity: 0,
      duration: 0.5,
      stagger: 0.05,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.calc-controls', start: 'top 88%', toggleActions: 'play none none reverse' }
    });

    gsap.from('.calc-ledger', {
      x: 34,
      opacity: 0,
      duration: 0.72,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.calc-ledger', start: 'top 88%', toggleActions: 'play none none reverse' }
    });

    gsap.fromTo('#process-line-fill', { scaleX: 0 }, {
      scaleX: 1,
      ease: 'none',
      scrollTrigger: { trigger: '#process-track', start: 'top 84%', end: 'bottom 45%', scrub: true }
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

    gsap.from('.contact-form-card', {
      y: 34,
      opacity: 0,
      duration: 0.7,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.contact-form-card', start: 'top 88%', toggleActions: 'play none none reverse' }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initScrollProgress();
    initSmoothScroll();
    initMobileMenu();
    initSystemTabs();
    renderConfiguratorControls();
    updateConfiguratorSummary();
    initApplyCalculator();
    initRbPhoneMasks();
    initPrivacyModal();
    initLeadForm();
    initSpotlightAndMagnetics();
    initMotion();
  });
})();

(function () {
  'use strict';

  var cfg = window.SITE_CONFIG || {};
  var calcCfg = cfg.calculator || { canvases: [], options: [] };
  var systems = cfg.systems || [];

  var state = {
    canvasId: (calcCfg.canvases[0] && calcCfg.canvases[0].id) || 'matte',
    area: 18,
    optionIds: ['spots'],
    systemIdx: 0,
    displayedTotal: 540
  };

  var priceRaf = null;
  var lenisInstance = null;

  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function formatByn(num) {
    return String(Math.round(num)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' BYN';
  }

  function getSelectedCanvas() {
    return calcCfg.canvases.filter(function (c) { return c.id === state.canvasId; })[0] || calcCfg.canvases[0];
  }

  function animateTotal(el, targetValue) {
    if (!el) return;
    if (priceRaf) cancelAnimationFrame(priceRaf);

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
        priceRaf = requestAnimationFrame(tick);
      } else {
        state.displayedTotal = targetValue;
      }
    }

    priceRaf = requestAnimationFrame(tick);
  }

  function animateTextValue(el) {
    if (!el || prefersReducedMotion()) return;
    var finalText = el.getAttribute('data-final-text') || el.textContent.trim();
    el.setAttribute('data-final-text', finalText);

    var match = finalText.match(/^([^0-9]*)(\d+)(.*)$/);
    if (!match) return;

    var prefix = match[1];
    var target = parseInt(match[2], 10);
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

  function computeEstimate() {
    var canvas = getSelectedCanvas();
    var base = (canvas ? canvas.ratePerSqm : 22) * state.area;
    var extras = 0;
    (calcCfg.options || []).forEach(function (opt) {
      if (state.optionIds.indexOf(opt.id) !== -1) {
        extras += opt.price;
      }
    });
    return base + extras;
  }

  function renderConfigurator() {
    var canvasesWrap = document.getElementById('cfg-canvases');
    var optionsWrap = document.getElementById('cfg-options');
    var areaBadge = document.getElementById('cfg-area-value');
    var totalEl = document.getElementById('cfg-total');

    if (canvasesWrap) {
      canvasesWrap.innerHTML = '';
      (calcCfg.canvases || []).forEach(function (item) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cfg-canvas-btn' + (item.id === state.canvasId ? ' is-active' : '');
        btn.innerHTML =
          '<div><strong>' + item.label + '</strong><small>' + item.badge + '</small></div>' +
          '<span class="cfg-canvas-rate">' + item.ratePerSqm + ' BYN/м²</span>';
        btn.addEventListener('click', function () {
          state.canvasId = item.id;
          renderConfigurator();
        });
        canvasesWrap.appendChild(btn);
      });
    }

    if (optionsWrap) {
      optionsWrap.innerHTML = '';
      (calcCfg.options || []).forEach(function (opt) {
        var active = state.optionIds.indexOf(opt.id) !== -1;
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cfg-opt-btn' + (active ? ' is-active' : '');
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        btn.innerHTML = '<span>' + opt.label + '</span><strong>+' + opt.price + ' BYN</strong>';
        btn.addEventListener('click', function () {
          var idx = state.optionIds.indexOf(opt.id);
          if (idx === -1) {
            state.optionIds.push(opt.id);
          } else {
            state.optionIds.splice(idx, 1);
          }
          renderConfigurator();
        });
        optionsWrap.appendChild(btn);
      });
    }

    if (areaBadge) areaBadge.textContent = state.area + ' м²';
    animateTotal(totalEl, computeEstimate());
  }

  function initConfiguratorActions() {
    var range = document.getElementById('cfg-area-range');
    if (range) {
      range.addEventListener('input', function () {
        state.area = parseInt(range.value, 10) || 18;
        var areaBadge = document.getElementById('cfg-area-value');
        if (areaBadge) areaBadge.textContent = state.area + ' м²';
        animateTotal(document.getElementById('cfg-total'), computeEstimate());
      });
    }

    var applyBtn = document.getElementById('apply-cfg-btn');
    if (applyBtn) {
      applyBtn.addEventListener('click', function () {
        var canvas = getSelectedCanvas();
        var chosenOpts = (calcCfg.options || [])
          .filter(function (o) { return state.optionIds.indexOf(o.id) !== -1; })
          .map(function (o) { return o.label; });

        var summary = (canvas ? canvas.label : 'Потолок') + ', ' + state.area + ' м²' +
          (chosenOpts.length ? ' + ' + chosenOpts.join(', ') : '') +
          ' (расчёт ' + formatByn(computeEstimate()) + ')';

        prefillServiceAndScroll(summary);
      });
    }
  }

  function prefillServiceAndScroll(text) {
    var serviceInput = document.getElementById('lead-service');
    if (serviceInput) serviceInput.value = text;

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
  }

  function renderSystems(withTransition) {
    var tabsWrap = document.getElementById('system-tabs');
    var detailsWrap = document.getElementById('system-details');
    if (!tabsWrap || !detailsWrap || systems.length === 0) return;

    tabsWrap.innerHTML = '';
    systems.forEach(function (sys, idx) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sys-tab-btn' + (idx === state.systemIdx ? ' is-active' : '');
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', idx === state.systemIdx ? 'true' : 'false');
      btn.textContent = sys.tab;
      btn.addEventListener('click', function () {
        if (state.systemIdx === idx) return;
        state.systemIdx = idx;
        renderSystems(true);
      });
      tabsWrap.appendChild(btn);
    });

    function fill() {
      var cur = systems[state.systemIdx] || systems[0];
      var priceEl = document.getElementById('sys-price');
      var timeEl = document.getElementById('sys-time');
      var titleEl = document.getElementById('sys-title');
      var descEl = document.getElementById('sys-desc');
      var specsEl = document.getElementById('sys-specs');
      var ctaEl = document.getElementById('sys-cta');

      if (priceEl) priceEl.textContent = cur.price;
      if (timeEl) timeEl.textContent = cur.time;
      if (titleEl) titleEl.textContent = cur.title;
      if (descEl) descEl.textContent = cur.desc;

      if (specsEl) {
        specsEl.innerHTML = '';
        (cur.specs || []).forEach(function (s) {
          var li = document.createElement('li');
          li.textContent = s;
          specsEl.appendChild(li);
        });
      }

      if (ctaEl) {
        ctaEl.onclick = function (e) {
          e.preventDefault();
          prefillServiceAndScroll('Консультация: ' + cur.tab + ' (' + cur.price + ')');
        };
      }
    }

    if (withTransition && window.gsap && !prefersReducedMotion()) {
      window.gsap.to(detailsWrap, {
        opacity: 0,
        y: 8,
        duration: 0.16,
        onComplete: function () {
          fill();
          window.gsap.fromTo(
            detailsWrap,
            { opacity: 0, y: 12 },
            { opacity: 1, y: 0, duration: 0.28, ease: 'power2.out', clearProps: 'all' }
          );
        }
      });
    } else {
      fill();
    }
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
          'Демо-режим: заявка успешно проверена! В рабочей версии сайта она мгновенно уходит мастеру-замерщику.',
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
          setFormStatus(statusEl, 'Ошибка сети. Позвоните нам по номеру +375 (29) 677-95-67.', 'error');
        })
        .finally(function () {
          if (submitBtn) submitBtn.disabled = false;
        });
    });
  }

  function initInteractiveSpotlightAndMagnetics() {
    if (prefersReducedMotion()) return;
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return;

    document.querySelectorAll('.hero-configurator, .spotlight-card').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', (e.clientX - rect.left) + 'px');
        card.style.setProperty('--my', (e.clientY - rect.top) + 'px');
      });
    });

    if (window.gsap) {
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
  }

  function initMotion() {
    if (!window.gsap || prefersReducedMotion()) return;

    var gsap = window.gsap;
    var ST = window.ScrollTrigger;
    if (ST) gsap.registerPlugin(ST);

    // 1. Hero entrance timeline
    var heroTl = gsap.timeline({ defaults: { ease: 'power4.out' } });
    heroTl
      .from('.hero-meta', { y: -14, opacity: 0, duration: 0.6, clearProps: 'all' })
      .from('.meta-line', { scaleX: 0, transformOrigin: 'left center', duration: 0.8, clearProps: 'all' }, '-=0.4')
      .from('.hero-title', { y: 40, opacity: 0, duration: 0.85, clearProps: 'all' }, '-=0.6')
      .from('.hero-subtitle, .hero-cta-row', { y: 24, opacity: 0, duration: 0.65, stagger: 0.1, clearProps: 'all' }, '-=0.6')
      .from('.hero-rule', { scaleX: 0, transformOrigin: 'left center', duration: 0.7, clearProps: 'all' }, '-=0.5')
      .from('.hero-configurator', {
        clipPath: 'inset(0% 0% 100% 0%)',
        opacity: 0,
        duration: 0.9,
        ease: 'power4.inOut',
        clearProps: 'all'
      }, '-=0.7');

    document.querySelectorAll('.kpi-num').forEach(animateTextValue);

    // 2. Kinetic marquee with velocity boost
    var marqueeTrack = document.querySelector('.marquee-track');
    var marqueeTween = null;
    if (marqueeTrack) {
      marqueeTween = gsap.to(marqueeTrack, {
        xPercent: -50,
        duration: 24,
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
      var eye = sec.querySelector('.eyebrow-mono');
      var title = sec.querySelector('.section-title');
      var tl = gsap.timeline({
        scrollTrigger: { trigger: sec, start: 'top 86%', toggleActions: 'play none none reverse' }
      });
      if (eye) tl.from(eye, { x: -24, opacity: 0, duration: 0.48, ease: 'power3.out', clearProps: 'all' });
      if (title) tl.from(title, { y: 34, opacity: 0, duration: 0.7, ease: 'power3.out', clearProps: 'all' }, '-=0.3');
    });

    // 4. Systems blueprint & real photo reveal + scrub zoom
    gsap.from('.system-blueprint', {
      clipPath: 'inset(0% 100% 0% 0%)',
      opacity: 0,
      duration: 0.9,
      ease: 'power4.inOut',
      clearProps: 'all',
      scrollTrigger: { trigger: '.system-stage', start: 'top 88%', toggleActions: 'play none none reverse' }
    });
    gsap.from('.hero-frame', {
      clipPath: 'inset(100% 0% 0% 0%)',
      opacity: 0,
      duration: 0.95,
      ease: 'power4.inOut',
      clearProps: 'all',
      scrollTrigger: { trigger: '.hero-frame', start: 'top 88%', toggleActions: 'play none none reverse' }
    });
    gsap.fromTo('.hero-frame img', { scale: 1.14 }, {
      scale: 1.0,
      ease: 'none',
      scrollTrigger: { trigger: '.hero-frame', start: 'top bottom', end: 'bottom top', scrub: true }
    });
    gsap.from('.trust-cell', {
      y: 26,
      opacity: 0,
      duration: 0.55,
      stagger: 0.08,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.trust-grid', start: 'top 88%', toggleActions: 'play none none reverse' }
    });

    // 5. Process scrub line & steps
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
    renderConfigurator();
    initConfiguratorActions();
    renderSystems(false);
    renderFaqs();
    initPhoneMask();
    initPrivacyModal();
    initLeadForm();
    initInteractiveSpotlightAndMagnetics();
    initMotion();
  });
})();

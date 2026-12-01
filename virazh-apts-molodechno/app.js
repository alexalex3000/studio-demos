(function () {
  'use strict';

  var cfg = window.SITE_CONFIG || {};
  var calcCfg = cfg.configurator || { courses: [], schedules: [], payments: [] };

  var state = {
    courseId: (calcCfg.courses[0] && calcCfg.courses[0].id) || 'b-mkpp',
    scheduleId: (calcCfg.schedules[0] && calcCfg.schedules[0].id) || 'morning',
    paymentId: (calcCfg.payments[0] && calcCfg.payments[0].id) || 'stages',
    moduleIndex: 0,
    displayedTotal: (calcCfg.courses[0] && calcCfg.courses[0].basePrice) || 1290,
    displayedFirst: 387
  };

  var priceRaf = null;
  var lenisInstance = null;

  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function formatByn(num) {
    return String(Math.round(num)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' BYN';
  }

  function animateValue(el, fromVal, toVal, onDone) {
    if (!el) return;
    if (prefersReducedMotion()) {
      el.textContent = formatByn(toVal);
      if (onDone) onDone();
      return;
    }

    var startTime = null;
    var duration = 380;

    function tick(now) {
      if (!startTime) startTime = now;
      var p = Math.min(1, (now - startTime) / duration);
      var eased = 1 - Math.pow(1 - p, 3);
      var val = fromVal + (toVal - fromVal) * eased;
      el.textContent = formatByn(val);
      if (p < 1) {
        requestAnimationFrame(tick);
      } else {
        el.textContent = formatByn(toVal);
        if (onDone) onDone();
      }
    }

    requestAnimationFrame(tick);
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
    var useComma = match[2].indexOf(',') !== -1;
    var suffix = match[3];
    var obj = { val: 0 };

    if (window.gsap) {
      window.gsap.to(obj, {
        val: target,
        duration: 0.7,
        ease: 'power2.out',
        onUpdate: function () {
          var str = decimals > 0 ? obj.val.toFixed(decimals) : String(Math.round(obj.val));
          if (useComma) str = str.replace('.', ',');
          el.textContent = prefix + str + suffix;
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

  function getSelectedState() {
    var course = calcCfg.courses.find(function (c) { return c.id === state.courseId; }) || calcCfg.courses[0];
    var schedule = calcCfg.schedules.find(function (s) { return s.id === state.scheduleId; }) || calcCfg.schedules[0];
    var payment = calcCfg.payments.find(function (p) { return p.id === state.paymentId; }) || calcCfg.payments[0];
    var total = Math.round((course.basePrice + schedule.delta) * payment.multiplier);
    var firstPay = Math.round(total * payment.firstShare);
    return {
      course: course,
      schedule: schedule,
      payment: payment,
      total: total,
      firstPay: firstPay
    };
  }

  function renderConfigurator() {
    var coursesEl = document.getElementById('cfg-courses');
    var schedulesEl = document.getElementById('cfg-schedules');
    var paymentsEl = document.getElementById('cfg-payments');
    if (!coursesEl || !schedulesEl || !paymentsEl) return;

    coursesEl.innerHTML = calcCfg.courses.map(function (c) {
      var active = c.id === state.courseId ? ' is-active' : '';
      return '<button type="button" class="cfg-btn' + active + '" data-course="' + c.id + '">' +
        '<span class="cfg-btn-title">' + c.label + '</span>' +
        '<span class="cfg-btn-sub">' + formatByn(c.basePrice) + '</span>' +
        '</button>';
    }).join('');

    schedulesEl.innerHTML = calcCfg.schedules.map(function (s) {
      var active = s.id === state.scheduleId ? ' is-active' : '';
      return '<button type="button" class="cfg-btn' + active + '" data-schedule="' + s.id + '">' +
        '<span class="cfg-btn-title">' + s.label + '</span>' +
        '<span class="cfg-btn-sub">' + s.time + '</span>' +
        '</button>';
    }).join('');

    paymentsEl.innerHTML = calcCfg.payments.map(function (p) {
      var active = p.id === state.paymentId ? ' is-active' : '';
      return '<button type="button" class="cfg-btn' + active + '" data-payment="' + p.id + '">' +
        '<span class="cfg-btn-title">' + p.label + '</span>' +
        '<span class="cfg-btn-sub">' + p.badge + '</span>' +
        '</button>';
    }).join('');

    coursesEl.querySelectorAll('[data-course]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.courseId = btn.getAttribute('data-course');
        renderConfigurator();
      });
    });

    schedulesEl.querySelectorAll('[data-schedule]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.scheduleId = btn.getAttribute('data-schedule');
        renderConfigurator();
      });
    });

    paymentsEl.querySelectorAll('[data-payment]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.paymentId = btn.getAttribute('data-payment');
        renderConfigurator();
      });
    });

    var res = getSelectedState();
    var totalEl = document.getElementById('cfg-total-price');
    var firstEl = document.getElementById('cfg-first-pay');
    var noteEl = document.getElementById('cfg-summary-note');
    var tagsEl = document.getElementById('cfg-meta-tags');

    if (priceRaf) cancelAnimationFrame(priceRaf);
    animateValue(totalEl, state.displayedTotal, res.total, function () {
      state.displayedTotal = res.total;
    });
    animateValue(firstEl, state.displayedFirst, res.firstPay, function () {
      state.displayedFirst = res.firstPay;
    });

    if (noteEl) {
      noteEl.textContent = res.course.note + ' ' + res.payment.hint;
    }
    if (tagsEl) {
      tagsEl.innerHTML =
        '<span class="cfg-tag">Срок: ' + res.course.duration + '</span>' +
        '<span class="cfg-tag">' + res.course.practiceHours + '</span>' +
        '<span class="cfg-tag">' + res.schedule.label + ' (' + res.schedule.time + ')</span>';
    }
  }

  function initConfiguratorActions() {
    var applyBtn = document.getElementById('cfg-apply-btn');
    if (!applyBtn) return;

    applyBtn.addEventListener('click', function () {
      var res = getSelectedState();
      var serviceInput = document.getElementById('lead-service');
      if (serviceInput) {
        serviceInput.value = res.course.label + ' · ' + res.schedule.label + ' · ' + res.payment.label + ' — ' + formatByn(res.total);
      }

      var target = document.getElementById('lead-form-section');
      if (target) {
        if (lenisInstance) {
          lenisInstance.scrollTo(target, { offset: -74 });
        } else {
          target.scrollIntoView({ behavior: 'smooth' });
        }
        setTimeout(function () {
          var nameInput = document.getElementById('lead-name');
          if (nameInput) nameInput.focus();
        }, 420);
      }
    });
  }

  function buildModuleSvg(type) {
    if (type === 'autodrome') {
      return '<svg viewBox="0 0 560 360" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Схема автодрома">' +
        '<rect width="560" height="360" fill="#111B2B"/>' +
        '<rect x="36" y="42" width="488" height="276" rx="6" fill="#18273E" stroke="#2D4A6F"/>' +
        '<path d="M84 260 L190 260 L190 120 L345 120 L345 235 L468 235" stroke="#D97706" stroke-width="5" stroke-dasharray="10 8"/>' +
        '<rect x="158" y="84" width="64" height="34" stroke="#60A5FA" stroke-width="2" fill="rgba(30,78,121,0.35)"/>' +
        '<rect x="315" y="246" width="64" height="34" stroke="#60A5FA" stroke-width="2" fill="rgba(30,78,121,0.35)"/>' +
        '<text x="58" y="82" fill="#FBBF24" font-family="IBM Plex Mono, monospace" font-size="12">АВТОДРОМ · МАНЁВРЫ</text>' +
        '<text x="58" y="102" fill="#E2E8F0" font-family="Golos Text, sans-serif" font-size="14">Эстакада, заезд в бокс и парковка</text>' +
        '<circle cx="84" cy="260" r="8" fill="#F5F7FA" stroke="#D97706" stroke-width="3"/>' +
        '<circle cx="468" cy="235" r="8" fill="#D97706" stroke="#F5F7FA" stroke-width="3"/>' +
        '</svg>';
    }
    if (type === 'city') {
      return '<svg viewBox="0 0 560 360" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Схема городских маршрутов">' +
        '<rect width="560" height="360" fill="#111B2B"/>' +
        '<g stroke="#263B59" stroke-width="24"><line x1="0" y1="180" x2="560" y2="180"/><line x1="280" y1="0" x2="280" y2="360"/></g>' +
        '<circle cx="280" cy="180" r="56" fill="#18273E" stroke="#D97706" stroke-width="4"/>' +
        '<path d="M54 180 L216 180 A64 64 0 0 1 280 116 L280 42" stroke="#FBBF24" stroke-width="3" stroke-dasharray="8 8"/>' +
        '<text x="40" y="54" fill="#FBBF24" font-family="IBM Plex Mono, monospace" font-size="12">МАРШРУТЫ МОЛОДЕЧНО</text>' +
        '<text x="40" y="74" fill="#E2E8F0" font-family="Golos Text, sans-serif" font-size="14">Круговое движение и сложные повороты</text>' +
        '</svg>';
    }
    return '<svg viewBox="0 0 560 360" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Схема учебного класса ПДД">' +
      '<rect width="560" height="360" fill="#111B2B"/>' +
      '<g opacity="0.22" stroke="#6084A8" stroke-width="1"><line x1="40" y1="0" x2="40" y2="360"/><line x1="140" y1="0" x2="140" y2="360"/><line x1="240" y1="0" x2="240" y2="360"/><line x1="340" y1="0" x2="340" y2="360"/><line x1="440" y1="0" x2="440" y2="360"/></g>' +
      '<rect x="44" y="48" width="210" height="120" rx="4" fill="#18273E" stroke="#2D4A6F"/>' +
      '<text x="64" y="84" fill="#FBBF24" font-family="IBM Plex Mono, monospace" font-size="12">БЛОК 01 · ПДД РБ</text>' +
      '<text x="64" y="112" fill="#F5F7FA" font-family="Oswald, sans-serif" font-size="24">ВЕЛИКИЙ ГОСТИНЕЦ, 143</text>' +
      '<text x="64" y="138" fill="#CBD5E1" font-family="Golos Text, sans-serif" font-size="13">Утренние, вечерние и выходные группы</text>' +
      '<rect x="284" y="176" width="232" height="132" rx="4" fill="#1E4E79" stroke="#D97706"/>' +
      '<text x="304" y="216" fill="#FBBF24" font-family="IBM Plex Mono, monospace" font-size="12">КОНТРОЛЬНЫЙ ЗАЧЁТ</text>' +
      '<text x="304" y="246" fill="#F5F7FA" font-family="Oswald, sans-serif" font-size="22">ПОДГОТОВКА К ГАИ</text>' +
      '<text x="304" y="274" fill="#E2E8F0" font-family="Golos Text, sans-serif" font-size="13">Разбор дорожных ситуаций без зубрёжки</text>' +
      '</svg>';
  }

  function renderModules(animate) {
    var modules = cfg.modules || [];
    var tabsEl = document.getElementById('module-tabs');
    if (!tabsEl || !modules.length) return;

    tabsEl.innerHTML = modules.map(function (m, idx) {
      var active = idx === state.moduleIndex ? ' is-active' : '';
      return '<button type="button" class="module-tab' + active + '" role="tab" aria-selected="' +
        (idx === state.moduleIndex ? 'true' : 'false') + '" data-mod="' + idx + '">' + m.tab + '</button>';
    }).join('');

    tabsEl.querySelectorAll('.module-tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.moduleIndex = Number(btn.getAttribute('data-mod'));
        renderModules(true);
      });
    });

    var current = modules[state.moduleIndex];
    var mediaEl = document.getElementById('module-media');
    var codeEl = document.getElementById('module-code');
    var titleEl = document.getElementById('module-title');
    var textEl = document.getElementById('module-text');
    var specsEl = document.getElementById('module-specs');

    if (mediaEl) mediaEl.innerHTML = buildModuleSvg(current.diagramType);
    if (codeEl) codeEl.textContent = current.code;
    if (titleEl) titleEl.textContent = current.title;
    if (textEl) textEl.textContent = current.text;
    if (specsEl) {
      specsEl.innerHTML = current.specs.map(function (sp) {
        return '<div><dt>' + sp.k + '</dt><dd>' + sp.v + '</dd></div>';
      }).join('');
    }

    if (animate && window.gsap && !prefersReducedMotion()) {
      window.gsap.fromTo('#module-body > *, #module-media svg',
        { y: 14, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.4, stagger: 0.05, ease: 'power2.out', clearProps: 'all' }
      );
    }
  }

  function renderRateBoard() {
    var gridEl = document.getElementById('rate-grid');
    if (!gridEl) return;

    gridEl.innerHTML = calcCfg.courses.map(function (c) {
      return '<article class="rate-card spotlight-card">' +
        '<div>' +
          '<h4>' + c.label + '</h4>' +
          '<p>' + c.duration + ' · ' + c.practiceHours + '</p>' +
        '</div>' +
        '<div>' +
          '<div class="rate-price">' + formatByn(c.basePrice) + '</div>' +
          '<button type="button" class="rate-pick-btn" data-pick-course="' + c.id + '">Выбрать в калькуляторе</button>' +
        '</div>' +
      '</article>';
    }).join('');

    gridEl.querySelectorAll('[data-pick-course]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.courseId = btn.getAttribute('data-pick-course');
        renderConfigurator();
        var calcEl = document.getElementById('calc');
        if (calcEl) {
          if (lenisInstance) lenisInstance.scrollTo(calcEl, { offset: -74 });
          else calcEl.scrollIntoView({ behavior: 'smooth' });
        }
      });
    });
  }

  function renderSteps() {
    var gridEl = document.getElementById('process-grid');
    if (!gridEl) return;
    gridEl.innerHTML = (cfg.steps || []).map(function (st) {
      return '<article class="process-step spotlight-card">' +
        '<span class="step-num">' + st.num + '</span>' +
        '<h3>' + st.title + '</h3>' +
        '<p>' + st.text + '</p>' +
      '</article>';
    }).join('');
  }

  function renderReviewsAndFaq() {
    var revEl = document.getElementById('reviews-stack');
    if (revEl) {
      revEl.innerHTML = (cfg.reviews || []).map(function (r) {
        return '<article class="review-card spotlight-card">' +
          '<div class="review-meta"><strong>' + r.author + '</strong><span>' + r.course + '</span></div>' +
          '<p>' + r.text + '</p>' +
        '</article>';
      }).join('');
    }

    var faqEl = document.getElementById('faq-list');
    if (faqEl) {
      faqEl.innerHTML = (cfg.faqs || []).map(function (item, idx) {
        var open = idx === 0;
        return '<div class="faq-item">' +
          '<button type="button" class="faq-btn" aria-expanded="' + (open ? 'true' : 'false') + '" data-faq="' + idx + '">' +
            '<span>' + item.q + '</span>' +
            '<span class="faq-icon">' + (open ? '−' : '+') + '</span>' +
          '</button>' +
          '<div class="faq-answer"' + (open ? '' : ' hidden') + '>' + item.a + '</div>' +
        '</div>';
      }).join('');

      faqEl.querySelectorAll('.faq-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var answer = btn.nextElementSibling;
          var isOpen = btn.getAttribute('aria-expanded') === 'true';
          btn.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
          btn.querySelector('.faq-icon').textContent = isOpen ? '+' : '−';
          if (answer) answer.hidden = isOpen;
        });
      });
    }
  }

  function formatRbPhone(rawValue) {
    var digits = String(rawValue || '').replace(/\D/g, '');
    if (!digits) return '';
    if (digits.indexOf('375375') === 0) digits = digits.slice(3);
    else if (digits.indexOf('80') === 0 && digits.length >= 10) digits = '375' + digits.slice(2);
    else if (digits.indexOf('375') !== 0) {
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

      if (isDemo) {
        setStatus(
          'Демо-режим: заявка успешно проверена! В рабочей версии сайта она мгновенно передаётся администратору автошколы.',
          'success'
        );
        form.reset();
      }
    });
  }

  function initInteractiveSpotlightAndMagnetics() {
    if (prefersReducedMotion()) return;
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return;

    document.addEventListener('pointermove', function (e) {
      var card = e.target.closest('.spotlight-card');
      if (!card) return;
      var rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', (e.clientX - rect.left) + 'px');
      card.style.setProperty('--my', (e.clientY - rect.top) + 'px');
    });

    if (window.gsap) {
      document.querySelectorAll('.btn-amber').forEach(function (btn) {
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
      .from('.hero-top-meta', { y: -14, opacity: 0, duration: 0.55, clearProps: 'all' })
      .from('.meta-line', { scaleX: 0, transformOrigin: 'left center', duration: 0.8, clearProps: 'all' }, '-=0.4')
      .from('.hero-title', { y: 36, opacity: 0, duration: 0.8, clearProps: 'all' }, '-=0.55')
      .from('.hero-lead, .hero-kpi-strip', { y: 24, opacity: 0, duration: 0.65, stagger: 0.1, clearProps: 'all' }, '-=0.5')
      .from('.hero-frame', { clipPath: 'inset(100% 0% 0% 0%)', opacity: 0, duration: 0.9, ease: 'power4.inOut', clearProps: 'all' }, '-=0.65')
      .from('.hero-visual-svg', { scale: 1.14, duration: 1.0, ease: 'power3.out', clearProps: 'transform' }, '-=0.85')
      .from('.hero-configurator', { x: 30, opacity: 0, duration: 0.75, clearProps: 'all' }, '-=0.75');

    document.querySelectorAll('.kpi-num').forEach(animateTextValue);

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
          var boost = 1 + Math.min(3.5, Math.abs(self.getVelocity()) / 450);
          gsap.to(marqueeTween, { timeScale: boost, duration: 0.25, overwrite: true });
          gsap.to(marqueeTween, { timeScale: 1, duration: 0.9, delay: 0.15, overwrite: 'auto' });
        }
      });
    }

    if (window.innerWidth > 900) {
      gsap.to('.hero-visual-svg', {
        scale: 1.06,
        yPercent: -6,
        ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
      });
    }

    document.querySelectorAll('.section').forEach(function (sec) {
      var idx = sec.querySelector('.section-index');
      var title = sec.querySelector('.section-title');
      var tl = gsap.timeline({
        scrollTrigger: { trigger: sec, start: 'top 86%', toggleActions: 'play none none reverse' }
      });
      if (idx) tl.from(idx, { x: -24, opacity: 0, duration: 0.45, ease: 'power3.out', clearProps: 'all' });
      if (title) tl.from(title, { y: 34, opacity: 0, duration: 0.7, ease: 'power3.out', clearProps: 'all' }, '-=0.3');
    });

    gsap.from('.module-stage', {
      clipPath: 'inset(0% 0% 10% 0%)',
      opacity: 0,
      duration: 0.85,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.module-stage', start: 'top 88%', toggleActions: 'play none none reverse' }
    });

    gsap.from('.rate-card', {
      y: 28,
      opacity: 0,
      duration: 0.55,
      stagger: 0.08,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.rate-board', start: 'top 88%', toggleActions: 'play none none reverse' }
    });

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

    gsap.from('.review-card, .faq-item', {
      y: 22,
      opacity: 0,
      duration: 0.5,
      stagger: 0.07,
      ease: 'power2.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '#faq', start: 'top 86%', toggleActions: 'play none none reverse' }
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
    renderModules(false);
    renderRateBoard();
    renderSteps();
    renderReviewsAndFaq();
    initPhoneMask();
    initPrivacyModal();
    initLeadForm();
    initInteractiveSpotlightAndMagnetics();
    initMotion();
  });
})();

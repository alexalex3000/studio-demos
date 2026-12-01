(function () {
  'use strict';

  var cfg = window.SITE_CONFIG || {};
  var estCfg = cfg.estimator || { layouts: [], facades: [], options: [] };

  var state = {
    layoutId: (estCfg.layouts[0] && estCfg.layouts[0].id) || 'straight',
    facadeId: (estCfg.facades[0] && estCfg.facades[0].id) || 'egger',
    length: 3.2,
    optionIds: ['closers'],
    materialIndex: 0,
    displayedPrice: 2868
  };

  var lenisInstance = null;

  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function formatByn(num) {
    return String(Math.round(num)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' BYN';
  }

  function animatePrice(el, targetVal) {
    if (!el) return;
    if (prefersReducedMotion()) {
      state.displayedPrice = targetVal;
      el.textContent = 'от ' + formatByn(targetVal);
      return;
    }

    var startVal = state.displayedPrice;
    var startTime = null;
    var duration = 380;

    function tick(now) {
      if (!startTime) startTime = now;
      var p = Math.min(1, (now - startTime) / duration);
      var eased = 1 - Math.pow(1 - p, 3);
      var current = startVal + (targetVal - startVal) * eased;
      el.textContent = 'от ' + formatByn(current);
      if (p < 1) {
        requestAnimationFrame(tick);
      } else {
        state.displayedPrice = targetVal;
        el.textContent = 'от ' + formatByn(targetVal);
      }
    }

    requestAnimationFrame(tick);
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
            lenisInstance.scrollTo(targetEl, { offset: -80 });
          }
        });
      });
    }
  }

  function initStickyRailObserver() {
    var links = document.querySelectorAll('.rail-link');
    var sections = document.querySelectorAll('.atelier-section[id]');
    if (!links.length || !sections.length || !window.IntersectionObserver) return;

    var observer = new window.IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var id = entry.target.getAttribute('id');
          links.forEach(function (link) {
            link.classList.toggle('is-active', link.getAttribute('data-section') === id);
          });
        }
      });
    }, { rootMargin: '-25% 0px -55% 0px' });

    sections.forEach(function (sec) {
      observer.observe(sec);
    });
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
    var layout = estCfg.layouts.find(function (l) { return l.id === state.layoutId; }) || estCfg.layouts[0];
    var facade = estCfg.facades.find(function (f) { return f.id === state.facadeId; }) || estCfg.facades[0];
    var optionsTotal = 0;
    var activeOptions = [];

    estCfg.options.forEach(function (opt) {
      if (state.optionIds.indexOf(opt.id) !== -1) {
        optionsTotal += opt.price;
        activeOptions.push(opt.label);
      }
    });

    var baseSum = Math.round(facade.perMeter * state.length * layout.coef);
    var total = baseSum + optionsTotal;
    var perMeter = Math.round(total / state.length);

    return {
      layout: layout,
      facade: facade,
      optionsTotal: optionsTotal,
      activeOptions: activeOptions,
      baseSum: baseSum,
      total: total,
      perMeter: perMeter
    };
  }

  function renderEstimator() {
    var layoutsEl = document.getElementById('est-layouts');
    var facadesEl = document.getElementById('est-facades');
    var optionsEl = document.getElementById('est-options');
    var lengthValEl = document.getElementById('est-length-val');
    if (!layoutsEl || !facadesEl || !optionsEl) return;

    layoutsEl.innerHTML = estCfg.layouts.map(function (l) {
      var active = l.id === state.layoutId ? ' is-active' : '';
      return '<button type="button" class="est-btn' + active + '" data-layout="' + l.id + '">' +
        '<span class="est-btn-title">' + l.label + '</span>' +
        '<span class="est-btn-sub">Коэф. ×' + l.coef.toFixed(2) + '</span>' +
        '</button>';
    }).join('');

    facadesEl.innerHTML = estCfg.facades.map(function (f) {
      var active = f.id === state.facadeId ? ' is-active' : '';
      return '<button type="button" class="est-btn' + active + '" data-facade="' + f.id + '">' +
        '<span class="est-btn-title">' + f.label + '</span>' +
        '<span class="est-btn-sub">' + formatByn(f.perMeter) + ' / м</span>' +
        '</button>';
    }).join('');

    optionsEl.innerHTML = estCfg.options.map(function (opt) {
      var checked = state.optionIds.indexOf(opt.id) !== -1 ? ' checked' : '';
      return '<label class="est-addon">' +
        '<span class="est-addon-left">' +
          '<input type="checkbox" data-option="' + opt.id + '"' + checked + ' />' +
          '<span>' + opt.label + '</span>' +
        '</span>' +
        '<span class="est-addon-price">+' + formatByn(opt.price) + '</span>' +
      '</label>';
    }).join('');

    layoutsEl.querySelectorAll('[data-layout]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.layoutId = btn.getAttribute('data-layout');
        renderEstimator();
      });
    });

    facadesEl.querySelectorAll('[data-facade]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.facadeId = btn.getAttribute('data-facade');
        renderEstimator();
      });
    });

    optionsEl.querySelectorAll('[data-option]').forEach(function (cb) {
      cb.addEventListener('change', function () {
        var id = cb.getAttribute('data-option');
        if (cb.checked && state.optionIds.indexOf(id) === -1) {
          state.optionIds.push(id);
        } else if (!cb.checked) {
          state.optionIds = state.optionIds.filter(function (x) { return x !== id; });
        }
        renderEstimator();
      });
    });

    if (lengthValEl) {
      lengthValEl.textContent = state.length.toFixed(1) + ' пог. м';
    }

    var res = computeEstimate();
    animatePrice(document.getElementById('est-total-price'), res.total);

    var rateEl = document.getElementById('est-per-meter');
    var hintEl = document.getElementById('est-summary-hint');
    var breakEl = document.getElementById('est-breakdown');

    if (rateEl) rateEl.textContent = '≈ ' + formatByn(res.perMeter) + ' за погонный метр';
    if (hintEl) hintEl.textContent = res.layout.hint + ' ' + res.facade.hint;
    if (breakEl) {
      breakEl.innerHTML =
        '<div><dt>Планировка</dt><dd>' + res.layout.label + '</dd></div>' +
        '<div><dt>Длина гарнитура</dt><dd>' + state.length.toFixed(1) + ' пог. м</dd></div>' +
        '<div><dt>Фасады</dt><dd>' + res.facade.label + '</dd></div>' +
        '<div><dt>База по метражу</dt><dd>' + formatByn(res.baseSum) + '</dd></div>' +
        '<div><dt>Доп. опции</dt><dd>' + formatByn(res.optionsTotal) + '</dd></div>';
    }
  }

  function initEstimatorControls() {
    var slider = document.getElementById('est-length-slider');
    if (slider) {
      slider.addEventListener('input', function () {
        state.length = parseFloat(slider.value) || 3.2;
        renderEstimator();
      });
    }

    var applyBtn = document.getElementById('est-apply-btn');
    if (applyBtn) {
      applyBtn.addEventListener('click', function () {
        var res = computeEstimate();
        var input = document.getElementById('lead-service');
        if (input) {
          input.value = res.layout.label + ', ' + state.length.toFixed(1) + ' м, ' + res.facade.label + ' — от ' + formatByn(res.total);
        }

        var target = document.getElementById('lead-form-section');
        if (target) {
          if (lenisInstance) lenisInstance.scrollTo(target, { offset: -80 });
          else target.scrollIntoView({ behavior: 'smooth' });
          setTimeout(function () {
            var nameInput = document.getElementById('lead-name');
            if (nameInput) nameInput.focus();
          }, 420);
        }
      });
    }
  }

  function buildMaterialSvg(item) {
    var colors = item.swatchColors || ['#5C6B54', '#A87B4C', '#DED7CA', '#1F1D1A'];
    return '<svg viewBox="0 0 480 420" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Архитектурный макет материалов">' +
      '<rect width="480" height="420" fill="#1F1D1A"/>' +
      '<g opacity="0.16" stroke="#DED7CA" stroke-width="1">' +
        '<line x1="0" y1="84" x2="480" y2="84"/><line x1="0" y1="168" x2="480" y2="168"/>' +
        '<line x1="0" y1="252" x2="480" y2="252"/><line x1="0" y1="336" x2="480" y2="336"/>' +
        '<line x1="120" y1="0" x2="120" y2="420"/><line x1="240" y1="0" x2="240" y2="420"/><line x1="360" y1="0" x2="360" y2="420"/>' +
      '</g>' +
      '<rect x="52" y="48" width="160" height="200" rx="6" fill="' + colors[0] + '" stroke="#FCFBF8" stroke-opacity="0.25"/>' +
      '<rect x="150" y="96" width="160" height="200" rx="6" fill="' + colors[1] + '" stroke="#FCFBF8" stroke-opacity="0.25"/>' +
      '<rect x="252" y="146" width="176" height="190" rx="6" fill="' + colors[2] + '" stroke="#1F1D1A" stroke-opacity="0.25"/>' +
      '<line x1="52" y1="366" x2="428" y2="366" stroke="#A87B4C" stroke-width="2"/>' +
      '<text x="52" y="392" fill="#E2BE92" font-family="Manrope, sans-serif" font-size="13" font-weight="600">' + item.kicker + ' · ВИЛЕЙКА</text>' +
      '</svg>';
  }

  function renderMaterials(animate) {
    var items = cfg.materials || [];
    var tabsEl = document.getElementById('mat-tabs');
    if (!tabsEl || !items.length) return;

    tabsEl.innerHTML = items.map(function (m, idx) {
      var active = idx === state.materialIndex ? ' is-active' : '';
      return '<button type="button" class="mat-tab' + active + '" role="tab" aria-selected="' +
        (idx === state.materialIndex ? 'true' : 'false') + '" data-mat="' + idx + '">' + m.tab + '</button>';
    }).join('');

    tabsEl.querySelectorAll('.mat-tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.materialIndex = Number(btn.getAttribute('data-mat'));
        renderMaterials(true);
      });
    });

    var current = items[state.materialIndex];
    var visEl = document.getElementById('mat-visual');
    var kickerEl = document.getElementById('mat-kicker');
    var titleEl = document.getElementById('mat-title');
    var textEl = document.getElementById('mat-text');
    var swatchEl = document.getElementById('mat-swatches');
    var specsEl = document.getElementById('mat-specs');

    if (visEl) visEl.innerHTML = buildMaterialSvg(current);
    if (kickerEl) kickerEl.textContent = current.kicker;
    if (titleEl) titleEl.textContent = current.title;
    if (textEl) textEl.textContent = current.text;
    if (swatchEl) {
      swatchEl.innerHTML = current.swatchColors.map(function (col, i) {
        return '<span class="swatch-chip"><span class="swatch-dot" style="background:' + col + '"></span>' +
          current.swatchLabels[i] + '</span>';
      }).join('');
    }
    if (specsEl) {
      specsEl.innerHTML = current.specs.map(function (s) {
        return '<div><dt>' + s.k + '</dt><dd>' + s.v + '</dd></div>';
      }).join('');
    }

    if (animate && window.gsap && !prefersReducedMotion()) {
      window.gsap.fromTo('#mat-body > *, #mat-visual svg',
        { y: 14, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.4, stagger: 0.05, ease: 'power2.out', clearProps: 'all' }
      );
    }
  }

  function renderProcessAndFaq() {
    var gridEl = document.getElementById('process-grid');
    if (gridEl) {
      gridEl.innerHTML = (cfg.steps || []).map(function (st) {
        return '<article class="process-step spotlight-card">' +
          '<span class="step-num">' + st.num + '</span>' +
          '<h3>' + st.title + '</h3>' +
          '<p>' + st.text + '</p>' +
        '</article>';
      }).join('');
    }

    var faqEl = document.getElementById('faq-list');
    if (faqEl) {
      faqEl.innerHTML = (cfg.faqs || []).map(function (item, idx) {
        var open = idx === 0;
        return '<div class="faq-item">' +
          '<button type="button" class="faq-btn" aria-expanded="' + (open ? 'true' : 'false') + '">' +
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
          'Демо-режим: заявка на замер успешно проверена! В рабочей версии сайта она мгновенно передаётся мастеру.',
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
      document.querySelectorAll('.btn-olive').forEach(function (btn) {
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
      .from('.hero-title', { y: 40, opacity: 0, duration: 0.85, clearProps: 'all' }, '-=0.55')
      .from('.hero-subtitle, .hero-actions', { y: 24, opacity: 0, duration: 0.65, stagger: 0.1, clearProps: 'all' }, '-=0.5')
      .from('.hero-frame', { clipPath: 'inset(100% 0% 0% 0%)', opacity: 0, duration: 1.0, ease: 'power4.inOut', clearProps: 'all' }, '-=0.7')
      .from('.hero-frame img', { scale: 1.16, duration: 1.15, ease: 'power3.out', clearProps: 'transform' }, '-=0.9')
      .from('.kpi-item', { y: 20, opacity: 0, duration: 0.55, stagger: 0.08, clearProps: 'all' }, '-=0.55');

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

    gsap.to('.hero-frame img', {
      scale: 1.08,
      ease: 'none',
      scrollTrigger: { trigger: '.hero-section', start: 'top top', end: 'bottom top', scrub: true }
    });

    document.querySelectorAll('.section').forEach(function (sec) {
      var eye = sec.querySelector('.eyebrow');
      var title = sec.querySelector('.section-title');
      var tl = gsap.timeline({
        scrollTrigger: { trigger: sec, start: 'top 86%', toggleActions: 'play none none reverse' }
      });
      if (eye) tl.from(eye, { x: -24, opacity: 0, duration: 0.45, ease: 'power3.out', clearProps: 'all' });
      if (title) tl.from(title, { y: 34, opacity: 0, duration: 0.7, ease: 'power3.out', clearProps: 'all' }, '-=0.3');
    });

    gsap.from('.est-block, .estimator-summary', {
      y: 28,
      opacity: 0,
      duration: 0.65,
      stagger: 0.08,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.estimator-grid', start: 'top 86%', toggleActions: 'play none none reverse' }
    });

    gsap.from('.mat-stage', {
      clipPath: 'inset(0% 0% 10% 0%)',
      opacity: 0,
      duration: 0.85,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.mat-stage', start: 'top 88%', toggleActions: 'play none none reverse' }
    });

    gsap.fromTo('#process-line-fill', { scaleX: 0 }, {
      scaleX: 1,
      ease: 'none',
      scrollTrigger: { trigger: '#process-track', start: 'top 84%', end: 'bottom 45%', scrub: true }
    });

    gsap.from('.process-step', {
      y: 32,
      opacity: 0,
      duration: 0.6,
      stagger: 0.1,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '#process-track', start: 'top 88%', toggleActions: 'play none none reverse' }
    });

    gsap.from('.faq-item', {
      x: -20,
      opacity: 0,
      duration: 0.5,
      stagger: 0.07,
      ease: 'power2.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.faq-list', start: 'top 88%', toggleActions: 'play none none reverse' }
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
    initStickyRailObserver();
    initMobileMenu();
    renderEstimator();
    initEstimatorControls();
    renderMaterials(false);
    renderProcessAndFaq();
    initPhoneMask();
    initPrivacyModal();
    initLeadForm();
    initInteractiveSpotlightAndMagnetics();
    initMotion();
  });
})();

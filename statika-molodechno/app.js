(function () {
  'use strict';

  var cfg = window.SITE_CONFIG || {};
  var conf = cfg.configurator || { directions: [], periods: [] };
  var scheduleSlots = cfg.scheduleSlots || [];
  var faqs = cfg.faqs || [];

  var state = {
    dirId: (conf.directions[0] && conf.directions[0].id) || 'yoga-pilates',
    periodId: (conf.periods[1] && conf.periods[1].id) || 'pack8',
    displayedTotal: 112,
    displayedPer: 14
  };

  var totalRaf = null;
  var perRaf = null;
  var lenisInstance = null;

  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function animateValue(el, key, target, suffix) {
    if (!el) return;
    if (key === 'total' && totalRaf) cancelAnimationFrame(totalRaf);
    if (key === 'per' && perRaf) cancelAnimationFrame(perRaf);

    if (prefersReducedMotion()) {
      if (key === 'total') state.displayedTotal = target;
      else state.displayedPer = target;
      el.textContent = Math.round(target) + suffix;
      return;
    }

    var start = key === 'total' ? state.displayedTotal : state.displayedPer;
    var startTime = null;
    var duration = 380;

    function tick(now) {
      if (!startTime) startTime = now;
      var p = Math.min(1, (now - startTime) / duration);
      var eased = 1 - Math.pow(1 - p, 3);
      var cur = start + (target - start) * eased;
      el.textContent = Math.round(cur) + suffix;
      if (p < 1) {
        var id = requestAnimationFrame(tick);
        if (key === 'total') totalRaf = id;
        else perRaf = id;
      } else {
        if (key === 'total') state.displayedTotal = target;
        else state.displayedPer = target;
        el.textContent = Math.round(target) + suffix;
      }
    }

    var rafId = requestAnimationFrame(tick);
    if (key === 'total') totalRaf = rafId;
    else perRaf = rafId;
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

  function getSelection() {
    var dir = conf.directions.find(function (d) { return d.id === state.dirId; }) || conf.directions[0];
    var period = conf.periods.find(function (p) { return p.id === state.periodId; }) || conf.periods[0];
    var total = dir[period.key] || dir.base8;
    var perSession = total / period.sessions;
    return { dir: dir, period: period, total: total, perSession: perSession };
  }

  function renderConfigurator() {
    var dirEl = document.getElementById('calc-directions');
    var periodEl = document.getElementById('calc-periods');
    if (!dirEl || !periodEl) return;

    dirEl.innerHTML = '';
    conf.directions.forEach(function (d) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pass-option' + (d.id === state.dirId ? ' is-active' : '');
      btn.innerHTML = '<strong>' + d.label + '</strong><span>' + d.tag + '</span>';
      btn.addEventListener('click', function () {
        state.dirId = d.id;
        renderConfigurator();
      });
      dirEl.appendChild(btn);
    });

    periodEl.innerHTML = '';
    conf.periods.forEach(function (p) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pass-option' + (p.id === state.periodId ? ' is-active' : '');
      btn.innerHTML = '<strong>' + p.label + '</strong><span>' + p.sessions + ' зан.</span>';
      btn.addEventListener('click', function () {
        state.periodId = p.id;
        renderConfigurator();
      });
      periodEl.appendChild(btn);
    });

    var sel = getSelection();
    var schedBadge = document.getElementById('calc-schedule-badge');
    var totalEl = document.getElementById('calc-total-price');
    var perEl = document.getElementById('calc-per-session');
    var bonusEl = document.getElementById('calc-bonus-text');
    var serviceInput = document.getElementById('lead-service');

    if (schedBadge) schedBadge.textContent = sel.dir.schedule;
    animateValue(totalEl, 'total', sel.total, ' BYN');
    animateValue(perEl, 'per', sel.perSession, ' BYN');
    if (bonusEl) bonusEl.textContent = sel.period.bonus;

    if (serviceInput && !serviceInput.dataset.userEdited) {
      serviceInput.value = sel.dir.label + ' · ' + sel.period.label + ' (' + sel.total + ' BYN, ~' + Math.round(sel.perSession) + ' BYN/зан.)';
    }
  }

  function initApplyPass() {
    var btn = document.getElementById('apply-pass-btn');
    var serviceInput = document.getElementById('lead-service');
    var formSec = document.getElementById('lead-form-section');
    if (serviceInput) {
      serviceInput.addEventListener('input', function () {
        serviceInput.dataset.userEdited = '1';
      });
    }
    if (btn && formSec) {
      btn.addEventListener('click', function () {
        if (serviceInput) delete serviceInput.dataset.userEdited;
        renderConfigurator();
        if (lenisInstance) lenisInstance.scrollTo(formSec, { offset: -70 });
        else formSec.scrollIntoView({ behavior: 'smooth' });
        var nameEl = document.getElementById('lead-name');
        if (nameEl) setTimeout(function () { nameEl.focus(); }, 450);
      });
    }
  }

  function renderScheduleSlots() {
    var wrap = document.getElementById('schedule-slots');
    if (!wrap) return;
    wrap.innerHTML = '';
    scheduleSlots.forEach(function (slot) {
      var row = document.createElement('article');
      row.className = 'slot-row';
      row.innerHTML =
        '<div class="slot-time"><strong>' + slot.time + '</strong><span>' + slot.day + '</span></div>' +
        '<div class="slot-info"><h3>' + slot.title + '</h3><p>Уровень: ' + slot.level + '</p></div>' +
        '<span class="slot-spots">' + slot.spots + '</span>';
      wrap.appendChild(row);
    });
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
        'Демо-режим: заявка на занятие успешно проверена! В рабочей версии сайта она мгновенно поступит администратору клуба «Статика» в Молодечно.',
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
      .from('.hero-meta-row', { y: -12, opacity: 0, duration: 0.55, clearProps: 'all' })
      .from('.meta-rule', { scaleX: 0, transformOrigin: 'left center', duration: 0.75, clearProps: 'all' }, '-=0.35')
      .from('.hero-title', { y: 36, opacity: 0, duration: 0.85, clearProps: 'all' }, '-=0.55')
      .from('.hero-lead, .hero-cta, .hero-kpis', { y: 24, opacity: 0, duration: 0.65, stagger: 0.08, clearProps: 'all' }, '-=0.55')
      .from('.pass-builder', { clipPath: 'inset(100% 0% 0% 0%)', opacity: 0, duration: 0.9, ease: 'power4.inOut', clearProps: 'all' }, '-=0.75');

    document.querySelectorAll('.kpi-num').forEach(animateTextValue);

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

    gsap.from('.studio-diagram', {
      clipPath: 'inset(0% 100% 0% 0%)',
      opacity: 0,
      duration: 0.9,
      ease: 'power4.inOut',
      clearProps: 'all',
      scrollTrigger: { trigger: '.studio-diagram', start: 'top 86%', toggleActions: 'play none none reverse' }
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
  }

  document.addEventListener('DOMContentLoaded', function () {
    initScrollProgress();
    initSmoothScroll();
    initMobileMenu();
    renderConfigurator();
    initApplyPass();
    renderScheduleSlots();
    renderFaqs();
    initPhoneMask();
    initPrivacyModal();
    initLeadForm();
    initSpotlightAndMagnetics();
    initMotion();
  });
})();

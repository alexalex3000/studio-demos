(function () {
  'use strict';

  var cfg = window.SITE_CONFIG || {};
  var depts = cfg.departments || [];
  var est = cfg.estimator || { presets: [], scales: [], deliveries: [], extras: [] };

  var state = {
    deptId: (depts[0] && depts[0].id) || 'tools',
    presetId: (est.presets[0] && est.presets[0].id) || 'repair',
    scaleId: (est.scales[0] && est.scales[0].id) || 's',
    deliveryId: (est.deliveries[0] && est.deliveries[0].id) || 'pickup',
    extraIds: [],
    displayedPrice: (est.presets[0] && est.presets[0].base) || 185
  };

  var lenisInstance = null;
  var priceRaf = null;

  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function formatByn(val) {
    return String(Math.round(val)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' BYN';
  }

  function animatePrice(el, target) {
    if (!el) return;
    if (priceRaf) cancelAnimationFrame(priceRaf);

    if (prefersReducedMotion()) {
      state.displayedPrice = target;
      el.textContent = 'от ' + formatByn(target);
      return;
    }

    var start = state.displayedPrice;
    var startTime = null;
    var duration = 420;

    function tick(now) {
      if (!startTime) startTime = now;
      var p = Math.min(1, (now - startTime) / duration);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = 'от ' + formatByn(start + (target - start) * eased);
      if (p < 1) {
        priceRaf = requestAnimationFrame(tick);
      } else {
        state.displayedPrice = target;
      }
    }
    priceRaf = requestAnimationFrame(tick);
  }

  function animateTextValue(el) {
    if (!el || prefersReducedMotion()) return;
    var finalText = el.getAttribute('data-final-text') || el.textContent.trim();
    el.setAttribute('data-final-text', finalText);
    var m = finalText.match(/^([^0-9]*)([\d\s]+)(.*)$/);
    if (!m) return;
    var target = parseInt(m[2].replace(/\s+/g, ''), 10);
    if (!target || isNaN(target)) return;

    if (window.gsap) {
      var obj = { val: 0 };
      window.gsap.to(obj, {
        val: target,
        duration: 0.7,
        ease: 'power2.out',
        onUpdate: function () {
          el.textContent = m[1] + Math.round(obj.val) + m[3];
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
      var max = document.documentElement.scrollHeight - window.innerHeight;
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

      document.querySelectorAll('a[href^="#"]').forEach(function (a) {
        a.addEventListener('click', function (e) {
          var id = a.getAttribute('href');
          if (!id || id === '#') return;
          var target = document.querySelector(id);
          if (target) {
            e.preventDefault();
            lenisInstance.scrollTo(target, { offset: -74 });
          }
        });
      });
    }
  }

  function initMobileMenu() {
    var btn = document.getElementById('menu-toggle');
    var drawer = document.getElementById('mobile-drawer');
    if (!btn || !drawer) return;
    btn.addEventListener('click', function () {
      var open = drawer.hidden;
      drawer.hidden = !open;
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    drawer.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        drawer.hidden = true;
        btn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  function scrollToLeadWithText(text) {
    var input = document.getElementById('lead-service');
    var sec = document.getElementById('lead-form-section');
    if (input) input.value = text;
    if (sec) {
      if (lenisInstance) {
        lenisInstance.scrollTo(sec, { offset: -74 });
      } else {
        sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
    setTimeout(function () {
      var nameEl = document.getElementById('lead-name');
      if (nameEl) nameEl.focus();
    }, 450);
  }

  function renderDepartments(withAnim) {
    var tabsEl = document.getElementById('dept-tabs');
    var panelEl = document.getElementById('dept-panel');
    if (!tabsEl || !panelEl || !depts.length) return;

    tabsEl.innerHTML = '';
    var current = depts[0];
    depts.forEach(function (d) {
      if (d.id === state.deptId) current = d;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dept-tab' + (d.id === state.deptId ? ' is-active' : '');
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', d.id === state.deptId ? 'true' : 'false');
      btn.innerHTML = '<span>' + d.code + '</span><strong>' + d.tab + '</strong>';
      btn.addEventListener('click', function () {
        if (state.deptId === d.id) return;
        state.deptId = d.id;
        renderDepartments(true);
      });
      tabsEl.appendChild(btn);
    });

    panelEl.innerHTML =
      '<div class="dept-panel-head">' +
      '<span class="mono-tag">' + current.code + ' · В НАЛИЧИИ В ЖАБИНКЕ</span>' +
      '<h3>' + current.title + '</h3>' +
      '<p>' + current.lead + '</p>' +
      '</div>' +
      '<div class="sku-list" id="sku-list"></div>';

    var listEl = document.getElementById('sku-list');
    current.items.forEach(function (item) {
      var row = document.createElement('div');
      row.className = 'sku-row';
      row.innerHTML =
        '<div class="sku-info"><strong>' + item.name + '</strong><span>' + item.meta + '</span></div>' +
        '<div class="sku-right"><span class="sku-price">от ' + item.price + ' BYN / ' + item.unit + '</span>' +
        '<button type="button" class="sku-pick-btn">В заявку</button></div>';
      row.querySelector('.sku-pick-btn').addEventListener('click', function () {
        scrollToLeadWithText(item.name + ' (от ' + item.price + ' BYN / ' + item.unit + ')');
      });
      listEl.appendChild(row);
    });

    if (withAnim && window.gsap && !prefersReducedMotion()) {
      window.gsap.fromTo(panelEl, { opacity: 0.4, y: 12 }, { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out', clearProps: 'all' });
    }
  }

  function renderEstimator() {
    var presetsWrap = document.getElementById('calc-presets');
    var scalesWrap = document.getElementById('calc-scales');
    var delWrap = document.getElementById('calc-deliveries');
    var extrasWrap = document.getElementById('calc-extras');
    if (!presetsWrap || !scalesWrap || !delWrap || !extrasWrap) return;

    var curPreset = est.presets.find(function (p) { return p.id === state.presetId; }) || est.presets[0];
    var curScale = est.scales.find(function (s) { return s.id === state.scaleId; }) || est.scales[0];
    var curDelivery = est.deliveries.find(function (d) { return d.id === state.deliveryId; }) || est.deliveries[0];

    presetsWrap.innerHTML = '';
    est.presets.forEach(function (p) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'calc-btn' + (p.id === state.presetId ? ' is-active' : '');
      btn.innerHTML = '<strong>' + p.label + '</strong><span>база от ' + p.base + ' BYN</span>';
      btn.addEventListener('click', function () {
        state.presetId = p.id;
        renderEstimator();
      });
      presetsWrap.appendChild(btn);
    });

    scalesWrap.innerHTML = '';
    est.scales.forEach(function (s) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'calc-btn' + (s.id === state.scaleId ? ' is-active' : '');
      btn.innerHTML = '<strong>' + s.label + '</strong>';
      btn.addEventListener('click', function () {
        state.scaleId = s.id;
        renderEstimator();
      });
      scalesWrap.appendChild(btn);
    });

    delWrap.innerHTML = '';
    est.deliveries.forEach(function (d) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'calc-btn' + (d.id === state.deliveryId ? ' is-active' : '');
      btn.innerHTML = '<strong>' + d.label + '</strong><span>' + (d.fee === 0 ? '0 BYN' : '+' + d.fee + ' BYN') + '</span>';
      btn.addEventListener('click', function () {
        state.deliveryId = d.id;
        renderEstimator();
      });
      delWrap.appendChild(btn);
    });

    extrasWrap.innerHTML = '';
    var extrasSum = 0;
    est.extras.forEach(function (ex) {
      var checked = state.extraIds.indexOf(ex.id) !== -1;
      if (checked) extrasSum += ex.fee;
      var label = document.createElement('label');
      label.className = 'extra-label';
      label.innerHTML =
        '<span class="extra-left"><input type="checkbox" ' + (checked ? 'checked' : '') + ' /><span>' + ex.label + '</span></span>' +
        '<span class="extra-fee">+' + ex.fee + ' BYN</span>';
      label.querySelector('input').addEventListener('change', function (e) {
        if (e.target.checked) {
          if (state.extraIds.indexOf(ex.id) === -1) state.extraIds.push(ex.id);
        } else {
          state.extraIds = state.extraIds.filter(function (id) { return id !== ex.id; });
        }
        renderEstimator();
      });
      extrasWrap.appendChild(label);
    });

    var total = curPreset.base * curScale.mult + curDelivery.fee + extrasSum;
    document.getElementById('summary-title').textContent = curPreset.label + ' · ' + curScale.label;
    document.getElementById('summary-desc').textContent = curPreset.desc;
    document.getElementById('summary-delivery').textContent = curDelivery.label;
    animatePrice(document.getElementById('summary-price'), total);
  }

  function renderProcessAndReviews() {
    var pGrid = document.getElementById('process-grid');
    if (pGrid) {
      pGrid.innerHTML = '';
      (cfg.steps || []).forEach(function (s) {
        var el = document.createElement('article');
        el.className = 'process-step';
        el.innerHTML = '<span class="step-num">' + s.num + '</span><h3>' + s.title + '</h3><p>' + s.text + '</p>';
        pGrid.appendChild(el);
      });
    }
    var rGrid = document.getElementById('reviews-grid');
    if (rGrid) {
      rGrid.innerHTML = '';
      (cfg.reviews || []).forEach(function (r) {
        var el = document.createElement('article');
        el.className = 'review-card';
        el.innerHTML = '<p>«' + r.text + '»</p><div class="review-author"><strong>' + r.author + '</strong><span>' + r.tag + '</span></div>';
        rGrid.appendChild(el);
      });
    }
  }

  function formatRbPhone(rawValue) {
    var digits = String(rawValue || '').replace(/\D/g, '');
    if (!digits) return '';
    if (digits.indexOf('80') === 0 && digits.length >= 10) digits = '375' + digits.slice(2);
    else if (digits.indexOf('375') !== 0 && digits !== '3' && digits !== '37' && digits !== '8') digits = '375' + digits;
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

  function isValidRbPhone(val) {
    return /^375\d{9}$/.test(String(val || '').replace(/\D/g, ''));
  }

  function initPhoneMasks() {
    document.querySelectorAll('[data-phone-rb]').forEach(function (input) {
      input.addEventListener('focus', function () { if (!input.value) input.value = '+375 ('; });
      input.addEventListener('blur', function () { if (input.value.replace(/\D/g, '').length <= 3) input.value = ''; });
      input.addEventListener('input', function () { input.value = formatRbPhone(input.value); });
    });
  }

  function initPrivacyModal() {
    var modal = document.getElementById('privacy-modal');
    if (!modal) return;
    function openM() {
      modal.hidden = false;
      document.body.style.overflow = 'hidden';
      if (lenisInstance) lenisInstance.stop();
      if (window.gsap && !prefersReducedMotion()) {
        window.gsap.fromTo('.ws-modal-dialog', { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.3, ease: 'power3.out', clearProps: 'all' });
      }
    }
    function closeM() {
      modal.hidden = true;
      document.body.style.overflow = '';
      if (lenisInstance) lenisInstance.start();
    }
    document.querySelectorAll('[data-open-privacy]').forEach(function (b) { b.addEventListener('click', openM); });
    modal.querySelectorAll('[data-close-privacy]').forEach(function (b) { b.addEventListener('click', closeM); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !modal.hidden) closeM(); });
  }

  function initLeadForm() {
    var form = document.getElementById('lead-form');
    if (!form) return;
    var statusEl = document.getElementById('lead-form-status');
    var isDemo = typeof cfg.demoMode === 'boolean' ? cfg.demoMode : true;

    function setSt(txt, cls) {
      statusEl.textContent = txt;
      statusEl.className = 'ws-form-status' + (cls ? ' is-' + cls : '');
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var hp = form.querySelector('[name="website"]');
      if (hp && hp.value.trim()) return;
      var nameIn = form.querySelector('[name="name"]');
      var phoneIn = form.querySelector('[name="phone"]');
      var consIn = form.querySelector('[name="consent"]');

      if (!nameIn || nameIn.value.trim().length < 2) {
        setSt('Укажите ваше имя (минимум 2 символа).', 'error');
        if (nameIn) nameIn.focus();
        return;
      }
      if (!phoneIn || !isValidRbPhone(phoneIn.value)) {
        setSt('Введите корректный номер РБ в формате +375 (XX) XXX-XX-XX.', 'error');
        if (phoneIn) phoneIn.focus();
        return;
      }
      if (consIn && !consIn.checked) {
        setSt('Подтвердите согласие на обработку персональных данных (Закон РБ № 99-З).', 'error');
        consIn.focus();
        return;
      }
      if (isDemo) {
        setSt('Демо-режим: заявка успешно проверена! В продакшен-версии она отправится менеджеру магазина.', 'success');
        form.reset();
      }
    });
  }

  function initInteractiveSpotlightAndMagnetics() {
    if (prefersReducedMotion()) return;
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return;

    document.querySelectorAll('.spotlight-card').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        card.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });

    if (window.gsap) {
      document.querySelectorAll('.btn-magnetic').forEach(function (btn) {
        btn.addEventListener('pointermove', function (e) {
          var r = btn.getBoundingClientRect();
          window.gsap.to(btn, {
            x: (e.clientX - r.left - r.width / 2) * 0.16,
            y: (e.clientY - r.top - r.height / 2) * 0.22,
            duration: 0.25,
            ease: 'power2.out'
          });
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
      .from('.hero-meta-bar .mono-tag', { y: -12, opacity: 0, duration: 0.55, clearProps: 'all' })
      .from('.meta-line', { scaleX: 0, transformOrigin: 'left center', duration: 0.8, clearProps: 'all' }, '-=0.4')
      .from('.hero-title', { y: 40, opacity: 0, duration: 0.85, clearProps: 'all' }, '-=0.6')
      .from('.hero-copy > *', { y: 24, opacity: 0, duration: 0.65, stagger: 0.1, clearProps: 'all' }, '-=0.55')
      .from('.hero-frame', { clipPath: 'inset(100% 0% 0% 0%)', opacity: 0, duration: 0.95, ease: 'power4.inOut', clearProps: 'all' }, '-=0.7')
      .from('.hero-visual-svg', { scale: 1.08, duration: 1.0, ease: 'power3.out', clearProps: 'transform' }, '-=0.85');

    document.querySelectorAll('.kpi-num').forEach(animateTextValue);

    var marqueeTrack = document.querySelector('.marquee-track');
    var marqueeTween = null;
    if (marqueeTrack) {
      marqueeTrack.style.animation = 'none';
      marqueeTween = gsap.to(marqueeTrack, { xPercent: -50, duration: 28, ease: 'none', repeat: -1 });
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
      var eye = sec.querySelector('.eyebrow-mono');
      var title = sec.querySelector('.section-title');
      var lead = sec.querySelector('.section-lead');
      var tl = gsap.timeline({
        scrollTrigger: { trigger: sec, start: 'top 86%', toggleActions: 'play none none reverse' }
      });
      if (eye) tl.from(eye, { x: -24, opacity: 0, duration: 0.45, clearProps: 'all' });
      if (title) tl.from(title, { y: 34, opacity: 0, duration: 0.65, clearProps: 'all' }, '-=0.3');
      if (lead) tl.from(lead, { y: 20, opacity: 0, duration: 0.55, clearProps: 'all' }, '-=0.4');
    });

    gsap.fromTo('#process-line-fill', { scaleX: 0 }, {
      scaleX: 1,
      ease: 'none',
      scrollTrigger: { trigger: '#process-track', start: 'top 82%', end: 'bottom 45%', scrub: true }
    });
    gsap.from('.process-step', {
      y: 34,
      opacity: 0,
      duration: 0.6,
      stagger: 0.1,
      clearProps: 'all',
      scrollTrigger: { trigger: '#process-track', start: 'top 86%', toggleActions: 'play none none reverse' }
    });
    gsap.from('.review-card', {
      y: 36,
      opacity: 0,
      duration: 0.65,
      stagger: 0.12,
      clearProps: 'all',
      scrollTrigger: { trigger: '#reviews-grid', start: 'top 86%', toggleActions: 'play none none reverse' }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initScrollProgress();
    initSmoothScroll();
    initMobileMenu();
    renderDepartments(false);
    renderEstimator();
    renderProcessAndReviews();
    var applyBtn = document.getElementById('apply-calc-btn');
    if (applyBtn) {
      applyBtn.addEventListener('click', function () {
        var title = document.getElementById('summary-title').textContent;
        var price = document.getElementById('summary-price').textContent;
        var del = document.getElementById('summary-delivery').textContent;
        scrollToLeadWithText(title + ' | ' + del + ' | ' + price);
      });
    }
    initPhoneMasks();
    initPrivacyModal();
    initLeadForm();
    initInteractiveSpotlightAndMagnetics();
    initMotion();
  });
})();

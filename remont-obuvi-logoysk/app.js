(function () {
  'use strict';

  var cfg = window.SITE_CONFIG || {};
  var est = cfg.estimator || { tabs: [], materials: [], pairs: [] };

  var state = {
    tabId: (est.tabs[0] && est.tabs[0].id) || 'heels',
    itemIndex: 0,
    matId: (est.materials[0] && est.materials[0].id) || 'standard',
    pairId: (est.pairs[0] && est.pairs[0].id) || 'one',
    displayedPrice: (est.tabs[0] && est.tabs[0].items[0] && est.tabs[0].items[0].price) || 20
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
      el.textContent = formatByn(target);
      return;
    }

    var start = state.displayedPrice;
    var startTime = null;
    var duration = 420;

    function tick(now) {
      if (!startTime) startTime = now;
      var p = Math.min(1, (now - startTime) / duration);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = formatByn(start + (target - start) * eased);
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

  function renderEstimator(withAnim) {
    var tabsEl = document.getElementById('est-tabs');
    var itemsEl = document.getElementById('est-items');
    var matEl = document.getElementById('est-materials');
    var pairEl = document.getElementById('est-pairs');
    if (!tabsEl || !itemsEl || !matEl || !pairEl) return;

    var curTab = est.tabs.find(function (t) { return t.id === state.tabId; }) || est.tabs[0];
    var curItem = curTab.items[state.itemIndex] || curTab.items[0];
    var curMat = est.materials.find(function (m) { return m.id === state.matId; }) || est.materials[0];
    var curPair = est.pairs.find(function (p) { return p.id === state.pairId; }) || est.pairs[0];

    tabsEl.innerHTML = '';
    est.tabs.forEach(function (t) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'est-tab' + (t.id === state.tabId ? ' is-active' : '');
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', t.id === state.tabId ? 'true' : 'false');
      btn.innerHTML = '<span>' + t.code + '</span><strong>' + t.tab + '</strong>';
      btn.addEventListener('click', function () {
        if (state.tabId === t.id) return;
        state.tabId = t.id;
        state.itemIndex = 0;
        renderEstimator(true);
      });
      tabsEl.appendChild(btn);
    });

    document.getElementById('est-code').textContent = curTab.code;
    document.getElementById('est-desc').textContent = curTab.desc;

    itemsEl.innerHTML = '';
    curTab.items.forEach(function (it, idx) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'est-item-btn' + (idx === state.itemIndex ? ' is-active' : '');
      btn.innerHTML =
        '<strong>' + it.name + '</strong>' +
        '<span class="est-item-meta"><b>' + it.price + ' BYN</b><small>' + it.time + '</small></span>';
      btn.addEventListener('click', function () {
        state.itemIndex = idx;
        renderEstimator(false);
      });
      itemsEl.appendChild(btn);
    });

    matEl.innerHTML = '';
    est.materials.forEach(function (m) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'opt-btn' + (m.id === state.matId ? ' is-active' : '');
      btn.innerHTML = '<strong>' + m.label + '</strong><span>' + (m.add ? '+' + m.add + ' BYN' : 'в базе') + '</span>';
      btn.addEventListener('click', function () {
        state.matId = m.id;
        renderEstimator(false);
      });
      matEl.appendChild(btn);
    });

    pairEl.innerHTML = '';
    est.pairs.forEach(function (p) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'opt-btn' + (p.id === state.pairId ? ' is-active' : '');
      btn.innerHTML = '<strong>' + p.label + '</strong><span>' + (p.mult > 1 ? 'скидка 5% на вторую' : 'стандарт') + '</span>';
      btn.addEventListener('click', function () {
        state.pairId = p.id;
        renderEstimator(false);
      });
      pairEl.appendChild(btn);
    });

    var total = (curItem.price + curMat.add) * curPair.mult;
    document.getElementById('summary-title').textContent = curItem.name;
    document.getElementById('summary-note').textContent = curMat.label + ' · ' + curPair.label;
    document.getElementById('summary-time').textContent = curItem.time;
    animatePrice(document.getElementById('summary-price'), total);

    if (withAnim && window.gsap && !prefersReducedMotion()) {
      window.gsap.fromTo('.est-panel', { opacity: 0.45, y: 10 }, { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out', clearProps: 'all' });
    }
  }

  function renderCraftAndReviews() {
    var cGrid = document.getElementById('craft-grid');
    if (cGrid) {
      cGrid.innerHTML = '';
      (cfg.craftBadges || []).forEach(function (b) {
        var el = document.createElement('article');
        el.className = 'craft-step';
        el.innerHTML = '<span class="craft-num">' + b.num + '</span><h3>' + b.title + '</h3><p>' + b.text + '</p>';
        cGrid.appendChild(el);
      });
    }
    var rGrid = document.getElementById('reviews-grid');
    if (rGrid) {
      rGrid.innerHTML = '';
      (cfg.reviews || []).forEach(function (r) {
        var el = document.createElement('article');
        el.className = 'review-card';
        el.innerHTML = '<p>«' + r.text + '»</p><div class="review-author"><strong>' + r.author + '</strong><span>' + r.place + '</span></div>';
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
        setSt('Демо-режим: заявка успешно проверена! В продакшен-версии она отправится мастеру.', 'success');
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
      .from('.hero-eyebrow-row .gold-tag', { y: -12, opacity: 0, duration: 0.5, clearProps: 'all' })
      .from('.stitch-rule', { scaleX: 0, transformOrigin: 'left center', duration: 0.85, clearProps: 'all' }, '-=0.35')
      .from('.hero-title', { y: 38, opacity: 0, duration: 0.85, clearProps: 'all' }, '-=0.6')
      .from('.hero-copy > *', { y: 24, opacity: 0, duration: 0.65, stagger: 0.1, clearProps: 'all' }, '-=0.55')
      .from('.cobbler-bench-card', { clipPath: 'inset(100% 0% 0% 0%)', opacity: 0, duration: 0.95, ease: 'power4.inOut', clearProps: 'all' }, '-=0.7')
      .from('.cobbler-visual-svg', { scale: 1.08, duration: 1.0, ease: 'power3.out', clearProps: 'transform' }, '-=0.85');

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
      var eye = sec.querySelector('.gold-tag');
      var title = sec.querySelector('.section-title');
      var lead = sec.querySelector('.section-lead');
      var tl = gsap.timeline({
        scrollTrigger: { trigger: sec, start: 'top 86%', toggleActions: 'play none none reverse' }
      });
      if (eye) tl.from(eye, { x: -20, opacity: 0, duration: 0.45, clearProps: 'all' });
      if (title) tl.from(title, { y: 32, opacity: 0, duration: 0.65, clearProps: 'all' }, '-=0.3');
      if (lead) tl.from(lead, { y: 18, opacity: 0, duration: 0.55, clearProps: 'all' }, '-=0.4');
    });

    gsap.fromTo('#process-line-fill', { scaleX: 0 }, {
      scaleX: 1,
      ease: 'none',
      scrollTrigger: { trigger: '#process-track', start: 'top 82%', end: 'bottom 45%', scrub: true }
    });
    gsap.from('.craft-step', {
      y: 34,
      opacity: 0,
      duration: 0.6,
      stagger: 0.1,
      clearProps: 'all',
      scrollTrigger: { trigger: '#process-track', start: 'top 86%', toggleActions: 'play none none reverse' }
    });
    gsap.from('.review-card', {
      y: 34,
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
    renderEstimator(false);
    renderCraftAndReviews();
    var applyBtn = document.getElementById('apply-calc-btn');
    if (applyBtn) {
      applyBtn.addEventListener('click', function () {
        var title = document.getElementById('summary-title').textContent;
        var price = document.getElementById('summary-price').textContent;
        var time = document.getElementById('summary-time').textContent;
        var input = document.getElementById('lead-service');
        var sec = document.getElementById('lead-form-section');
        if (input) input.value = title + ' (' + price + ', ' + time + ')';
        if (sec) {
          if (lenisInstance) lenisInstance.scrollTo(sec, { offset: -74 });
          else sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        setTimeout(function () {
          var n = document.getElementById('lead-name');
          if (n) n.focus();
        }, 450);
      });
    }
    initPhoneMasks();
    initPrivacyModal();
    initLeadForm();
    initInteractiveSpotlightAndMagnetics();
    initMotion();
  });
})();

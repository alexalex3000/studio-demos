(function () {
  'use strict';

  var cfg = window.SITE_CONFIG || {};
  var tabs = cfg.catalogTabs || [];
  var est = cfg.estimator || { packs: [], zones: [], addons: [] };

  var state = {
    tabId: (tabs[0] && tabs[0].id) || 'mixes',
    packId: (est.packs[0] && est.packs[0].id) || 'foundation',
    qty: (est.packs[0] && est.packs[0].defaultQty) || 40,
    zoneId: (est.zones[0] && est.zones[0].id) || 'pickup',
    addonIds: [],
    displayedTotal: 580
  };

  var lenisInstance = null;
  var priceRaf = null;

  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function formatByn(num) {
    return String(Math.round(num)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' BYN';
  }

  function animateTotal(el, target) {
    if (!el) return;
    if (priceRaf) cancelAnimationFrame(priceRaf);

    if (prefersReducedMotion()) {
      state.displayedTotal = target;
      el.textContent = formatByn(target);
      return;
    }

    var start = state.displayedTotal;
    var t0 = null;
    var duration = 380;

    function tick(now) {
      if (!t0) t0 = now;
      var p = Math.min(1, (now - t0) / duration);
      var eased = 1 - Math.pow(1 - p, 3);
      var current = start + (target - start) * eased;
      el.textContent = formatByn(current);
      if (p < 1) {
        priceRaf = requestAnimationFrame(tick);
      } else {
        state.displayedTotal = target;
      }
    }

    priceRaf = requestAnimationFrame(tick);
  }

  function animateTextValue(el) {
    if (!el || prefersReducedMotion() || !window.gsap) return;
    var finalText = el.getAttribute('data-final-text') || el.textContent.trim();
    el.setAttribute('data-final-text', finalText);
    var match = finalText.match(/^([^0-9]*)([\d\s]+)(.*)$/);
    if (!match) return;
    var rawNum = parseInt(match[2].replace(/\s+/g, ''), 10);
    if (isNaN(rawNum) || rawNum <= 0) return;

    var obj = { val: 0 };
    window.gsap.to(obj, {
      val: rawNum,
      duration: 0.7,
      ease: 'power2.out',
      onUpdate: function () {
        var f = String(Math.round(obj.val)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
        el.textContent = match[1] + f + match[3];
      },
      onComplete: function () {
        el.textContent = finalText;
      }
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
    return /^375\d{9}$/.test(digits);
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
      if (window.ScrollTrigger) lenisInstance.on('scroll', window.ScrollTrigger.update);
      window.gsap.ticker.add(function (time) { lenisInstance.raf(time * 1000); });
      window.gsap.ticker.lagSmoothing(0);

      document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
        anchor.addEventListener('click', function (e) {
          var id = anchor.getAttribute('href');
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
      var opened = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', opened ? 'false' : 'true');
      drawer.hidden = opened;
    });

    drawer.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        btn.setAttribute('aria-expanded', 'false');
        drawer.hidden = true;
      });
    });
  }

  function renderCatalog(animateSwitch) {
    var tabsWrap = document.getElementById('catalog-tabs');
    var rowsWrap = document.getElementById('catalog-rows');
    var codeEl = document.getElementById('catalog-code');
    var noteEl = document.getElementById('catalog-note');
    if (!tabsWrap || !rowsWrap) return;

    tabsWrap.innerHTML = '';
    tabs.forEach(function (tab) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'catalog-tab' + (tab.id === state.tabId ? ' is-active' : '');
      b.textContent = tab.label;
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', tab.id === state.tabId ? 'true' : 'false');
      b.addEventListener('click', function () {
        if (state.tabId === tab.id) return;
        state.tabId = tab.id;
        renderCatalog(true);
      });
      tabsWrap.appendChild(b);
    });

    var current = tabs.find(function (t) { return t.id === state.tabId; }) || tabs[0];
    if (!current) return;
    if (codeEl) codeEl.textContent = current.code;
    if (noteEl) noteEl.textContent = current.note;

    rowsWrap.innerHTML = '';
    current.items.forEach(function (item) {
      var row = document.createElement('div');
      row.className = 'catalog-row';

      var info = document.createElement('div');
      var title = document.createElement('span');
      title.className = 'catalog-item-title';
      title.textContent = item.name;
      var spec = document.createElement('span');
      spec.className = 'catalog-item-spec';
      spec.textContent = item.spec + ' · ' + item.stock;
      info.appendChild(title);
      info.appendChild(spec);

      var price = document.createElement('div');
      price.className = 'catalog-price';
      price.textContent = item.price.toFixed(2).replace('.00', '') + ' ' + item.unit;

      var pick = document.createElement('button');
      pick.type = 'button';
      pick.className = 'pick-btn';
      pick.textContent = '+ В заявку';
      pick.addEventListener('click', function () {
        var serviceInput = document.getElementById('lead-service');
        var formSec = document.getElementById('lead-form-section');
        if (serviceInput) {
          serviceInput.value = item.name + ' (' + item.price + ' ' + item.unit + ')';
        }
        if (formSec) {
          if (lenisInstance) lenisInstance.scrollTo(formSec, { offset: -74 });
          else formSec.scrollIntoView({ behavior: 'smooth' });
        }
      });

      row.appendChild(info);
      row.appendChild(price);
      row.appendChild(pick);
      rowsWrap.appendChild(row);
    });

    if (animateSwitch && window.gsap && !prefersReducedMotion()) {
      window.gsap.from('#catalog-rows .catalog-row', {
        y: 12,
        opacity: 0,
        duration: 0.35,
        stagger: 0.04,
        ease: 'power2.out',
        clearProps: 'all'
      });
    }
  }

  function getSelectedPack() {
    return est.packs.find(function (p) { return p.id === state.packId; }) || est.packs[0];
  }

  function getSelectedZone() {
    return est.zones.find(function (z) { return z.id === state.zoneId; }) || est.zones[0];
  }

  function updateEstimatorOutput() {
    var pack = getSelectedPack();
    var zone = getSelectedZone();
    if (!pack || !zone) return;

    var addonsSum = 0;
    var addonNames = [];
    est.addons.forEach(function (a) {
      if (state.addonIds.indexOf(a.id) !== -1) {
        addonsSum += a.price;
        addonNames.push(a.label);
      }
    });

    var total = Math.round(pack.baseRate * state.qty + zone.fee + addonsSum);

    var elPack = document.getElementById('ledger-pack');
    var elQty = document.getElementById('ledger-qty');
    var elZone = document.getElementById('ledger-zone');
    var elAddons = document.getElementById('ledger-addons');
    var elEta = document.getElementById('ledger-eta');
    var elTotal = document.getElementById('ledger-total');
    var elBadge = document.getElementById('calc-qty-badge');
    var elUnit = document.getElementById('calc-unit-label');

    if (elPack) elPack.textContent = pack.label;
    if (elQty) elQty.textContent = state.qty + ' ' + pack.unitLabel;
    if (elZone) elZone.textContent = zone.label + ' (' + zone.fee + ' BYN)';
    if (elAddons) elAddons.textContent = addonNames.length ? addonNames.join(', ') : 'Без доп. услуг';
    if (elEta) elEta.textContent = zone.eta;
    if (elBadge) elBadge.textContent = String(state.qty);
    if (elUnit) elUnit.textContent = pack.unitLabel;

    animateTotal(elTotal, total);
    return { pack: pack, zone: zone, addonNames: addonNames, total: total };
  }

  function renderEstimator() {
    var packsWrap = document.getElementById('calc-packs');
    var zonesWrap = document.getElementById('calc-zones');
    var addonsWrap = document.getElementById('calc-addons');
    var range = document.getElementById('calc-qty-range');
    if (!packsWrap || !zonesWrap || !addonsWrap) return;

    var activePack = getSelectedPack();
    if (range && activePack) {
      range.min = activePack.minQty;
      range.max = activePack.maxQty;
      range.step = activePack.step;
      range.value = state.qty;
    }

    packsWrap.innerHTML = '';
    est.packs.forEach(function (pack) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'calc-choice' + (pack.id === state.packId ? ' is-active' : '');
      var strong = document.createElement('strong');
      strong.textContent = pack.label;
      var span = document.createElement('span');
      span.textContent = pack.summary;
      btn.appendChild(strong);
      btn.appendChild(span);
      btn.addEventListener('click', function () {
        state.packId = pack.id;
        state.qty = pack.defaultQty;
        renderEstimator();
      });
      packsWrap.appendChild(btn);
    });

    zonesWrap.innerHTML = '';
    est.zones.forEach(function (zone) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'calc-choice' + (zone.id === state.zoneId ? ' is-active' : '');
      var strong = document.createElement('strong');
      strong.textContent = zone.label;
      var span = document.createElement('span');
      span.textContent = zone.fee === 0 ? '0 BYN · самовывоз' : '+' + zone.fee + ' BYN';
      btn.appendChild(strong);
      btn.appendChild(span);
      btn.addEventListener('click', function () {
        state.zoneId = zone.id;
        renderEstimator();
      });
      zonesWrap.appendChild(btn);
    });

    addonsWrap.innerHTML = '';
    est.addons.forEach(function (addon) {
      var lbl = document.createElement('label');
      lbl.className = 'addon-label';
      var left = document.createElement('span');
      left.className = 'addon-left';
      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = state.addonIds.indexOf(addon.id) !== -1;
      cb.addEventListener('change', function () {
        if (cb.checked) state.addonIds.push(addon.id);
        else state.addonIds = state.addonIds.filter(function (id) { return id !== addon.id; });
        updateEstimatorOutput();
      });
      var txt = document.createElement('span');
      txt.textContent = addon.label;
      left.appendChild(cb);
      left.appendChild(txt);

      var price = document.createElement('strong');
      price.textContent = '+' + addon.price + ' BYN';
      lbl.appendChild(left);
      lbl.appendChild(price);
      addonsWrap.appendChild(lbl);
    });

    updateEstimatorOutput();
  }

  function initEstimatorEvents() {
    var range = document.getElementById('calc-qty-range');
    var minus = document.getElementById('qty-minus');
    var plus = document.getElementById('qty-plus');
    var applyBtn = document.getElementById('apply-calc-btn');

    if (range) {
      range.addEventListener('input', function () {
        state.qty = Number(range.value);
        updateEstimatorOutput();
      });
    }
    if (minus) {
      minus.addEventListener('click', function () {
        var pack = getSelectedPack();
        state.qty = Math.max(pack.minQty, state.qty - pack.step);
        if (range) range.value = state.qty;
        updateEstimatorOutput();
      });
    }
    if (plus) {
      plus.addEventListener('click', function () {
        var pack = getSelectedPack();
        state.qty = Math.min(pack.maxQty, state.qty + pack.step);
        if (range) range.value = state.qty;
        updateEstimatorOutput();
      });
    }
    if (applyBtn) {
      applyBtn.addEventListener('click', function () {
        var summary = updateEstimatorOutput();
        var serviceInput = document.getElementById('lead-service');
        var formSec = document.getElementById('lead-form-section');
        if (serviceInput && summary) {
          serviceInput.value = summary.pack.label + ', ' + state.qty + ' ' + summary.pack.unitLabel +
            ', ' + summary.zone.label + ' (~' + formatByn(summary.total) + ')';
        }
        if (formSec) {
          if (lenisInstance) lenisInstance.scrollTo(formSec, { offset: -74 });
          else formSec.scrollIntoView({ behavior: 'smooth' });
        }
      });
    }
  }

  function renderFaqs() {
    var list = document.getElementById('faq-list');
    if (!list) return;
    list.innerHTML = '';
    (cfg.faqs || []).forEach(function (item, idx) {
      var art = document.createElement('article');
      art.className = 'faq-item' + (idx === 0 ? ' is-open' : '');
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'faq-btn';
      btn.setAttribute('aria-expanded', idx === 0 ? 'true' : 'false');
      btn.innerHTML = '<span>' + item.q + '</span><span>+</span>';
      var panel = document.createElement('div');
      panel.className = 'faq-panel';
      panel.textContent = item.a;
      btn.addEventListener('click', function () {
        var open = btn.getAttribute('aria-expanded') === 'true';
        btn.setAttribute('aria-expanded', open ? 'false' : 'true');
        art.classList.toggle('is-open', !open);
      });
      art.appendChild(btn);
      art.appendChild(panel);
      list.appendChild(art);
    });
  }

  function initFormsAndModal() {
    document.querySelectorAll('[data-phone-rb]').forEach(function (input) {
      input.addEventListener('focus', function () { if (!input.value) input.value = '+375 ('; });
      input.addEventListener('blur', function () {
        if (input.value.replace(/\D/g, '').length <= 3) input.value = '';
      });
      input.addEventListener('input', function () { input.value = formatRbPhone(input.value); });
    });

    var modal = document.getElementById('privacy-modal');
    if (modal) {
      function openModal() {
        modal.hidden = false;
        document.body.style.overflow = 'hidden';
        if (lenisInstance) lenisInstance.stop();
      }
      function closeModal() {
        modal.hidden = true;
        document.body.style.overflow = '';
        if (lenisInstance) lenisInstance.start();
      }
      document.querySelectorAll('[data-open-privacy]').forEach(function (b) { b.addEventListener('click', openModal); });
      modal.querySelectorAll('[data-close-privacy]').forEach(function (b) { b.addEventListener('click', closeModal); });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && !modal.hidden) closeModal();
      });
    }

    var form = document.getElementById('lead-form');
    var statusEl = document.getElementById('lead-form-status');
    if (!form) return;

    function setStatus(txt, type) {
      if (!statusEl) return;
      statusEl.textContent = txt;
      statusEl.className = 'ws-form-status' + (type ? ' is-' + type : '');
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var honeypot = form.querySelector('[name="website"]');
      if (honeypot && honeypot.value.trim()) return;

      var nameEl = form.querySelector('[name="name"]');
      var phoneEl = form.querySelector('[name="phone"]');
      var consentEl = form.querySelector('[name="consent"]');

      if (!nameEl || nameEl.value.trim().length < 2) {
        setStatus('Укажите ваше имя (минимум 2 символа).', 'error');
        if (nameEl) nameEl.focus();
        return;
      }
      if (!phoneEl || !isValidRbPhone(phoneEl.value)) {
        setStatus('Введите корректный номер РБ в формате +375 (XX) XXX-XX-XX.', 'error');
        phoneEl.focus();
        return;
      }
      if (consentEl && !consentEl.checked) {
        setStatus('Подтвердите согласие на обработку персональных данных (Закон РБ № 99-З).', 'error');
        consentEl.focus();
        return;
      }

      setStatus(
        'Демо-режим: заявка для «ТД Мельница» успешно проверена! В рабочей версии сайта она уходит менеджеру склада.',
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
      document.querySelectorAll('.btn-magnetic').forEach(function (btn) {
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
      .from('.hero-meta-grid > span:first-child', { y: -14, opacity: 0, duration: 0.55, clearProps: 'all' })
      .from('.meta-line', { scaleX: 0, transformOrigin: 'left center', duration: 0.8, clearProps: 'all' }, '-=0.4')
      .from('.hero-title', { y: 40, opacity: 0, duration: 0.85, clearProps: 'all' }, '-=0.6')
      .from('.hero-left > *', { y: 26, opacity: 0, duration: 0.65, stagger: 0.1, clearProps: 'all' }, '-=0.55')
      .from('.hero-frame', {
        clipPath: 'inset(100% 0% 0% 0%)',
        opacity: 0,
        duration: 0.95,
        ease: 'power4.inOut',
        clearProps: 'all'
      }, '-=0.75')
      .from('.hero-blueprint', { scale: 1.12, duration: 1.1, ease: 'power3.out', clearProps: 'transform' }, '-=0.95');

    document.querySelectorAll('.sig-num').forEach(animateTextValue);

    var marqueeTrack = document.querySelector('.marquee-track');
    var marqueeTween = null;
    if (marqueeTrack) {
      marqueeTrack.style.animation = 'none';
      marqueeTween = gsap.to(marqueeTrack, { xPercent: -50, duration: 24, ease: 'none', repeat: -1 });
    }

    if (!ST) return;

    gsap.to('.hero-blueprint', {
      scale: 1.06,
      ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
    });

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
      var lead = sec.querySelector('.section-lead, .contact-lead');
      var tl = gsap.timeline({
        scrollTrigger: { trigger: sec, start: 'top 86%', toggleActions: 'play none none reverse' }
      });
      if (eye) tl.from(eye, { x: -24, opacity: 0, duration: 0.45, ease: 'power3.out', clearProps: 'all' });
      if (title) tl.from(title, { y: 36, opacity: 0, duration: 0.7, ease: 'power3.out', clearProps: 'all' }, '-=0.3');
      if (lead) tl.from(lead, { y: 20, opacity: 0, duration: 0.55, ease: 'power3.out', clearProps: 'all' }, '-=0.4');
    });

    gsap.from('.aside-photo', {
      clipPath: 'inset(0% 100% 0% 0%)',
      opacity: 0,
      duration: 0.95,
      ease: 'power4.inOut',
      clearProps: 'all',
      scrollTrigger: { trigger: '.aside-photo', start: 'top 88%', toggleActions: 'play none none reverse' }
    });

    gsap.from('.calc-ledger', {
      x: 36,
      opacity: 0,
      duration: 0.75,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.calc-ledger', start: 'top 88%', toggleActions: 'play none none reverse' }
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
    renderEstimator();
    initEstimatorEvents();
    renderFaqs();
    initFormsAndModal();
    initSpotlightAndMagnetics();
    initMotion();
  });
})();

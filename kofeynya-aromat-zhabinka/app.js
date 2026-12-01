(function () {
  'use strict';

  var MENU_ITEMS = [
    {
      id: 'flat-white',
      category: 'coffee',
      name: 'Флэт-уайт на двойном эспрессо',
      desc: 'Насыщенная арабика Бразилия Серрадо с тонкой бархатной пенкой.',
      sizes: [
        { label: '220 мл', price: 5.50 },
        { label: '300 мл', price: 6.50 }
      ],
      hasMilk: true
    },
    {
      id: 'raf-halva',
      category: 'coffee',
      name: 'Сливочный раф с подсолнечной халвой',
      desc: 'Тёплый десертный напиток на сливках 10% с лёгкой ореховой сладостью.',
      sizes: [
        { label: '250 мл', price: 6.80 },
        { label: '350 мл', price: 8.20 }
      ],
      hasMilk: true
    },
    {
      id: 'cappuccino-caramel',
      category: 'coffee',
      name: 'Капучино с солёной карамелью',
      desc: 'Домашняя карамель с морской солью и сбалансированный эспрессо.',
      sizes: [
        { label: '250 мл', price: 5.90 },
        { label: '350 мл', price: 7.20 }
      ],
      hasMilk: true
    },
    {
      id: 'espresso-tonic',
      category: 'coffee',
      name: 'Эспрессо-тоник с грейпфрутом',
      desc: 'Бодрящий цитрусовый напиток со льдом и свежей цедрой.',
      sizes: [
        { label: '300 мл', price: 6.50 }
      ],
      hasMilk: false
    },
    {
      id: 'croissant-almond',
      category: 'pastry',
      name: 'Миндальный круассан на сливочном масле',
      desc: 'Хрустящее слоёное тесто, франжипан и обжаренные лепестки миндаля.',
      sizes: [
        { label: '115 г', price: 5.80 }
      ],
      hasMilk: false
    },
    {
      id: 'cinnabon-cream',
      category: 'pastry',
      name: 'Булочка с корицей и сливочным кремом',
      desc: 'Тёплая сдоба из утренней печи с творожно-сливочной глазурью.',
      sizes: [
        { label: '140 г', price: 5.20 }
      ],
      hasMilk: false
    },
    {
      id: 'medovik-slice',
      category: 'pastry',
      name: 'Домашний медовик со сметанным кремом',
      desc: 'Тонкие медовые коржи и лёгкая кислинка густой сметаны.',
      sizes: [
        { label: '150 г', price: 6.90 }
      ],
      hasMilk: false
    },
    {
      id: 'syrniki-berry',
      category: 'breakfast',
      name: 'Творожные сырники с ягодным соусом',
      desc: 'Три румяных сырника, сметана и протёртая чёрная смородина.',
      sizes: [
        { label: '220 г', price: 9.50 }
      ],
      hasMilk: false
    },
    {
      id: 'croissant-salmon',
      category: 'breakfast',
      name: 'Завтрак-круассан со слабосолёной форелью',
      desc: 'Творожный сыр, свежий огурец, рукола и ломтики форели.',
      sizes: [
        { label: '190 г', price: 11.40 }
      ],
      hasMilk: false
    },
    {
      id: 'oatmeal-pear',
      category: 'breakfast',
      name: 'Овсяная каша на молоке с карамельной грушей',
      desc: 'Томлёная овсянка с грецким орехом и корицей.',
      sizes: [
        { label: '280 г', price: 7.40 }
      ],
      hasMilk: true
    }
  ];

  var state = {
    category: 'coffee',
    selectedSizes: {},
    milkLabel: 'Классическое',
    milkExtra: 0,
    cart: {},
    displayedTotal: 0
  };

  var priceRaf = null;
  var lenisInstance = null;

  MENU_ITEMS.forEach(function (item) {
    state.selectedSizes[item.id] = 0;
  });

  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function formatByn(value) {
    return value.toFixed(2) + ' BYN';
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
    var startTime = null;
    var duration = 360;
    function tick(now) {
      if (!startTime) startTime = now;
      var progress = Math.min(1, (now - startTime) / duration);
      var eased = 1 - Math.pow(1 - progress, 3);
      var cur = start + (target - start) * eased;
      el.textContent = formatByn(cur);
      if (progress < 1) {
        priceRaf = requestAnimationFrame(tick);
      } else {
        state.displayedTotal = target;
        el.textContent = formatByn(target);
      }
    }
    priceRaf = requestAnimationFrame(tick);
  }

  function animateTextValue(el) {
    if (!el || prefersReducedMotion() || !window.gsap) return;
    var finalText = el.getAttribute('data-final-text') || el.textContent.trim();
    el.setAttribute('data-final-text', finalText);
    var match = finalText.match(/^([^0-9]*)(\d+(?:[.,]\d+)?)(.*)$/);
    if (!match) return;
    var target = parseFloat(match[2].replace(',', '.'));
    if (isNaN(target) || target <= 0) return;
    var decimals = match[2].indexOf('.') !== -1 ? match[2].split('.')[1].length : 0;
    var obj = { val: 0 };
    window.gsap.to(obj, {
      val: target,
      duration: 0.75,
      ease: 'power2.out',
      onUpdate: function () {
        el.textContent = match[1] + (decimals ? obj.val.toFixed(decimals) : Math.round(obj.val)) + match[3];
      },
      onComplete: function () {
        el.textContent = finalText;
      }
    });
  }

  function renderMenu(animateSwitch) {
    var board = document.getElementById('menu-board');
    if (!board) return;

    var visible = MENU_ITEMS.filter(function (item) {
      return item.category === state.category;
    });

    board.innerHTML = '';

    visible.forEach(function (item) {
      var sizeIdx = state.selectedSizes[item.id] || 0;
      var activeSize = item.sizes[sizeIdx] || item.sizes[0];
      var unitPrice = activeSize.price + (item.hasMilk ? state.milkExtra : 0);

      var card = document.createElement('article');
      card.className = 'menu-item spotlight-card';

      var info = document.createElement('div');
      info.className = 'menu-item-info';
      info.innerHTML =
        '<h3>' + item.name + '</h3>' +
        '<p>' + item.desc + '</p>' +
        '<span class="menu-item-meta">' +
        (item.hasMilk ? 'Доступно растительное и безлактозное молоко' : 'Свежая подача в кофейне или с собой') +
        '</span>';

      var controls = document.createElement('div');
      controls.className = 'menu-item-controls';

      var pills = document.createElement('div');
      pills.className = 'size-pills';
      item.sizes.forEach(function (sz, idx) {
        var pill = document.createElement('button');
        pill.type = 'button';
        pill.className = 'size-pill' + (idx === sizeIdx ? ' is-active' : '');
        pill.textContent = sz.label;
        pill.addEventListener('click', function () {
          state.selectedSizes[item.id] = idx;
          renderMenu(false);
        });
        pills.appendChild(pill);
      });

      var priceRow = document.createElement('div');
      priceRow.className = 'price-add-row';

      var priceEl = document.createElement('span');
      priceEl.className = 'menu-price';
      priceEl.textContent = formatByn(unitPrice);

      var addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'add-item-btn';
      addBtn.textContent = '+ Добавить';
      addBtn.addEventListener('click', function () {
        addToCart(item, activeSize);
      });

      priceRow.appendChild(priceEl);
      priceRow.appendChild(addBtn);

      controls.appendChild(pills);
      controls.appendChild(priceRow);

      card.appendChild(info);
      card.appendChild(controls);
      board.appendChild(card);
    });

    bindSpotlight();

    if (animateSwitch && window.gsap && !prefersReducedMotion()) {
      window.gsap.fromTo(
        board.querySelectorAll('.menu-item'),
        { y: 16, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.38, stagger: 0.06, ease: 'power3.out', clearProps: 'all' }
      );
    }
  }

  function addToCart(item, sizeObj) {
    var key = item.id + '__' + sizeObj.label;
    if (!state.cart[key]) {
      state.cart[key] = {
        key: key,
        name: item.name,
        size: sizeObj.label,
        basePrice: sizeObj.price,
        hasMilk: item.hasMilk,
        qty: 0
      };
    }
    state.cart[key].qty += 1;
    renderCart();
  }

  function renderCart() {
    var listEl = document.getElementById('ticket-list');
    var countEl = document.getElementById('ticket-count');
    var totalEl = document.getElementById('ticket-total');
    if (!listEl || !countEl || !totalEl) return;

    var entries = Object.keys(state.cart).map(function (k) {
      return state.cart[k];
    }).filter(function (entry) {
      return entry.qty > 0;
    });

    listEl.innerHTML = '';
    if (!entries.length) {
      listEl.innerHTML = '<li class="ticket-empty">Выберите напиток или выпечку слева, чтобы рассчитать заказ.</li>';
      countEl.textContent = '0 шт.';
      animateTotal(totalEl, 0);
      return;
    }

    var totalQty = 0;
    var totalSum = 0;

    entries.forEach(function (entry) {
      var unit = entry.basePrice + (entry.hasMilk ? state.milkExtra : 0);
      var lineSum = unit * entry.qty;
      totalQty += entry.qty;
      totalSum += lineSum;

      var li = document.createElement('li');
      li.className = 'ticket-item';

      var nameBox = document.createElement('div');
      nameBox.className = 'ticket-item-name';
      nameBox.innerHTML =
        '<strong>' + entry.name + '</strong>' +
        '<span>' + entry.size + (entry.hasMilk ? ' · ' + state.milkLabel : '') + '</span>';

      var actions = document.createElement('div');
      actions.className = 'ticket-item-actions';

      var minus = document.createElement('button');
      minus.type = 'button';
      minus.className = 'qty-btn';
      minus.setAttribute('aria-label', 'Уменьшить количество');
      minus.textContent = '−';
      minus.addEventListener('click', function () {
        entry.qty -= 1;
        if (entry.qty <= 0) delete state.cart[entry.key];
        renderCart();
      });

      var qtySpan = document.createElement('span');
      qtySpan.textContent = entry.qty + ' × ' + formatByn(unit);

      var plus = document.createElement('button');
      plus.type = 'button';
      plus.className = 'qty-btn';
      plus.setAttribute('aria-label', 'Увеличить количество');
      plus.textContent = '+';
      plus.addEventListener('click', function () {
        entry.qty += 1;
        renderCart();
      });

      actions.appendChild(minus);
      actions.appendChild(qtySpan);
      actions.appendChild(plus);

      li.appendChild(nameBox);
      li.appendChild(actions);
      listEl.appendChild(li);
    });

    countEl.textContent = totalQty + ' шт.';
    animateTotal(totalEl, totalSum);
  }

  function initMenuControls() {
    var tabButtons = document.querySelectorAll('.tab-btn');
    tabButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        tabButtons.forEach(function (b) {
          b.classList.remove('is-active');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('is-active');
        btn.setAttribute('aria-selected', 'true');
        state.category = btn.getAttribute('data-category') || 'coffee';
        renderMenu(true);
      });
    });

    var milkButtons = document.querySelectorAll('.milk-btn');
    milkButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        milkButtons.forEach(function (b) {
          b.classList.remove('is-active');
        });
        btn.classList.add('is-active');
        state.milkLabel = btn.getAttribute('data-milk') || 'Классическое';
        state.milkExtra = parseFloat(btn.getAttribute('data-extra') || '0') || 0;
        renderMenu(false);
        renderCart();
      });
    });

    var clearBtn = document.getElementById('clear-order-btn');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        state.cart = {};
        renderCart();
      });
    }

    var applyBtn = document.getElementById('apply-order-btn');
    if (applyBtn) {
      applyBtn.addEventListener('click', function () {
        var entries = Object.keys(state.cart).map(function (k) {
          return state.cart[k];
        }).filter(function (entry) {
          return entry.qty > 0;
        });

        var serviceInput = document.getElementById('lead-service');
        if (serviceInput) {
          if (entries.length) {
            var total = 0;
            var summary = entries.map(function (entry) {
              var unit = entry.basePrice + (entry.hasMilk ? state.milkExtra : 0);
              total += unit * entry.qty;
              return entry.name + ' (' + entry.size + ') × ' + entry.qty;
            }).join('; ');
            serviceInput.value = summary + ' — Итого: ' + formatByn(total);
          } else {
            serviceInput.value = 'Предзаказ кофе и выпечки (выбрать с бариста)';
          }
        }

        var formSection = document.getElementById('lead-form-section');
        if (formSection) {
          if (lenisInstance) {
            lenisInstance.scrollTo(formSection, { offset: -70 });
          } else {
            formSection.scrollIntoView({ behavior: 'smooth' });
          }
        }
        var nameInput = document.getElementById('lead-name');
        if (nameInput) nameInput.focus();
      });
    }
  }

  function formatRbPhone(rawValue) {
    var digits = String(rawValue || '').replace(/\D/g, '');
    if (!digits) return '';
    if (digits.indexOf('80') === 0 && digits.length >= 10) {
      digits = '375' + digits.slice(2);
    } else if (digits.indexOf('375') !== 0) {
      if (digits.indexOf('37') !== 0 && digits.indexOf('3') !== 0) {
        digits = '375' + digits;
      }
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

  function initFormsAndModal() {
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

    var modal = document.getElementById('privacy-modal');
    if (modal) {
      function openModal(e) {
        if (e) {
          e.preventDefault();
          e.stopPropagation();
        }
        modal.hidden = false;
        document.body.style.overflow = 'hidden';
        if (lenisInstance) lenisInstance.stop();
        if (window.gsap && !prefersReducedMotion()) {
          window.gsap.fromTo(
            '.ws-modal-dialog',
            { y: 24, opacity: 0, scale: 0.97 },
            { y: 0, opacity: 1, scale: 1, duration: 0.35, ease: 'power3.out', clearProps: 'all' }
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
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && !modal.hidden) closeModal();
      });
    }

    var form = document.getElementById('lead-form');
    var statusEl = document.getElementById('lead-form-status');
    if (!form || !statusEl) return;

    function setStatus(text, type) {
      statusEl.textContent = text;
      statusEl.className = 'ws-form-status' + (type ? ' is-' + type : '');
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var nameInput = form.querySelector('[name="name"]');
      var phoneInput = form.querySelector('[name="phone"]');
      var consentInput = form.querySelector('[name="consent"]');
      var honeypot = form.querySelector('[name="website"]');

      if (honeypot && honeypot.value.trim() !== '') return;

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

      var cfg = window.SITE_CONFIG || { demoMode: true };
      if (cfg.demoMode) {
        setStatus(
          'Демо-режим: заявка успешно проверена! В рабочей версии предзаказ сразу поступает бариста.',
          'success'
        );
        form.reset();
        return;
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
            lenisInstance.scrollTo(targetEl, { offset: -70 });
          }
        });
      });
    }
  }

  function bindSpotlight() {
    if (prefersReducedMotion()) return;
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return;
    document.querySelectorAll('.spotlight-card').forEach(function (card) {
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
    if (prefersReducedMotion() || !window.gsap) return;
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return;
    document.querySelectorAll('.btn-magnetic').forEach(function (btn) {
      btn.addEventListener('pointermove', function (e) {
        var rect = btn.getBoundingClientRect();
        var x = (e.clientX - rect.left - rect.width / 2) * 0.14;
        var y = (e.clientY - rect.top - rect.height / 2) * 0.2;
        window.gsap.to(btn, { x: x, y: y, duration: 0.26, ease: 'power2.out' });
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

    // Hero entrance timeline
    var heroTl = gsap.timeline({ defaults: { ease: 'power4.out' } });
    heroTl
      .from('.location-line', { y: -12, opacity: 0, duration: 0.5, clearProps: 'all' })
      .from('.hero-rule', { scaleX: 0, transformOrigin: 'left center', duration: 0.75, clearProps: 'all' }, '-=0.35')
      .from('.hero-copy h1', { y: 36, opacity: 0, duration: 0.85, clearProps: 'all' }, '-=0.55')
      .from('.hero-lead, .hero-actions, .hero-facts', { y: 24, opacity: 0, duration: 0.65, stagger: 0.09, clearProps: 'all' }, '-=0.55')
      .from('.hero-photo-frame', {
        clipPath: 'inset(100% 0% 0% 0%)',
        opacity: 0,
        duration: 0.95,
        ease: 'power4.inOut',
        clearProps: 'all'
      }, '-=0.75')
      .from('.hero-photo-frame img', { scale: 1.16, duration: 1.05, ease: 'power3.out', clearProps: 'transform' }, '-=0.95')
      .from('.roast-note', { y: 18, opacity: 0, duration: 0.55, clearProps: 'all' }, '-=0.45');

    document.querySelectorAll('.kpi-num').forEach(animateTextValue);

    // Kinetic marquee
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

    // Menu cards & order ticket
    gsap.from('.menu-item', {
      y: 26,
      opacity: 0,
      duration: 0.55,
      stagger: 0.08,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.menu-workbench', start: 'top 88%', toggleActions: 'play none none reverse' }
    });

    gsap.from('.order-ticket', {
      x: 34,
      opacity: 0,
      duration: 0.7,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.menu-workbench', start: 'top 88%', toggleActions: 'play none none reverse' }
    });

    // Story photo clipPath + scrub parallax + process line
    gsap.from('.story-photo', {
      clipPath: 'inset(0% 100% 0% 0%)',
      opacity: 0,
      duration: 0.9,
      ease: 'power4.inOut',
      clearProps: 'all',
      scrollTrigger: { trigger: '.story-photo', start: 'top 88%', toggleActions: 'play none none reverse' }
    });
    gsap.fromTo('.story-photo img', { yPercent: -6, scale: 1.08 }, {
      yPercent: 6,
      scale: 1,
      ease: 'none',
      scrollTrigger: { trigger: '.story-photo', start: 'top bottom', end: 'bottom top', scrub: true }
    });
    gsap.fromTo('#process-line-fill', { scaleY: 0 }, {
      scaleY: 1,
      ease: 'none',
      scrollTrigger: { trigger: '#process-track', start: 'top 85%', end: 'bottom 55%', scrub: true }
    });
    gsap.from('.craft-step', {
      x: 24,
      opacity: 0,
      duration: 0.55,
      stagger: 0.1,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '#process-track', start: 'top 88%', toggleActions: 'play none none reverse' }
    });

    // Reviews & Lead form
    gsap.from('.reviews-layout > *', {
      y: 32,
      opacity: 0,
      duration: 0.65,
      stagger: 0.12,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.reviews-layout', start: 'top 88%', toggleActions: 'play none none reverse' }
    });

    gsap.from('.lead-card', {
      y: 34,
      opacity: 0,
      duration: 0.7,
      ease: 'power3.out',
      clearProps: 'all',
      scrollTrigger: { trigger: '.lead-grid', start: 'top 88%', toggleActions: 'play none none reverse' }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initScrollProgress();
    initSmoothScroll();
    renderMenu(false);
    renderCart();
    initMenuControls();
    initFormsAndModal();
    bindSpotlight();
    initMagnetics();
    initMotion();
  });
})();

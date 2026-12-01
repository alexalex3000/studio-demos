(() => {
  const SIZE_PRICES = { S: 55, M: 95, L: 135 };
  const SIZE_LABELS = {
    S: 'S (9–11 стеблей)',
    M: 'M (17–21 стебель)',
    L: 'L (29–35 стеблей)'
  };
  const WRAP_LABELS = {
    linen: 'Лён и крафт',
    film: 'Матовая плёнка',
    box: 'Шляпная коробка'
  };

  const state = {
    occasion: 'День рождения',
    size: 'M',
    wrap: 'linen',
    delivery: false,
    currentDisplayTotal: 95
  };

  const occasionChips = document.getElementById('occasionChips');
  const sizeChips = document.getElementById('sizeChips');
  const wrapChips = document.getElementById('wrapChips');
  const addonDelivery = document.getElementById('addonDelivery');
  const sumOccasion = document.getElementById('sumOccasion');
  const sumSize = document.getElementById('sumSize');
  const sumWrap = document.getElementById('sumWrap');
  const sumDelivery = document.getElementById('sumDelivery');
  const sumTotal = document.getElementById('sumTotal');
  const orderForm = document.getElementById('orderForm');
  const clientPhone = document.getElementById('clientPhone');
  const consentCheck = document.getElementById('consentCheck');
  const orderFeedback = document.getElementById('orderFeedback');

  function computeTargetTotal() {
    let total = SIZE_PRICES[state.size] || 95;
    if (state.wrap === 'box') total += 25;
    if (state.delivery) total += 15;
    return total;
  }

  function animateTotalValue(target) {
    if (typeof window.gsap === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      state.currentDisplayTotal = target;
      sumTotal.textContent = String(target);
      return;
    }
    const obj = { val: state.currentDisplayTotal };
    window.gsap.to(obj, {
      val: target,
      duration: 0.45,
      ease: 'power2.out',
      onUpdate: () => {
        sumTotal.textContent = String(Math.round(obj.val));
      },
      onComplete: () => {
        state.currentDisplayTotal = target;
      }
    });
  }

  function syncSummary() {
    sumOccasion.textContent = state.occasion;
    sumSize.textContent = SIZE_LABELS[state.size];
    sumWrap.textContent = WRAP_LABELS[state.wrap];
    sumDelivery.textContent = state.delivery
      ? 'Доставка по Минску (+15 BYN)'
      : 'Самовывоз (Космонавтов, 28)';
    animateTotalValue(computeTargetTotal());
  }

  function setActiveChip(container, attr, value) {
    container.querySelectorAll('.chip').forEach((chip) => {
      chip.classList.toggle('active', chip.getAttribute(attr) === value);
    });
  }

  occasionChips.addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    state.occasion = chip.getAttribute('data-occasion');
    setActiveChip(occasionChips, 'data-occasion', state.occasion);
    syncSummary();
  });

  sizeChips.addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    state.size = chip.getAttribute('data-size');
    setActiveChip(sizeChips, 'data-size', state.size);
    syncSummary();
  });

  wrapChips.addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    state.wrap = chip.getAttribute('data-wrap');
    setActiveChip(wrapChips, 'data-wrap', state.wrap);
    syncSummary();
  });

  addonDelivery.addEventListener('change', () => {
    state.delivery = addonDelivery.checked;
    syncSummary();
  });

  document.querySelectorAll('.pick-preset').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.occasion = btn.getAttribute('data-occasion') || 'День рождения';
      state.size = btn.getAttribute('data-size') || 'M';
      state.wrap = btn.getAttribute('data-wrap') || 'linen';
      setActiveChip(occasionChips, 'data-occasion', state.occasion);
      setActiveChip(sizeChips, 'data-size', state.size);
      setActiveChip(wrapChips, 'data-wrap', state.wrap);
      syncSummary();
      document.getElementById('builder').scrollIntoView({ behavior: 'smooth' });
    });
  });

  // Phone mask +375 (XX) XXX-XX-XX handling input starting with 29..., 375..., or 80...
  function formatByPhone(rawValue) {
    let digits = rawValue.replace(/\D/g, '');
    if (!digits) return '';
    if (digits.startsWith('80') && digits.length > 2) {
      digits = '375' + digits.slice(2);
    } else if (!digits.startsWith('375')) {
      digits = '375' + digits;
    }
    digits = digits.slice(0, 12);
    const nsn = digits.slice(3);
    let out = '+375';
    if (nsn.length > 0) out += ' (' + nsn.slice(0, 2);
    if (nsn.length >= 2) out += ')';
    if (nsn.length > 2) out += ' ' + nsn.slice(2, 5);
    if (nsn.length > 5) out += '-' + nsn.slice(5, 7);
    if (nsn.length > 7) out += '-' + nsn.slice(7, 9);
    return out;
  }

  clientPhone.addEventListener('input', () => {
    clientPhone.value = formatByPhone(clientPhone.value);
  });

  orderForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('clientName').value.trim();
    const digits = clientPhone.value.replace(/\D/g, '');

    if (!name) {
      orderFeedback.className = 'order-feedback show error';
      orderFeedback.textContent = 'Пожалуйста, укажите ваше имя.';
      return;
    }
    if (digits.length !== 12 || !digits.startsWith('375')) {
      orderFeedback.className = 'order-feedback show error';
      orderFeedback.textContent = 'Введите корректный белорусский номер в формате +375 (XX) XXX-XX-XX.';
      return;
    }
    if (!consentCheck.checked) {
      orderFeedback.className = 'order-feedback show error';
      orderFeedback.textContent = 'Подтвердите согласие на обработку персональных данных (Закон РБ № 99-З).';
      return;
    }

    const total = computeTargetTotal();
    const orderNum = Math.floor(1000 + Math.random() * 9000);
    const modeNote = window.SITE_CONFIG && window.SITE_CONFIG.demoMode
      ? ' Демо-режим: в готовой версии заявка отправляется флористу в Telegram.'
      : '';

    orderFeedback.className = 'order-feedback show';
    orderFeedback.innerHTML = `<strong>Заявка №${orderNum} принята!</strong> ${name}, мы перезвоним на <strong>${clientPhone.value}</strong> для согласования состава (${state.occasion}, ${SIZE_LABELS[state.size]}, ~${total} BYN).${modeNote}`;
  });

  // FAQ Accordion
  document.getElementById('faqList').addEventListener('click', (e) => {
    const trigger = e.target.closest('.faq-trigger');
    if (!trigger) return;
    const item = trigger.closest('.faq-item');
    const isOpen = item.classList.toggle('open');
    trigger.setAttribute('aria-expanded', String(isOpen));
  });

  // Privacy Modal
  const privacyModal = document.getElementById('privacyModal');
  const openModal = () => {
    privacyModal.hidden = false;
    privacyModal.classList.add('open');
  };
  const closeModal = () => {
    privacyModal.classList.remove('open');
    privacyModal.hidden = true;
  };
  document.getElementById('openPrivacyBtn').addEventListener('click', openModal);
  document.getElementById('footerPrivacyBtn').addEventListener('click', openModal);
  document.getElementById('closePrivacyBtn').addEventListener('click', closeModal);
  privacyModal.addEventListener('click', (e) => {
    if (e.target === privacyModal) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && privacyModal.classList.contains('open')) closeModal();
  });

  // Desktop cursor spotlight & magnetic buttons
  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (canHover && !reducedMotion) {
    document.querySelectorAll('.spotlight-card').forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
        card.style.setProperty('--my', `${e.clientY - rect.top}px`);
      });
    });

    document.querySelectorAll('.magnetic').forEach((btn) => {
      btn.addEventListener('mousemove', (e) => {
        const rect = btn.getBoundingClientRect();
        const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.16;
        const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.2;
        btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      });
      btn.addEventListener('mouseleave', () => {
        btn.style.transform = 'translate3d(0, 0, 0)';
      });
    });
  }

  // Lenis + GSAP + ScrollTrigger
  function initMotion() {
    if (reducedMotion || typeof window.gsap === 'undefined' || typeof window.ScrollTrigger === 'undefined') {
      return;
    }

    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    gsap.registerPlugin(ScrollTrigger);

    if (typeof window.Lenis !== 'undefined') {
      const lenis = new window.Lenis({
        duration: 1.15,
        smoothWheel: true,
        touchMultiplier: 1.4
      });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((time) => {
        lenis.raf(time * 1000);
      });
      gsap.ticker.lagSmoothing(0);
    }

    // 1. Top Scroll Progress Bar
    gsap.to('#scroll-progress', {
      scaleX: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: document.documentElement,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true
      }
    });

    // 2. Hero Entrance Staging
    const heroTl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    heroTl
      .from('.hero-stagger', {
        y: 26,
        opacity: 0,
        duration: 0.72,
        stagger: 0.08,
        clearProps: 'opacity,transform'
      })
      .from('.hero-rule', {
        scaleX: 0,
        duration: 0.65,
        clearProps: 'transform'
      }, '-=0.45')
      .from('.hero-reveal', {
        clipPath: 'inset(12% 0% 12% 0% round 24px)',
        duration: 0.95,
        clearProps: 'clipPath'
      }, '-=0.7')
      .from('.hero-img-zoom', {
        scale: 1.12,
        duration: 1.1,
        clearProps: 'transform'
      }, '-=0.95')
      .from('.hero-float-card', {
        y: 20,
        opacity: 0,
        duration: 0.6,
        clearProps: 'opacity,transform'
      }, '-=0.5');

    // 3. Marquee Ticker with dynamic scroll velocity boost
    const marqueeTrack = document.getElementById('marqueeTrack');
    if (marqueeTrack) {
      const marqueeTween = gsap.to(marqueeTrack, {
        xPercent: -50,
        repeat: -1,
        duration: 24,
        ease: 'none'
      });

      ScrollTrigger.create({
        trigger: document.body,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => {
          const velocityBoost = Math.min(4.5, Math.abs(self.getVelocity()) / 420);
          gsap.to(marqueeTween, {
            timeScale: 1 + velocityBoost,
            duration: 0.25,
            overwrite: true
          });
        }
      });
    }

    // 4. Section Headers (play on scroll down & reverse on scroll up)
    document.querySelectorAll('.section-title-wrap, .section-subtitle').forEach((el) => {
      gsap.from(el, {
        y: 28,
        opacity: 0,
        duration: 0.7,
        ease: 'power2.out',
        clearProps: 'opacity,transform',
        scrollTrigger: {
          trigger: el,
          start: 'top 86%',
          toggleActions: 'play none none reverse'
        }
      });
    });

    // 5. Clip-path curtain + continuous scrub parallax on photos
    document.querySelectorAll('.scrub-reveal').forEach((frame) => {
      gsap.from(frame, {
        clipPath: 'inset(14% 0% 14% 0% round 24px)',
        duration: 0.9,
        ease: 'power3.out',
        clearProps: 'clipPath',
        scrollTrigger: {
          trigger: frame,
          start: 'top 85%',
          toggleActions: 'play none none reverse'
        }
      });
    });

    document.querySelectorAll('.scrub-parallax').forEach((img) => {
      gsap.fromTo(img,
        { yPercent: -6, scale: 1.08 },
        {
          yPercent: 6,
          scale: 1.0,
          ease: 'none',
          scrollTrigger: {
            trigger: img.closest('.reveal-frame'),
            start: 'top bottom',
            end: 'bottom top',
            scrub: true
          }
        }
      );
    });

    // 6. Process timeline progress line (scaleX 0 -> 1 via scrub)
    const processFill = document.getElementById('processLineFill');
    if (processFill) {
      gsap.to(processFill, {
        scaleX: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: '.process-wrap',
          start: 'top 80%',
          end: 'bottom 60%',
          scrub: true
        }
      });
    }

    // 7. KPI & Price Counters on scroll
    document.querySelectorAll('.counter').forEach((el) => {
      const target = Number(el.getAttribute('data-target')) || 0;
      const counterObj = { val: 0 };
      gsap.to(counterObj, {
        val: target,
        duration: 1.1,
        ease: 'power2.out',
        onUpdate: () => {
          el.textContent = String(Math.round(counterObj.val));
        },
        scrollTrigger: {
          trigger: el,
          start: 'top 90%',
          once: true
        }
      });
    });

    // 8. Staggered cards, list items, FAQ, and form fields
    const staggerGroups = [
      { selector: '.catalog-grid .stagger-card', trigger: '.catalog-grid' },
      { selector: '.craft-list .stagger-item', trigger: '.craft-list' },
      { selector: '.process-grid .stagger-card', trigger: '.process-grid' },
      { selector: '#orderForm .stagger-form', trigger: '#orderForm' },
      { selector: '#faqList .stagger-item', trigger: '#faqList' }
    ];

    staggerGroups.forEach(({ selector, trigger }) => {
      const nodes = document.querySelectorAll(selector);
      if (!nodes.length) return;
      gsap.from(nodes, {
        y: 26,
        opacity: 0,
        duration: 0.65,
        stagger: 0.09,
        ease: 'power2.out',
        clearProps: 'opacity,transform',
        scrollTrigger: {
          trigger,
          start: 'top 85%',
          toggleActions: 'play none none reverse'
        }
      });
    });

    // 9. Desktop-only counter-scrub parallax (> 900px) — never on mobile h1
    const mm = gsap.matchMedia();
    mm.add('(min-width: 901px)', () => {
      gsap.to('.hero-parallax-card', {
        y: -26,
        ease: 'none',
        scrollTrigger: {
          trigger: '.hero',
          start: 'top top',
          end: 'bottom top',
          scrub: true
        }
      });

      gsap.to('.desktop-counter-scrub', {
        y: -18,
        ease: 'none',
        scrollTrigger: {
          trigger: '#builder',
          start: 'top bottom',
          end: 'bottom top',
          scrub: true
        }
      });
    });
  }

  syncSummary();
  initMotion();
})();

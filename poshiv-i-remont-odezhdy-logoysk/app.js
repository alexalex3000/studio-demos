(function () {
  const MENU_DATA = {
    repair: [
      { code: "01", title: "Укоротить брюки или джинсы", note: "С сохранением оригинальной потёртости или потайным швом", price: "от 18 BYN" },
      { code: "02", title: "Ушить платье / юбку по фигуре", note: "Коррекция талии, бёдер и проймы с примеркой", price: "от 26 BYN" },
      { code: "03", title: "Замена молнии в брюках или юбке", note: "Подбор потайной или брючной молнии в тон", price: "от 22 BYN" },
      { code: "04", title: "Штопка и реставрация трикотажа", note: "Аккуратное восстановление без стягивания полотна", price: "от 16 BYN" }
    ],
    outerwear: [
      { code: "05", title: "Замена молнии в куртке / пуховике", note: "Тракторная или металлическая молния с бегунком", price: "от 38 BYN" },
      { code: "06", title: "Укоротить рукава пальто или пиджака", note: "Со смещением шлицы и пуговиц", price: "от 34 BYN" },
      { code: "07", title: "Замена подкладки в пальто", note: "Раскрой и втачивание новой вискозной подкладки", price: "от 65 BYN" },
      { code: "08", title: "Ремонт карманов, кнопок и петель", note: "Восстановление разорванных участков и фурнитуры", price: "от 15 BYN" }
    ],
    tailoring: [
      { code: "09", title: "Пошив юбки по меркам", note: "Прямая, трапеция или миди на подкладке", price: "от 85 BYN" },
      { code: "10", title: "Пошив классических брюк", note: "Построение лекал под вашу посадку", price: "от 115 BYN" },
      { code: "11", title: "Пошив платья (повседневного / коктейльного)", note: "С двумя примерками и обработкой швов", price: "от 140 BYN" },
      { code: "12", title: "Пошив блузы или рубашки", note: "Работа с шёлком, льном и хлопком", price: "от 95 BYN" }
    ]
  };

  function renderMenu(category) {
    const list = document.getElementById("ruleList");
    const rows = MENU_DATA[category] || MENU_DATA.repair;
    list.innerHTML = rows.map((row) => `
      <div class="rule-row">
        <span class="mono-num">${row.code}</span>
        <div class="rule-row-title">${row.title}</div>
        <div class="rule-row-note">${row.note}</div>
        <div class="rule-row-price">${row.price}</div>
      </div>
    `).join("");
  }

  function initMenuTabs() {
    renderMenu("repair");
    document.querySelectorAll("[data-menu-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-menu-tab]").forEach((b) => {
          b.classList.remove("is-active");
          b.setAttribute("aria-selected", "false");
        });
        btn.classList.add("is-active");
        btn.setAttribute("aria-selected", "true");
        renderMenu(btn.dataset.menuTab);
      });
    });
  }

  function initEstimator() {
    const garmentEl = document.getElementById("garmentSelect");
    const workEl = document.getElementById("workSelect");
    const priceEl = document.getElementById("estimatePrice");
    const timeEl = document.getElementById("estimateTime");
    const applyBtn = document.getElementById("applyEstimateBtn");
    const commentEl = document.getElementById("clientComment");
    let urgency = 1;

    function update() {
      const base = Number(garmentEl.selectedOptions[0].dataset.base || 20);
      const mult = Number(workEl.selectedOptions[0].dataset.mult || 1);
      const total = Math.round(base * mult * urgency);
      priceEl.textContent = `от ${total} BYN`;
      timeEl.textContent = urgency > 1 ? "СРОК: 24–48 ЧАСОВ" : "СРОК: 3–5 РАБОЧИХ ДНЕЙ";
    }

    garmentEl.addEventListener("change", update);
    workEl.addEventListener("change", update);
    document.querySelectorAll("[data-urgency]").forEach((pill) => {
      pill.addEventListener("click", () => {
        document.querySelectorAll("[data-urgency]").forEach((p) => p.classList.remove("is-active"));
        pill.classList.add("is-active");
        urgency = Number(pill.dataset.urgency || 1);
        update();
      });
    });

    applyBtn.addEventListener("click", () => {
      const gText = garmentEl.selectedOptions[0].textContent;
      const wText = workEl.selectedOptions[0].textContent;
      commentEl.value = `${gText}: ${wText} (${priceEl.textContent})`;
    });
    update();
  }

  function initFaq() {
    document.querySelectorAll(".faq-trigger").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = btn.closest(".faq-item");
        const isOpen = item.classList.toggle("is-open");
        btn.setAttribute("aria-expanded", String(isOpen));
      });
    });
  }

  function formatBelarusPhone(raw) {
    let digits = raw.replace(/\D/g, "");
    if (digits.startsWith("80")) digits = "375" + digits.slice(2);
    else if (digits.startsWith("29") || digits.startsWith("33") || digits.startsWith("44") || digits.startsWith("25") || digits.startsWith("17")) {
      digits = "375" + digits;
    } else if (!digits.startsWith("375") && digits.length > 0) {
      digits = "375" + digits;
    }
    digits = digits.slice(0, 12);
    let out = "";
    if (digits.length > 0) out += "+" + digits.slice(0, 3);
    if (digits.length > 3) out += " (" + digits.slice(3, 5);
    if (digits.length >= 5) out += ")";
    if (digits.length > 5) out += " " + digits.slice(5, 8);
    if (digits.length > 8) out += "-" + digits.slice(8, 10);
    if (digits.length > 10) out += "-" + digits.slice(10, 12);
    return out;
  }

  function initForm() {
    const phoneInput = document.getElementById("clientPhone");
    const form = document.getElementById("bookingForm");
    const errEl = document.getElementById("formError");
    const okEl = document.getElementById("formSuccess");

    phoneInput.addEventListener("input", () => {
      phoneInput.value = formatBelarusPhone(phoneInput.value);
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      errEl.hidden = true;
      okEl.hidden = true;
      const name = document.getElementById("clientName").value.trim();
      const digits = phoneInput.value.replace(/\D/g, "");
      const consent = document.getElementById("consentCheckbox").checked;

      if (!name) {
        errEl.textContent = "Укажите ваше имя.";
        errEl.hidden = false;
        return;
      }
      if (digits.length !== 12) {
        errEl.textContent = "Введите корректный номер в формате +375 (XX) XXX-XX-XX.";
        errEl.hidden = false;
        return;
      }
      if (!consent) {
        errEl.textContent = "Необходимо согласие на обработку персональных данных по Закону РБ № 99-З.";
        errEl.hidden = false;
        return;
      }
      okEl.hidden = false;
      form.reset();
    });
  }

  function initModal() {
    const modal = document.getElementById("legalModal");
    const openBtns = [document.getElementById("openLegalModal"), document.getElementById("footerLegalBtn")];
    const closeBtn = document.getElementById("closeLegalModal");
    openBtns.forEach((btn) => btn && btn.addEventListener("click", () => { modal.hidden = false; }));
    closeBtn.addEventListener("click", () => { modal.hidden = true; });
    modal.addEventListener("click", (e) => { if (e.target === modal) modal.hidden = true; });
  }

  function initAnimations() {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") return;

    gsap.registerPlugin(ScrollTrigger);

    if (typeof Lenis !== "undefined") {
      const lenis = new Lenis({ duration: 1.05, smoothWheel: true });
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add((time) => lenis.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);
    }

    gsap.to(".scroll-rule", {
      scaleX: 1,
      ease: "none",
      scrollTrigger: { trigger: document.body, start: "top top", end: "bottom bottom", scrub: true }
    });

    const headline = document.querySelector("[data-split-words]");
    if (headline) {
      const words = headline.textContent.trim().split(/\s+/);
      headline.innerHTML = words.map((w) => `<span class="word-wrap"><span class="word-inner">${w}</span></span>`).join(" ");
      gsap.from(".word-inner", { yPercent: 105, duration: 0.75, stagger: 0.04, ease: "power3.out" });
    }

    gsap.fromTo(".lookbook-frame img", { yPercent: -4 }, {
      yPercent: 4,
      ease: "none",
      scrollTrigger: { trigger: ".lookbook-frame", start: "top bottom", end: "bottom top", scrub: true }
    });

    gsap.to("[data-scroll-fill]", {
      backgroundPosition: "0% 0",
      ease: "none",
      scrollTrigger: { trigger: "[data-scroll-fill]", start: "top 82%", end: "bottom 42%", scrub: true }
    });

    ScrollTrigger.batch("[data-batch-item]", {
      start: "top 88%",
      once: true,
      onEnter: (els) => gsap.from(els, { y: 20, opacity: 0.15, duration: 0.55, stagger: 0.08, ease: "power2.out", clearProps: "transform,opacity" })
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initMenuTabs();
    initEstimator();
    initFaq();
    initForm();
    initModal();
    initAnimations();
  });
})();

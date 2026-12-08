(function () {
  const FAULTS = {
    phone: [
      { title: "Замена дисплейного модуля", note: "Тест тачскрина, датчиков и влагозащитной проклейки", price: "от 75 BYN" },
      { title: "Замена разъёма зарядки Type-C / Lightning", note: "Пайка с усилением контактов и проверкой быстрой зарядки", price: "от 35 BYN" },
      { title: "Восстановление после попадания влаги", note: "Ультразвуковая ванна и восстановление сгнивших дорожек", price: "от 45 BYN" },
      { title: "Замена аккумулятора", note: "Калибровка контроллера питания и тест ёмкости", price: "от 45 BYN" }
    ],
    laptop: [
      { title: "Чистка охлаждения и замена термопасты", note: "Устранение перегрева и шума вентилятора", price: "от 45 BYN" },
      { title: "Компонентный ремонт материнской платы", note: "Поиск КЗ, замена ШИМ-контроллеров и мосфетов", price: "от 85 BYN" },
      { title: "Замена клавиатуры, петель или матрицы", note: "Аккуратная разборка корпуса без зазоров", price: "от 65 BYN" }
    ],
    tablet: [
      { title: "Замена сенсорного стекла или дисплея", note: "Проклейка рамки с равномерным прижимом", price: "от 70 BYN" },
      { title: "Ремонт разъёма питания и АКБ", note: "Устранение пропадающего контакта зарядки", price: "от 40 BYN" }
    ],
    gps: [
      { title: "Обновление карт и прошивки GPS-навигатора", note: "Актуальные карты Беларуси, России и Европы", price: "от 30 BYN" },
      { title: "Замена аккумулятора и разъёма mini/micro-USB", note: "Стабильная работа от бортовой сети авто", price: "от 35 BYN" }
    ]
  };

  let currentDevice = "phone";
  let selectedItem = FAULTS.phone[0];

  function renderFaults() {
    const list = document.getElementById("faultList");
    const items = FAULTS[currentDevice] || FAULTS.phone;
    selectedItem = items[0];
    updateQuoteConsole();
    list.innerHTML = items.map((item, idx) => `
      <button type="button" class="fault-card ${idx === 0 ? "is-selected" : ""}" data-fault-idx="${idx}">
        <div>
          <strong>${item.title}</strong>
          <small>${item.note}</small>
        </div>
        <span class="fault-price">${item.price}</span>
      </button>
    `).join("");

    list.querySelectorAll(".fault-card").forEach((card) => {
      card.addEventListener("click", () => {
        list.querySelectorAll(".fault-card").forEach((c) => c.classList.remove("is-selected"));
        card.classList.add("is-selected");
        selectedItem = items[Number(card.dataset.faultIdx)];
        updateQuoteConsole();
      });
    });
  }

  function updateQuoteConsole() {
    document.getElementById("selectedFaultTitle").textContent = selectedItem.title;
    document.getElementById("selectedFaultNote").textContent = selectedItem.note;
    document.getElementById("selectedFaultPrice").textContent = selectedItem.price;
  }

  function initSelector() {
    renderFaults();
    document.querySelectorAll("[data-device]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-device]").forEach((b) => {
          b.classList.remove("is-active");
          b.setAttribute("aria-selected", "false");
        });
        btn.classList.add("is-active");
        btn.setAttribute("aria-selected", "true");
        currentDevice = btn.dataset.device;
        renderFaults();
      });
    });
    document.getElementById("copyToFormBtn").addEventListener("click", () => {
      document.getElementById("mxIssue").value = `${selectedItem.title} (${selectedItem.price})`;
      document.getElementById("request").scrollIntoView({ behavior: "smooth" });
    });
  }

  function initFaq() {
    document.querySelectorAll(".faq-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = btn.closest(".faq-item");
        const open = item.classList.toggle("is-open");
        btn.setAttribute("aria-expanded", String(open));
      });
    });
  }

  function formatPhone(raw) {
    let d = raw.replace(/\D/g, "");
    if (d.startsWith("80")) d = "375" + d.slice(2);
    else if (/^(29|33|44|25|17)/.test(d)) d = "375" + d;
    else if (!d.startsWith("375") && d.length > 0) d = "375" + d;
    d = d.slice(0, 12);
    let res = "";
    if (d.length > 0) res += "+" + d.slice(0, 3);
    if (d.length > 3) res += " (" + d.slice(3, 5);
    if (d.length >= 5) res += ")";
    if (d.length > 5) res += " " + d.slice(5, 8);
    if (d.length > 8) res += "-" + d.slice(8, 10);
    if (d.length > 10) res += "-" + d.slice(10, 12);
    return res;
  }

  function initForm() {
    const phoneEl = document.getElementById("mxPhone");
    const form = document.getElementById("mxForm");
    const errEl = document.getElementById("mxError");
    const okEl = document.getElementById("mxSuccess");

    phoneEl.addEventListener("input", () => { phoneEl.value = formatPhone(phoneEl.value); });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      errEl.hidden = true;
      okEl.hidden = true;
      const name = document.getElementById("mxName").value.trim();
      const digits = phoneEl.value.replace(/\D/g, "");
      const consent = document.getElementById("mxConsent").checked;
      if (!name) { errEl.textContent = "Укажите имя."; errEl.hidden = false; return; }
      if (digits.length !== 12) { errEl.textContent = "Формат телефона: +375 (XX) XXX-XX-XX."; errEl.hidden = false; return; }
      if (!consent) { errEl.textContent = "Подтвердите согласие по Закону РБ № 99-З."; errEl.hidden = false; return; }
      okEl.hidden = false;
      form.reset();
    });
  }

  function initModal() {
    const modal = document.getElementById("legalModal");
    [document.getElementById("openModalBtn"), document.getElementById("footerModalBtn")].forEach((b) => {
      b && b.addEventListener("click", () => { modal.hidden = false; });
    });
    document.getElementById("closeModalBtn").addEventListener("click", () => { modal.hidden = true; });
    modal.addEventListener("click", (e) => { if (e.target === modal) modal.hidden = true; });
  }

  function initAnimations() {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") return;
    gsap.registerPlugin(ScrollTrigger);

    if (typeof Lenis !== "undefined") {
      const lenis = new Lenis({ duration: 1.0, smoothWheel: true });
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }

    gsap.to(".top-progress", {
      scaleX: 1,
      ease: "none",
      scrollTrigger: { trigger: document.body, start: "top top", end: "bottom bottom", scrub: true }
    });

    const title = document.querySelector("[data-split-words]");
    if (title) {
      const words = title.textContent.trim().split(/\s+/);
      title.innerHTML = words.map((w) => `<span class="word-wrap"><span class="word-inner">${w}</span></span>`).join(" ");
      gsap.from(".word-inner", { yPercent: 105, duration: 0.7, stagger: 0.045, ease: "power3.out" });
    }

    gsap.to("[data-scroll-fill]", {
      backgroundPosition: "0% 0",
      ease: "none",
      scrollTrigger: { trigger: "[data-scroll-fill]", start: "top 85%", end: "bottom 45%", scrub: true }
    });

    document.querySelectorAll("[data-tilt]").forEach((tile) => {
      tile.addEventListener("mousemove", (e) => {
        const r = tile.getBoundingClientRect();
        const rx = ((e.clientY - r.top) / r.height - 0.5) * -5;
        const ry = ((e.clientX - r.left) / r.width - 0.5) * 5;
        tile.style.transform = `perspective(700px) rotateX(${rx}deg) rotateY(${ry}deg)`;
      });
      tile.addEventListener("mouseleave", () => { tile.style.transform = ""; });
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initSelector();
    initFaq();
    initForm();
    initModal();
    initAnimations();
  });
})();

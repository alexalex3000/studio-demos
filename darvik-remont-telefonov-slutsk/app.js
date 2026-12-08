(function () {
  const CATALOG = {
    phones: [
      { id: "p1", title: "Замена дисплейного модуля", desc: "Проверка датчиков, шлейфов и рамки корпуса", price: 75 },
      { id: "p2", title: "Замена разъёма зарядки", desc: "Восстановление стабильного контакта и быстрой зарядки", price: 35 },
      { id: "p3", title: "Замена аккумулятора", desc: "Тест контроллера питания и остаточной ёмкости", price: 45 },
      { id: "p4", title: "Чистка после влаги / динамик", desc: "Ультразвуковая очистка и замена сетки микрофона", price: 40 }
    ],
    glass: [
      { id: "g1", title: "Поклейка 2.5D / 3D защитного стекла", desc: "С олеофобным покрытием и подбором в размер", price: 15 },
      { id: "g2", title: "Гидрогелевая полиуретановая плёнка", desc: "Идеально для изогнутых экранов и защиты задней крышки", price: 20 },
      { id: "g3", title: "Защита модуля камеры", desc: "Тонкое сапфировое стекло без бликов на фото", price: 12 }
    ],
    tablets: [
      { id: "t1", title: "Замена сенсора (тачскрина) планшета", desc: "Аккуратная проклейка с равномерным прижимом", price: 65 },
      { id: "t2", title: "Ремонт GPS-навигатора / обновление карт", desc: "Замена АКБ, разъёма и актуальная навигация", price: 30 },
      { id: "t3", title: "Прошивка и сброс программных сбоев", desc: "Восстановление стабильной работы системы", price: 35 }
    ]
  };

  let currentCat = "phones";
  const basket = new Map();

  function renderDeck() {
    const deck = document.getElementById("serviceDeck");
    const items = CATALOG[currentCat] || CATALOG.phones;
    deck.innerHTML = items.map((item) => {
      const added = basket.has(item.id);
      return `
        <article class="srv-card">
          <div>
            <h3>${item.title}</h3>
            <p>${item.desc}</p>
          </div>
          <div class="srv-foot">
            <span class="srv-price">от ${item.price} BYN</span>
            <button type="button" class="add-btn ${added ? "is-added" : ""}" data-id="${item.id}">
              ${added ? "В смете ✓" : "+ Добавить"}
            </button>
          </div>
        </article>
      `;
    }).join("");

    deck.querySelectorAll(".add-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.id;
        const item = items.find((i) => i.id === id);
        if (!item) return;
        if (basket.has(id)) basket.delete(id);
        else basket.set(id, item);
        renderDeck();
        renderBasket();
      });
    });
  }

  function renderBasket() {
    const list = document.getElementById("basketList");
    const totalEl = document.getElementById("basketTotal");
    if (basket.size === 0) {
      list.innerHTML = `<li class="empty-msg">Нажмите «+ Добавить» на нужной услуге слева</li>`;
      totalEl.textContent = "0 BYN";
      return;
    }
    let sum = 0;
    list.innerHTML = Array.from(basket.values()).map((it) => {
      sum += it.price;
      return `<li><span>${it.title}</span><strong>${it.price} BYN</strong></li>`;
    }).join("");
    totalEl.textContent = `от ${sum} BYN`;
  }

  function initWorkspace() {
    renderDeck();
    renderBasket();
    document.querySelectorAll("[data-cat]").forEach((tab) => {
      tab.addEventListener("click", () => {
        document.querySelectorAll("[data-cat]").forEach((t) => {
          t.classList.remove("is-active");
          t.setAttribute("aria-selected", "false");
        });
        tab.classList.add("is-active");
        tab.setAttribute("aria-selected", "true");
        currentCat = tab.dataset.cat;
        renderDeck();
      });
    });

    document.getElementById("applyBasketBtn").addEventListener("click", () => {
      const names = Array.from(basket.values()).map((x) => x.title).join(", ");
      const total = document.getElementById("basketTotal").textContent;
      document.getElementById("dvNote").value = names ? `${names} (${total})` : "Диагностика устройства";
      document.getElementById("intake").scrollIntoView({ behavior: "smooth" });
    });
  }

  function formatPhone(raw) {
    let d = raw.replace(/\D/g, "");
    if (d.startsWith("80")) d = "375" + d.slice(2);
    else if (/^(29|33|44|25|17)/.test(d)) d = "375" + d;
    else if (!d.startsWith("375") && d.length > 0) d = "375" + d;
    d = d.slice(0, 12);
    let out = "";
    if (d.length > 0) out += "+" + d.slice(0, 3);
    if (d.length > 3) out += " (" + d.slice(3, 5);
    if (d.length >= 5) out += ")";
    if (d.length > 5) out += " " + d.slice(5, 8);
    if (d.length > 8) out += "-" + d.slice(8, 10);
    if (d.length > 10) out += "-" + d.slice(10, 12);
    return out;
  }

  function initForm() {
    const phone = document.getElementById("dvPhone");
    const form = document.getElementById("dvForm");
    const err = document.getElementById("dvErr");
    const ok = document.getElementById("dvOk");
    phone.addEventListener("input", () => { phone.value = formatPhone(phone.value); });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      err.hidden = true;
      ok.hidden = true;
      const name = document.getElementById("dvName").value.trim();
      const digits = phone.value.replace(/\D/g, "");
      const consent = document.getElementById("dvConsent").checked;
      if (!name) { err.textContent = "Укажите имя."; err.hidden = false; return; }
      if (digits.length !== 12) { err.textContent = "Введите телефон в формате +375 (XX) XXX-XX-XX."; err.hidden = false; return; }
      if (!consent) { err.textContent = "Подтвердите согласие по Закону РБ № 99-З."; err.hidden = false; return; }
      ok.hidden = false;
      form.reset();
    });
  }

  function initModal() {
    const modal = document.getElementById("legalModal");
    [document.getElementById("openLegalBtn"), document.getElementById("footerLegalBtn")].forEach((b) => {
      b && b.addEventListener("click", () => { modal.hidden = false; });
    });
    document.getElementById("closeLegalBtn").addEventListener("click", () => { modal.hidden = true; });
    modal.addEventListener("click", (e) => { if (e.target === modal) modal.hidden = true; });
  }

  function initAnimations() {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || typeof gsap === "undefined") return;
    const title = document.querySelector("[data-split-words]");
    if (title) {
      const words = title.textContent.trim().split(/\s+/);
      title.innerHTML = words.map((w) => `<span class="word-wrap"><span class="word-inner">${w}</span></span>`).join(" ");
      gsap.from(".word-inner", { yPercent: 105, duration: 0.7, stagger: 0.04, ease: "power3.out" });
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    initWorkspace();
    initForm();
    initModal();
    initAnimations();
  });
})();

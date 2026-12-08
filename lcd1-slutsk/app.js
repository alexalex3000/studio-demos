(function () {
  function initEstimator() {
    let dev = "Смартфон";
    let mult = 1;
    let fault = "Замена дисплейного модуля";
    let base = 80;
    const totalEl = document.getElementById("lcdTotal");
    const noteEl = document.getElementById("lcdNote");

    function update() {
      const sum = Math.round(base * mult);
      totalEl.textContent = `от ${sum} BYN`;
    }

    document.querySelectorAll("[data-dev]").forEach((b) => {
      b.addEventListener("click", () => {
        document.querySelectorAll("[data-dev]").forEach((x) => x.classList.remove("is-active"));
        b.classList.add("is-active");
        dev = b.dataset.dev;
        mult = Number(b.dataset.mult || 1);
        update();
      });
    });

    document.querySelectorAll("[data-fault]").forEach((b) => {
      b.addEventListener("click", () => {
        document.querySelectorAll("[data-fault]").forEach((x) => x.classList.remove("is-active"));
        b.classList.add("is-active");
        fault = b.dataset.fault;
        base = Number(b.dataset.base || 80);
        update();
      });
    });

    document.getElementById("transferBtn").addEventListener("click", () => {
      noteEl.value = `${dev} — ${fault} (${totalEl.textContent})`;
      document.getElementById("booking").scrollIntoView({ behavior: "smooth" });
    });
    update();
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
    const phone = document.getElementById("lcdPhone");
    const form = document.getElementById("lcdForm");
    const err = document.getElementById("lcdErr");
    const ok = document.getElementById("lcdOk");
    phone.addEventListener("input", () => { phone.value = formatPhone(phone.value); });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      err.hidden = true;
      ok.hidden = true;
      const name = document.getElementById("lcdName").value.trim();
      const digits = phone.value.replace(/\D/g, "");
      const consent = document.getElementById("lcdConsent").checked;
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
    if (reduced || typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") return;
    gsap.registerPlugin(ScrollTrigger);
    if (typeof Lenis !== "undefined") {
      const lenis = new Lenis({ duration: 1.0, smoothWheel: true });
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }
    const title = document.querySelector("[data-split-words]");
    if (title) {
      const words = title.textContent.trim().split(/\s+/);
      title.innerHTML = words.map((w) => `<span class="word-wrap"><span class="word-inner">${w}</span></span>`).join(" ");
      gsap.from(".word-inner", { yPercent: 105, duration: 0.7, stagger: 0.04, ease: "power3.out" });
    }
    gsap.to("[data-scroll-fill]", {
      backgroundPosition: "0% 0",
      ease: "none",
      scrollTrigger: { trigger: "[data-scroll-fill]", start: "top 90%", end: "bottom 95%", scrub: true }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initEstimator();
    initForm();
    initModal();
    initAnimations();
  });
})();

(function () {
  function initWorkbench() {
    let selectedDay = "Суббота";
    let selectedSlot = "Утро (08:00–12:00)";
    const guestRange = document.getElementById("guestRange");
    const guestVal = document.getElementById("guestVal");
    const broom = document.getElementById("addonBroom");
    const sheet = document.getElementById("addonSheet");
    const totalEl = document.getElementById("wbTotal");
    const detailsEl = document.getElementById("wbDetails");

    function update() {
      const guests = Number(guestRange.value || 2);
      guestVal.textContent = String(guests);
      const extras = (broom.checked ? Number(broom.value) : 0) + (sheet.checked ? Number(sheet.value) : 0);
      const sum = guests * 10 + extras;
      totalEl.textContent = `${sum} BYN`;
    }

    document.querySelectorAll("[data-day]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-day]").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        selectedDay = btn.dataset.day;
      });
    });

    document.querySelectorAll("[data-slot]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-slot]").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        selectedSlot = btn.dataset.slot;
      });
    });

    [guestRange, broom, sheet].forEach((el) => el.addEventListener("input", update));
    document.getElementById("transferSessionBtn").addEventListener("click", () => {
      detailsEl.value = `${selectedDay}, ${selectedSlot}, гостей: ${guestRange.value} (${totalEl.textContent})`;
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
    const phone = document.getElementById("wbPhone");
    const form = document.getElementById("wbForm");
    const err = document.getElementById("wbErr");
    const ok = document.getElementById("wbOk");
    phone.addEventListener("input", () => { phone.value = formatPhone(phone.value); });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      err.hidden = true;
      ok.hidden = true;
      const name = document.getElementById("wbName").value.trim();
      const digits = phone.value.replace(/\D/g, "");
      const consent = document.getElementById("wbConsent").checked;
      if (!name) { err.textContent = "Укажите имя."; err.hidden = false; return; }
      if (digits.length !== 12) { err.textContent = "Введите номер в формате +375 (XX) XXX-XX-XX."; err.hidden = false; return; }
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
    initWorkbench();
    initForm();
    initModal();
    initAnimations();
  });
})();

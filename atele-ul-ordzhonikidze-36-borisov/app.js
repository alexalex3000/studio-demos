(function () {
  function initEstimator() {
    const matEl = document.getElementById("materialSelect");
    const taskEl = document.getElementById("taskSelect");
    const totalEl = document.getElementById("estTotal");
    const btn = document.getElementById("sendToFormBtn");
    const noteEl = document.getElementById("luxNote");

    function update() {
      const base = Number(matEl.selectedOptions[0].dataset.base || 45);
      const mult = Number(taskEl.selectedOptions[0].dataset.mult || 1);
      const sum = Math.round(base * mult);
      totalEl.textContent = `от ${sum} BYN`;
    }

    matEl.addEventListener("change", update);
    taskEl.addEventListener("change", update);
    btn.addEventListener("click", () => {
      noteEl.value = `${matEl.selectedOptions[0].textContent} — ${taskEl.selectedOptions[0].textContent} (${totalEl.textContent})`;
      document.getElementById("booking").scrollIntoView({ behavior: "smooth" });
    });
    update();
  }

  function initFaq() {
    document.querySelectorAll(".faq-trigger").forEach((btn) => {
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
    const phoneEl = document.getElementById("luxPhone");
    const form = document.getElementById("luxForm");
    const errEl = document.getElementById("luxError");
    const okEl = document.getElementById("luxSuccess");

    phoneEl.addEventListener("input", () => { phoneEl.value = formatPhone(phoneEl.value); });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      errEl.hidden = true;
      okEl.hidden = true;
      const name = document.getElementById("luxName").value.trim();
      const digits = phoneEl.value.replace(/\D/g, "");
      const consent = document.getElementById("luxConsent").checked;
      if (!name) { errEl.textContent = "Пожалуйста, укажите имя."; errEl.hidden = false; return; }
      if (digits.length !== 12) { errEl.textContent = "Введите телефон в формате +375 (XX) XXX-XX-XX."; errEl.hidden = false; return; }
      if (!consent) { errEl.textContent = "Требуется согласие по Закону РБ № 99-З."; errEl.hidden = false; return; }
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
      const lenis = new Lenis({ duration: 1.05, smoothWheel: true });
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }

    gsap.to(".gold-progress", {
      scaleX: 1,
      ease: "none",
      scrollTrigger: { trigger: document.body, start: "top top", end: "bottom bottom", scrub: true }
    });

    const headline = document.querySelector("[data-split-words]");
    if (headline) {
      const words = headline.textContent.trim().split(/\s+/);
      headline.innerHTML = words.map((w) => `<span class="word-wrap"><span class="word-inner">${w}</span></span>`).join(" ");
      gsap.from(".word-inner", { yPercent: 105, duration: 0.8, stagger: 0.04, ease: "power3.out" });
    }

    gsap.to("[data-parallax-emblem]", {
      y: -18,
      ease: "none",
      scrollTrigger: { trigger: ".split-showcase", start: "top top", end: "bottom top", scrub: true }
    });

    gsap.to("[data-scroll-fill]", {
      backgroundPosition: "0% 0",
      ease: "none",
      scrollTrigger: { trigger: "[data-scroll-fill]", start: "top 82%", end: "bottom 42%", scrub: true }
    });

    ScrollTrigger.batch("[data-batch-item]", {
      start: "top 88%",
      once: true,
      onEnter: (els) => gsap.from(els, { y: 20, opacity: 0.2, duration: 0.55, stagger: 0.08, clearProps: "transform,opacity" })
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initEstimator();
    initFaq();
    initForm();
    initModal();
    initAnimations();
  });
})();

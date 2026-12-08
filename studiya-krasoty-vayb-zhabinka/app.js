(function () {
  function initPicker() {
    const picked = new Map();
    const totalEl = document.getElementById("vbTotal");
    const noteEl = document.getElementById("vbNote");
    function update() {
      let s = 0;
      picked.forEach((v) => { s += v; });
      totalEl.textContent = `${s} BYN`;
    }
    document.querySelectorAll(".proc-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const n = btn.dataset.name;
        const p = Number(btn.dataset.price || 0);
        if (picked.has(n)) { picked.delete(n); btn.classList.remove("is-picked"); }
        else { picked.set(n, p); btn.classList.add("is-picked"); }
        update();
      });
    });
    document.getElementById("applyVbBtn").addEventListener("click", () => {
      const list = Array.from(picked.keys()).join(", ");
      noteEl.value = list ? `${list} (${totalEl.textContent})` : "Консультация мастера";
      document.getElementById("booking").scrollIntoView({ behavior: "smooth" });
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
    const phone = document.getElementById("vbPhone");
    const form = document.getElementById("vbForm");
    const err = document.getElementById("vbErr");
    const ok = document.getElementById("vbOk");
    phone.addEventListener("input", () => { phone.value = formatPhone(phone.value); });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      err.hidden = true;
      ok.hidden = true;
      const name = document.getElementById("vbName").value.trim();
      const digits = phone.value.replace(/\D/g, "");
      const consent = document.getElementById("vbConsent").checked;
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
      scrollTrigger: { trigger: "[data-scroll-fill]", start: "top 88%", end: "bottom 95%", scrub: true }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initPicker();
    initForm();
    initModal();
    initAnimations();
  });
})();

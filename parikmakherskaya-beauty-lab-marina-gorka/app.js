(function () {
  function initPicker() {
    const picked = new Map();
    const totalEl = document.getElementById("blTotal");
    const commentEl = document.getElementById("blComment");

    function update() {
      let sum = 0;
      picked.forEach((v) => { sum += v; });
      totalEl.textContent = `${sum} BYN`;
    }

    document.querySelectorAll(".lab-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        const name = btn.dataset.item;
        const price = Number(btn.dataset.price || 0);
        if (picked.has(name)) {
          picked.delete(name);
          btn.classList.remove("is-picked");
        } else {
          picked.set(name, price);
          btn.classList.add("is-picked");
        }
        update();
      });
    });

    document.getElementById("toBookingBtn").addEventListener("click", () => {
      const list = Array.from(picked.keys()).join(", ");
      commentEl.value = list ? `${list} (${totalEl.textContent})` : "Консультация мастера";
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
    const phone = document.getElementById("blPhone");
    const form = document.getElementById("blForm");
    const err = document.getElementById("blErr");
    const ok = document.getElementById("blOk");
    phone.addEventListener("input", () => { phone.value = formatPhone(phone.value); });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      err.hidden = true;
      ok.hidden = true;
      const name = document.getElementById("blName").value.trim();
      const digits = phone.value.replace(/\D/g, "");
      const consent = document.getElementById("blConsent").checked;
      if (!name) { err.textContent = "Укажите имя."; err.hidden = false; return; }
      if (digits.length !== 12) { err.textContent = "Введите телефон в формате +375 (XX) XXX-XX-XX."; err.hidden = false; return; }
      if (!consent) { err.textContent = "Подтвердите согласие по Закону РБ № 99-З."; err.hidden = false; return; }
      ok.hidden = false;
      form.reset();
    });
  }

  function initModal() {
    const modal = document.getElementById("legalModal");
    document.getElementById("openLegalBtn").addEventListener("click", () => { modal.hidden = false; });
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

    const mm = gsap.matchMedia();
    mm.add("(min-width: 901px)", () => {
      const track = document.getElementById("hTrack");
      const panels = gsap.utils.toArray(".h-panel");
      if (!track || panels.length < 2) return;
      const tween = gsap.to(track, {
        xPercent: -100 * (panels.length - 1) / panels.length,
        ease: "none",
        scrollTrigger: {
          trigger: "#hViewport",
          pin: true,
          scrub: 0.8,
          end: () => "+=" + window.innerWidth * (panels.length - 1)
        }
      });

      document.querySelectorAll(".ch-link, #toBookingBtn, .cover-actions a[href^='#']").forEach((a) => {
        a.addEventListener("click", (e) => {
          const targetId = a.getAttribute("href");
          const idx = panels.findIndex((p) => "#" + p.id === targetId);
          if (idx >= 0 && tween.scrollTrigger) {
            e.preventDefault();
            const st = tween.scrollTrigger;
            const y = st.start + (st.end - st.start) * (idx / (panels.length - 1));
            window.scrollTo({ top: y, behavior: "auto" });
          }
        });
      });
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initPicker();
    initForm();
    initModal();
    initAnimations();
  });
})();

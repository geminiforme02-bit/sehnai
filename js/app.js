/* =========================================================
   HOTEL SHAHNAI — scroll-driven experience
   ========================================================= */

gsap.registerPlugin(ScrollTrigger);

/* ----- Config ----- */
const FRAME_COUNT = 240;
const FRAME_PATH = (i) => `frames/frame_${String(i + 1).padStart(4, "0")}.webp`;
const FRAME_SPEED = 1.5;     // cooker reaches full whistle ~65% through the experience
const IMAGE_SCALE = 0.86;    // padded cover
const WHATSAPP_NUMBER = "918146748311"; // Hotel Shahnai — confirm before launch

/* ----- DOM ----- */
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d", { alpha: false });
const canvasWrap = document.querySelector(".canvas-wrap");
const heroSection = document.getElementById("hero");
const experience = document.getElementById("experience");
const loader = document.getElementById("loader");
const barFill = document.getElementById("loader-bar-fill");
const percentEl = document.getElementById("loader-percent");

/* ===========================================================
   1. LENIS SMOOTH SCROLL
   =========================================================== */
const lenis = new Lenis({
  duration: 1.2,
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  smoothWheel: true,
});
lenis.on("scroll", ScrollTrigger.update);
gsap.ticker.add((time) => lenis.raf(time * 1000));
gsap.ticker.lagSmoothing(0);

/* Anchor links → lenis scroll */
document.querySelectorAll('a[href^="#"]').forEach((a) => {
  a.addEventListener("click", (e) => {
    const target = document.querySelector(a.getAttribute("href"));
    if (!target) return;
    e.preventDefault();
    lenis.scrollTo(target, { offset: -10 });
    closeNav();
  });
});

/* ===========================================================
   2. CANVAS SIZING + RENDER (padded cover, sampled bg)
   =========================================================== */
const frames = new Array(FRAME_COUNT);
let currentFrame = 0;
let bgColor = "#f4efe6";

function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawFrame(currentFrame);
}

function sampleBgColor(img) {
  try {
    const s = document.createElement("canvas");
    s.width = 8; s.height = 8;
    const sctx = s.getContext("2d");
    sctx.drawImage(img, 0, 0, 8, 8);
    const d = sctx.getImageData(0, 0, 8, 8).data;
    // sample the four corners
    const idx = [0, 7 * 4, 56 * 4, 63 * 4];
    let r = 0, g = 0, b = 0;
    idx.forEach((i) => { r += d[i]; g += d[i + 1]; b += d[i + 2]; });
    r = Math.round(r / 4); g = Math.round(g / 4); b = Math.round(b / 4);
    bgColor = `rgb(${r},${g},${b})`;
  } catch (e) { /* tainted canvas fallback */ }
}

function drawFrame(index) {
  const img = frames[index];
  const cw = window.innerWidth;
  const ch = window.innerHeight;
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, cw, ch);
  if (!img) return;
  const iw = img.naturalWidth, ih = img.naturalHeight;
  const scale = Math.max(cw / iw, ch / ih) * IMAGE_SCALE;
  const dw = iw * scale, dh = ih * scale;
  const dx = (cw - dw) / 2, dy = (ch - dh) / 2;
  ctx.drawImage(img, dx, dy, dw, dh);
}

window.addEventListener("resize", resizeCanvas);

/* ===========================================================
   3. TWO-PHASE FRAME PRELOAD
   =========================================================== */
let loadedCount = 0;
function setProgress(p) {
  const pct = Math.round(p * 100);
  barFill.style.width = pct + "%";
  percentEl.textContent = pct + "%";
}

function loadFrame(i) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      frames[i] = img;
      loadedCount++;
      setProgress(loadedCount / FRAME_COUNT);
      if (i % 18 === 0) sampleBgColor(img);
      resolve();
    };
    img.onerror = () => { loadedCount++; setProgress(loadedCount / FRAME_COUNT); resolve(); };
    img.src = FRAME_PATH(i);
  });
}

async function preload() {
  // Phase 1: first 12 frames for fast first paint
  const firstBatch = [];
  for (let i = 0; i < 12 && i < FRAME_COUNT; i++) firstBatch.push(loadFrame(i));
  await Promise.all(firstBatch);
  resizeCanvas();
  drawFrame(0);

  // Phase 2: remaining frames
  const rest = [];
  for (let i = 12; i < FRAME_COUNT; i++) rest.push(loadFrame(i));
  await Promise.all(rest);

  finishLoad();
}

function finishLoad() {
  resizeCanvas();
  loader.classList.add("hidden");
  initExperience();
  ScrollTrigger.refresh();
}

/* ===========================================================
   4. EXPERIENCE — video fixed behind, panels scroll in front
   =========================================================== */
function initExperience() {

  /* 4a. Frame ↔ scroll binding (driven by the experience block) */
  ScrollTrigger.create({
    trigger: experience,
    start: "top top",
    end: "bottom bottom",
    scrub: true,
    onUpdate: (self) => {
      const accel = Math.min(self.progress * FRAME_SPEED, 1);
      const index = Math.min(Math.floor(accel * FRAME_COUNT), FRAME_COUNT - 1);
      if (index !== currentFrame) {
        currentFrame = index;
        requestAnimationFrame(() => drawFrame(currentFrame));
      }
    },
  });

  /* 4b. Hero fade + circle-wipe reveal of the video as the hero scrolls away */
  ScrollTrigger.create({
    trigger: heroSection,
    start: "top top",
    end: "bottom top",
    scrub: true,
    onUpdate: (self) => {
      const p = self.progress;
      heroSection.style.opacity = Math.max(0, 1 - p * 1.4);
      const radius = Math.min(85, p * 130); // fully revealed before hero leaves
      canvasWrap.style.clipPath = `circle(${radius}% at 50% 50%)`;
    },
  });
  // keep canvas fully revealed once the hero is gone
  ScrollTrigger.create({
    trigger: heroSection,
    start: "bottom top",
    onEnter: () => { canvasWrap.style.clipPath = "circle(85% at 50% 50%)"; },
    onLeaveBack: () => {},
  });

  /* 4c. Fade the video out as the experience hands off to page content */
  ScrollTrigger.create({
    trigger: experience,
    start: "bottom 85%",
    end: "bottom 35%",
    scrub: true,
    onUpdate: (self) => { canvasWrap.style.opacity = 1 - self.progress; },
  });

  /* 4d. Panel cards reveal as they enter (robust, normal-flow) */
  document.querySelectorAll(".reveal-card").forEach((card) => {
    ScrollTrigger.create({
      trigger: card,
      start: "top 82%",
      onEnter: () => card.classList.add("in"),
    });
  });

  /* 4e. Counters — fire when the stats card scrolls into view */
  ScrollTrigger.create({
    trigger: ".panel-card--dark",
    start: "top 75%",
    once: true,
    onEnter: () => {
      document.querySelectorAll(".stat-number").forEach((el) => {
        const target = parseFloat(el.dataset.value);
        const decimals = parseInt(el.dataset.decimals || "0");
        gsap.fromTo(el, { textContent: 0 }, {
          textContent: target, duration: 1.8, ease: "power1.out",
          snap: { textContent: decimals === 0 ? 1 : 0.01 },
        });
      });
    },
  });

  /* 4f. Marquee drift + visibility through the experience */
  document.querySelectorAll(".marquee-wrap").forEach((el) => {
    const speed = parseFloat(el.dataset.scrollSpeed) || -22;
    gsap.to(el.querySelector(".marquee-text"), {
      xPercent: speed, ease: "none",
      scrollTrigger: { trigger: experience, start: "top top", end: "bottom bottom", scrub: true },
    });
    ScrollTrigger.create({
      trigger: experience,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (self) => {
        const p = self.progress;
        let o = 0;
        if (p > 0.08 && p < 0.9) o = 1;
        else if (p >= 0.02 && p <= 0.08) o = (p - 0.02) / 0.06;
        else if (p >= 0.9 && p <= 0.96) o = 1 - (p - 0.9) / 0.06;
        el.style.opacity = o;
      },
    });
  });
}

/* ===========================================================
   7. NORMAL-FLOW REVEALS, NAV, TILT, ICONS
   =========================================================== */

/* Reveal on scroll */
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
}, { threshold: 0.15 });
document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

/* Header scrolled state */
const header = document.querySelector(".site-header");
ScrollTrigger.create({
  start: "top -80",
  onUpdate: () => {},
});
window.addEventListener("scroll", () => {
  if (window.scrollY > 60) header.classList.add("scrolled");
  else header.classList.remove("scrolled");
});

/* Mobile nav */
const navToggle = document.querySelector(".nav-toggle");
const navLinks = document.querySelector(".nav-links");
function closeNav() { navLinks.classList.remove("open"); navToggle.classList.remove("open"); }
navToggle.addEventListener("click", () => {
  navLinks.classList.toggle("open");
  navToggle.classList.toggle("open");
});

/* 3D tilt on menu cards */
document.querySelectorAll("[data-tilt]").forEach((card) => {
  card.addEventListener("mousemove", (e) => {
    const r = card.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    card.style.transform = `rotateY(${px * 8}deg) rotateX(${-py * 8}deg) translateY(-6px)`;
  });
  card.addEventListener("mouseleave", () => { card.style.transform = ""; });
});

/* Floating hero icons — gentle bob + scroll parallax */
gsap.utils.toArray(".fi").forEach((el, i) => {
  gsap.to(el, { y: "+=18", rotation: i % 2 ? 6 : -6, duration: 2.4 + i * 0.4, ease: "sine.inOut", yoyo: true, repeat: -1 });
});
gsap.to(".float-icons", {
  yPercent: 30, ease: "none",
  scrollTrigger: { trigger: heroSection, start: "top top", end: "bottom top", scrub: true },
});

/* Hero heading word reveal */
gsap.from(".hero-heading span", { y: 60, opacity: 0, stagger: 0.08, duration: 1, ease: "power3.out", delay: 0.2 });
gsap.from(".hero-content .section-label, .hero-tagline, .hero-actions", { y: 30, opacity: 0, stagger: 0.12, duration: 0.9, ease: "power3.out", delay: 0.6 });

/* Year */
document.getElementById("year").textContent = new Date().getFullYear();

/* ===========================================================
   8. BOOKING FORM → WHATSAPP
   =========================================================== */
const form = document.getElementById("booking-form");
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const required = ["name", "phone", "guests", "date", "time"];
  let valid = true;
  required.forEach((n) => {
    const el = form.elements[n];
    if (!el.value) { el.classList.add("invalid"); valid = false; }
    else el.classList.remove("invalid");
  });
  if (!valid) {
    const firstBad = form.querySelector(".invalid");
    if (firstBad) firstBad.focus();
    return;
  }

  const v = (n) => (form.elements[n].value || "").trim();
  const dateStr = v("date");
  const niceDate = dateStr ? new Date(dateStr + "T00:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : "";

  const lines = [
    "*New Table Booking — Hotel Shahnai*",
    "",
    `👤 Name: ${v("name")}`,
    `📞 Phone: ${v("phone")}`,
    `👥 Guests: ${v("guests")}`,
    `📅 Date: ${niceDate}`,
    `🕒 Time: ${v("time")}`,
  ];
  if (v("occasion")) lines.push(`🎉 Occasion: ${v("occasion")}`);
  if (v("request")) lines.push(`📝 Request: ${v("request")}`);
  lines.push("", "Please confirm my table. Thank you!");

  const text = encodeURIComponent(lines.join("\n"));
  const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${text}`;
  window.open(url, "_blank");
});

/* ===========================================================
   START
   =========================================================== */
preload();

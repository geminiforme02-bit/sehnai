/* =========================================================
   HOTEL SHAHNAI — scroll-driven experience
   ========================================================= */

gsap.registerPlugin(ScrollTrigger);

/* ----- Config ----- */
const FRAME_COUNT = 240;
const FRAME_PATH = (i) => `frames/frame_${String(i + 1).padStart(4, "0")}.webp`;
const FRAME_SPEED = 2.0;     // product animation completes ~50% scroll
const IMAGE_SCALE = 0.86;    // padded cover
const WHATSAPP_NUMBER = "918146748311"; // Hotel Shahnai — confirm before launch

/* ----- DOM ----- */
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d", { alpha: false });
const canvasWrap = document.querySelector(".canvas-wrap");
const heroSection = document.getElementById("hero");
const scrollContainer = document.getElementById("scroll-container");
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
  ScrollTrigger.refresh();
  initSectionAnimations();
}

/* ===========================================================
   4. FRAME ↔ SCROLL BINDING
   =========================================================== */
ScrollTrigger.create({
  trigger: scrollContainer,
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

/* ===========================================================
   5. HERO CIRCLE-WIPE REVEAL + canvas fade-out near end
   =========================================================== */
ScrollTrigger.create({
  trigger: scrollContainer,
  start: "top top",
  end: "bottom bottom",
  scrub: true,
  onUpdate: (self) => {
    const p = self.progress;
    // hero fades out as scroll begins
    heroSection.style.opacity = Math.max(0, 1 - p * 16);
    // canvas circle-wipe reveal
    const wipe = Math.min(1, Math.max(0, (p - 0.01) / 0.06));
    const radius = wipe * 78;
    // keep video visible behind the info until the very end, then hand off to page content
    const fadeOut = p > 0.97 ? Math.max(0, 1 - (p - 0.97) / 0.03) : 1;
    canvasWrap.style.clipPath = `circle(${radius}% at 50% 50%)`;
    canvasWrap.style.opacity = fadeOut;
  },
});

/* ===========================================================
   6. SECTION ANIMATIONS
   =========================================================== */
function initSectionAnimations() {
  document.querySelectorAll(".scroll-section").forEach(setupSectionAnimation);
  initDarkOverlay(0.6, 0.8);
  initMarquee();
  initCounters();
}

function setupSectionAnimation(section) {
  const type = section.dataset.animation;
  const persist = section.dataset.persist === "true";
  const enter = parseFloat(section.dataset.enter) / 100;
  const leave = parseFloat(section.dataset.leave) / 100;
  const children = section.querySelectorAll(
    ".section-label, .section-heading, .section-body, .feat-price, .mini-item, .hero-actions, .btn, .stat"
  );

  const tl = gsap.timeline({ paused: true });
  switch (type) {
    case "fade-up":
      tl.from(children, { y: 50, opacity: 0, stagger: 0.12, duration: 0.9, ease: "power3.out" }); break;
    case "slide-left":
      tl.from(children, { x: -90, opacity: 0, stagger: 0.14, duration: 0.9, ease: "power3.out" }); break;
    case "slide-right":
      tl.from(children, { x: 90, opacity: 0, stagger: 0.14, duration: 0.9, ease: "power3.out" }); break;
    case "scale-up":
      tl.from(children, { scale: 0.85, opacity: 0, stagger: 0.12, duration: 1.0, ease: "power2.out" }); break;
    case "rotate-in":
      tl.from(children, { y: 40, rotation: 3, opacity: 0, stagger: 0.1, duration: 0.9, ease: "power3.out" }); break;
    case "stagger-up":
      tl.from(children, { y: 60, opacity: 0, stagger: 0.15, duration: 0.8, ease: "power3.out" }); break;
    case "clip-reveal":
      tl.from(children, { clipPath: "inset(100% 0 0 0)", opacity: 0, stagger: 0.15, duration: 1.2, ease: "power4.inOut" }); break;
    default:
      tl.from(children, { y: 50, opacity: 0, stagger: 0.12, duration: 0.9, ease: "power3.out" });
  }

  // initial hidden state
  gsap.set(section, { autoAlpha: 0 });
  let played = false;

  ScrollTrigger.create({
    trigger: scrollContainer,
    start: "top top",
    end: "bottom bottom",
    scrub: true,
    onUpdate: (self) => {
      const p = self.progress;
      const inRange = p >= enter && p <= leave;
      if (inRange || (persist && p > leave)) {
        gsap.set(section, { autoAlpha: 1 });
        if (!played) { tl.play(); played = true; }
      } else {
        if (!persist) {
          gsap.set(section, { autoAlpha: 0 });
          if (played) { tl.progress(0).pause(); played = false; }
        }
      }
    },
  });
}

/* ----- Dark overlay (for stats) ----- */
function initDarkOverlay(enter, leave) {
  const overlay = document.getElementById("dark-overlay");
  const fade = 0.04;
  ScrollTrigger.create({
    trigger: scrollContainer,
    start: "top top",
    end: "bottom bottom",
    scrub: true,
    onUpdate: (self) => {
      const p = self.progress;
      let opacity = 0;
      if (p >= enter - fade && p <= enter) opacity = (p - (enter - fade)) / fade;
      else if (p > enter && p < leave) opacity = 0.9;
      else if (p >= leave && p <= leave + fade) opacity = 0.9 * (1 - (p - leave) / fade);
      overlay.style.opacity = opacity * (canvasWrap.style.opacity === "" ? 1 : parseFloat(canvasWrap.style.opacity || 1));
    },
  });
}

/* ----- Marquee ----- */
function initMarquee() {
  document.querySelectorAll(".marquee-wrap").forEach((el) => {
    const speed = parseFloat(el.dataset.scrollSpeed) || -22;
    gsap.to(el.querySelector(".marquee-text"), {
      xPercent: speed,
      ease: "none",
      scrollTrigger: { trigger: scrollContainer, start: "top top", end: "bottom bottom", scrub: true },
    });
    ScrollTrigger.create({
      trigger: scrollContainer,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (self) => {
        const p = self.progress;
        // visible through the mid experience, fade at the ends
        let o = 0;
        if (p > 0.12 && p < 0.85) o = 1;
        else if (p >= 0.05 && p <= 0.12) o = (p - 0.05) / 0.07;
        else if (p >= 0.85 && p <= 0.92) o = 1 - (p - 0.85) / 0.07;
        el.style.opacity = o;
      },
    });
  });
}

/* ----- Counters ----- */
function initCounters() {
  document.querySelectorAll(".stat-number").forEach((el) => {
    const target = parseFloat(el.dataset.value);
    const decimals = parseInt(el.dataset.decimals || "0");
    gsap.fromTo(el, { textContent: 0 }, {
      textContent: target,
      duration: 2,
      ease: "power1.out",
      snap: { textContent: decimals === 0 ? 1 : 0.01 },
      scrollTrigger: {
        trigger: scrollContainer,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => { /* gate by progress below */ },
      },
    });
  });
  // re-trigger counting when stats section enters its range
  let counted = false;
  ScrollTrigger.create({
    trigger: scrollContainer,
    start: "top top",
    end: "bottom bottom",
    scrub: true,
    onUpdate: (self) => {
      if (self.progress > 0.6 && self.progress < 0.8 && !counted) {
        counted = true;
        document.querySelectorAll(".stat-number").forEach((el) => {
          const target = parseFloat(el.dataset.value);
          gsap.fromTo(el, { textContent: 0 }, {
            textContent: target, duration: 1.8, ease: "power1.out",
            snap: { textContent: 1 },
          });
        });
      } else if (self.progress < 0.55) {
        counted = false;
      }
    },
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

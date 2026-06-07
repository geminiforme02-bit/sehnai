# Hotel Shahnai — Mukerian

A premium, scroll-driven website for **Hotel Shahnai**, a Punjabi family restaurant & bar on the National Highway in Mukerian, Punjab.

Built as a single-page experience with three sections:

- **Home** — animated hero, a scroll-driven steaming-cooker canvas animation, and the full menu.
- **Book a Table** — a booking form that sends the request straight to the restaurant on WhatsApp.
- **About** — the story, stats, and guest reviews.

## Tech

Vanilla HTML / CSS / JS, no bundler. Uses CDN libraries:

- [Lenis](https://github.com/darkroomengineering/lenis) — smooth scroll
- [GSAP + ScrollTrigger](https://gsap.com/) — animation choreography
- HTML Canvas — frame-by-frame video playback bound to scroll

The hero animation is rendered from `frames/` (WebP frames extracted from a pressure-cooker video with FFmpeg).

## Run locally

```bash
python -m http.server 8000
# then open http://localhost:8000
```

> Must be served over HTTP — opening `index.html` via `file://` will not load the frames.

## Contact

📍 National Highway, Mukerian, Punjab 144211 · 📞 +91 81467 48311 · 📸 [@hotel_shahnai_mukerian](https://www.instagram.com/hotel_shahnai_mukerian/)

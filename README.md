# Sidharth V Kurup — Digital Monograph

Pure-scroll personal digital identity website built with **React**, **Vite**, **Tailwind CSS**, **GSAP + ScrollTrigger**, **Lenis**, **Lucide**, and a pure native **Web Audio API** studio-reverb micro-acoustics engine.

## Architecture

- `index.html` — Google Fonts (`Inter`, `Syne`, `JetBrains Mono`), inline monochrome favicon, and SEO metadata.
- `src/index.css` — Tailwind CSS v4, 3% SVG film-grain overlay, architectural studio portrait edge dissolve, sinking 4px scrollbar, and cinema utilities.
- `src/data/profile.js` — Single source of truth for all monograph copy, domains of inquiry, and the modular `archive` credentials array.
- `src/utils/acoustics.js` — Zero-dependency Web Audio API precision acoustics synthesizer with synthesized stereo room convolution reverb, D-add9 harmonic cohesion, silk rotary scroll detents, and tactile hardware clicks.
- `src/App.jsx` — Complete 7-chapter pure-scroll experience with Lenis smooth scroll synced to GSAP timelines, pinned Manifesto & horizontal Domains gallery, and read-only credential lightbox.
- `public/portrait.png` — Full-bleed monochrome studio hero portrait.
- `public/certificates/` — Directory for future certificate uploads referenced in `src/data/profile.js`.

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
npm run preview
```

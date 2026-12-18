# Avengers: Doomsday — Fan Concept Site

A cinematic, scroll-driven fan concept site for *Avengers: Doomsday* (now in theaters, 12.18.26).
Designed & built by [@buildwith.gautam](https://www.instagram.com/buildwith.gautam/).

> Fan concept. Not affiliated with Marvel Studios or Disney. All film footage and characters belong to their owners.

## What's inside

- **Loader:** Marvel-style intro clip with a premium curtain reveal into the hero.
- **I · The Mask (hero):** a WebGL Doom/Stark split face. A lightning bolt strikes down the rift, the hall flashes, and the faces burn open. It keeps crackling, re-strikes on idle, and lights whichever side your cursor is on. DOOM | face | SDAY title, a WebGL torch-lit hall, embers and a cursor torch.
- **II · Incursion:** a pinned, gap-free reel of four 2560px slow-motion shots that wipe into each other.
- **III · The Last Stand:** a horizontal pinned gallery with a velocity skew and a focus that lights the centred panel.
- **IV · Kneel:** an SVG-masked KNEEL title over footage.
- **V · Doomsday:** the title film plays on arrival, then holds on a blurred frame. It replays on re-entry. The trailer popup uses Marvel's official YouTube upload.
- **Motion:** GSAP (ScrollTrigger, SplitText), Lenis smooth scroll, three.js shaders, a custom reticle cursor and film grain. Scrolling up restores every section exactly.

## Stack

Next.js 16 (App Router) · React 19 · GSAP 3 · Lenis · three.js · TypeScript

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:3000. Built and tuned for a 1536×864 laptop viewport.

## Structure

- `src/components`: Loader, Nav, Hero (+ SplitFace, Hall), Incursion, Stand, Kneel, Finale, Trailer, Cursor
- `src/lib/motion.ts`: GSAP and Lenis setup
- `public/media`: the clips and images the site uses

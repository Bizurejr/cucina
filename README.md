# Cucina

A single lit kitchen in the dark, under the real night sky. Built with **Three.js** and **Vite**.

**Live:** https://bizurejr.github.io/cucina/

- **The kitchen.** A timber pavilion on an empty plain. A backlit cook works the wok, and your dishes sit plated on the counter. Click a plate to open its recipe.
- **Recipes.** Each recipe card has a method you step through, an ingredient checklist, timers for each step, and a note from the chef.
- **The sky.** The stars are computed in the browser (Julian date → local sidereal time → alt/az) from real J2000 star positions and 14 constellations. You can choose a city or use your location, scrub through the night, and tap a constellation to read about it.
- **Your dishes.** Add a photo and a method. The photo is cropped in the browser and saved to `localStorage`, and the dish shows up on the counter.

## Develop

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

Pushing to `main` deploys to GitHub Pages via `.github/workflows/deploy.yml`.

## Photo credits

All photos are from Wikimedia Commons, licensed CC BY 2.0, and cropped square.

- Ramen: Guilhem Vellut, *Tonkotsu Ramen Special, Hakata Choten, Paris*
- Salmon: HarshLight, *Sesame Soy Glazed Skuna Bay Salmon*
- Wings: Choo Yut Shing, *Fried Chicken Wings*

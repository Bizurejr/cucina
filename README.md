# ASTRO WOK — 3D Cyberpunk Anime Sky-Kitchen

A bold, interactive 3D cyberpunk rooftop cooking world built with **Three.js** and **Vite**:

- **3D Floating Cyber Sky-Kitchen:** Rain-slicked neo-rooftop deck suspended over a distant neon skyline, glowing L-shaped kitchen counter, overhead `ASTRO WOK` neon sign, swaying izakaya lanterns, animated wok flames/spices/steam, and a charismatic Black anime chef actively tossing the wok.
- **Interactive Holographic Dishes & Live Cook Mode:** Click any glowing 3D dish station (starting with *Neon Oxtail Ramen*, *Honey-Jerk Glazed Salmon*, and *Astro Crispy Wings & Cast-Iron Mac*) to open a cyberpunk recipe dossier with flavor telemetry, checkable mise-en-place ingredients, step-by-step cook cards, heat meters, and built-in countdown timers with Web Audio chimes.
- **Real-Time Starry Sky & Constellations:** Client-side astronomical engine (Julian Date + Local Sidereal Time + Equatorial→Horizontal projection) plotting real J2000 bright stars and 14 constellations, complete with city/GPS sky switcher, time-warp sky spinner, toggleable constellation lines & star labels, and clickable constellation lore cards.
- **Dish Upload Studio ("Drop a Dish"):** Upload your own cooked dishes (with client-side 1:1 photo resize/compression and `localStorage` persistence) to immediately spawn new glowing 3D dish pedestals in the sky-kitchen.

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
```

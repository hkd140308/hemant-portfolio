# Hemant Kumar: portfolio

**Live site: [hemant-portfolio-iota.vercel.app](https://hemant-portfolio-iota.vercel.app)**

An interactive 3D portfolio. Scroll to follow a vintage royal car through a Pink City gate, along a bazaar and past an observatory where each instrument is a project, then up above the clouds.

## What's inside

- **An opening you drive**: scroll and the car rolls up, the painted gates swing open and marigold petals fall as you pass through
- **One continuous 3D world**, modelled in code with Three.js
- **A living city**: a market with stalls and shoppers, char bagh gardens, fountains, and pigeons that scatter as you drive up
- **Three surprises**: an elephant crosses the road, Hydra's rings swing out for you to drive through, and a balloon lifts the car over the city
- **A 30-second version** at `/quick`, which also prints the résumé (`npm run resume`)
- **A lamp for every commit**: real public GitHub data, refreshed with `npm run github`
- **Buildings that assemble themselves** as you arrive, and a rain-washed street that reflects the lights at night
- **Day and night**: the sun sets, the moon and stars come out and the windows light up. Your choice is remembered
- **Working demos** for Baton, LLM Pipeline Explorer and Mini Google that move the 3D instruments
- **A sundial journey**, where picking a moment moves the sun
- **An original score**, “Gates of the Pink City”, with sitar, bansuri, santoor and tabla. The day and night versions blend as the sky changes. Seven more original tracks follow it. Sound stays off until you turn it on
- **Accessibility**: keyboard navigation, reduced-motion support and a still version when 3D isn't available

## Run locally

```bash
npm install
npm run dev
```

Then open http://localhost:4200.

## Where things are

- `app/content.ts`: the facts and project details
- `app/`: the page, demos and styles
- `world/`: the 3D scene, car, sky and music
- `legacy/index.html`: the previous single-file site
- `design-concepts/`: the three early design prototypes

Built with Next.js, React, TypeScript and Three.js, with AI assistance.

## Links

- GitHub: [hkd140308](https://github.com/hkd140308)
- LinkedIn: [hemant-kumar-16a868350](https://www.linkedin.com/in/hemant-kumar-16a868350)

## Credits

The garden trees, flowers, shrubs and grass come from the [Stylized Nature MegaKit](https://quaternius.com/packs/stylizednaturemegakit.html) by Quaternius (CC0). `scripts/nature.mjs` packs them for the web.

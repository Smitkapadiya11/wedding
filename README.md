# Shubh Vivah — 3D wedding invitation

A cinematic, scroll-driven 3D Indian wedding invitation built with React Three Fiber.

Guests break a wax seal on a velvet envelope, pull out a gold-foil card, walk through palace gates into a lantern-lit corridor of events, reach a mandap with a sacred fire, and finish under fireworks. Includes a live countdown, Google Calendar links, Google Maps, RSVP via WhatsApp, personal guest links (`/#guest-name`) and procedural tanpura + sitar music.

## Customise for a couple
Edit everything in `src/config.js` — names, families, date, events, venue, WhatsApp number and `shareURL` (set it to the deployed site URL).

## Run
```bash
npm install
npm run dev     # local preview
npm run build   # static site in dist/
```

Deploys to Vercel with zero config (framework: Vite).

Built with React, three.js, @react-three/fiber, @react-three/drei, @react-three/postprocessing. Fonts: Great Vibes, Marcellus, Cinzel Decorative, Mukta (SIL Open Font License).

Crafted by Kapadiya & Sons — https://www.kapadiya.tech/

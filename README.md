# SALTMARA — Carry the Moonseed Home

An original open-world courier game in the browser: one island with
six biomes (meadow, rice terraces, ash fields, beach, pine forest,
reef shallows), twelve named landmarks, and a seven-stop delivery
road that crosses terraces, ash fields and open sea.

You are the courier of Saltmara. Carry the glowing Moonseed from
Port Luma to Market Town, up the Sari Terraces, to the Shrine of
Rain, Windmill Hill, the Star Observatory and the Lighthouse of
Bells — then home again for festival night.

Built in Three.js with procedural 3D models: an athletic courier
with scarf, goggles, backpack and lantern; Tomas the shrine keeper;
Pip and his kite; storm wisps that stand and hunt on clawed feet;
an ox-cart and a sailboat. Every asset, sound and name is original
and generated in code — no network, no external files.

## Play

Open `game/index.html` in a desktop browser (no build step, no
network), or serve the folder with any static server.

- **WASD / arrows** — move · **Shift** — run · **Space** — jump
- **Drag mouse** — camera · **wheel** — zoom · **click / F** — lantern swing
- **E** — talk, ride the ox-cart, sail the boat, deliver the Moonseed
- **M** — island map · **N** — sound on/off
- Touch: left stick to move, E / Jump / Lamp buttons

Three ways to cross the world: on foot, by ox-cart on the roads,
and by sailboat around the reef. Collect 24 beach shells and road
coins, light 8 festival lanterns, dodge or repel the storm wisps,
heal in the hot spring east of the shrine, and watch the day turn
to festival night.

## Inside

- `game/index.html` — page shell and HUD
- `game/three.min.js` — Three.js r128 (vendored, local)
- `game/scene.js` — procedural 3D models and character animation
- `game/game.js` — island, quests, vehicles, wisps, map, audio
- `screenshots/` — four real renders (`?shot=1..4`)
- `main.ts` — make.fun entrypoint writing `game/`, `screenshots/`
  and `dossier.json` to `/output`

MIT — see `LICENSE`.

V2 adds a modern island map with circular rotating minimap, gradient
sky with golden-hour transitions, drifting clouds and birds, animated
sea with foam, swaying grass, fences and road lamps, particles for
dust, splashes and celebrations, camera shake/FOV/bob, phone
vibration, footsteps and ambient wind/water sound.

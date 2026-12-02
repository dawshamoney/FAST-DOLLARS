# دليل تطوير عالم رُوح | Rooh World development handoff

## ابدأ من هنا | Start here

This is the source for an **early interactive prototype**, not a finished AAA game. The owner wants to improve the existing project, exchange a ZIP with another developer/tool, and bring changes back for review and integration. Please preserve the existing functionality, third-party license notices and attribution. Do not claim features exist before implementing and testing them.

هذا هو كود **نسخة أولية قابلة للتجربة**، وليس لعبة مكتملة أو تصويرًا حيًا للعالم. يريد المالك تطوير النسخة الموجودة وإرجاع التغييرات للمراجعة والدمج. حافظ على الوظائف الحالية والإسناد والتراخيص، واذكر بوضوح ما لم يُنفّذ أو يُختبر.

- Live Pages preview at handoff: https://dawshamoney.github.io/FAST-DOLLARS/?v=2376619
- Source project: https://github.com/dawshamoney/FAST-DOLLARS
- Baseline implementation: commit `237661917c12812dd1c69b3deee6e067ffed7d57`. This handoff document was added afterward; it does not change the game.
- More detail and licenses: `README.md`, `ITCH_DESCRIPTION.md`, `public/assets/terrain-attribution.html`, `public/assets/vehicle-attribution.html`, and `src/vendor/opengeoworld/README.md`.
- Package contents: editable project source, assets and tests at the ZIP root; `handoff-extras/` contains the ready-built itch HTML5 ZIP, draft showcase media, and a fixed-public-point diagnostic screenshot. `handoff-extras/` is not required for development.
- This archive intentionally excludes `.git`, `node_modules`, `.env`, credentials, and temporary caches. Reinstall dependencies instead of shipping `node_modules`.

## Run and build | التشغيل والبناء

Requires Node.js 20+ and npm. Commands are run from the directory containing `package.json`:

```sh
npm ci
npm run dev
```

Open the Vite URL printed in the terminal. `npm run dev` starts Vite and the Node/WebSocket server; the Vite development server proxies `/api` and `/world-socket`. The browser must access services via same-origin paths, not `localhost` URLs embedded in browser code.

```sh
npm test                      # Node unit/integration tests
npm run build                 # default build into dist/
PORT=3001 npm start           # Express serves dist/ plus WebSocket
```

Static single-player builds:

```sh
GITHUB_PAGES=true VITE_STATIC_MODE=true npm run build
ITCH_BUILD=true VITE_STATIC_MODE=true npm run build
```

The Pages build expects `/FAST-DOLLARS/`; the itch build uses relative URLs so its `index.html` and assets work in a nested iframe. Zip the **contents** of `dist/` (with `index.html` at ZIP root) for HTML5 upload. The static build has no multiplayer/chat backend. `handoff-extras/rooh-itch-html5.zip` is the existing build, not source code; rebuild after source changes. It was tested in a local nested iframe with mocked map and elevation responses, not on every device or the owner's itch account.

### Browser diagnostics

The scripts under `scripts/` are separate from `npm test`. They use `playwright-core` and Chrome/Chromium (`CHROME_PATH`; default `/usr/bin/google-chrome`). In a development environment, install `playwright-core` without changing the lockfile if needed:

```sh
npm install --no-save --package-lock=false playwright-core
GITHUB_PAGES=true VITE_STATIC_MODE=true npm run build
node scripts/language-location-diagnostic.mjs
node scripts/driving-browser-diagnostic.mjs
MOBILE=true node scripts/driving-browser-diagnostic.mjs
node scripts/terrain-browser-diagnostic.mjs
node scripts/scene-browser-diagnostic.mjs
node scripts/streaming-browser-diagnostic.mjs
ITCH_BUILD=true VITE_STATIC_MODE=true npm run build -- --outDir .cache/itch-dist
node scripts/itch-build-diagnostic.mjs
```

Most browser diagnostics use locally mocked/synthetic data for deterministic tests. `live-browser-diagnostic.mjs` instead depends on external map services and runs as a non-blocking diagnostic in GitHub Actions; it is not a guarantee of global coverage or accuracy. The last published build passed 39 Node tests, the listed CI checks, and the fixed-point Alexandria live-data check. Tests do **not** establish that the visual terrain is correct.

## What currently exists | الموجود الآن

1. React/Vite landing page and fictional **Starter Valley** (`src/main.jsx`, `src/world.jsx`). It supports walking, flight, camera dragging, and a manually toggled day/night. It is fictional, not a real location.
2. Experimental geographic exploration (`src/real-world.jsx`): a small local area built from map data, walking and flight, nearby-area streaming, basic collision, first/third-person view, summon/enter/drive/exit a generic car. Buildings and road details are generated; no street photographs or photorealistic world tiles.
3. An interactive 2D place picker (`src/earth.jsx`), coordinates, an explicit Photon demo-server search and browser geolocation after user consent. Actual spawn may be moved to a nearby safe point. A separate interactive 3D city-map overview is `src/city-map.jsx`.
4. Arabic/English toggle (`src/language.jsx`, `src/translations.js`). Map labels and search results supplied by external providers are not guaranteed to be translated in all places.
5. A basic local WebSocket server and ephemeral chat for the **fictional valley only** when running the Node-backed build. The public Pages/itch HTML5 builds are static single-player and do not publish the server. The geographic world is single-player even with the local server. Do not publish the chat to the public without moderation, privacy, security and abuse-control work.
6. Approximate simulated sky and water; geographic sunlight follows calculated solar position and the device clock. No live weather feed. The valley's night button is a local visual toggle.

## Important unresolved issues | مشكلات مهمة غير محلولة

- **Severe unrealistic road slopes and cut/overlapping geometry remain around Alexandria**. `handoff-extras/alexandria-driving-diagnostic.jpg` is an actual fixed-public-coordinate capture after the previous improvements. Do not present the road issue as solved. The cause has not been conclusively isolated; smoothing and edge sampling alone did not fix the observed ramp. Reproduce against real map/elevation data and synthetic regressions, measure road/terrain/bridge/water heights, and inspect before-and-after screenshots. Avoid merely flattening the world while calling it accurate.
- Building facades, heights, ground textures, vehicles and scenery are approximations. Map and elevation data may be incomplete, outdated, noisy or unavailable. The player may encounter failures, abrupt edges, terrain/car alignment errors, or poor performance. The app is not a survey, digital twin, Street View or real-time Earth.
- There are **no simulated city pedestrians or traffic yet**, no live people/cars, no missions, no economy, and no AAA-quality open world. The requested ambition is future work, not a current deliverable. Any future pedestrians/traffic must be explicitly labelled as simulation.
- Geographic service availability, search coverage, geolocation permission and WebGL support vary. Photon is a public best-effort demo and may throttle or become unavailable; it is not guaranteed infrastructure for a scaled commercial product. An iframe host may block geolocation.
- Showcase screenshots are genuine captures of the prototype, but the first four depict the fictional valley and the fifth is a schematic 3D city map. The included silent ~30-second video is choppy and low resolution; it is a technical draft, not a polished marketing video.

## Code map | خريطة الكود

- `src/main.jsx` — entry, landing page, selecting and opening worlds; `src/error-boundary.jsx`, `src/recovery.js` — boot/lazy-chunk recovery.
- `src/earth.jsx`, `src/coordinates.js` — place selection, explicit search, geolocation and coordinate validation; `src/city-map.jsx` — MapLibre overview.
- `src/real-world.jsx` — geographic scene lifecycle, renderer, controls, streaming, car integration and UI. Changes should preserve safe spawning and cleanup when chunks are replaced.
- `src/vendor/opengeoworld/{data.js,vectortiles.js,mesh.js,roads.js,nature.js,facades.js}` — adapted MIT-licensed geographic-data decoding and scene construction. Keep vendor license and modification attribution.
- `src/elevation-frame.js`, `src/terrain-sampler.js`, `src/terrain-colors.js`, `src/bridge-surface.js` — elevation datum/smoothing, tile sampling, ground coloring and approximate bridge contact.
- `src/navigation.js`, `src/spawn.js`, `src/spatial-index.js`, `src/driving.js` — collisions, safe spawn, spatial lookup and arcade vehicle control.
- `src/environment.js`, `src/daylight.js`, `src/dispose-meshes.js` — sky/water, simulated sun and resource disposal.
- `server/index.js` — Express, WebSocket, room/session limits; `tests/` — Node tests and deterministic `.pbf` fixtures; `scripts/` — browser and recovery diagnostics.
- `public/assets/` and `public/images/` — bundled models, textures, license/attribution documents and AI-generated landing-page artwork. Promotional artwork is not gameplay footage.
- `.github/workflows/pages.yml` — builds/tests and deploys Pages from the original session branch. If using another repository or branch, review the trigger and GitHub Pages settings before enabling deployment.

## Data, commercial use and privacy | البيانات والتراخيص والخصوصية

- OpenStreetMap/OpenMapTiles data via OpenFreeMap: no paid key, commercial use supported by OpenFreeMap with attribution, but service availability is not guaranteed. OSM data has ODbL obligations; consult its actual terms for your use.
- AWS-hosted Tilezen/Mapzen terrain: no API key; data sources have different attribution requirements and accuracy. `public/assets/terrain-attribution.html` has the source credits.
- Photon public demo: no key, explicit submitted search only, best-effort and subject to reasonable-use limits. Search query is sent to the provider; do not use for sensitive information. The policy of the public Nominatim server restricts its use and does not allow it to be built into generic search by this type of agent platform; do not switch to it without reviewing its policy.
- Browser geolocation is requested only after a user click and permission; map/elevation providers see the requested area and connection information when the area loads. Review privacy and iframe permission policy before release.
- Vehicle: Comrade1280, CC BY 4.0, with changes and attribution listed in `public/assets/vehicle-attribution.html`. Other third-party models/textures and their licenses are documented in `README.md`. No external paid-key services are configured.
- Commercial release requires an independent review of all licenses, providers, privacy, server infrastructure, reliability and security. The code documentation is not legal advice.

## Returning changes | إعادة التغييرات

Return a ZIP with the edited project source and any new assets/licenses (exclude `node_modules`, `.git`, build caches, `.env` and credentials). Include a short change list, build/test commands and results, known failures, screenshots for visual changes, and the source/license of every added asset or service. If possible provide a patch or a clear list of changed files so changes can be reviewed against the baseline without overwriting unrelated work.

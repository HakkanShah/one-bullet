# One Bullet

You are the bullet. Fire, hold to slow time, drag to steer, and hit the one in red.
Seventy-eight shots in thirteen worlds, each world with its own danger. One finger, plain English, no accounts, no ads, no server.

## Run it

Any static web server works, for example `python3 -m http.server 8125`, then open http://localhost:8125/. There is no build step.

## How it is put together

| File | Job |
| --- | --- |
| `js/main.js` | Flight, camera, slow time, aim line, hits, screens |
| `js/levels.js`, `js/seeds.js` | The shots, in order |
| `js/extra.js` | How difficulty rises, moving targets, guards, shields, drones |
| `js/boot.js` | The animated opening |
| `js/worlds.js`, `js/stages.js` | The thirteen places and their hazards |
| `js/world.js` | Engine parts: shapes, collision by distance, breaking things |
| `js/people.js` | The ten people and how they move |
| `js/fx.js` | The bullet, weather, sky, aim line, smoke |
| `js/post.js` | The film look: glow, speed blur, shockwaves, focus |
| `js/tex.js`, `js/assets.js` | Surfaces and lighting |
| `js/impact.js` | What each bullet can break, and the chips, holes, dust and sparks of a hit |
| `js/gun.js` | The chamber and the rifled barrel the bullet flies out of |
| `js/sound.js` | Mixes the recorded sounds and music live: slow motion, ducking, wind, air of each world |

Speed: only things near the bullet move or collide, still objects are merged, each world loads its own pictures and frees the last one's, and picture quality drops a step if frames run long.

## Checks

With the server running on port 8125 and Playwright installed:

- `node tests/prove.cjs 0 78` plays every shot with an autopilot, to prove each can be made
- `node tests/hand.cjs <folder>` plays with a real pointer and checks every screen and size
- `node tests/shots.cjs <folder> 390 844 0:intro 20:1 45:boom` takes pictures

## Credits

- People: [MakeHuman](http://www.makehumancommunity.org/) base mesh, skins, hair and clothes, CC0. Built by `tools/people.py` and `tools/people-lod.mjs`.
- Surfaces and lighting: [Poly Haven](https://polyhaven.com/), CC0. Packed by `tools/photos.py`.
- Sounds, music and announcer made with [ElevenLabs](https://elevenlabs.io) on the free plan: credit is required and the game may not be sold or carry ads with them. The originals are in `sound/`; `python tools/sound.py` turns them into `assets/s-*.mp3` and `js/loops.js`.
- [three.js](https://threejs.org/), MIT. Barlow typeface, SIL Open Font License.

## Android app

`android/` is a small app that shows the game full screen. It copies the game files from this folder when it is built, works with no internet and asks for no internet permission.

Build it on your own machine: `cd android && ANDROID_HOME=<sdk> ./gradlew :app:assembleRelease`. The app lands in `android/app/build/outputs/apk/release/`.

Builds are signed with the test key in `android/app/test.keystore`. That is fine for trying the game on a phone. For the Play Store, make your own key, put its details in `android/key.properties` (`storeFile`, `storePassword`, `keyAlias`, `keyPassword`) and keep both out of the repo. `tests/icon.html` draws the app icon from the game's bullet.

Tests: `tests/prove.cjs` (every shot can be made), `tests/cheat.cjs` (flying along the edges does not win), `tests/back.cjs` (Back asks before leaving), `tests/power.cjs` (what each bullet breaks), `tests/fit.cjs` (every screen on eight phone sizes), `tests/hand.cjs` (real touches). `tests/survive.cjs` (a whole Survival run). Serve the folder on port 8125 first.

The signature on the opening screen is drawn from the font Mr De Haviland (SIL Open Font License).

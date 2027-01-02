# One Bullet

You are the bullet. Fire, hold to slow time, drag to steer, and hit the one in red.
Seventy-eight shots in thirteen worlds, each world with its own danger. Or play Endless: one bullet that never stops, through world after world. One finger, plain English, no accounts, no ads, no server.

<p><img src="docs/home.webp" width="19%" alt="Home page"> <img src="docs/barrel.webp" width="19%" alt="Ready to fire"> <img src="docs/fly.webp" width="19%" alt="In flight"> <img src="docs/endless.webp" width="19%" alt="Endless"> <img src="docs/win.webp" width="19%" alt="Target down"></p>

**Play on Android:** get the APK from [Releases](../../releases/latest). It keeps itself up to date.

## Run it

Any static web server works, for example `python3 -m http.server 8125`, then open http://localhost:8125/. There is no build step.

## How it is put together

| File | Job |
| --- | --- |
| `js/main.js` | Flight, camera, slow time, aim line, hits, screens |
| `js/levels.js`, `js/seeds.js` | The shots, in order |
| `js/endless.js`, `js/courses.js` | Endless: its courses, points and goals |
| `js/tour.js` | The opening look at a shot, from the target back to the barrel |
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
| `js/update.js` | The update card and settings, Android only |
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

`android/` is a small app that shows the game full screen. It copies the game files from this folder when it is built. The game works with no internet.

Build it: `cd android && ANDROID_HOME=<sdk> ./gradlew :app:assembleRelease`. The app lands in `android/app/build/outputs/apk/release/`. Without the release key it is signed with your own debug key: fine for your phone, but it cannot replace the official app.

### Updates

The app goes online for one thing: once a day it asks GitHub for this repo's newest release. `Updates.java` then does the rest.

1. It compares the release tag (`v1.10` is newer than `v1.9`) and finds the `.apk` in the release.
2. It downloads on Wi-Fi at once. On mobile data it waits a day for Wi-Fi first, and never downloads while roaming or with Data Saver on. A broken download goes on where it stopped.
3. It checks size, SHA-256, package name, version number and signing key. Android checks the key again.
4. It installs while the game is closed. On Android 12 and newer this needs no tap, once the player has allowed "Install unknown apps" for the game. Otherwise a notification opens the game's own update card.

Settings has a switch for automatic updates, a switch for notifications and a button to look now. To try it against your own server, build with `-Pfeed=http://<host>/latest.json`.

An app that updates itself is not allowed in the Play Store. A Play Store build must leave out `Updates`, `UpdateJob`, `UpdateEvents` and their permissions.

### Making a release

1. Put `one-bullet.jks` and `key.properties` in `android/`. Git ignores both. **Never share them, and never lose them: without this key no phone can take an update.**
2. Raise `versionCode` and `versionName` in `android/app/build.gradle`, and commit.
3. Run `tools/release.sh "What is new"`. It builds, checks the key and version, and makes the GitHub release. Or do it by hand on github.com: Releases, Draft a new release, tag `v` + the version name, attach the APK, Publish.

Tests: `tests/prove.cjs` (every shot can be made), `tests/cheat.cjs` (flying along the edges does not win), `tests/back.cjs` (Back asks before leaving), `tests/power.cjs` (what each bullet breaks), `tests/fit.cjs` (every screen on eight phone sizes), `tests/hand.cjs` (real touches). `tests/endless.cjs` (a whole Endless run), `tests/courses.cjs` (finds the Endless courses that can be flown), `tests/update.cjs` (update screens and the first-time demo). Serve the folder on port 8125 first.

The signature on the opening screen is drawn from the font Mr Dafoe (SIL Open Font License).

## Licence

The code is under the [MIT licence](LICENSE). The sounds, music and announcer (`sound/`, `assets/s-*.mp3`) are not: they come from ElevenLabs' free plan, for non-commercial use with credit. Replace them before you sell anything made from this. Other parts keep the licences listed under Credits.

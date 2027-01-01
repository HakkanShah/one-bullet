# One Bullet

You are the bullet. Tap to fire, hold to slow time, drag to steer, hit the red target. First playable test with five levels.

Plain HTML, CSS and JavaScript with three.js included. Works offline, no build step.

- `js/levels.js`: the five levels
- `js/world.js`: building blocks (glass, people, fans, shattering)
- `js/main.js`: flight, cameras, screens
- `js/sound.js`: synthesised sound

Run: `python3 -m http.server 8125`, then open http://localhost:8125

Tests: `node tests/fly.cjs <folder> 390x844 0 1` flies a level with an autopilot and saves pictures. `node tests/hand.cjs <folder> 390x844 p` plays with a real pointer.

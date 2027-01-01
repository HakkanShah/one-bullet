# Outprompt

**You're the AI now.** A 3D comedy puzzle. Robots rule the world, but they have bad eyes. One asks for a wizard, you put a traffic cone on a cat, and it believes you. Then the camera swings round and shows what it really was.

## How it plays
Drag the right things into the empty places. Size, angle and photo are automatic. A wrong thing costs a heart. Four photos beat a robot, and there are five robots.

## Run it
It is plain HTML and JavaScript with no build step, and works offline. Serve the folder and open it:

    python3 -m http.server 8000

## Where things are
| File | What it holds |
|---|---|
| `js/recipes.js` | The 40 things the AI can mistake, and the matching logic. Add a line to `list` to add one. |
| `js/props.js` | The 24 props, modelled in code. |
| `js/opponents.js` | The five AIs, their quirks and their lines. |
| `js/game.js` | Levels, tutorial, touch controls, photo, reveal, album, free play. Tuning values are at the top. |
| `js/audio.js` | Synthesised sound and music. |
| `vendor/` | three.js and fonts, with their licences. |

## Tests
`npm test` checks that every recipe can be solved with every prop it allows. `node tests/play.cjs new` plays the real page with a real pointer and needs Playwright. Other cases: `ai1` to `ai4`, `free`, `lose`, `small`, `wide`.

# Outprompt

**You're the AI now.** A 3D comedy puzzle. The screen is an AI's eye. It asks for a wizard, you hold a traffic cone over a cat, and in one flat photo it believes you. Then the camera swings round and shows what it really was.

## Run it
It is plain HTML and JavaScript with no build step, and works offline. Serve the folder and open it:

    python3 -m http.server 8000

## Where things are
| File | What it holds |
|---|---|
| `js/recipes.js` | The 40 things the AI can mistake, and the matching logic. Add a line to `list` to add one. |
| `js/props.js` | The 24 props, modelled in code. |
| `js/opponents.js` | The five AIs, their quirks and their lines. |
| `js/game.js` | Rounds, touch controls, photo, reveal, album. Tuning values are at the top. |
| `js/audio.js` | Synthesised sound and music. |
| `vendor/` | three.js and fonts, with their licences. |

## Tests
`npm test` checks that every recipe can be solved with every prop it allows. `node tests/play.cjs ai0` (to `ai4`, `hand`, `free`, `menu`, `wide`) plays the real page in a browser and needs Playwright.

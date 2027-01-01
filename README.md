# Outprompt

You're the AI now. Parody AIs are the users, and you are the assistant. Write replies out of cards, obey or exploit their contradicting demands, and overflow each one's context window before your replies run out.

Plain HTML, CSS and JavaScript. Works offline, no build step.

- `js/content.js`: every card, demand, upgrade and line of dialogue
- `js/engine.js`: the rules, with no screen code
- `js/heads.js`: the 3D characters
- `js/main.js`: the screens
- `js/sound.js`: synthesised sound and music

Run: `python3 -m http.server 8124`, then open http://localhost:8124

Test balance: `node tests/sim.mjs 60 casual,base` (bots: random, casual, pro)
Test the real screen: `node tests/play.cjs <folder for screenshots> 390x844 a`

The earlier toy version is on the branch `old-toy-version`.

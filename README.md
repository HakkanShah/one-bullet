# Outprompt

You're the AI now. Browser prototype of a 3D puzzle about cheating an AI judge that only knows what its one flat photo shows.

Open `index.html` in a browser (needs internet for three.js and cannon-es).

- **Requests:** make it shorter, make it bigger, make everything blue, stack 5 high, 10 pieces from max 5 blocks.
- **Honest** answers keep you alive. **Cheats** damage the AI, which then patches that trick and opens a new blind spot.
- **Contradictory slabs** dropped on each other crash it.

Tuning values are at the top of the script in `index.html`. `npm install && node test.js` runs the automated playthrough (needs Playwright).

# Outprompt

**You're the AI now.** A 3D comedy puzzle. Robots rule the world, but they have bad eyes. One asks for a wizard, you put a traffic cone on a cat, and it believes you. Then the camera swings round and shows what it really was.

## How it plays
Drag the right things into the empty places. Size, angle and photo are automatic. A wrong thing costs a heart. Four photos beat a robot, and there are eight robots, each with its own trick. Once a robot believes you, the world it imagines comes alive for two seconds: the rocket launches, the shark swims. Then you see what it really was. The last request of every robot is a mash-up, such as GRANDMA ON A SURFBOARD.

## Run it
It is plain HTML and JavaScript with no build step, and works offline. Serve the folder and open it:

    python3 -m http.server 8000

## Android app
`android/` wraps the same files in a small native app (Android 10 and newer). It asks for no internet permission.

    cd android
    ./gradlew assembleDebug      # app/build/outputs/apk/debug/app-debug.apk, for testing
    ./gradlew bundleRelease      # for the Play Store

A Play Store build needs your own signing key. Put `storeFile`, `storePassword`, `keyAlias` and `keyPassword` in `android/keystore.properties`. That file is ignored by git. Keep the key safe, because every update needs the same one. `debug.keystore` is only for test builds.

## Where things are
| File | What it holds |
|---|---|
| `js/recipes.js` | The 67 things the AI can mistake, the 42 mash-ups built by rule, what each one looks like when it comes alive, and the matching logic. Add a line to `list` to add one. |
| `js/props.js` | The 40 props, modelled in code. |
| `js/opponents.js` | The eight AIs, their tricks and lines, and the imagined worlds. |
| `js/game.js` | Levels, tutorial, touch controls, photo, reveal, album, free play. Tuning values are at the top. |
| `js/audio.js` | Synthesised sound and music. |
| `vendor/` | three.js and fonts, with their licences. |

## Tests
`npm test` checks that every recipe can be solved with every prop it allows. `node tests/play.cjs new` plays the real page with a real pointer and needs Playwright. Other cases: `ai1` to `ai7`, `lap2`, `dreams`, `back`, `free`, `lose`, `small`, `wide`.

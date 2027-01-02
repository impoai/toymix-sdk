# Author workflow

These steps make local files. For a toy that the person opens in Toymix, do the login step in `AGENT_GUIDE.md` first and publish the result.

1. Read the player's request and write one round's controls, scoring and end condition. Select APIs with `find`, then inspect exact signatures with `api`.
2. Run `version --uses API --uses Class.member` to choose a profile. Check the intended host's runtime ceiling. Initialize a blank project or clone the included original action sample with the shared CLI.
3. Edit adjacent JS/JSON in the project directory. Keep one static named import at the start of `play.js`. Keep the English metadata and all six player languages together. Write `guide.json` from the finished rules: the real board, one allowed and one forbidden move, the score and the end. Keep binary resources in `assets/`.
4. Run `version project --uses Class.member` and `inspect project`. Correct every line in `guide.remarks`. With a local compiler, run `check project`. Correct unsupported names and declaration errors before trying the toy.
5. Generate a standalone HTML with `preview project new.html`. Check the requested interaction, canceled input, pause/resume, round completion, restart and reduced motion on an applicable host. Check native capabilities on devices separately.
6. Export `project new.toymix.json` for continued editing. Keep the project, HTML, selected SDK/runtime and a concise handoff in the delivery. `pack project new.pack` is available for a verified local runtime; it does not publish anything.

```sh
author="$kit/scripts/mini-games/sdk-next/author.mjs"
cli="$kit/scripts/mini-games/sdk-next/cli.mjs"
node "$cli" init blank first-light --sdk 1.3
node "$author" api Node2D InputEventScreenTouch --sdk 1.3 --inherited
node "$author" version first-light
node "$cli" inspect first-light
node "$cli" preview first-light first-light.html --language en
node "$cli" export first-light first-light.toymix.json
```

The blank starter is a complete small tap toy, so this sequence works before additional art or logic is authored. Generated output filenames must be new. Run from your task directory; the kit can remain read-only.

# Toymix SDK 2.7.0

**You can now publish a game made in the Godot editor.** Export the project to one file, `game.pck`, put it next to a small `toymix.json`, and publish it. Toymix has the engine. The game runs on the Web and in the iOS and Android apps.

```sh
godot --headless --path ./my-project --export-pack Web ./my-toy/game.pck
node toymix.mjs whoami --no-open
node toymix.mjs inspect ./my-toy
node toymix.mjs publish ./my-toy --no-open
```

- **What it needs:** Godot 4.6 with GDScript, the Compatibility renderer, a Web export without threads and extensions, and at most 8 MiB.
- **Your source stays with you.** Toymix gets only the exported file. So a Godot toy has no Remix, no `pull` and no changes on the phone. Keep your project.
- **`inspect` explains a wrong export:** another Godot version, encryption, native code or a file that is too big.
- **Update it** by exporting to the same folder and running `publish` again. The link and the players' saves stay.

[GODOT.md](https://github.com/impoai/toymix-sdk/blob/v2.7.0/scripts/mini-games/sdk-next/GODOT.md) has the export settings, the calls for progress and score, and a complete `toymix.json`.

**Nothing you have stops working.** JavaScript toys keep SDK profile 2.0, their commands and their Remix choice. SDK 2.6.0 and earlier versions still publish them. A Godot toy needs SDK 2.7.0.

The included examples and shared player files are also current: they have the pause menu, round controls and safe widths that the service already uses.

Download the archive and `SHA256SUMS`, verify the file and extract it. See the [quick start](https://github.com/impoai/toymix-sdk/blob/v2.7.0/QUICKSTART.md), [agent instructions](https://github.com/impoai/toymix-sdk/blob/v2.7.0/AGENT_GUIDE.md) and [publishing guide](https://github.com/impoai/toymix-sdk/blob/v2.7.0/PUBLISHING.md).

This is a prerelease. The pack check ran on six real Godot exports. Nobody has published a Godot toy with it yet.

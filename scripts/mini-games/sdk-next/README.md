# Toymix SDK 2.7.0

Make a playable Toymix toy with any coding agent and publish it to your Toymix account. Every new publication is public and returns an official link that anyone can play. The kit is self-contained. It needs Node.js 22.16 or later. It needs no private source checkout, account password, API key or installed Skill. The release archive includes the compiler, JavaScript runtime libraries, declarations, documentation, TypeScript checker, starter and complete examples.

Sign in first: `node toymix.mjs whoami --no-open` uses a saved login or asks for approval before any work begins. Start with [QUICKSTART.md](QUICKSTART.md). Give Codex, Claude Code or WorkBuddy [AGENT_GUIDE.md](AGENT_GUIDE.md), this SDK directory and one toy idea. [CREATING.md](CREATING.md) is the shared guide that the agent in the Toymix app also follows. Use [PUBLISHING.md](PUBLISHING.md) for account authorization, retries and updates.

```sh
node /absolute/path/toymix-create/toymix.mjs --version
node /absolute/path/toymix-create/toymix.mjs --help
```

Release 2.7.0 is the version of the distributable tools. It can also publish a game made in the Godot editor, as one exported file: see [GODOT.md](GODOT.md). Every published version now has a poster, one still, upright picture that the lists show before the toy loads. Put yours into the project as `poster.jpg` or `poster.png`, or let `publish` draw a default one. Release 2.5.0 calls every work a toy, with or without rules, a score or an ending. `toys` lists your works, and `--toy u-ID` names one. Every earlier command, option, output field and API keeps its name and still works: `list`, `--game`, `game` in the results, `game.js` and `this.game`. Release 2.4.0 made every finished new work public and removed the audience options. A login request now tells an agent to stop and hand over the link and the code at once. Release 2.3.1 made the login the first step. Release 2.3.0 added `pull`, `status <project>`, protection for versions made on the phone, and the author's Remix choice. The newest toy package profile remains SDK 2.0, revision 7. The current Toymix host is 2.2, revision 9. Earlier projects keep their declared SDK. This release adds no host API for the code of a toy. A creator toy cannot request Toymix's internal AI players or reading service.

The complete 2D example is **Foxfire Grove**, an original guardian defense campaign with six environments, upgrade choices, spells, enemies, failure, retry, sequential progress and local save recovery. Its exact SDK 1.4 profile remains intact; current hosts run it using pack revision 5. `init example` copies its editable source and local artwork. The release also includes smaller SDK 1.3–2.0 examples. See `node toymix.mjs samples`.

The [SDK guide](../../../mini-games/sdk/next/README.md), [author tools](../../../mini-games/sdk/next/AUTHORING.md), [host contract](../../../mini-games/sdk/next/docs/hosts.md) and `AUTHOR-API.d.ts` describe the supported APIs and limits. Toys use JavaScript and Godot-style APIs. They do not execute GDScript or import a full Godot project. 3D is optional.

`KIT-MANIFEST.json` records the source commit, tool version, exact SDK and SHA-256 of every distributed file. MIT covers original Toymix code and the example. Preserve the [dependency notices](../../../mini-games/sdk/1.2/PORTS.md), [Apache license](../../../mini-games/sdk/1.2/Apache-2.0.txt) and notices linked into packs when distributing a derivative.

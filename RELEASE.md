# Toymix SDK 2.5.0

**A work in Toymix is a toy.** This holds for a game with rules and a score, a puzzle, and a thing that is only nice to touch. The commands, guides, examples and messages now use that word, like the Toymix apps and toymix.app.

```sh
node toymix.mjs whoami --no-open
node toymix.mjs toys --no-open
node toymix.mjs publish ./my-toy --no-open
```

- `toys` lists your works as `{ "toys": [...] }`.
- `--toy u-ID` connects a folder to a work that you already have.
- `status`, `publish`, `pull` and `ticket` name the work `toy`.
- TypeScript: `ToyProject` is a name for `SDKProject`, and `CreatorOptions` accepts `toy`.
- A person can still ask an agent for a game or a mini-game. The guides say that it is the same request.

**Nothing you have stops working.** `list` answers as before. `--game` still works. Every result also keeps the `game` field. `game.js`, `game.json`, `this.game`, the API and the OAuth scopes `games:read games:write` keep their names. A project, its ID, its saves, its package and your saved login do not change. Installing this version changes no existing work.

The login still comes first, a finished new toy is still public, and Remix stays the author's choice and off by default.

The live Toymix service supports this version. The tools target Toymix host 2.2 (revision 9). The package profile stays SDK 2.0 and the publication limit stays 8 MiB.

Download the archive and `SHA256SUMS`, verify the file and extract it. See the [quick start](https://github.com/impoai/toymix-sdk/blob/v2.5.0/QUICKSTART.md), [agent instructions](https://github.com/impoai/toymix-sdk/blob/v2.5.0/AGENT_GUIDE.md) and [publishing guide](https://github.com/impoai/toymix-sdk/blob/v2.5.0/PUBLISHING.md).

This is a prerelease. No person approved a login or uploaded a work with it before the release, and no test ran.

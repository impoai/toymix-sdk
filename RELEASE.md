# Toymix SDK 2.3.1

**Sign in first, then make the game.** The guides now check the person's own Toymix login before any design or code. The result is a work that opens in the Toymix app, not an HTML file.

```sh
node toymix.mjs whoami --no-open
```

- `whoami` uses the login saved on this computer or in this sandbox and renews it when needed. Without a valid one it prints one authorization link and code, waits for the person and then continues. It uploads nothing.
- `AGENT_GUIDE.md` lists every answer and its next step: a refusal, an expired request, a network error, a command that still waits.
- Signing in does not decide who can play. When the person asks to publish, new works are public by default. When they want to try the game themselves or did not say who can play, the agent saves it as a private work, and they open it in the Toymix app under **Me → My games**.
- The HTML preview is an optional check on a computer. It is not a delivery for a phone.
- A request for local files only, or for no upload, still needs no login.

The guides of 2.3.0 asked for a preview first and for a login only at the first publish. Use this version instead.

The command line has the same commands and options as 2.3.0. Only the words of the authorization message and of `--help` changed. The live Toymix service supports this version. The tools target Toymix host 2.2 (revision 9). The package profile stays SDK 2.0 and the publication limit stays 8 MiB.

Download the archive and `SHA256SUMS`, verify the file and extract it. See the [quick start](https://github.com/impoai/toymix-sdk/blob/v2.3.1/QUICKSTART.md), [agent instructions](https://github.com/impoai/toymix-sdk/blob/v2.3.1/AGENT_GUIDE.md) and [publishing guide](https://github.com/impoai/toymix-sdk/blob/v2.3.1/PUBLISHING.md).

This is a prerelease. No person approved a login or uploaded a work with it before the release.

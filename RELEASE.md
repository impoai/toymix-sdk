# Toymix SDK 2.4.0

**A finished new game is published, and you get its official link.** `publish` makes every new work public and returns a link that anyone can open and play. It does not ask who can play.

```sh
node toymix.mjs whoami --no-open
node toymix.mjs publish ./my-game --no-open
```

- The command line, its types, examples and guides have no audience options. An option of an earlier release that named an audience stops the command before any upload. When you do not want to publish, keep the project on your computer.
- An update keeps the same work and who can play it. A work that its author closed stays closed. Only the author changes that, on the page of the work at `https://toymix.app/drafts`. Installing this version changes no existing work.
- An upload that an earlier version left unfinished ends with the audience it asked for then.
- The login comes first. When `whoami` or `publish` prints a link and a code, it now also tells an agent to stop, to hand both over at once and to leave the command running. The guides say to check the login before the work goes to another agent or a background task. A missing login is never a reason to deliver a file instead.
- Remix stays the author's choice and off by default: `--allow-remix`, `--no-remix`.

The live Toymix service supports this version. The tools target Toymix host 2.2 (revision 9). The package profile stays SDK 2.0 and the publication limit stays 8 MiB.

Download the archive and `SHA256SUMS`, verify the file and extract it. See the [quick start](https://github.com/impoai/toymix-sdk/blob/v2.4.0/QUICKSTART.md), [agent instructions](https://github.com/impoai/toymix-sdk/blob/v2.4.0/AGENT_GUIDE.md) and [publishing guide](https://github.com/impoai/toymix-sdk/blob/v2.4.0/PUBLISHING.md).

This is a prerelease. No person approved a login or uploaded a work with it before the release.

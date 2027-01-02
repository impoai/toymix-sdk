# Authorization and publication

Sign in before you make or change a toy, not when it is finished. `whoami --no-open` is the first command. It returns the account of a valid saved login, renews an expired one, and otherwise prints an authorization link and waits for the person. It never uploads. `login` always asks for a new approval, so do not use it to check a login. [AGENT_GUIDE.md](AGENT_GUIDE.md) lists every answer and its next step.

`node toymix.mjs publish <project>` checks and packages locally, obtains account authorization, uploads source and local assets, and checks both the personal library and the anonymous catalog. The returned `guestAccess` confirms whether the published version has a guest play ticket. The server rebuilds the pack from those sources. It assigns an immutable version and an account-owned `u-…` ID. It never trusts a client-supplied user ID or a prebuilt executable pack.

Toymix uses the OAuth 2.0 device authorization grant ([RFC 8628](https://www.rfc-editor.org/rfc/rfc8628)). This supports remote or headless coding agents without a callback server on the person's machine. The public client ID is `toymix-cli`. The only scopes are `games:read games:write`: read your personal toy library and create/update your own toys. The scopes keep their first name, so saved logins stay valid. The grant cannot access chat, credits, payments, other accounts or first-party AI. Your browser uses Toymix's existing login. The authorization page displays your account, scopes and the code that must match the terminal. Authorization requires an explicit button press by you.

Requests expire after ten minutes. Cancel on the page to deny; Ctrl-C cancels the pending CLI request. Leaving the page does not authorize anything. A denied or expired request stops before upload. Access tokens last one hour. Refresh credentials expire after seven days and rotate on use. Expired or revoked authorization asks you to authorize again. Neither the toy nor its runtime gets these tokens.

Credentials live outside projects in a user-owned mode-0700 directory, `~/.config/toymix`, in mode-0600 files. `TOYMIX_CONFIG_HOME` selects a separate private directory for an isolated test. API origins have separate credentials and project bindings. The CLI serializes account commands with a lock and writes credentials atomically. On a crashed process, remove only the empty lock directory named by the next CLI error. Never paste or log the credential files. `logout` revokes the current refresh/access grant before removing the local copy. If revocation fails, it retains the copy so you can retry.

Publication requests have stable IDs. Bounded retries cover timeouts, transient network errors, rate limits and temporary server failures. Retrying a command after losing the upload response reads the same version. Reusing a request ID with different content or visibility fails. Changed source in a bound project creates a new version. Before each update the CLI compares the current online version with the one this folder last published or pulled. When they differ, for example after an edit on the phone, it uploads nothing and reports `work_changed_elsewhere`. Use `pull` to get the newer source into a new directory, or `--overwrite` to replace it on purpose; earlier versions stay in the version list. Do not move a project between machines without recording the ID of its toy. On another machine use `pull`, or `--toy u-ID` to connect an existing folder.

```sh
node toymix.mjs whoami --no-open
node toymix.mjs login --no-open
node toymix.mjs publish /path/to/project --no-open
node toymix.mjs toys
node toymix.mjs status /path/to/project
node toymix.mjs status u-RETURNED_ID
node toymix.mjs pull u-RETURNED_ID /path/to/new-directory
node toymix.mjs ticket u-RETURNED_ID
node toymix.mjs logout
```

`ticket` checks that the owned version can receive a play ticket; it does not print the signed package URL. Anyone can open the play URL of a public work. iOS and Android use their existing personal library and account-owned package launch path. Older players continue to reject toys that need newer revisions.

A published package holds at most 128 MiB: 134,217,728 bytes, including all linked libraries and assets. One asset or a Godot `game.pck` may use all of it that the code and the header leave. The other limits stay: 96 assets, 1 MiB for one code file and 8 MiB of linked code. `inspect` shows the final size before authorization. `publish` checks it again before it uploads, also against the limit of the server.

An asset over 16 MiB, or more than 48 MiB of assets, makes a large toy. `inspect` shows `largePack: true`. Toymix offers it only to app versions that open large toys. A person with an older app does not see it in the lists, and its link asks for an update.

A package over 8 MiB goes to storage in parts of 8 MiB. When the connection breaks, run the same command again. It sends only the missing parts and cannot make a duplicate. When the server is working on other large toys, it answers `creator_uploads_busy`. Run the same command again after a minute.

Keep a toy far smaller when you can. Every player downloads the whole package before the first picture moves, often on a phone connection. 128 MiB take almost four minutes at 5 Mbit/s.

A version over 8 MiB needs SDK 2.9.0 or later, also for `pull`. The server validates paths, budgets, asset framing, exact SDK and local player mode again.

## What is uploaded

A publication sends the exported project: every `.js` and `.json` source file, every file in `assets/`, the SDK profile, layout, titles in six languages and music. The poster goes with it, as the next section says. The server keeps it with the version and builds the package from it. This is why the Toymix app, or another computer with `pull`, can continue the work from the real source. `README.md` is not uploaded. Other file types, linked files and hidden files make the check fail before the upload. Files outside the project, the preview, saves, chats and credentials are never uploaded.

`pull` returns the same project. A `.glb` model comes back as `.bin`. Toys made in the app before SDK projects have an earlier format; change them in the app. When the server has only a playable package and no source, it says `mini_game_source_missing`. Publish the original project again with `--toy u-ID` to make that work editable.

A game made in the Godot editor is different: only the exported `game.pck` goes to the server. It has no source there, no `pull` and no Remix. See [GODOT.md](GODOT.md).

## The poster

Every version has one still, upright picture. Toymix shows it in the lists before the toy loads. Put yours into the project as `poster.jpg` or `poster.png`, next to `play.js`:

| | |
| --- | --- |
| Format | JPEG or PNG, at most 1 MiB. No animation. |
| Size | 720 × 1280 is best. 480 to 2160 pixels wide, 800 to 3840 high, with a width of 0.5 to 0.8 of the height. |

`inspect` names the poster that it found and refuses a picture that does not fit. Without one, `publish` draws a default poster on this computer from the title, the hint, the colors in the source and the PNG images in `assets/`. It opens no browser and does not run the toy. To see it first, or to start your own picture from it:

```sh
node toymix.mjs poster ./my-toy picture.jpg
```

- The poster is not in the package. It does not change the package, its size limit or the players' saves.
- A new `poster.jpg` alone makes a new version. Without any change, `publish` uploads nothing.
- When the project has no picture, an update keeps the poster that the author chose earlier. Deleting `poster.jpg` does not bring the default back. Put another picture in its place.
- `pull` writes the author's poster into the new directory. It writes no file for a default poster.
- When only the poster changed on the phone, `status` says `changed_elsewhere`, like for any other change.
- The location, the camera and every other note inside the picture are removed before the upload. The server makes its own clean copy, at most 720 × 1280. The picture of a public work is public.
- `posterURL` in the result is the address of the published poster. For a work that its author closed, it needs the author's login.
- An interrupted upload repeats the same picture. When you changed `poster.jpg` in between, put the earlier picture back and run the same command first.

An older server without posters still accepts the toy. The SDK then sends no picture.

## Who can play

Every new work is **public**. Anyone can open the returned `https://toymix.app/play/u-…` link without signing in. A public work can appear in discovery. Eligibility does not guarantee a placement. Publish only material you want others to be able to download and run. When you do not want that, do not publish: the project stays on your computer.

```sh
node toymix.mjs publish ./my-toy
```

An update keeps the ID and who can play the work. It never opens a work that its author closed: only the author changes that, on the page of the work at `https://toymix.app/drafts`. For such a work `publish` returns `guestAccess: false`. Use `status u-ID` to check the current version, URL and recommendation eligibility. Installing a new SDK changes no existing work.

## Remix

Remix decides whether Toymix gives other people an editable copy of the project. It does not hide the code of a public work: the package runs on the player's device and can be inspected there. Keep secrets and private data out of every work. Allow Remix with:

```sh
node toymix.mjs publish ./my-toy --allow-remix
node toymix.mjs publish ./my-toy --no-remix
```

Remix is off for every work until its author turns it on, here or in the app, on the work's own screen under Share. It needs a public work, and the server refuses it while a source file contains a key or token. It lets other signed-in people read the project, change it, and play and publish their versions with credit to you. A copy is a new work in their account. Your work does not change. Updates keep your choice. Turning Remix off, or closing the work, stops new copies; copies that already exist stay. Allow it only when you have the right to share every file in the project.

For an isolated deployment, pass `--api-origin https://your-test-api.example` (or an HTTP loopback server). The deployment must implement the same creator endpoints and provide a reviewed Toymix authorization page. Tokens are never forwarded across API origins or redirects. Local integration tests use synthetic identities and must be reported separately from a real user approving authorization.

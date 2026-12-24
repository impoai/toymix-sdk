# Authorization and publication

`node toymix.mjs publish <project>` checks and packages locally, obtains account authorization, uploads source and local assets, and checks both the personal library and the anonymous catalog. The returned `guestAccess` confirms whether the published version has a guest play ticket. The server rebuilds the pack from those sources. It assigns an immutable version and an account-owned `u-…` ID. It never trusts a client-supplied user ID or a prebuilt executable pack.

Toymix uses the OAuth 2.0 device authorization grant ([RFC 8628](https://www.rfc-editor.org/rfc/rfc8628)). This supports remote or headless coding agents without a callback server on the person's machine. The public client ID is `toymix-cli`. The only scopes are `games:read games:write`: read your personal game library and create/update your own games. The grant cannot access chat, credits, payments, other accounts or first-party AI. Your browser uses Toymix's existing login. The authorization page displays your account, scopes and the code that must match the terminal. Authorization requires an explicit button press by you.

Requests expire after ten minutes. Cancel on the page to deny; Ctrl-C cancels the pending CLI request. Leaving the page does not authorize anything. A denied or expired request stops before upload. Access tokens last one hour. Refresh credentials expire after seven days and rotate on use. Expired or revoked authorization asks you to authorize again. Neither the game nor its runtime gets these tokens.

Credentials live outside projects in a user-owned mode-0700 directory, `~/.config/toymix`, in mode-0600 files. `TOYMIX_CONFIG_HOME` selects a separate private directory for an isolated test. API origins have separate credentials and game bindings. The CLI serializes account commands with a lock and writes credentials atomically. On a crashed process, remove only the empty lock directory named by the next CLI error. Never paste or log the credential files. `logout` revokes the current refresh/access grant before removing the local copy. If revocation fails, it retains the copy so you can retry.

Publication requests have stable IDs. Bounded retries cover timeouts, transient network errors, rate limits and temporary server failures. Retrying a command after losing the upload response reads the same version. Reusing a request ID with different content or visibility fails. Changed source in a bound project creates a new version. Do not move a project between machines without recording its game ID; use `--game u-ID` to update it from a different path.

```sh
node toymix.mjs login --no-open
node toymix.mjs whoami
node toymix.mjs publish /path/to/project --no-open
node toymix.mjs list
node toymix.mjs status u-RETURNED_ID
node toymix.mjs ticket u-RETURNED_ID
node toymix.mjs logout
```

`ticket` checks that the owned version can receive a play ticket; it does not print the signed package URL. Anyone can open a public play URL. Open a private URL while signed in to the same Toymix account. iOS and Android use their existing personal library and account-owned package launch path. Older players continue to reject games that need newer revisions.

Current creator publication keeps the existing 8 MiB package limit, including all linked libraries and assets. Local SDK 1.3–2.0 previews and exports retain their documented 64 MiB envelope. `inspect` shows the final size before authorization. Reducing a local preview to the publication limit is the author's responsibility. The server validates paths, budgets, asset framing, exact SDK and local player mode again.

## Who can play

New works are **public by default**. Anyone can open the returned `https://toymix.app/play/u-…` link without signing in. A public work can appear in discovery. Eligibility does not guarantee a placement. Publish only material you want others to be able to download and run.

```sh
node toymix.mjs publish ./my-toy
node toymix.mjs publish ./another-toy --private
node toymix.mjs publish ./another-toy --public
node toymix.mjs publish ./my-toy --private
```

A private version has an owner-only `/drafts/u-…` URL and is excluded from discovery. Updates keep the project's current audience unless you explicitly select `--public` or `--private`. A change of visibility creates a new version, even if source files are unchanged. The ID stays the same. The current version determines public access. A switch to private cannot recall copies already downloaded or revoke short-lived pack tickets already issued. Use `status u-ID` to check the current version, visibility, URL and recommendation eligibility.

SDK 2.2.0 uses the creator API's `POST /publications`. The legacy SDK 2.1.0 upload endpoint keeps its original private contract. Installing a new SDK does not publish existing drafts.

For an isolated deployment, pass `--api-origin https://your-test-api.example` (or an HTTP loopback server). The deployment must implement the same creator endpoints and provide a reviewed Toymix authorization page. Tokens are never forwarded across API origins or redirects. Local integration tests use synthetic identities and must be reported separately from a real user approving authorization.

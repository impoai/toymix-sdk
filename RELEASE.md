# Toymix SDK 2.2.0

**New works are public by default.** Share the returned play URL with anyone. A guest can play the current public version without signing in. Public solo works are eligible for discovery.

```sh
node toymix.mjs publish ./my-toy
node toymix.mjs publish ./my-private-toy --private
```

Updates keep the current audience. Use `--private` to withdraw a public work or `--public` to open a private work. The work ID stays the same. Downloaded copies and short-lived tickets issued earlier can outlive withdrawal. Existing drafts stay private until you choose to publish them publicly. The 2.1.0 upload protocol retains its original private behavior.

The CLI checks the owner's library and makes a separate anonymous lookup after upload. The result includes the version, visibility, play URL, discovery eligibility and guest access. An interrupted publication can be retried with the same source and audience. Concurrent changes to the current version require a fresh check.

The standalone preview can now update a saved value after reopening. The tools target Toymix host 2.2 (revision 9). The package profile remains SDK 2.0. The publication limit is 8 MiB. User works receive no privileged host actions.

Download the archive and `SHA256SUMS`, verify the file and extract it. The kit includes the compiler, TypeScript checker and examples. See the [quick start](https://github.com/impoai/toymix-sdk/blob/v2.2.0/QUICKSTART.md), [agent instructions](https://github.com/impoai/toymix-sdk/blob/v2.2.0/AGENT_GUIDE.md) and [publishing guide](https://github.com/impoai/toymix-sdk/blob/v2.2.0/PUBLISHING.md).

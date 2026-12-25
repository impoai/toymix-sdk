# Toymix SDK 2.3.0

**A work is one project on the computer and the phone.** Publish it, open it in the Toymix app under My games, and continue in either place. The ID, the players' saves and the audience stay.

```sh
node toymix.mjs status ./my-toy
node toymix.mjs publish ./my-toy --private
node toymix.mjs pull u-… ./my-toy-from-phone
```

- `CREATING.md` is the one guide for a coding agent and for the agent in the app.
- `status` names what is where: only here, the same, changed here, changed on the phone, or both.
- `pull` writes the current source, assets, titles and music into a new directory.
- An update refuses to replace a newer version from the phone. `--overwrite` does it on purpose.
- A repeated `publish` without a change uploads nothing. An interrupted upload continues with the same request.
- `--allow-remix` and `--no-remix` set whether other people get an editable copy in the app. Remix starts off, needs a public work and keeps the credit.
- An update carries the audience and Remix choice this computer saw. It cannot publish a work again after its author made it private on the phone.

New works are public by default. A public package runs on the player's device and can be inspected there. Keep secrets and private data out of every work.

The live Toymix service supports this version. SDK 2.2.0 keeps working with it, but does not notice a change made on the phone.

The tools target Toymix host 2.2 (revision 9). The package profile stays SDK 2.0 and the publication limit stays 8 MiB. This release adds no in-game host API.

Download the archive and `SHA256SUMS`, verify the file and extract it. See the [quick start](https://github.com/impoai/toymix-sdk/blob/v2.3.0/QUICKSTART.md), [agent instructions](https://github.com/impoai/toymix-sdk/blob/v2.3.0/AGENT_GUIDE.md) and [publishing guide](https://github.com/impoai/toymix-sdk/blob/v2.3.0/PUBLISHING.md).

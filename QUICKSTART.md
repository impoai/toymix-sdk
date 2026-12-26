# From an empty directory to a Toymix game

Download `toymix-sdk-2.3.1.tar.gz` and `SHA256SUMS` from the official SDK release. Verify the archive before extracting it. The archive contains `toymix-create/`.

```sh
shasum -a 256 -c SHA256SUMS
tar -xzf toymix-sdk-2.3.1.tar.gz
sdk="$PWD/toymix-create/toymix.mjs"
node "$sdk" whoami --no-open
```

Sign in before you make the game. `whoami` prints your account when this computer already has a valid login. Otherwise it prints a Toymix authorization link and code and waits. Open that link, sign in to **your Toymix account**, compare the code and account, and choose Allow. The same command then continues. No password, token or file needs to be copied. Approval uploads nothing and makes nothing public. Skip this step only when you want local files and no upload.

```sh
mkdir my-games
cd my-games
node "$sdk" init blank moon-courier
```

Give your coding agent this instruction, replacing the absolute SDK path:

> Read `/absolute/path/toymix-create/AGENT_GUIDE.md`. Use the SDK in that directory. In `moon-courier`, make a polished 2D game about delivering parcels between moving moons. Add steering, three parcel types, a risk/reward fuel choice, clear win and failure states, replay and sequential saved progression. Keep all code and assets local. First check my Toymix login, and wait while I approve it in my browser if that is needed. Then make the game, check it, publish it for everyone and give me the link.

Say "only for me" when you just want it on your phone. When you do not say who can play, the agent saves the game as a private work in your account. Say "publish it for everyone" later in the same conversation. Say "local files only" when you do not want an upload.

The blank starter is a small playable tap game. Its `toymix.json` chooses the exact SDK and contains six-language titles and instructions. `play.js` contains the game. Use `api <name>` to look up a class before using it. Keep the SDK import at the top. Edit inside the project; keep SDK tools and output files outside it.

```sh
node "$sdk" api Node2D --sdk 2.0 --inherited
node "$sdk" inspect moon-courier
node "$sdk" check moon-courier
node "$sdk" preview moon-courier moon-courier.html --language en
node "$sdk" pack moon-courier moon-courier.pack
node "$sdk" export moon-courier moon-courier.toymix.json
```

The HTML preview is an optional check on a computer. It is not how you play on a phone: the Toymix app opens published works, private ones included. Open the HTML in your computer's browser. Check actual touch or pointer input, pause and resume, win, failure, replay, narrow and wide windows. Close it, open the same HTML again and check the save. Output files use exclusive creation; choose a new filename for each revision. An exported project is editable source. A pack is the Toymix runtime package. The HTML preview is an offline player, not a production host qualification.

For a complete starting game:

```sh
node "$sdk" init example guardian-campaign
node "$sdk" check guardian-campaign
node "$sdk" preview guardian-campaign guardian-campaign.html
```

Foxfire Grove has a sequential defense campaign and saves completed stages. Finish one stage before the next. Use this project to study the complete interaction, localization, local asset, results and progress flow. It keeps its original exact SDK 1.4 declaration. Blank projects default to SDK 2.0.

Publish from the same terminal. Add `--private` when only you should play:

```sh
node "$sdk" publish moon-courier
node "$sdk" list
node "$sdk" status u-REPLACE_WITH_THE_RETURNED_ID
```

The CLI uploads the project and reads your library back. If your login ended in the meantime, it prints a new authorization link and code first. The result contains the game ID, version, play URL and current recommendation eligibility. New projects are public by default. Anyone can open their play URL. For a private toy, run `publish moon-courier --private` instead. Updates keep the current audience unless you pass `--public` or `--private`. Read [PUBLISHING.md](PUBLISHING.md).

## Continue on the phone, and back

Open the Toymix app with the same account. Open the work in **My games** and type what to change in the box under the game. **Publish** on the same screen decides who can play it; for a public work the button says **Share**. The agent in the app edits the same work: its ID, the players' saves and who can play it stay.

A work can then be newer online than in your folder. Check before you edit here again:

```sh
node "$sdk" status moon-courier
node "$sdk" pull u-REPLACE_WITH_THE_RETURNED_ID moon-courier-2
```

`pull` writes the current source, assets, titles and music into a new directory. Publish from that directory to update the same work. A project that you never published exists only on this computer.

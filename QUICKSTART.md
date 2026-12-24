# From an empty directory to a Toymix game

Download `toymix-sdk-2.2.0.tar.gz` and `SHA256SUMS` from the official SDK release. Verify the archive before extracting it. The archive contains `toymix-create/`.

```sh
shasum -a 256 -c SHA256SUMS
tar -xzf toymix-sdk-2.2.0.tar.gz
sdk="$PWD/toymix-create/toymix.mjs"
mkdir my-games
cd my-games
node "$sdk" init blank moon-courier
```

Give your coding agent this instruction, replacing the absolute SDK path:

> Read `/absolute/path/toymix-create/AGENT_GUIDE.md`. Use the SDK in that directory. In `moon-courier`, make a polished 2D game about delivering parcels between moving moons. Add steering, three parcel types, a risk/reward fuel choice, clear win and failure states, replay and sequential saved progression. Keep all code and assets local. Return the editable project and an offline preview. Check and pack the project. Then run publish for a public link. If authorization is needed, wait for me to approve it in my browser. Never approve authorization for me or read credentials.

The blank starter is a small playable tap game. Its `toymix.json` chooses the exact SDK and contains six-language titles and instructions. `play.js` contains the game. Use `api <name>` to look up a class before using it. Keep the SDK import at the top. Edit inside the project; keep SDK tools and output files outside it.

```sh
node "$sdk" api Node2D --sdk 2.0 --inherited
node "$sdk" inspect moon-courier
node "$sdk" check moon-courier
node "$sdk" preview moon-courier moon-courier.html --language en
node "$sdk" pack moon-courier moon-courier.pack
node "$sdk" export moon-courier moon-courier.toymix.json
```

Open the HTML in your browser. Check actual touch or pointer input, pause and resume, win, failure, replay, narrow and wide windows. Close it, open the same HTML again and check the save. Output files use exclusive creation; choose a new filename for each revision. An exported project is editable source. A pack is the Toymix runtime package. The HTML preview is an offline player, not a production host qualification.

For a complete starting game:

```sh
node "$sdk" init example guardian-campaign
node "$sdk" check guardian-campaign
node "$sdk" preview guardian-campaign guardian-campaign.html
```

Foxfire Grove has a sequential defense campaign and saves completed stages. Finish one stage before the next. Use this project to study the complete interaction, localization, local asset, results and progress flow. It keeps its original exact SDK 1.4 declaration. Blank projects default to SDK 2.0.

Publish from the same terminal:

```sh
node "$sdk" publish moon-courier
node "$sdk" list
node "$sdk" status u-REPLACE_WITH_THE_RETURNED_ID
```

On first publish the CLI prints a Toymix authorization link and code. Open that link, sign in to **your Toymix account**, compare the code and account, and choose Allow. The waiting CLI resumes upload and reads your library back. No manual package transfer or token copy is required. The result contains the game ID, version, play URL and current recommendation eligibility. New projects are public by default. Anyone can open their play URL. For a private toy, run `publish moon-courier --private` instead. Updates keep the current audience unless you pass `--public` or `--private`. Read [PUBLISHING.md](PUBLISHING.md).

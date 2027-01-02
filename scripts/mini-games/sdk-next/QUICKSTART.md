# From an empty directory to a Toymix toy

Download `toymix-sdk-2.10.0.tar.gz` and `SHA256SUMS` from the official SDK release. Verify the archive before extracting it. The archive contains `toymix-create/`.

```sh
shasum -a 256 -c SHA256SUMS
tar -xzf toymix-sdk-2.10.0.tar.gz
sdk="$PWD/toymix-create/toymix.mjs"
node "$sdk" whoami --no-open
```

Sign in before you make the toy. `whoami` prints your account when this computer already has a valid login. Otherwise it prints a Toymix authorization link and code and waits. Open that link, sign in to **your Toymix account**, compare the code and account, and choose Allow. The same command then continues. No password, token or file needs to be copied. Approval uploads nothing. Skip this step only when you want local files and no upload.

```sh
mkdir my-toys
cd my-toys
node "$sdk" init blank moon-courier
```

Give your coding agent this instruction, replacing the absolute SDK path:

> Read `/absolute/path/toymix-create/AGENT_GUIDE.md`. Use the SDK in that directory. In `moon-courier`, make a polished 2D toy about delivering parcels between moving moons. Add steering, three parcel types, a risk/reward fuel choice, clear win and failure states, replay and sequential saved progression. Keep all code and assets local. First check my Toymix login, and wait while I approve it in my browser if that is needed. Then make the toy and an upright poster picture for it, check it, publish it and give me the link.

The agent publishes the finished toy and returns its official link. It does not ask again. Say "local files only" when you do not want an upload.

The blank starter is a small playable tap toy. Its `toymix.json` chooses the exact SDK and contains six-language titles and instructions. `play.js` contains the toy. `guide.json` contains the illustrated how-to-play pages, which the player opens with the `?` at the top left: see [The pages behind the question mark](CREATING.md#the-pages-behind-the-question-mark). Use `api <name>` to look up a class before using it. Keep the SDK import at the top. Edit inside the project; keep SDK tools and output files outside it.

```sh
node "$sdk" api Node2D --sdk 2.0 --inherited
node "$sdk" inspect moon-courier
node "$sdk" check moon-courier
node "$sdk" preview moon-courier moon-courier.html --language en
node "$sdk" pack moon-courier moon-courier.pack
node "$sdk" export moon-courier moon-courier.toymix.json
```

Give the toy a poster: save an upright picture, best 720 × 1280, as `poster.jpg` or `poster.png` in the project. People see it in the lists before the toy loads. Without one, `publish` draws a default poster from the title, the colors and the artwork. `poster` saves the picture that `publish` will use:

```sh
node "$sdk" poster moon-courier moon-courier-picture.jpg
```

The HTML preview is an optional check on a computer. It is not how you play on a phone: the Toymix app opens published works. Open the HTML in your computer's browser. Check actual touch or pointer input, pause and resume, win, failure, replay, narrow and wide windows. Close it, open the same HTML again and check the save. Output files use exclusive creation; choose a new filename for each revision. An exported project is editable source. A pack is the Toymix runtime package. The HTML preview is an offline player, not a production host qualification.

To start from a complete toy:

```sh
node "$sdk" init example guardian-campaign
node "$sdk" check guardian-campaign
node "$sdk" preview guardian-campaign guardian-campaign.html
```

Foxfire Grove has a sequential defense campaign and saves completed stages. Finish one stage before the next. Use this project to study the complete interaction, localization, local asset, results and progress flow. It keeps its original exact SDK 1.4 declaration. Blank projects default to SDK 2.0.

Publish from the same terminal:

```sh
node "$sdk" publish moon-courier
node "$sdk" toys
node "$sdk" status u-REPLACE_WITH_THE_RETURNED_ID
```

The CLI uploads the project and reads your library back. If your login ended in the meantime, it prints a new authorization link and code first. The result contains the ID of the toy, its version, play URL and current recommendation eligibility. Every new project is public, and anyone can open its play URL. An update keeps the same work and who can play it. Read [PUBLISHING.md](PUBLISHING.md).

## Continue on the phone, and back

Open the Toymix app with the same account. Open the work in **My toys** and type what to change in the box under the toy. **Share** on the same screen sends its link. The agent in the app edits the same work: its ID and the players' saves stay.

A work can then be newer online than in your folder. Check before you edit here again:

```sh
node "$sdk" status moon-courier
node "$sdk" pull u-REPLACE_WITH_THE_RETURNED_ID moon-courier-2
```

`pull` writes the current source, assets, titles, music and your own poster into a new directory. Publish from that directory to update the same work. A project that you never published exists only on this computer.

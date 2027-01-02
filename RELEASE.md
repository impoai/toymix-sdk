# Toymix SDK 2.10.0

**Every toy now has a question mark beside its menu.** One tap opens illustrated how-to-play pages. Closing them returns the player to the same round.

- **You write the pages in `guide.json`.** Each page is one step: the goal, a move, a right or a wrong example, the score, a win or a loss. It has one or two short sentences in six languages and a small vector drawing. No picture files and no scripts. See [The pages behind the question mark](CREATING.md#the-pages-behind-the-question-mark) and the [drawing items](mini-games/guide.md).
- **`inspect` checks the pages.** It names missing languages, long sentences, text that does not fit and drawing fields that do nothing.
- **Keep the top left free.** `v.player.menu` covers both buttons. Put a title or a score in `v.player.header`.
- **Godot games get the same button.** `godot-guide` writes it into your project. Export the project again after that. See [GODOT.md](GODOT.md#the-menu-and-the-question-mark).
- **All examples have pages**, so you can start from a real one.

**Nothing you have stops working.** A published toy keeps its version and its buttons. When you build again, a toy with `player.json` and without `guide.json` shows its text rules behind the question mark. A toy with neither keeps its earlier buttons until you add `guide.json`.

Download the archive and `SHA256SUMS`, verify the file and extract it. See the [quick start](https://github.com/impoai/toymix-sdk/blob/v2.10.0/QUICKSTART.md), [agent instructions](https://github.com/impoai/toymix-sdk/blob/v2.10.0/AGENT_GUIDE.md) and [publishing guide](https://github.com/impoai/toymix-sdk/blob/v2.10.0/PUBLISHING.md).

This is a prerelease. Nobody has published with 2.10.0 itself yet, and the pages have not been seen on a phone.

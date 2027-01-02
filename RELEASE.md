# Toymix SDK 2.9.0

**A toy can now have 128 MiB.** The limit was 8 MiB. It holds for JavaScript toys and for Godot toys, exactly 134,217,728 bytes included. One asset, all assets together or a Godot `game.pck` can use all of it.

- **Large uploads go in parts of 8 MiB.** When the connection breaks, run `publish` again. It sends only the parts that are missing.
- **`pull` and Remix work with large toys.** A broken download goes on from where it stopped.
- **`inspect` shows `largePack`.** It is true when one asset is over 16 MiB or the assets are over 48 MiB together. Such a toy opens on toymix.app and in the newest Toymix apps. Older apps ask for an update. Every other toy opens in the same apps as before.
- **These limits stay:** 96 source files, 96 assets, 8 MiB of linked code, and 8192 pixels on a side with 16,777,216 pixels in one picture. The JSON part of a GLB model holds at most 16 MiB.

**Every player downloads the whole toy before the first move.** At 5 Mbit/s, 128 MiB take almost four minutes. A small toy starts sooner and reaches more people. The size limit is no promise that a large toy runs well on every phone.

**Nothing you have stops working.** Toys keep their SDK profile, commands, saves and Remix choice. Older SDK versions still publish toys of up to 8 MiB. To change or `pull` a large toy, use 2.9.0.

Download the archive and `SHA256SUMS`, verify the file and extract it. See the [quick start](https://github.com/impoai/toymix-sdk/blob/v2.9.0/QUICKSTART.md), [agent instructions](https://github.com/impoai/toymix-sdk/blob/v2.9.0/AGENT_GUIDE.md) and [publishing guide](https://github.com/impoai/toymix-sdk/blob/v2.9.0/PUBLISHING.md).

This is a prerelease. Nobody has published with 2.9.0 itself yet, and the large upload has not been tried with a real toy.

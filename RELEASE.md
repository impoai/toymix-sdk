# Toymix SDK 2.6.0

**Every toy now has a poster.** It is one still, upright picture. The lists in Toymix show it before the toy loads. Every upload from this version includes one.

```sh
node toymix.mjs whoami --no-open
node toymix.mjs inspect ./my-toy
node toymix.mjs poster ./my-toy picture.jpg
node toymix.mjs publish ./my-toy --no-open
```

- **Your own picture:** put `poster.jpg` or `poster.png` into the project, next to `play.js`. 720 × 1280 is best, at most 1 MiB. `inspect` refuses a picture that does not fit and says why.
- **No picture:** `publish` draws a default poster from the title, the hint, the colors and the PNG images of the toy. It uses Node.js only. It opens no browser, installs nothing and does not run the toy. `poster` saves the picture that `publish` will use, so that you can look at it.
- **Only the picture changed:** `publish` makes a new version. Without any change it uploads nothing. A retry sends the same picture and cannot make a duplicate.
- **Your picture stays:** an update without `poster.jpg` keeps the poster that you chose earlier. `pull` brings it back as `poster.jpg`. A poster that changed on the phone counts as a newer version.
- **Private notes:** the location, the camera and other notes inside the picture are removed before the upload.
- The guides ask a creation agent to make a poster for the toy, and never to delay the toy for it.

**Nothing you have stops working.** The poster is not in the package, so the 8 MiB limit, the ID and the players' saves stay the same. Every earlier command, option and field keeps its name. SDK 2.5.0 and earlier versions still publish; the service then keeps the poster or draws one. An exported project with a poster needs SDK 2.6.0 or later to open.

The local tools also have the fixes that the service already uses: overlapping taps in a tap toy count, letter and digit keys have SDK names, a finished campaign keeps its score, and the ramp in the Tilt Harbor example is corrected.

The live Toymix service supports this version. The tools target Toymix host 2.2 (revision 9). The package profile stays SDK 2.0 and the publication limit stays 8 MiB.

Download the archive and `SHA256SUMS`, verify the file and extract it. See the [quick start](https://github.com/impoai/toymix-sdk/blob/v2.6.0/QUICKSTART.md), [agent instructions](https://github.com/impoai/toymix-sdk/blob/v2.6.0/AGENT_GUIDE.md) and [publishing guide](https://github.com/impoai/toymix-sdk/blob/v2.6.0/PUBLISHING.md).

This is a prerelease. Before the release no person approved a login or uploaded a work with it, no test ran, and nobody looked at a default poster.

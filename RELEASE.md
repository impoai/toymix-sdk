# Toymix SDK 2.8.0

**A toy can now say which level the player is in, and whether the player won.** Toymix counts the time and the touches of every toy itself, but only the toy knows its levels and its goal. Most toys need one line in `play.js`:

```js
exports.goal = true;   // finish(true) always means that the player reached the goal
exports.stages = 12;   // this.game.stage is the level, and grows by one only when a level is cleared
```

- **A toy that keeps its own levels** makes one call for each change: `wx.experimental?.progress?.({ stage: 3, of: 12, won: true })`. It can also tell a failed try, stars and a result.
- **A Godot game** sends the same note with `toymix.progress(JSON.stringify({...}))`.
- **A toy with only a score, or for free play,** needs nothing.
- **`inspect` shows `progress`:** whether a JavaScript toy says anything about levels or wins.
- **Nothing changes on the screen.** Names and texts in a note are ignored. An older app ignores the call.

[Levels and wins](https://github.com/impoai/toymix-sdk/blob/v2.8.0/CREATING.md#levels-and-wins) has the fields and the rules. [GODOT.md](https://github.com/impoai/toymix-sdk/blob/v2.8.0/scripts/mini-games/sdk-next/GODOT.md#levels-and-wins) has the GDScript.

**Nothing you have stops working.** Toys keep their SDK profile, commands, saves and Remix choice. To add the reports to a published toy, change the source and run `publish` again. The included examples and shared player files are current.

Download the archive and `SHA256SUMS`, verify the file and extract it. See the [quick start](https://github.com/impoai/toymix-sdk/blob/v2.8.0/QUICKSTART.md), [agent instructions](https://github.com/impoai/toymix-sdk/blob/v2.8.0/AGENT_GUIDE.md) and [publishing guide](https://github.com/impoai/toymix-sdk/blob/v2.8.0/PUBLISHING.md).

This is a prerelease. Its code for login and upload is the same as in 2.7.0, which published twelve JavaScript toys and one Godot toy on January 1, 2027. Nobody has published with 2.8.0 itself yet.

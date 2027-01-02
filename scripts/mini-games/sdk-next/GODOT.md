# Publish a Godot game

You can publish a game that you made in the Godot editor. You upload one exported file, `game.pck`. Toymix has the engine, and it never gets your project or your scripts.

Every player opens it at `https://toymix.app/play/u-…`, like any other toy. A Godot toy has no Remix, and nobody can change it on the phone. Keep your Godot project: the server cannot give it back.

## What the project needs

| | |
| --- | --- |
| Engine | Godot 4.6, standard edition with GDScript. 4.6.3 is the version that plays it. No C# |
| Renderer | Compatibility |
| Export | Web, threads off, extensions off, no encryption |
| Size | At most 128 MiB for the whole package, and `game.pck` is almost all of it. Over 16 MiB it needs an app version that opens large toys. Every player downloads it, so keep it far smaller |
| Screen | Upright phone first. Use the stretch mode `canvas_items` with the aspect `expand` |
| Input | One finger must be enough. Turn on "Emulate Touch From Mouse" for computers |
| Network and code | No `JavaScriptBridge.eval`, no GDExtension, no native plug-in |

## Talk to Toymix

```gdscript
var toymix = JavaScriptBridge.get_interface("toymix") if OS.has_feature("web") else null

func _ready() -> void:
	if toymix:
		load_progress(str(toymix.saved()))
		toymix.ready()

func _notification(what: int) -> void:
	if what == NOTIFICATION_WM_WINDOW_FOCUS_OUT:
		show_pause_menu()
```

| Call | Use |
| --- | --- |
| `ready()` | Call it when the first scene is drawn. The cover stays until then, for at most 8 seconds |
| `save(text)`, `saved()` | Keep and read progress. `user://` is empty at every start |
| `finish(score)` | Send one whole score when a round ends. Toymix then closes the game and shows the result with Play again, so do not draw a result screen |
| `progress(json)` | Tell Toymix about levels and wins, as the next section says |
| `edge("top")` | The part of the screen, 0 to 1, that the phone covers on that side. Also `bottom`, `left` and `right` |
| `vibrate("light")` | A short haptic: `light`, `medium`, `heavy` or `long` |

Toymix pauses the whole game when the player leaves. The game hears it as `NOTIFICATION_WM_WINDOW_FOCUS_OUT`.

## The menu and the question mark

Toymix draws nothing over a Godot game except its own close button at the top right. A toy made with JavaScript gets a menu `···` and a question mark `?` from Toymix. Your game shows the same two, so that people find them in the same place.

The question mark and its pages are ready to use. Write `guide.json` beside `project.godot` and run `node toymix.mjs godot-guide <godot-project>`. The command checks the pages and puts the script `guide.gd` with the finished pages into your project. [The steps](../../../mini-games/godot/GUIDE.md) show how to add it, and which parts of a game do not stop by themselves while the pages are open. You can also draw your own. Both must do this:

- The menu is a round button at the top left, 8 points inside the safe area and 44 points wide. Use `edge("top")` and `edge("left")`. The question mark is a round button of the same size directly to its right. Keep that corner and the top right corner free of scores and targets.
- One tap on `?` opens the illustrated how-to-play pages at once. It works during play, and not only from a menu. Pause the game, stop every touch from reaching it, and return to the same moment when the pages close. A game with other people goes on behind the pages.
- Show 2 to 10 pages with pictures of your own board: what to touch, what is allowed and what is not with one example each, the score, and how the round ends. Say when a partial success is not yet a win. Use the six languages of `copy`.
- Send `tell({ "help": true })` once each time the pages open. Do not send it for a page turn. `guide.gd` sends it itself, so send it only from pages that you draw yourself.

Toymix reads no `guide.json` beside `game.pck`. The pages must be inside the export: add `toymix/*.json` to the filter for files that are not resources.

## Levels and wins

Toymix cannot see the levels of a game, or whether the player won. A game that has them says so, and then Toymix can count how far players get.

```gdscript
func tell(note: Dictionary) -> void:
	# An older app does not have the call. Reading it gives null there, and calling it is an error.
	if toymix and toymix.progress != null:
		toymix.progress(JSON.stringify(note))

func enter_level(number: int) -> void:
	tell({ "stage": number, "of": LEVELS })

func level_cleared(number: int) -> void:
	tell({ "stage": number, "of": LEVELS, "won": true })
```

Use `"won": false` for a failed try, and `{ "result": "won" }` or `{ "result": "lost" }` before `finish` when the round has a goal. A player who stops early is `{ "result": "quit" }`. Call it once for each change, never in `_process`. A game with only a score says nothing. The fields and the other rules are in [CREATING.md](CREATING.md#levels-and-wins).

## Export and publish

1. In Godot choose Project → Export → Add → Web. Turn off Thread Support and Extensions Support.
2. Choose Export PCK/ZIP and save `game.pck` in a new folder outside the project. The command line does the same:

```sh
godot --headless --path /path/to/project --export-pack Web /path/to/my-toy/game.pck
```

3. Add `toymix.json` to that folder. Give the title and one short hint in all six languages.

```json
{
  "id": "my-toy",
  "sdk": "2.3",
  "minRuntime": 10,
  "copy": {
    "en": ["Harbor Pop", "Aim, let go and clear the pier."],
    "zh-Hans": ["落日炮台", "按住瞄准，松手开炮。"],
    "zh-Hant": ["落日砲台", "按住瞄準，鬆手開砲。"],
    "ja": ["夕日の砲台", "狙って指を離そう。"],
    "ko": ["노을 포대", "겨누고 손을 떼세요."],
    "es": ["Cañón del puerto", "Apunta y suelta."]
  }
}
```

4. Add an upright picture as `poster.jpg`, best 720 × 1280 and at most 1 MiB.
5. Check it and publish it:

```sh
node toymix.mjs whoami --no-open
node toymix.mjs inspect ./my-toy
node toymix.mjs publish ./my-toy --no-open
```

`inspect` says what is wrong with an export: another Godot version, encryption, native code or a file that is too big. To update the toy, export `game.pck` again into the same folder and run `publish` again. The link and the players' saves stay.

Play the game in the Godot editor first. The `preview` command has no engine and does not open a Godot toy.

An app from before the Godot engine does not list the toy and asks for an update.

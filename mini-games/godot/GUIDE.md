# The question mark and the how-to-play pages of a Godot toy

A Godot toy draws its own screen, so it also brings its own question mark. One file, `guide.gd`, does the work. It draws the round `?`, opens the illustrated pages, stops the round and lets it go on after the pages close. You write the pages as data and say where the button goes.

## Steps

1. Write `guide.json` beside `project.godot`. It has the steps, the texts in six languages and the pictures as simple shapes. Every toy uses the same format, with or without Godot: see [guide.md](../guide.md).
2. Run `node toymix.mjs godot-guide <godot-project>`. It checks the pages and makes the folder `toymix/` in your project with two files: `guide.gd` and `pages.json`. Repair what it lists under `remarks`. Do not edit the two files. Run the command again after each change of `guide.json`.
3. In the export settings, add `toymix/*.json` to the filter for files that are not resources. If `pages.json` is not in the pack, no button appears.
4. Add the node after everything that takes input, and tell it where the button goes.

```gdscript
var guide := preload("res://toymix/guide.gd").new()

func _ready() -> void:
	# ... build your toy first ...
	guide.opened.connect(_let_go)
	guide.closed.connect(_sound)
	add_child(guide)
	get_viewport().size_changed.connect(_arrange)
	_arrange()

func _arrange() -> void:
	var side := maxf(pause_button.size.x, 44.0 * guide.pixel())
	pause_button.size = Vector2.ONE * side
	guide.place(Rect2(pause_button.position + Vector2(side + 8.0, 0), pause_button.size))
```

## What the node gives you

| Name | Use |
| --- | --- |
| `place(rect)` | The place of the button in canvas units. Call it again when the size of the screen changes. Without it the button is at the safe top left. |
| `available(yes)` | Shows or hides the button. Show it wherever your top left button shows, also on the title screen. |
| `open()` | Opens the pages, for a "How to play" item in your menu. |
| `pixel()` | One CSS pixel in canvas units. The node must be in the tree. |
| `language` | Set it only when your toy has its own choice of language: `zh-Hans`, `zh-Hant`, `en`, `es`, `ja` or `ko`. |
| `showing` | True while the pages are open. |
| `busy()` | True while the pages are open or the finger that closed them is still down. |
| `opened`, `closed` | The two signals. |

Keys: `?` opens and closes, the arrows turn the page, Escape closes.

## Place

- Put `?` directly right of the top left button, with the same size and a clear gap. Both need at least 44 CSS pixels.
- Keep 52 CSS pixels free at the safe top right. The close button of the host is there.
- Put the title, the level and the score between the two, or below them. Look at a screen that is 320 CSS pixels wide, and at a wide and low one.

## While the pages are open

The node pauses the scene tree. Nodes, physics, tweens, animations and particles stop, and no touch, mouse or key event goes through to your toy. Some things do not stop. Look for them in your toy:

- **A finger that is already down.** Let it go in `opened`: clear the drag, the held buttons and the held keys. Its release may still arrive, so a release without a press must do nothing.
- **Sound.** The engine lets all sounds go on after a pause, also those that your toy had paused itself. Set the right state again in `closed`.
- **Focus.** `_notification` also runs in a paused tree. Do not start music there while `showing` is true.
- **Clocks.** `Time.get_ticks_msec()` goes on. Count play time with `delta`.
- **Timers.** `get_tree().create_timer(2.0)` goes on. Use `create_timer(2.0, false)`.
- **Polled input.** A node with `PROCESS_MODE_ALWAYS` that reads `Input` still gets it. Check `showing` first.
- **Tilt and JavaScript callbacks.** They do not know the scene tree. Stop the tilt in `opened`. In `closed`, start it only when `busy()` is true, because the host wants a tap.
- **Shaders with `TIME`.** They go on. This only matters when the player must read a position from them.

A fast toy may give the player a short countdown after the pages close.

The pages only explain. They must not change a rule, a score or a clock.

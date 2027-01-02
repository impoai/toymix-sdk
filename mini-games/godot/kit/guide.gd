extends CanvasLayer
# The question mark and the illustrated how-to-play pages of a toy made with Godot.
# The toy adds this node last, says where the button goes, and listens to the two signals. GUIDE.md has the steps.
# Every toy has a copy of this file in toymix/. A script makes the copies: change the source, not a copy.

signal opened
signal closed

const DATA := "res://toymix/pages.json"
const LANGUAGES := ["zh-Hans", "zh-Hant", "en", "es", "ja", "ko"]
const INK := "#202840"
const CREAM := "#fff8e6"
const WHITE := "#fffdf6"
const GREEN := "#148578"
const GREY := "#e7e9df"
const LIT := "#ffd58a"
const SCRIM := Color("#101428bb")
const TINTS := {"goal": "#3f6fb0", "do": "#148578", "yes": "#168a5b", "no": "#c8402f",
	"score": "#a06a00", "win": "#168a5b", "lose": "#c8402f", "tip": "#5d6578"}
# A line never starts with one of these signs.
const HANGS := "，。！？、：；）」』”’…,.!?:;)"
const WORD_SIGNS := "'’%.,:;!?+-"
const MOUSE := -1
# The space around the panel in its picture, for the shadow.
const PAD := 4.0
const SWIPE := 44.0

# One of LANGUAGES. Empty: the language that the host gives. Set it when the toy has its own choice of language.
var language := "":
	set(value):
		language = value
		_forget()
var showing := false

var book := {}
var steps := []
var board: Control
var host
var browser
var canvas
var pen
var on := true
var asked := Rect2()
var page := 0
var was_paused := false
# One CSS pixel in canvas units, and the pixels of a picture for one CSS pixel.
var unit := 1.0
var sharp := 1.0
# All in CSS pixels. The parts are measured from the corner of the panel.
var panel := Rect2()
var picture := Rect2()
var caption := Rect2()
var row := Rect2()
var controls := []
var sheet: ImageTexture
var buttons := {}
# The fingers and keys that went down on the guide. They stay with it until they are released.
var kept := {}
var keys := {}
var ghost := false

func _init() -> void:
	layer = 120
	process_mode = Node.PROCESS_MODE_ALWAYS

func _ready() -> void:
	var data = JSON.parse_string(FileAccess.get_file_as_string(DATA))
	if data is Dictionary:
		book = data
		steps = book.steps
	if language.is_empty():
		language = _spoken()
	if OS.has_feature("web"):
		host = JavaScriptBridge.get_interface("toymix")
		browser = JavaScriptBridge.get_interface("window")
		var site = JavaScriptBridge.get_interface("document")
		if site != null:
			canvas = site.createElement("canvas")
			pen = canvas.getContext("2d")
	board = Control.new()
	board.mouse_filter = Control.MOUSE_FILTER_IGNORE
	board.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR
	board.set_anchors_preset(Control.PRESET_FULL_RECT)
	board.draw.connect(_paint)
	add_child(board)
	get_viewport().size_changed.connect(_forget)

func _exit_tree() -> void:
	if showing:
		showing = false
		get_tree().paused = was_paused

# ---- For the toy ----

# The place of the button, in canvas units. Without it the button is at the safe top left.
func place(rect: Rect2) -> void:
	if rect != asked:
		asked = rect
		_forget()

# Shows or hides the button.
func available(yes: bool) -> void:
	if yes != on:
		on = yes
		_redraw()

func open() -> void:
	if showing or steps.is_empty():
		return
	showing = true
	page = 0
	was_paused = get_tree().paused
	get_tree().paused = true
	if host != null and host.progress != null:
		host.progress(JSON.stringify({"help": true}))
	opened.emit()
	_turned()

func close() -> void:
	if not showing:
		return
	showing = false
	sheet = null
	get_tree().paused = was_paused
	closed.emit()
	_redraw()

# True while the pages are open, or a finger that went down on them is still on the glass.
func busy() -> bool:
	return showing or not kept.is_empty()

# One CSS pixel in canvas units. A button for a finger needs at least 44 of them.
func pixel() -> float:
	var wide := 0.0
	if browser != null:
		wide = float(browser.innerWidth)
	if wide <= 0.0:
		wide = DisplayServer.window_get_size().x / maxf(1.0, DisplayServer.screen_get_scale())
	return get_viewport().get_visible_rect().size.x / maxf(1.0, wide)

# ---- Language and space ----

func _spoken() -> String:
	for word in OS.get_cmdline_user_args():
		if word.begins_with("--language="):
			return _tag(word.trim_prefix("--language="))
	return _tag(OS.get_locale())

func _tag(raw: String) -> String:
	var parts := raw.strip_edges().to_lower().replace("_", "-").get_slice(".", 0).split("-", false)
	if parts.is_empty():
		return "en"
	if parts[0] == "zh":
		if "hans" in parts:
			return "zh-Hans"
		return "zh-Hant" if "hant" in parts or "tw" in parts or "hk" in parts or "mo" in parts else "zh-Hans"
	return parts[0] if parts[0] in LANGUAGES else "en"

func _local(value) -> Variant:
	if value is Dictionary:
		return value.get(language, value.get("en"))
	return value

func _edge(side: String) -> float:
	if host != null:
		var share = host.edge(side)
		if share is float or share is int:
			return clampf(share, 0.0, 0.4)
	return 0.0

func _spot() -> Rect2:
	if asked.size.x > 0.0:
		return asked
	var full := get_viewport().get_visible_rect().size
	return Rect2(Vector2(_edge("left"), _edge("top")) * full + Vector2.ONE * 8.0 * unit, Vector2.ONE * 44.0 * unit)

func _measure() -> void:
	unit = pixel()
	sharp = clampf(float(browser.devicePixelRatio), 1.0, 2.0) if browser != null else 1.0

func _redraw() -> void:
	if board != null:
		board.queue_redraw()

func _forget() -> void:
	buttons.clear()
	if board == null:
		return
	if showing:
		_turned()
	else:
		_redraw()

func _turned() -> void:
	_arrange()
	sheet = null
	_redraw()

func _turn(by: int) -> void:
	var next := clampi(page + by, 0, steps.size() - 1)
	if next != page:
		page = next
		_turned()

func _arrange() -> void:
	_measure()
	var full := get_viewport().get_visible_rect().size / unit
	var a := Vector2(_edge("left"), _edge("top")) * full
	var b := full - Vector2(_edge("right"), _edge("bottom")) * full
	var ask := Rect2(_spot().position / unit, _spot().size / unit)
	var top := a.y + 60.0
	if ask.position.y < top:
		top = maxf(top, ask.end.y + 8.0)
	var area := Rect2(a.x + 8.0, top, b.x - a.x - 16.0, maxf(1.0, b.y - top - 8.0))
	# On a low and wide screen the panel goes between the question mark and the close button of the host.
	var start := ask.end.x + 8.0
	if full.x > full.y * 1.15 and full.y < 560.0 and b.x - 60.0 - start >= 340.0:
		area = Rect2(start, a.y + 8.0, b.x - 60.0 - start, maxf(1.0, b.y - a.y - 16.0))
	var shape := float(book.height) / float(book.width)
	var flat := area.size.x > area.size.y * 1.15 and area.size.y < 500.0
	var w := minf(area.size.x, 740.0 if flat else 460.0)
	var h := minf(area.size.y, 420.0 if flat else 280.0 + (w - 24.0) * shape)
	var corner := area.position + (area.size - Vector2(w, h)) * Vector2(0.5, 0.5 if flat else 0.35)
	panel = Rect2((corner * sharp).round() / sharp, Vector2(w, h))
	var foot := h - 52.0
	if flat:
		var high := h - 62.0
		var wide := minf((w - 36.0) * 0.56, high / shape)
		picture = Rect2(12.0, 50.0 + maxf(0.0, (high - wide * shape) * 0.5), wide, wide * shape)
		row = Rect2(24.0 + wide, foot, w - wide - 36.0, 44.0)
		caption = Rect2(row.position.x, 52.0, row.size.x, foot - 60.0)
	else:
		var wide := maxf(60.0, minf(w - 24.0, (h - 208.0) / shape))
		picture = Rect2((w - wide) * 0.5, 50.0, wide, wide * shape)
		row = Rect2(12.0, foot, w - 24.0, 44.0)
		var below := picture.end.y + 14.0
		caption = Rect2(18.0, below, w - 36.0, foot - below - 6.0)
	var side := minf(128.0, (row.size.x - 52.0) * 0.5)
	controls = [
		{"name": "close", "rect": Rect2(w - 48.0, 5.0, 44.0, 44.0)},
		{"name": "back", "rect": Rect2(row.position, Vector2(side, 44.0))},
		{"name": "done" if page + 1 >= steps.size() else "next", "rect": Rect2(row.end.x - side, foot, side, 44.0)},
	]

# ---- Input ----

func _input(event: InputEvent) -> void:
	if _takes(event):
		get_viewport().set_input_as_handled()

func _takes(event: InputEvent) -> bool:
	if event is InputEventKey:
		return _key(event)
	if event is InputEventScreenTouch or event is InputEventMouseButton:
		return _press(event)
	if event is InputEventScreenDrag or event is InputEventMouseMotion:
		return showing or (ghost if event.device == InputEvent.DEVICE_ID_EMULATION else kept.has(_finger(event)))
	return showing

func _finger(event: InputEvent) -> int:
	return event.index if event is InputEventScreenTouch or event is InputEventScreenDrag else MOUSE

func _press(event: InputEvent) -> bool:
	if event is InputEventMouseButton and event.button_index != MOUSE_BUTTON_LEFT:
		return showing
	var at: Vector2 = event.position
	var mine := showing or (on and not steps.is_empty() and _spot().has_point(at))
	# The engine sends its copy of a press before the press itself. The guide only swallows the copy.
	if event.device == InputEvent.DEVICE_ID_EMULATION:
		if event.pressed:
			ghost = mine
			return mine
		var mine_before := ghost
		ghost = false
		return mine_before
	var finger := _finger(event)
	if event.pressed:
		kept.erase(finger)
		if not mine:
			return false
		kept[finger] = NAN
		if not showing:
			open()
			return true
		var name_hit := _hit(at)
		if name_hit.is_empty():
			kept[finger] = at.x / unit
		else:
			_run(name_hit)
		return true
	# The release of a finger that the toy held before the pages opened goes on to the toy.
	if not kept.has(finger):
		return false
	var from: float = kept[finger]
	kept.erase(finger)
	if showing and not event.canceled and not is_nan(from) and absf(at.x / unit - from) > SWIPE:
		_turn(1 if at.x / unit < from else -1)
	return true

func _hit(at: Vector2) -> String:
	if on and _spot().has_point(at):
		return "close"
	for control in controls:
		if control.rect.has_point(at / unit - panel.position) and not (control.name == "back" and page == 0):
			return control.name
	return ""

func _run(action: String) -> void:
	match action:
		"back":
			_turn(-1)
		"next":
			_turn(1)
		_:
			close()

func _key(event: InputEventKey) -> bool:
	var code := event.physical_keycode
	if not event.pressed:
		return keys.erase(code) or showing
	if event.echo:
		return showing or keys.has(code)
	var mine := showing
	if event.unicode == 0x3f or event.unicode == 0xff1f or event.keycode == KEY_QUESTION:
		if showing:
			close()
		elif on:
			open()
			mine = showing
	elif showing:
		match event.keycode:
			KEY_ESCAPE:
				close()
			KEY_LEFT:
				_turn(-1)
			KEY_RIGHT:
				_turn(1)
	if mine:
		keys[code] = true
	return mine

# ---- Drawing ----

func _paint() -> void:
	if steps.is_empty():
		return
	if not showing:
		_measure()
		if on:
			_question(false)
		return
	board.draw_rect(Rect2(Vector2.ZERO, get_viewport().get_visible_rect().size), SCRIM)
	if sheet == null and pen != null:
		sheet = _sheet()
	if sheet != null:
		board.draw_texture_rect(sheet, Rect2((panel.position - Vector2.ONE * PAD) * unit, Vector2(sheet.get_size()) / sharp * unit), false)
	else:
		_plain()
	if on:
		_question(true)

func _question(lit: bool) -> void:
	var spot := _spot()
	var side := minf(spot.size.x, spot.size.y)
	var middle := spot.get_center()
	if pen != null:
		if not buttons.has(lit):
			buttons[lit] = _button(lit, ceili(side / unit * sharp))
		if buttons[lit] != null:
			board.draw_texture_rect(buttons[lit], Rect2(middle - Vector2.ONE * side * 0.5, Vector2.ONE * side), false)
			return
	var part := side / 44.0
	var ink := Color(INK if lit else CREAM)
	board.draw_circle(middle, part * 22.0, Color(LIT if lit else INK))
	board.draw_arc(middle, part * 14.0, 0.0, TAU, 48, ink, part * 2.6, true)
	var font := ThemeDB.fallback_font
	var size := maxi(1, roundi(part * 21.0))
	board.draw_string(font, middle + Vector2(-side * 0.5, (font.get_ascent(size) - font.get_descent(size)) * 0.5),
		"?", HORIZONTAL_ALIGNMENT_CENTER, side, size, ink)

func _button(lit: bool, size: int) -> ImageTexture:
	_clear(size, size)
	pen.scale(size / 44.0, size / 44.0)
	_ball(22.0, 22.0, 22.0, LIT if lit else INK)
	pen.beginPath()
	pen.arc(22.0, 22.0, 14.0, 0.0, TAU)
	_stroke(INK if lit else CREAM, 2.6)
	_say("?", 22.0, 23.0, 21, INK if lit else CREAM, 24.0, "center", 800)
	return _grab(size, size)

func _sheet() -> ImageTexture:
	var step: Dictionary = steps[page]
	var labels: Dictionary = _local(book.labels)
	var w := panel.size.x
	var h := panel.size.y
	var size := Vector2i(((panel.size + Vector2.ONE * PAD * 2.0) * sharp).ceil())
	_clear(size.x, size.y)
	pen.scale(sharp, sharp)
	pen.translate(PAD, PAD)
	_box(0.0, 3.0, w, h, "#0b102455", 20.0)
	_box(0.0, 0.0, w, h, CREAM, 20.0)
	_say(labels.rules, 18.0, 27.0, 20, INK, w - 90.0, "left", 800)
	var cross: Vector2 = controls[0].rect.get_center()
	_ball(cross.x, cross.y, 16.0, GREY)
	for way in [-1.0, 1.0]:
		pen.beginPath()
		pen.moveTo(cross.x - 5.5, cross.y - 5.5 * way)
		pen.lineTo(cross.x + 5.5, cross.y + 5.5 * way)
		_stroke(INK, 2.8)
	var zoom := picture.size.x / float(book.width)
	pen.save()
	pen.beginPath()
	pen.roundRect(picture.position.x, picture.position.y, picture.size.x, picture.size.y, 14.0)
	pen.clip()
	_box(picture.position.x, picture.position.y, picture.size.x, picture.size.y, step.bg, 0.0)
	pen.translate(picture.position.x, picture.position.y)
	pen.scale(zoom, zoom)
	_replay(_local(step.draw))
	pen.restore()
	_explain(step, labels)
	for control in controls.slice(1):
		var rect: Rect2 = control.rect
		var dead: bool = control.name == "back" and page == 0
		var main: bool = control.name != "back"
		_box(rect.position.x, rect.position.y, rect.size.x, 44.0, GREEN if main else "#f1eee3" if dead else GREY, 14.0)
		_say(labels[control.name], rect.get_center().x, rect.get_center().y, 16, WHITE if main else "#808477" if dead else INK, rect.size.x - 16.0)
	var free: float = row.size.x - controls[1].rect.size.x * 2.0
	var gap := minf(11.0, (free - 12.0) / steps.size())
	var middle := Vector2(row.get_center().x, row.position.y + 22.0)
	if gap >= 7.0:
		for i in steps.size():
			_ball(middle.x + (i - (steps.size() - 1) * 0.5) * gap, middle.y, 4.2 if i == page else 3.0, GREEN if i == page else "#c6c8bd")
	else:
		_say("%d/%d" % [page + 1, steps.size()], middle.x, middle.y, 15, INK, free - 6.0)
	return _grab(size.x, size.y)

# The colored label of the kind and the sentence, in the largest letters that fit.
func _explain(step: Dictionary, labels: Dictionary) -> void:
	var size := 19
	var text: String = _local(step.text)
	var lines := _wrap(text, caption.size.x, size)
	while size > 12 and lines.size() * size * 1.38 > caption.size.y - 32.0:
		size -= 1
		lines = _wrap(text, caption.size.x, size)
	var kind: String = labels.kinds[step.kind]
	pen.font = "800 14px sans-serif"
	var chip := minf(caption.size.x, float(pen.measureText(kind).width) + 22.0)
	_box(caption.position.x, caption.position.y, chip, 25.0, TINTS[step.kind], 12.5)
	_say(kind, caption.position.x + chip * 0.5, caption.position.y + 13.0, 14, WHITE, chip - 12.0, "center", 800)
	for i in lines.size():
		_say(lines[i], caption.position.x, caption.position.y + 32.0 + (i + 0.6) * size * 1.38, size, INK, 0.0, "left", 600)

func _wrap(text: String, width: float, size: int) -> Array:
	pen.font = "600 %dpx sans-serif" % size
	var lines := [""]
	var i := 0
	while i < text.length():
		var token := text[i]
		i += 1
		if _in_word(token):
			while i < text.length() and _in_word(text[i]):
				token += text[i]
				i += 1
			while i < text.length() and text[i] == " ":
				token += " "
				i += 1
		var line: String = lines[-1]
		if not line.is_empty() and not HANGS.contains(token[0]) and float(pen.measureText((line + token).strip_edges()).width) > width:
			lines.append("")
		lines[-1] += token
	return lines.map(func(line: String) -> String: return line.strip_edges())

func _in_word(letter: String) -> bool:
	var c := letter.unicode_at(0)
	return (c >= 48 and c <= 57) or (c >= 65 and c <= 90) or (c >= 97 and c <= 122) or (c >= 0xc0 and c <= 0x24f) \
		or (c >= 0xac00 and c <= 0xd7a3) or WORD_SIGNS.contains(letter)

# ---- The browser canvas: all letters of all languages, with no font file in the toy ----

func _clear(w: int, h: int) -> void:
	canvas.lang = language
	canvas.width = w
	canvas.height = h

func _grab(w: int, h: int) -> ImageTexture:
	var bytes: PackedByteArray = JavaScriptBridge.js_buffer_to_packed_byte_array(pen.getImageData(0, 0, w, h).data)
	if bytes.size() != w * h * 4:
		return null
	return ImageTexture.create_from_image(Image.create_from_data(w, h, false, Image.FORMAT_RGBA8, bytes))

func _box(x: float, y: float, w: float, h: float, fill: String, r: float) -> void:
	pen.fillStyle = fill
	pen.beginPath()
	pen.roundRect(x, y, w, h, minf(r, minf(w, h) * 0.5))
	pen.fill()

func _ball(x: float, y: float, r: float, fill: String) -> void:
	pen.fillStyle = fill
	pen.beginPath()
	pen.arc(x, y, r, 0.0, TAU)
	pen.fill()

func _stroke(color: String, width: float) -> void:
	pen.strokeStyle = color
	pen.lineWidth = width
	pen.lineCap = "round"
	pen.lineJoin = "round"
	pen.stroke()

func _say(text: String, x: float, y: float, size: int, color: String, most: float, align: String = "center", weight: int = 700) -> void:
	pen.font = "%d %dpx sans-serif" % [weight, size]
	if most > 0.0:
		var wide := float(pen.measureText(text).width)
		if wide > most:
			pen.font = "%d %dpx sans-serif" % [weight, maxi(1, int(size * most / wide))]
	pen.textAlign = align
	pen.textBaseline = "middle"
	pen.fillStyle = color
	pen.fillText(text, x, y)

# Repeats the recorded drawing of a page.
func _replay(list: Array) -> void:
	for op: Array in list:
		var v := op.slice(1).map(_local)
		match op[0]:
			"fillStyle": pen.fillStyle = v[0]
			"strokeStyle": pen.strokeStyle = v[0]
			"lineWidth": pen.lineWidth = v[0]
			"lineCap": pen.lineCap = v[0]
			"lineJoin": pen.lineJoin = v[0]
			"font": pen.font = v[0]
			"textAlign": pen.textAlign = v[0]
			"textBaseline": pen.textBaseline = v[0]
			"beginPath": pen.beginPath()
			"closePath": pen.closePath()
			"moveTo": pen.moveTo(v[0], v[1])
			"lineTo": pen.lineTo(v[0], v[1])
			"quadraticCurveTo": pen.quadraticCurveTo(v[0], v[1], v[2], v[3])
			"bezierCurveTo": pen.bezierCurveTo(v[0], v[1], v[2], v[3], v[4], v[5])
			"arc": pen.arc(v[0], v[1], v[2], v[3], v[4])
			"ellipse": pen.ellipse(v[0], v[1], v[2], v[3], v[4], v[5], v[6])
			"rect": pen.rect(v[0], v[1], v[2], v[3])
			"roundRect": pen.roundRect(v[0], v[1], v[2], v[3], v[4])
			"fill": pen.fill()
			"stroke": pen.stroke()
			"clip": pen.clip()
			"fillRect": pen.fillRect(v[0], v[1], v[2], v[3])
			"fillText": pen.fillText(v[0], v[1], v[2], v[3])
			"save": pen.save()
			"restore": pen.restore()
			"translate": pen.translate(v[0], v[1])
			"scale": pen.scale(v[0], v[1])
			"rotate": pen.rotate(v[0])
			"setLineDash":
				# A Godot array does not become a JavaScript array on its way out.
				var dashes = JavaScriptBridge.create_object("Array")
				for dash in v:
					dashes.push(dash)
				pen.setLineDash(dashes)
			_: push_warning("unknown drawing step: " + str(op[0]))

# Without a browser (the editor, a desktop run) the page has its words and no picture.
func _plain() -> void:
	var step: Dictionary = steps[page]
	var labels: Dictionary = _local(book.labels)
	var font := ThemeDB.fallback_font
	board.draw_set_transform(panel.position * unit, 0.0, Vector2.ONE * unit)
	board.draw_rect(Rect2(Vector2.ZERO, panel.size), Color(CREAM))
	board.draw_string(font, Vector2(18.0, 34.0), labels.rules, HORIZONTAL_ALIGNMENT_LEFT, panel.size.x - 90.0, 20, Color(INK))
	board.draw_rect(picture, Color(str(step.bg)))
	board.draw_string(font, caption.position + Vector2(0.0, 18.0), labels.kinds[step.kind], HORIZONTAL_ALIGNMENT_LEFT, caption.size.x, 15, Color(str(TINTS[step.kind])))
	board.draw_multiline_string(font, caption.position + Vector2(0.0, 46.0), _local(step.text), HORIZONTAL_ALIGNMENT_LEFT, caption.size.x, 16, -1, Color(INK))
	for control in controls:
		var rect: Rect2 = control.rect
		var cross: bool = control.name == "close"
		board.draw_rect(rect, Color(GREY if cross or control.name == "back" else GREEN))
		board.draw_string(font, rect.position + Vector2(0.0, 28.0), "x" if cross else labels[control.name], HORIZONTAL_ALIGNMENT_CENTER,
			rect.size.x, 16, Color(INK if cross or control.name == "back" else WHITE))
	board.draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)

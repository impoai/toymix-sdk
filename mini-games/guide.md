# The question mark and the illustrated guide

The player supplies two round buttons at the top left of every toy: the menu `···`, and directly to its right the question mark `?`. One tap on `?` opens the illustrated how-to-play pages of this toy. A tap on `?`, on the cross or on the last button, or the Escape key, returns to the same round.

A toy supplies only data: `guide.json` beside `play.js`. It must not draw its own menu or question mark, and must not hide its rules behind another button.

## What the shared player does

- The buttons are 44 × 44 points, 4 points apart, 8 points inside the safe area. The host keeps its close button at the top right.
- A local toy stops its clock while the pages are open. An agent table or a room continues, and its network subscriptions stay open.
- The pages take every touch. No tap passes through to the toy.
- Keys: `?` opens and closes, arrows turn the page, Escape closes. Every control has an accessible name, and a screen reader gets the text of the page.
- The player reports `{ help: true }` one time for each opening. A toy reports help itself only for its own hint buttons.
- A pack with `player.json` and without `guide.json` shows the text of its `rules` on the same page. A pack with neither keeps its earlier buttons. A published pack keeps the player that it contains.

## Space that the toy keeps free

`v.player` in `resize(v)` of a table toy, and `g.player.bounds` in an arcade or WebGL toy, give these rectangles:

| Name | Space |
| --- | --- |
| `menu` | Both buttons together, 92 × 44 points. Do not draw or accept touches here. |
| `close` | The close button of the host. |
| `header` | The free strip between the two. A title, level or score fits here. |
| `content` | Everything below the buttons. |

Center a title on `header.x + header.width / 2` and give it `header.width` as its maximum width. Do not center it on the whole screen: a long title runs under the `?`. The values are in the units of the scene for a table toy, and in CSS pixels for `g.player.bounds`.

## guide.json

```json
{
  "version": 1,
  "bg": "#dcebe4",
  "words": { "gap": { "en": "Gap 2", "zh-Hans": "差 2", "zh-Hant": "差 2", "ja": "差 2", "ko": "차이 2", "es": "Salto 2" } },
  "steps": [
    {
      "kind": "do",
      "text": { "en": "Drag a card to the slot.", "zh-Hans": "把一张牌拖到空位。", "zh-Hant": "把一張牌拖到空位。", "ja": "カードを枠へドラッグします。", "ko": "카드를 빈칸으로 끌어요.", "es": "Arrastra una carta al hueco." },
      "draw": [
        { "id": "hand", "cards": ["7h", "8h", "9h"], "at": [160, 60], "w": 40 },
        { "box": [138, 128, 44, 60], "line": "#5d6578", "dash": true, "r": 6 },
        { "drag": ["hand@1", [160, 158]] }
      ]
    },
    {
      "kind": "no",
      "text": { "en": "7 and 9 do not join: the gap is 2.", "zh-Hans": "7 和 9 连不上：相差 2。", "zh-Hant": "7 和 9 連不上：相差 2。", "ja": "7と9はつながりません。差が2です。", "ko": "7과 9는 이어지지 않아요. 차이가 2예요.", "es": "El 7 y el 9 no se unen: la diferencia es 2." },
      "draw": [
        { "id": "pair", "cards": ["7h", "9h"], "at": [160, 90], "w": 48, "gap": 40 },
        { "say": "@gap", "at": [160, 156] },
        { "no": [160, 90] }
      ]
    }
  ]
}
```

- 2 to 10 steps. Most toys need 4 to 7. One step says one thing.
- `kind`: `goal`, `do`, `yes` (a good move), `no` (not allowed or a mistake), `score`, `win`, `lose`, `tip`. The player draws it as a colored label in the language of the person.
- `text`: all six languages. At most 64 characters for `zh-Hans` and `zh-Hant`, 84 for `ja` and `ko`, 150 for `en`, 170 for `es`. Aim for half of that.
- `words`: short labels for use inside pictures, at most 40 characters. A picture uses one as `"@gap"`. Numbers, note names and symbols need no word.
- `draw`: 2 to 120 items on a surface of **320 × 200**, painted in order. The surface has rounded corners, so keep 8 units free at each edge. Text smaller than 11 is not readable on a phone.
- `bg` of a step replaces `bg` of the guide. Use the colors of the toy.

It is data. A script, an address or a file name has no effect.

### Points and cells

A point is `[x, y]`, or the name of an item: `"hand"` is its center, `"hand@1"` its second card, `"board@3,2"` column 3 and row 2 of a grid (both start at 0), `"piano@F#4"` a key. `["hand@1", 0, -30]` is a point with an offset. An area is `[x, y, width, height]` from the top left, or cells: `"board@0,2:4,2"`.

Give an item an `id` to use it this way. An item must come before the items that name it.

### Things

| Item | Fields |
| --- | --- |
| `{"box":[x,y,w,h]}` | `fill`, `line`, `width`, `r`, `dash` |
| `{"ball":point}` | `r`, `fill`, `line`, `text`, `ink`, `size`, `flat` |
| `{"oval":[x,y,rx,ry]}` `{"poly":[x,y,…]}` `{"path":"M0 0 L9 9 Q… C… Z"}` | `fill`, `line`, `width`, `dash`. A path takes absolute M, L, H, V, Q, C and Z. |
| `{"lines":[x,y,…]}` `{"join":[point,…]}` | `color`, `width`, `dash` |
| `{"ring":point}` | `r`, `color`, `width`, `dash`, `from`, `to` in degrees |
| `{"text":"8 > 5","at":point}` | `size`, `color`, `align`, `max`, `weight` |
| `{"say":"@gap","at":point}` | A label in a pill: `fill`, `ink`, `size`, `max` |
| `{"button":"@go","at":point}` | A button of the toy: `w`, `h`, `fill`, `ink`, `r` |
| `{"icon":"fish","at":point}` | `size`, `color` |
| `{"icons":["star",["fish","#e2483d"],null],"at":point}` | `size`, `gap`, `color` |
| `{"shape":"diamond","at":point}` | `size`, `color`. `ball stone ring star square diamond up down left right x dot` |
| `{"face":"happy","at":point}` | or `"sad"`; `r`, `color` |
| `{"grid":[x,y,cell],"rows":["..A","B.."]}` | `key`, `style`, `base`, `alt`, `board`, `ink`, `gap`. `cell` is a number or `[w,h]`. See below. |
| `{"cards":["Ah","10s","back","*"],"at":point}` | `w`, `gap` (negative to overlap), `lift:[1]`, `dim:[0]`. Suits `s h c d`, jokers `*` and `**`. An own card is `{"fill":"#3f78c9","icon":"fire","text":"3"}`. |
| `{"dice":[1,5,5],"at":point}` | `size`, `gap`, `keep:[1,2]`, `fill` |
| `{"mahjong":["1m","5p","9s","E","C","F","P","back"],"at":point}` | `w`, `gap`, `lift` |
| `{"domino":[[6,3],[3,1]],"at":point}` | `size`, `gap`, `stand` |
| `{"tiles":["C","A","T"],"at":point}` | `w`, `h`, `gap`, `fill`, `ink`, `line`, `lift`. A tile is text or a token. |
| `{"piece":"wN","at":point}` | `size`. Chess: `w` or `b` and `P R N B Q K` |
| `{"hearts":[2,3],"at":point}` `{"stars":[2,3],"at":point}` | `size`, `gap`, `color` |
| `{"bar":0.6,"at":point}` | `w`, `h`, `color`, `base`, `goal` |
| `{"clock":0.3,"at":point}` | The part that is left: `r`, `text`, `color` |
| `{"keys":["C4",8],"at":point}` | A piano from a white key, with a number of white keys: `w`, `h`, `down:["E4"]`, `names:{"C4":"C"}`, `color` |
| `{"staff":["C4",["E4",2],["-",1]],"at":point}` | `clef` (`treble`, `bass`, `none`), `w`, `gap`. A note has a length in beats and a color; `-` is a rest. |
| `{"phone":20,"at":point}` | A phone, turned by these degrees |
| `{"group":[…],"at":point}` | `scale`, `turn`, `alpha` from 0 to 1 |
| `{"row":{…},"n":4,"step":[30,0]}` | The same item again and again |
| `{"own":"lantern","at":point,"with":[3]}` | A painter of the toy: `game.guide.lantern = (d, n) => …`. It draws around 0,0. |

A token in `key` or `tiles` is `{"fill","shape","icon","piece","die","text","color","ink","line","scale","dim"}`. In `rows` a space is no cell and a dot is an empty cell. Any other character uses `key`, or shows itself. `style` is `tiles` (separate cells), `cells` (ruled), `check` (a chessboard), `cross` (pieces on the crossings, as in go) or `none`.

Icons: `apple arrow balloon bean bell bird boat bolt bomb book bottle box brush bug button cake candy car cat chest cloud coin cross crown cup dog door drop drum egg eye fire fish flag flower frog gear gem ghost glass heart house key kite lamp leaf lock magnet moon mountain mouse note paw pen person pin plane plate play rabbit rock rocket saw scissors shell shield skull snail snow sound star sun sword target tick train trash tree trophy umbrella wave wheel`.

### Teaching marks

| Item | Use |
| --- | --- |
| `{"tap":point}` `{"hold":point}` | A hand that taps or holds |
| `{"drag":[from,…,to]}` | `bend`, `hand:false` |
| `{"arrow":[from,…,to]}` | What happens next: `color`, `width`, `dash`, `bend` |
| `{"mark":point}` `{"frame":area}` | Highlight a thing or some cells: `color`, `r`. A frame also takes `width` and `dash`. |
| `{"yes":point}` `{"no":point}` | A green tick, a red cross |
| `{"halves":["yes","no"]}` | Two halves, left and right, each 160 wide. `["before","after"]` puts a small arrow between them. |
| `{"then":point}` | That small arrow alone |

## What a good guide shows

Read the code of the toy first: the input, the judgement, the score and every way to end. Then:

1. Draw the objects that the player sees, with the colors and the arrangement of the toy. Do not use its cover, a photo or a general symbol in place of the board.
2. Show an action as **which object, to which place, and what then happens**.
3. A rule with numbers needs one position that is allowed and one that is not, with the real numbers.
4. Say what decides the end. Separate a partial success from the end of the round: "one row scores" is not "you win".
5. A score challenge, a course and a free toy have no winner. Say what the person tries to do.
6. Name the surprise: the move that looks correct and is not, or the thing that ends the round.
7. Use short, plain sentences. Say what to do, not how the code works. Do not name the developer, the engine or the source.
8. All shapes are original. Do not copy a protected character, logo or picture.

`node scripts/mini-games/guides.mjs check <id>` checks the data, the six languages and the layout of each picture without a browser. In the exported SDK, `node toymix.mjs inspect <project>` does the same. It also names a field that the drawing does not use and a shape with a point that is not a number, because such a shape is not drawn: `lines` and `poly` take one flat list of numbers, and `oval` takes its two radii in the same list. `node scripts/mini-games/guides.mjs list` shows the toys that still have no guide.

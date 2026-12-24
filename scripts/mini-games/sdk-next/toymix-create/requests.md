# Concrete user requests

## English: a small tap game

> Make a 25-second lantern collecting game. Tap the bright lantern to score. Keep the background dark and make the next lantern appear at a different position. Give me a playable offline preview and the editable project.

The blank starter implements this request. Initialize it and export both deliverables:

```sh
node "$cli" init blank lantern-hop --sdk 1.3
node "$author" api Node2D InputEventScreenTouch ToymixRound --sdk 1.3
node "$author" version lantern-hop
node "$cli" inspect lantern-hop
node "$cli" preview lantern-hop lantern-hop.html --language en
node "$cli" export lantern-hop lantern-hop.toymix.json
```

## Chinese: the same request with a Chinese preview

> 做一个 25 秒的灯笼收集游戏。点击亮灯笼得分，每次得分后换一个位置。背景保持深色。交付可以离线打开的预览和可继续修改的工程。

```sh
node "$cli" init blank lantern-hop-cn --sdk 1.3
node "$author" version lantern-hop-cn
node "$cli" inspect lantern-hop-cn
node "$cli" preview lantern-hop-cn lantern-hop-cn.html --language zh-Hans
node "$cli" export lantern-hop-cn lantern-hop-cn.toymix.json
```

## English: edit the action sample

> Start from Lantern Guard. Keep the controls and campaign, but make the projectile trail warmer. Give me the editable project before changing any other game rules.

```sh
node "$cli" init "$kit/mini-games/examples-next/lantern-guard" warm-lantern --sdk 1.4
node "$author" find Projectile2D --sdk 1.4
node "$author" api Projectile2D --sdk 1.4 --inherited
```

Inspect `warm-lantern/paint.js`, change only the requested trail color and keep the six language metadata. Then run `version warm-lantern`, `inspect`, `preview` and `export` as above. This sample is included only in kits targeting 1.4 or newer. An arbitrary natural-language request still requires the coding agent to implement and check the requested logic; the CLI is not a natural-language game generator.

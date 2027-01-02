import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { linkSDK12 } from './link12.mjs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
export function nextRuntime(sdk) {
  if (typeof sdk !== 'string') return undefined;
  const versions = { '1.3': 4, '1.4': 5, '1.5': 6, '2.0': 7 };
  return Object.hasOwn(versions, sdk) ? versions[sdk] : undefined;
}

export function linkSDK(files, { sdk, minRuntime, layout, id, large = false }) {
  if (nextRuntime(sdk) !== undefined) return require('./linknext.mjs').linkSDKNext(files, { sdk, minRuntime, layout, id, large });
  if (sdk === '1.2') return linkSDK12(files, { sdk, minRuntime, layout, id });
  if (sdk === undefined) {
    assert.equal(minRuntime, 1, id + ' needs an explicit SDK requirement');
    assert(!files['play.js']?.includes('../../sdk/'), id + ' needs an explicit SDK requirement');
    return;
  }
  assert(sdk === '1.1' && minRuntime === 2 && layout === 'arcade', id + ' needs SDK 1.1 and runtime 2 on arcade');
  assert(!files['godot.js'], id + ' cannot replace godot.js');
  const entry = files['play.js'].toString();
  const linked = entry.replace(/require\((['"])\.\.\/\.\.\/sdk\/1\.1\/godot\1\)/g, "require('./godot')");
  assert.notEqual(entry, linked, id + ' must import the declared SDK');
  assert(!linked.includes('../../sdk/'), id + ' can only import one SDK');
  files['play.js'] = Buffer.from(linked);
  files['godot.js'] = readFileSync(new URL('./1.1/godot.js', import.meta.url));
  files['game.json'] = Buffer.from(JSON.stringify({ ...JSON.parse(files['game.json']), requiresSDK: sdk }));
  files['game.js'] = Buffer.concat([
    Buffer.from("'use strict';\nif (wx.getExtConfigSync().sdkVersion !== '1.1') throw Error('Requires Toymix SDK 1.1');\n"),
    files['game.js'],
  ]);
}

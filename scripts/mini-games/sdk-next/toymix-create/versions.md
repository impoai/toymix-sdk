# Version selection

| SDK | Minimum runtime | Added capabilities |
| --- | --- | --- |
| 1.2 | 3 | Pinned baseline; Canvas scenes, basic physics and compact software 3D |
| 1.3 | 4 | Separate local assets, multi-touch, adaptive controls, animation blending and sampled audio |
| 1.4 | 5 | 2D skeletons/skin, lighting/materials, feedback and reusable game components |
| 1.5 | 6 | 2D dynamics/joints, terrain, navigation and avoidance |
| 2.0 | 7 | GPU 3D, local glTF/GLB data, rigging and 3D physics |

Versions are exact, not semver ranges. Later profiles include earlier APIs. Old packs and shipped players remain independent. A source project, API declaration and runtime host must agree; selecting 2.0 does not update an installed player. Native support requires a verified opt-in host and its runtime ceiling.

```sh
node "$author" api --sdk 1.3
node "$author" find AnimationPlayer.set_blend_time --sdk 1.3
node "$author" version --uses AnimationPlayer.set_blend_time
node "$author" version my-project --uses AnimationPlayer.set_blend_time
node "$author" select my-project selected.toymix.json --uses AnimationPlayer.set_blend_time
```

The last command preserves source and assets, rewrites the exact static SDK import and updates `sdk`/`minRuntime`. It validates through the shared project exporter and never overwrites output. New-project selection has a 1.3 floor because the new project CLI targets runtime 4+. API discovery and declaration export also support 1.2.

Minimum selection is based on named APIs, explicit `--uses` requirements and binary assets. It is not full program inference. It cannot discover capabilities hidden in string lookups, helper variables, computed properties or dynamic imports. Declare all newer member requirements and keep a higher explicit version when uncertain.

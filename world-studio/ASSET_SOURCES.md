# Bundled 3D asset provenance (experimental)

Unless otherwise noted, assets below were retrieved from https://github.com/RezLala/Render3DLibrary at commit `6ef5726b1b3a510a68461a0e681796f93465cf4f`. Original pack license notices are preserved in the corresponding asset folders; the included models and notices identify CC0 1.0. This is a record, not legal advice; review all material and third-party dependencies before a commercial release. No claims are made about trademarks or unrelated assets.

- `robot/RobotExpressive.glb`: Tomas Laulhe (Quaternius), modified by Don McCurdy. Original note: https://github.com/mrdoob/three.js/blob/dev/examples/models/gltf/RobotExpressive/README.md . SHA-256 `047f5e5fb3bb6d378bd1df16ca6137f2a596c99b3a1b5690b4020c05aaf6f319`.
- `mage/Mage.glb`: Kay Lousberg, KayKit Adventurers. File includes embedded color texture and pre-existing animations. SHA-256 `cf898585da33fab50c724d31605fb931eb2912e6d2280092141e98ca81ad507d`.
- `nature/tree_pineTallA.glb`, `tree_oak.glb`, `rock_largeA.glb`, `mushroom_redGroup.glb`: Kenney Nature Kit 2.1. See included license; https://kenney.nl/support explains Kenney asset-page CC0 terms.

The code does not load any asset from a network when rendering. `requirements.txt` lists external software dependencies, not model files. The locally tested `imageio-ffmpeg` FFmpeg binary is GPL-enabled and includes libx264; investigate the actual distributed binary, licenses and obligations before commercial use. Neither assets nor dependencies imply that Capafy hosting or LLM conversation is free.

- `traveler/survivor.glb`: extracted from the user-supplied Rooh World archive. The included Rooh World README traces this model to the Quaternius Universal Animation Library, via [WorldapocalypticRetrogame PR 7](https://github.com/shonejj/WorldapocalypticRetrogame/pull/7), with CC0 notice alongside the asset. SHA-256 `70fdb87849e633946f89da0439924eb04ac57660639842488dd9f147ce6c0fb0`. The archive model is an untextured mannequin; coloring seen in the original game was applied in application code and is not replicated here. Review provenance and licensing again before a commercial release.

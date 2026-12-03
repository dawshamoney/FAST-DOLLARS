# FAST-DOLLARS — fictional animation research

`world-studio/` is an experimental offline CPU renderer that combines three fictional CC0-identified animated 3D characters with three preset settings in up to three shots (maximum 12 seconds). Some walk/run clips can translate across the scene and simple sparkles can be added. The output is a short silent MP4, not an arbitrary text-to-video AI system. See `samples/spirit-story-demo.mp4` for an actual local render.

The user's desired free-form video product is not complete. This prototype has not been tested end-to-end in Capafy or a clean Agent Client, and is not ready for sale. Capafy, model conversation, commercial licensing and FFmpeg/x264 binary distribution need review; the local FFmpeg binary is GPL-enabled. Free local code does not mean unlimited free hosting.

- `world-studio/` and `world-studio-draft.zip` — experimental Skill, source, models and licenses; draft only.
- `docs/WORLD_STUDIO_STATUS_AR.md` and `docs/WORLD_STUDIO_CARD_EN.md` — tested features, limits, release blockers and honest listing draft.
- `world-studio/ASSET_SOURCES.md` — asset provenance and distribution concerns.
- `tests/test_world_studio.py` — local render, decoding, skeletal motion, story and input validation tests.
- `docs/ROOH_DRIVE_INVENTORY_AR.md` — inventory of the user's Rooh World archive; its complete contents are not bundled.

## Tests

Install `world-studio/requirements.txt` and `procedural-runner/requirements.txt` in an isolated Python environment. Run `OPENBLAS_NUM_THREADS=1 python -W error::ResourceWarning -m unittest discover -s tests -p 'test_*.py' -v` and `python tests/validate_package.py`. Older provider integration tests are mocks; these do not prove Capafy deployment.

## Earlier drafts

`procedural-runner/`, `fictional-motion-poster/`, `cinematic-character-video/`, and `prototype/` are earlier experiments, not approved for Capafy. The image-only motion poster was rejected.

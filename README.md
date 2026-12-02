# FAST-DOLLARS — Procedural 3D Runner

## New fictional animation prototype

`procedural-runner/` renders a **real silent MP4 with an animated, fictional low-poly 3D runner** and scrolling city, using CPU-based Python/Pillow drawing and FFmpeg. It accepts limited preset choices and short Latin text; it is **not generative AI**, not photo-to-video, does not replicate people, and cannot create arbitrary scenes. The sample `samples/procedural-runner-demo.mp4` is a real 4-second render.

This is a local prototype, not a completed Capafy release. Capafy runtime execution, output delivery, platform review, commercial terms and FFmpeg/x264 distribution obligations remain unverified. The tested FFmpeg binary reports GPL enabled. Free code does not imply unlimited free platform or model usage.

- `procedural-runner/SKILL.md`, `requirements.txt`, `scripts/render.py` — the new draft package.
- `procedural-runner-draft.zip` — generated package to review, **not ready to submit**.
- `docs/PROCEDURAL_RUNNER_AR.md`, `docs/PROCEDURAL_RUNNER_CARD_EN.md` — actual capabilities and release caveats.
- `tests/test_procedural_runner.py` — real local MP4 render tests.
- `docs/CAPAFY_REVIEW_BLOCKERS_AR.md` — platform policy concerns about real-person synthetic content.

## Tests

Install `procedural-runner/requirements.txt` in an isolated Python environment, then run `python -m unittest discover -s tests -p 'test_*.py' -v` and `python tests/validate_package.py`. The procedural tests actually render video; older provider integration tests are mocks. No paid API is called.

## Earlier drafts

`fictional-motion-poster/` generates only camera movement over a still image; `cinematic-character-video/` and `prototype/` are earlier research drafts. None are approved for Capafy. Do not publish claims that the new Agent generates a realistic moving scene from a user's picture.

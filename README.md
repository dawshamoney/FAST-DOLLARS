# FAST-DOLLARS — fictional animation research

`procedural-runner/` is an **experimental** CPU-based low-poly animation renderer: 4 preset environments, 3 fictional characters, 4 motions and up to 3 short shots. It produces a silent MP4, not an arbitrary AI-generated video or photo-to-video. The user has not accepted this prototype's limited quality as the desired end product. `samples/spirit-journey-demo.mp4` is a real four-second multi-shot render.

It is not ready to sell: Capafy execution, commercial terms, safety, and FFmpeg/x264 distribution obligations remain unverified. The tested FFmpeg binary reports GPL enabled. No external generation service is integrated, and free code does not imply free unlimited cloud use.

- `procedural-runner/` — Skill instructions, dependencies, renderer, and sample scene.
- `procedural-runner-draft.zip` — exact local draft package, **not a submission**.
- `docs/PROCEDURAL_RUNNER_AR.md` and `docs/PROCEDURAL_RUNNER_CARD_EN.md` — current features, honest card and limitations.
- `docs/CAPAFY_SALE_AND_ROADMAP_AR.md` — Capafy process, fees, candidates and release plan.
- `tests/test_procedural_runner.py` — local MP4 and validation tests.

## Tests

Install `procedural-runner/requirements.txt` in an isolated Python environment, then run `python -m unittest discover -s tests -p 'test_*.py' -v` and `python tests/validate_package.py`. The procedural tests render video; older provider integration tests are mocks. No paid API is called.

## Earlier drafts

`fictional-motion-poster/` produces camera movement over a still and was rejected; `cinematic-character-video/` and `prototype/` are older research drafts. None are approved for Capafy.

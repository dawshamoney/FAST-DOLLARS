# FAST-DOLLARS — Fictional Character Motion Poster

## Current experiment

A working **local** motion-poster prototype creates a short silent MP4 from an original fictional illustration. It animates a virtual camera over a still image; it does **not** generate new video scenes, animate the character, generate 3D models or reproduce real people. The sample is `samples/night-runner-demo.mp4`.

The prototype is not yet tested on Capafy and is not approved or published. Do not sell it as a fully generative 3D video product. Confirm Capafy's runtime, review requirements, abuse controls, distribution rights and licence obligations before submission.

- `fictional-motion-poster/` — new experimental Skill, offline MP4 renderer, sample image, and dependency manifest.
- `docs/FICTIONAL_AGENT_CARD_EN.md` — honest listing draft for this experiment.
- `tests/test_motion_poster.py` — real local renders and validation tests.
- `docs/CAPAFY_REVIEW_BLOCKERS_AR.md` — review risks, including Capafy's rules on synthetic depictions of real people.
- `scripts/package_fictional.py` — build the draft Skill ZIP.

## Local tests

Python 3.10+ is required. Install `fictional-motion-poster/requirements.txt` in an isolated environment, then run:

```sh
python -m unittest discover -s tests -p 'test_*.py' -v
python tests/validate_package.py
```

`imageio-ffmpeg` supplies an FFmpeg binary; the locally tested Linux binary reports GPL enabled, so review FFmpeg, x264, dependency, and any codec/distribution obligations for the intended deployment before commercial use. The renderer makes no external API calls, but an Agent platform and its language-model provider may process user data. Fictional-only checks rely on user attestation and Agent instructions; there is no automated identity or content detection.

## Earlier experiments — not for submission

`cinematic-character-video/`, the old planning card, and `prototype/` are earlier research drafts. They do not generate a reliable AI character video, are not Capafy-ready, and some contemplated real-person images; do not submit them without revision. The old ZIP is not the new motion-poster product.

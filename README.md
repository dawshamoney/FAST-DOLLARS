# FAST-DOLLARS — Cinematic Character Video

> **CAPAFY REVIEW BLOCKER:** The original real-person synthetic-scene concept may conflict with Capafy Review Guidelines §1.7.1–1.7.3, even where the user asserts consent. Earlier Skill/listing drafts are not ready for submission. See `docs/CAPAFY_REVIEW_BLOCKERS_AR.md`. No real video has been generated or tested.

A starter Agent Skill and Capafy listing draft for a consent-based photo-to-3D cinematic video concept.

**Status: planning prototype, not published.** The skill can direct an agent to produce a shot list and generator-ready prompt. No image-to-video provider, UI, consent verification, billing, automatic deletion, or video-rendering integration is included. It cannot independently generate a video. The optional render instructions only apply when a compatible tool is actually present and approved by the user. Safety instructions are not technical enforcement.

## Files

- `cinematic-character-video/SKILL.md` — Agent Skills entry point.
- `cinematic-character-video/references/` — creative template and safety/privacy guidance.
- `docs/AGENT_CARD.md` — honest planning-only Capafy listing draft.
- `docs/TEST_CASES.md` — manual acceptance tests, including safety cases.
- `docs/PUBLISHING_AR.md` — Arabic setup and launch checklist.

## Validate the package

Run `python3 tests/validate_package.py` for structural checks. This does not execute the skill, validate compliance, or test actual generation. Manually run the scenarios in `docs/TEST_CASES.md` with a compatible agent client before submitting.

Never put secrets, real customer photos or personal information in the package. Download buyers can read all package files.

## Real-video experiment

`prototype/generate.py` is an experimental runner for an external image-to-video service. It is **not yet tested against the live provider** and is not a Capafy integration or a customer-ready product. Its automated tests mock the provider; details, fictional test asset and explicit cost/transfer approval are in `prototype/README.md`.

A no-payment, quota-limited third-party Space is under investigation for a fictional-only test; see `prototype/FREE_TEST.md`. Its actual inference and commercial suitability remain unverified.

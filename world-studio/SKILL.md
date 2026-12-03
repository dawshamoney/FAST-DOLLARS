---
name: fictional-world-studio
description: Render short, silent multi-shot low-poly 3D stories using three bundled fictional characters and preset environments on a CPU. Not free-form AI video generation.
---

# Fictional World Studio — experimental draft

Render a short, silent MP4 from prerecorded skeletal animation and preset 3D geometry. This is **not** a generative video model: it cannot create arbitrary characters or worlds, reproduce people, use photos, or promise cinematic quality. The current package is a local experiment, not platform-tested. Only fictional subjects are allowed; follow platform safety and real-person likeness policies.

## Supported choices

- Character: `robot`, `mage` (fantasy wizard) or `traveler` (untextured mannequin).
- World: `daylight` or `enchanted` forest, or the `spirit` portal scene. They are fixed compositions, not free-form environments.
- Robot actions: `idle`, `walk`, `run`, `dance`, `wave`, `jump`.
- Mage actions: `idle`, `walk`, `run`, `cast`, `cheer`, `jump`.
- Traveler actions: `idle`, `walk`, `run`, `cast`, `interact`.
- Movement: `still`, or `across` for `walk` and `run` only. Across translates the animated character through the shot; the movement is not physically synchronized with the feet.
- Effect: `none` or `sparkles` (simple 2D particles).
- One to three consecutive shots, each 2–6 seconds, 12 seconds maximum total. Portrait 360×640 or landscape 640×360, 20 fps. One character per shot; no speech, music, Arabic titles, imported images, lip-sync or simultaneous characters. Low-poly lighting, texture sampling and depth sorting are approximate.

## Process

Collect a brief; map it only to the supported choices and explain any unsupported part. Ask the user to confirm the shots, format and duration. The conversation may use Arabic, but this renderer cannot add Arabic text or audio to videos. Create a local JSON plan with only approved supported fields:

```json
{"layout":"horizontal","shots":[
  {"world":"daylight","character":"mage","action":"walk","movement":"across","duration":2},
  {"world":"spirit","character":"mage","action":"cast","effect":"sparkles","duration":2},
  {"world":"spirit","character":"robot","action":"wave","effect":"sparkles","duration":2}
]}
```

The host must install `requirements.txt`. Run `scripts/render.py --scene <json> --output <new.mp4>` using an argument array, not an interpolated shell command. Set `OPENBLAS_NUM_THREADS=1` to limit CPU oversubscription. Deliver the actual file and a text summary with the scenes, duration, silence and preset limitations. If rendering fails, report the failure; never claim a video exists. Do not execute user-supplied code or load arbitrary models.

The renderer itself makes no network calls; Capafy and its language model may still process messages and charge usage. Do not promise unlimited free hosting, commercial clearance, runtime compatibility or approval. Before submission: test end-to-end in the actual delivery environment and a clean Agent Client, check time/resource limits and file delivery, review safety/privacy, asset sources and FFmpeg/x264 distribution obligations. See `ASSET_SOURCES.md`.

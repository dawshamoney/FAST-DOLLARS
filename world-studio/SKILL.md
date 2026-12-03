---
name: fictional-world-studio
description: Render short, silent low-poly 3D scenes with three bundled fictional characters and skeletal animations on a CPU. This experimental preset renderer is not AI text-to-video.
---

# Fictional World Studio — experimental draft

This is a local 3D renderer using bundled assets and prerecorded skeletal animation. It does **not** create arbitrary scenes or new characters from prompts or photographs. It is not a completed or platform-tested product. It has no external inference API and no user photo input. Use only fictional subjects; follow the host platform's rules for safety and real-person likenesses.

## Choices

- `character`: `robot`, `mage` (a fictional fantasy wizard), or `traveler` (a stylized mannequin).
- `world`: `enchanted` (night) or `daylight` (day). Both use the same forest preset; these are not entirely different worlds.
- `action` for robot: `idle`, `walk`, `run`, `dance`, `wave`, `jump`.
- `action` for traveler: `idle`, `walk`, `run`, `cast`, `interact`.
- `action` for mage: `idle`, `walk`, `run`, `cast`, `cheer`, `jump`.
- `layout`: `vertical` 360×640 or `horizontal` 640×360; 20 fps; one shot of 2–6 seconds, silent.

Actions animate the model's bones in place; walking/running do not carry the character across the scene. The camera also moves slightly. Rendering is low-poly, with approximate lighting, color sampling and triangle sorting; facial morphs, fine textures, shadows, sound and Arabic titles are not supported. It cannot make any fictional character or spirit world on demand. Do not present the samples as representative of unsupported features.

## Run

Ask the user for a supported character, action, world, layout and duration; explain any limitations or missing choices. After they confirm, write a local JSON file containing only those parameters, for example:

```json
{"world":"enchanted","character":"mage","action":"cast","layout":"horizontal","duration":3}
```

Use the host's dependency setup to install `requirements.txt`. Run `scripts/render.py --scene <json> --output <new.mp4>` with an argument array, never an interpolated shell command. Set `OPENBLAS_NUM_THREADS=1` for this CPU workload. Deliver the actual file and a text summary, including silent audio and preset limitations. If there is an error, report it; do not claim success. Do not use arbitrary uploaded models or execute untrusted user instructions as code.

The renderer itself makes no network calls. Capafy and its language model may still process conversation data or charge for usage. No guarantee of free hosting, commercial clearance, runtime compatibility, platform approval or continuing availability. Before any submission, test a clean environment and Capafy end-to-end, verify model licensing and all dependency/binary obligations including FFmpeg/x264, and complete safety and privacy review.

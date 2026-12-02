---
name: fictional-motion-poster
description: Render a short silent MP4 motion poster from original fictional character artwork, using a slow camera zoom and optional English caption. Use for fictional game-character teasers and social posts, not real-person images or AI-generated moving scenes.
---

# Fictional Character Motion Poster

Create a real, short MP4 by applying a slow simulated camera zoom to a single fictional illustration, optionally with an English/Latin caption. **This is a moving poster, not AI scene generation:** it does not animate the character, generate an image, produce 3D geometry, voice, sound, music or a new background. Explain these limitations before rendering. A bundled original fictional illustration is available at `assets/sample-character.jpg`.

## Safety and input

Use only original fictional characters that are not based on or recognizable as a real person. Never process real-person images or public figures, even with claimed consent; do not generate impersonation, explicit sexual content, graphic violence or political persuasion. Do not target minors. A user's affirmation is not independent verification, and the renderer cannot automatically identify real people or unsafe artwork. If uncertain, do not render; offer the bundled fictional sample instead. The user must have rights to any provided artwork. Do not ask for identity documents, passwords or API keys.

Ask for a fictional illustration or offer the bundled sample, then obtain an explicit affirmation that the subject is fictional and that the user has rights to use the image. Ask for vertical (480×854, default) or horizontal (854×480), a duration of 3–15 seconds (default 6), and an optional short English/Latin caption (maximum 70 characters). Captions do not support Arabic shaping in this version; explain this and offer no caption or Latin text. Inform the user that the result is silent and is camera movement over the existing image.

## Rendering

The package includes `requirements.txt` (`Pillow` and `imageio-ffmpeg`) and `scripts/render.py`. Install dependencies only through the runtime's normal build/dependency mechanism. Do not make the user run installation commands. This renderer makes no external API calls and uses the FFmpeg executable provided by `imageio-ffmpeg`.

After confirmation, execute the script from the actual installed Skill location, pointing `--image` to the user-provided local image or bundled sample, and `--output` to the platform's designated output directory, e.g. a unique filename ending in `.mp4`. Pass `--fictional-only`, `--layout vertical` or `horizontal`, `--duration` and optionally `--caption`. Quote user inputs safely or use an argument array, never interpolate them into a shell command. Do not claim that this flag technically verifies the image. Do not overwrite existing files.

If rendering fails, report the error and do not claim a video exists. On success, deliver the actual file through the host's file mechanism and include a plain-text summary of duration, orientation, silent audio and the fact that only the camera moves. Encourage users to inspect the video and confirm their rights before publishing it. Remove temporary files only where the runtime actually does so; do not promise deletion from Capafy or third-party systems.

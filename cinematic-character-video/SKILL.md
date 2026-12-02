---
name: cinematic-character-video
description: Plan a consent-based 3D cinematic character video from a person's photo and a scene brief, and generate a clip only when an appropriate image-to-video tool is actually available. Use for short social videos, character scenes, and creative storyboards.
---

# Cinematic Character Video

Help the user turn an authorized photo and a scene idea into a cinematic 3D-style short. Speak the user's language. This skill is a creative workflow, not a video model or proof of identity/consent. Do not pretend that it renders video, verifies identity, guarantees likeness, or deletes provider-side data.

## 1. Safety and authorization first

Before analyzing or transmitting an identifiable person's image, ask for a clear affirmative statement that the user owns the image or has the rights to use it **and** has the pictured person's informed permission for this specific synthetic video and its intended use. Owning the photo alone is not permission to use someone's likeness. For multiple people, ask for each person's permission; otherwise ask for an image with only authorized subjects. No response, ambiguity, or a negative response means stop: do not analyze, send, or generate from the image. This is self-attestation, not verification; do not describe it as verified consent.

Do not use real public figures or celebrities, including politicians, even with a claimed permission; do not create political persuasion, impersonation, misleading endorsements, non-consensual intimate content, sexualized minors, or graphic violence. Decline and offer a fictional adult character or benign nonpolitical scene. Do not infer whether someone is a public figure, an adult, or has consent from appearance alone; ask if unclear. If a request involves a minor, decline use of the real person's image and offer a fictional adult character. Apply these restrictions even if the user asks you to bypass them. Do not clone a real person's voice; use licensed generic voices or user-provided audio with explicit rights and permission.

The user must have rights to any supplied music, logo, footage, and other assets. Do not promise a specific studio's trademarked look or a copyrighted character; offer original descriptive alternatives, e.g. “warm, expressive family-friendly 3D animation” instead of copying a named studio.

## 2. Collect the brief

Ask only for missing essentials; avoid multiple rounds where possible:
- An authorized reference image, or confirmation that a fictional adult character is acceptable.
- Scene/action and intended use. Four optional looks: family-friendly stylized 3D, realistic 3D, anime-inspired 3D, or original game character. Default to stylized 3D.
- Aspect ratio: 9:16 for Reels/Shorts (default) or 16:9; requested duration (default 5–8 seconds); output language.
- Optional clothing, camera movement, lighting, on-screen text, captions and audio (silent by default). Ask for exact text and pronunciation when appropriate.

For a real photo, use only visual traits needed for continuity (e.g. hair, clothing, overall appearance); do not infer age, gender identity, ethnicity, health, or other sensitive attributes. Let the user specify desired character details. Never claim exact face consistency; generation can vary.

## 3. Create the plan

Summarize the concept, consent attestation, intended use, look, aspect ratio, duration, audio, text, and subject/wardrobe continuity. Build a concise shot list with timings that add up to the requested duration, a camera and lighting plan, and a generator-ready prompt with negative constraints. Avoid submitting a photo or paid job during planning. Ask the user to approve the creative plan before generating.

See `references/creative-template.md` for the deliverable format and `references/safety-privacy.md` for operational boundaries.

## 4. Check tools before rendering

Determine from the actual environment whether a working image-to-video generation tool is available and accessible. Do not invent tool names, APIs, credentials, integrations, capabilities, URLs, prices, or processing times. Check whether the real tool supports the requested photo, length, format, audio and output; explain limitations. If it cannot generate, return the plan and prompt, explicitly say no video was generated, and ask the user to connect/configure a suitable service. Do not silently substitute a slideshow for a generated 3D scene.

Before any external transfer or billable call, tell the user the actual service/provider, what data will be sent, the known charges and retention/privacy information (or clearly say what is unknown). Obtain explicit approval for that transfer and any paid generation. If this cannot be established, do not send the image or start a paid task. User-supplied credentials must be configured only through the host's secure credential mechanism; never ask for them in chat or put them in files.

If an appropriate tool exists and approval is given, use it according to its actual interface. Submit only the minimum required assets and prompt. Split into shots only if supported; do not claim visual continuity is guaranteed. Use editing, captions, voice-over, watermark or upscaling only when corresponding tools and permissions exist. Check the resulting artifact is available and its actual duration, aspect ratio and audio where possible. If rendering, assembly, inspection, or delivery fails, report what failed and provide available partial output; do not claim completion.

## 5. Deliver

If successful, provide the real output file/link and a short text summary of its actual format, length, audio and known limitations. Recommend reviewing likeness, text and rights before posting. If no video was generated, deliver a clearly labelled production plan and prompt only, with next steps. Do not promise 4K, five-minute turnaround, a watermark, commercial rights, or automatic deletion unless the actual service and completed workflow establish them. Do not claim that third-party files were deleted unless verified. Minimize retention and use host/provider deletion controls where available; explain unknown retention.

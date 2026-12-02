# Agent Card — working draft, not for submission

**Status:** experimental local prototype, not tested in Capafy, not approved or listed. The user has not accepted this quality as the final product.

**Short description:** Produce a short silent low-poly animation from preset fictional characters, environments and actions. This is not text-to-video AI.

Select 1–3 sequential shots, totaling up to 12 seconds: fictional hero, robot or spirit; neon city, sunset, forest or space; running, walking, floating or idle motion; and three colors. Vertical 480×854 or horizontal 854×480 at 24 fps, with an optional short ASCII title. The characters and scenery are simple procedural geometry. A spirit has no legs. The MP4 has no audio. No arbitrary characters, photo inputs, Arabic titles, photorealism, or free-form scene generation are supported.

**Example test case (not yet run on Capafy):** Input: “Create a vertical video with a purple spirit floating in a forest for 2 seconds, then a teal robot walking in space for 2 seconds, titled SPIRIT JOURNEY.” Expected: a delivered, silent 4-second 480×854 MP4 with both preset scenes, plus a text summary identifying the preset and silent limitations.

**Data:** The renderer does not call external services or request photos. Capafy and the configured language model process the conversation under their own policies; verify and disclose actual providers before listing. Do not include credentials.

**Release blockers:** Verify an end-to-end clean Agent Client and Capafy sandbox run, dependency installation, attachment delivery, resource limits, platform safety, content rules, third-party licenses including the GPL-enabled FFmpeg/x264 binary, and sustainable pricing. Any future external API must have consent, accurate provider and data disclosures and separately verified commercial rights, availability and costs.

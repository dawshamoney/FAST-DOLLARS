# Fictional World Studio — Capafy card working draft (not for submission)

**Status:** experimental local prototype, not tested end-to-end in an Agent Client or on Capafy; not approved or listed. The intended flexible AI cartoon product is not complete.

**Short description:** Make a short silent, low-poly 3D animation using a small catalog of fictional characters, actions and scenes. Not a text-to-video model.

**Details:** Create 1–3 consecutive preset shots, each 2–6 seconds, at most 12 seconds total. Choose robot, mage or mannequin; daylight forest, enchanted forest or a simple spirit portal; compatible preset skeletal motions; optional screen sparkles. Walking and running can translate across the frame but foot contact is approximate. One character appears per shot. Outputs are silent 360×640 or 640×360 MP4 at 20 fps; no imported images, photorealism, Arabic titles, voice, music, multiple simultaneous characters, or arbitrary generation from a description.

**Example test case (proposed, NOT yet run on Capafy):** Input: “Make a landscape 6-second clip: mage walks across a daylight forest for two seconds, casts in a spirit portal with sparkles for two seconds, then a robot waves there for two seconds.” Expected: an actual silent 640×360 MP4 with all three preset shots and a text summary stating the limitations.

**Privacy/data sharing draft:** The renderer itself uses no external API and requires no photos or secrets; Capafy and the configured conversation model may process the brief. Declare the actual provider domain(s) chosen in the Agent Card and review the full data flow before submission.

**Release blockers:** Confirm on-platform dependency installation, resource limits, maximum execution time, response attachment and complete user experience. Test clean Agent Client with only this Skill. Review CC0 provenance, dependency licenses and distribution obligations for the GPL-enabled FFmpeg/libx264 binary; verify the actual package. Resolve publisher certification/support email/payout and accurate fees. Do not submit until the desired quality and platform compliance are established.

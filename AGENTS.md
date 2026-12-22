---
description: Guardrails for pure-code 2D explainer video projects in this repository
---

# Explainer Film Project Rules

1. **Approve script first:** Always present the script, angle/tone, target duration, and pacing for user approval before writing audio/video code or rendering.
2. **100% original visuals:** Never copy props or visual metaphors from reference videos. Use official brand hex colors for brand topics or bright, high-contrast palettes; avoid PowerPoint slide-style text overlays.
3. **Zero text overflow:** Every label inside a badge, clock, calendar, or UI box must use an auto-fit helper (`fitText`) measuring actual rendered width.
4. **100%-cut visual QA:** Always render and visually inspect a preview grid covering every cut before running the Full HD `1080x1920 @ 30fps` MP4 render.
5. **High-res delivery:** Do not attach blurry downscaled GIFs; deliver Full HD previews and update existing Drive MP4s in-place (`gdrive mutate update`) when fixing revisions.

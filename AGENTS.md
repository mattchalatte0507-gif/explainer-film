---
description: Guardrails for pure-code 2D explainer video projects in this repository
---

# Explainer Film Project Rules

1. **Approve script first:** Always present the script, angle/tone, target duration, and pacing for user approval before writing audio/video code or rendering.
2. **100% original visuals (zero emojis):** Never copy props or visual metaphors from reference videos, and never use system emojis (`🔥 😂 ⚡`) inside illustrated canvases—always draw custom lineless vector icons. Use official brand hex colors for brand topics or bright, high-contrast palettes; avoid PowerPoint slide-style text overlays.
3. **Zero text overflow & Vietnamese diacritic safety:** Every canvas label must use `fitText()`, every masked kinetic text container (`overflow: hidden`) must reserve generous top headroom (`line-height >= 1.32`, `padding-top >= 22px`) so stacked uppercase Vietnamese diacritics (`Ấ, Ỗ, Ổ`) are never clipped, and all color pairs must pass automated WCAG 2.1 contrast checks (`>= 4.5:1` large, `>= 7.0:1` AAA labels).
4. **100%-cut visual & spelling QA:** Always render and visually inspect a preview grid covering every cut **plus at least 1 full-resolution still** verifying Vietnamese spelling/diacritics before running the Full HD (`1080×1920` or `1920×1080` @ 30fps) MP4 render.
5. **High-res delivery:** Do not attach blurry downscaled GIFs; deliver Full HD previews and update existing Drive MP4s in-place (`gdrive mutate update`) when fixing revisions.

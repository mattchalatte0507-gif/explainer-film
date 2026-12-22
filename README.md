# Explainer Film — 3D Miniature Diorama Pipeline

A reproducible, code-driven **3D miniature exhibition-museum explainer video** pipeline inspired by dark-studio architectural diorama storytelling (`9:16` vertical, `30 fps`, Vietnamese narration + karaoke pill subtitles + mechanical foley SFX + editorial pizzicato BGM).

## Demo Film: *MIXUE — Bí mật đế chế kem 10.000đ* (~30s)
- **8 unified 3D diorama exhibits** inside a single dark architectural museum gallery built with **Three.js (WebGL2 + ACESFilmic + PMREM studio reflections)**:
  1. Flagship terracotta-red Mixue miniature storefront with animated queuing figurines
  2. Rotating hero `MIXUE` monument turntable with sculpted ice-cream cone & tea cup
  3. Mechanical Solari airport split-flap board (`KEM 10.000 Đ` / `LÃI 10.000+ TỶ`)
  4. Brass revenue-splitting chute (`BÁN KEM 2%` vs overflowing `NGUYÊN LIỆU 98%`)
  5. Supply-chain conveyor belt & giant hydraulic golden `M` stamp (`TRÀ / SỮA / LY NHỰA` → `MIXUE`)
  6. Sub-table interlocking machined brass gears (`CHUỖI CUNG ỨNG` / `QUY MÔ LỚN`)
  7. Museum glass display cloche descending onto crimson velvet cushion & golden factory (`98%`)
  8. Grand upward museum gallery crane pull-out reveal
- **Audio stack:** Vietnamese neural voiceover (`edge-tts`, `vi-VN-NamMinhNeural`), procedural editorial pizzicato BGM (`124 BPM`, A minor, Karplus-Strong strings + felt marimba + auto sidechain ducking), and frame-synced mechanical foley SFX (Solari split-flap clacks, brass coin cascade, hydraulic stamp impacts, glass bell chime).

## Quick Rebuild

```bash
bash scripts/build_all.sh
```

Or run step-by-step:

```bash
python3 scripts/01_generate_voice.py     # Generate VO segments + build/timeline.json
python3 scripts/02_compose_audio.py      # Compose BGM + foley SFX -> build/master_audio.wav
python3 scripts/03_render_frames.py --preview   # Fast 8-shot QA contact sheet (build/preview_grid.jpg)
python3 scripts/03_render_frames.py      # Render full 30fps MP4 -> output/mixue_explainer_30s.mp4
```

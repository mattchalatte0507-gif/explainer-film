#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
python3 scripts/01_generate_voice.py
python3 scripts/02_compose_audio.py
python3 scripts/03_render_frames.py
echo "Final video ready: output/mixue_explainer_30s.mp4"

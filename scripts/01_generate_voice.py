#!/usr/bin/env python3
"""Generate segmented Vietnamese narration with word-level timestamps and exact 30s timeline."""
import asyncio
import json
import os
import subprocess
from pathlib import Path
import edge_tts

ROOT = Path(__file__).resolve().parent.parent
BUILD = ROOT / "build"
BUILD.mkdir(parents=True, exist_ok=True)

VOICE = "vi-VN-NamMinhNeural"
RATE = "+18%"
PITCH = "-2Hz"

# 8 ultra-punchy editorial shots totaling ~30.0s
SEGMENTS = [
    {
        "id": 1,
        "key": "hook",
        "text": "Bán kem mười nghìn, mà có bốn mươi lăm nghìn cửa hàng, vượt cả McDonald's.",
        "display_words": ["BÁN", "KEM", "10.000Đ,", "MÀ", "CÓ", "45.000", "CỬA", "HÀNG,", "VƯỢT", "CẢ", "MCDONALD'S."],
        "emphasis": {"10.000Đ,": "gold", "45.000": "gold", "MCDONALD'S.": "red"},
        "eyebrow": "CỬA HÀNG TOÀN CẦU",
        "headline": "45.000+",
        "subhead": "vượt cả McDonald's",
        "pause_after": 0.22,
    },
    {
        "id": 2,
        "key": "intro",
        "text": "Đó là Mi xuê, đế chế đồ uống giá rẻ nhất hành tinh.",
        "display_words": ["ĐÓ", "LÀ", "MIXUE,", "ĐẾ", "CHẾ", "ĐỒ", "UỐNG", "GIÁ", "RẺ", "NHẤT", "HÀNH", "TINH."],
        "emphasis": {"MIXUE,": "red", "GIÁ": "gold", "RẺ": "gold"},
        "eyebrow": "CHUỖI ĐỒ UỐNG",
        "headline": "MIXUE",
        "subhead": "Kem 10.000đ · Trà sữa 25.000đ",
        "pause_after": 0.22,
    },
    {
        "id": 3,
        "key": "splitflap",
        "text": "Bán rẻ vậy, họ lấy đâu ra mười nghìn tỷ lợi nhuận mỗi năm?",
        "display_words": ["BÁN", "RẺ", "VẬY,", "HỌ", "LẤY", "ĐÂU", "RA", "10.000", "TỶ", "LỢI", "NHUẬN", "MỖI", "NĂM?"],
        "emphasis": {"10.000": "gold", "TỶ": "gold"},
        "eyebrow": "CÂU HỎI ĐẮT GIÁ",
        "headline": "10.000+ TỶ",
        "subhead": "lợi nhuận mỗi năm",
        "pause_after": 0.26,
    },
    {
        "id": 4,
        "key": "coins",
        "text": "Chín mươi tám phần trăm doanh thu đến từ bán nguyên liệu cho chủ quán, không phải bán kem.",
        "display_words": ["98%", "DOANH", "THU", "ĐẾN", "TỪ", "BÁN", "NGUYÊN", "LIỆU", "CHO", "CHỦ", "QUÁN,", "KHÔNG", "PHẢI", "BÁN", "KEM."],
        "emphasis": {"98%": "gold", "NGUYÊN": "gold", "LIỆU": "gold", "KHÔNG": "red"},
        "eyebrow": "CƠ CẤU DOANH THU",
        "headline": "98% NGUYÊN LIỆU",
        "subhead": "chỉ 2% từ phí nhượng quyền",
        "pause_after": 0.24,
    },
    {
        "id": 5,
        "key": "stamp",
        "text": "Tự xây nhà máy trà, sữa, ly nhựa, rồi dập khuôn đưa thẳng tới từng quán.",
        "display_words": ["TỰ", "XÂY", "NHÀ", "MÁY", "TRÀ,", "SỮA,", "LY", "NHỰA,", "RỒI", "DẬP", "KHUÔN", "ĐƯA", "THẲNG", "TỚI", "TỪNG", "QUÁN."],
        "emphasis": {"NHÀ": "gold", "MÁY": "gold", "DẬP": "red", "KHUÔN": "red"},
        "eyebrow": "CỖ MÁY TỰ CHỦ",
        "headline": "TỰ XÂY NHÀ MÁY",
        "subhead": "Trà · Sữa · Bao bì · Logistics",
        "pause_after": 0.22,
    },
    {
        "id": 6,
        "key": "gears",
        "text": "Càng nhiều quán mở, giá vốn càng rẻ. Đối thủ không bao giờ đuổi kịp.",
        "display_words": ["CÀNG", "NHIỀU", "QUÁN", "MỞ,", "GIÁ", "VỐN", "CÀNG", "RẺ.", "ĐỐI", "THỦ", "KHÔNG", "BAO", "GIỜ", "ĐUỔI", "KỊP."],
        "emphasis": {"GIÁ": "gold", "VỐN": "gold", "RẺ.": "gold", "KHÔNG": "red"},
        "eyebrow": "CON HÀO KINH TẾ",
        "headline": "LỢI THẾ QUY MÔ",
        "subhead": "45.000 quán cùng gánh chi phí",
        "pause_after": 0.24,
    },
    {
        "id": 7,
        "key": "cloche",
        "text": "Khách tưởng là tiệm kem. Thực chất, họ bán xẻng cho người đào vàng.",
        "display_words": ["KHÁCH", "TƯỞNG", "LÀ", "TIỆM", "KEM.", "THỰC", "CHẤT,", "HỌ", "BÁN", "XẺNG", "CHO", "NGƯỜI", "ĐÀO", "VÀNG."],
        "emphasis": {"BÁN": "gold", "XẺNG": "gold", "ĐÀO": "gold", "VÀNG.": "gold"},
        "eyebrow": "BẢN CHẤT MÔ HÌNH",
        "headline": "BÁN XẺNG",
        "subhead": "cho 45.000 người đào vàng",
        "pause_after": 0.24,
    },
    {
        "id": 8,
        "key": "outro",
        "text": "Gửi ngay cho đứa bạn hay uống Mi xuê xem nhé.",
        "display_words": ["GỬI", "NGAY", "CHO", "ĐỨA", "BẠN", "HAY", "UỐNG", "MIXUE", "XEM", "NHÉ."],
        "emphasis": {"MIXUE": "red"},
        "eyebrow": "GỬI CHO ĐỨA BẠN",
        "headline": "hay uống Mixue",
        "subhead": "xem bí mật cây kem 10.000đ",
        "pause_after": 1.00,
    },
]


def probe_duration(path: Path) -> float:
    out = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(path),
        ],
        text=True,
    ).strip()
    return float(out)


async def synth_segment(seg: dict) -> dict:
    mp3_path = BUILD / f"seg_{seg['id']:02d}.mp3"
    wav_path = BUILD / f"seg_{seg['id']:02d}.wav"
    raw_words = []
    for attempt in range(5):
        try:
            raw_words = []
            comm = edge_tts.Communicate(seg["text"], VOICE, rate=RATE, pitch=PITCH)
            with open(mp3_path, "wb") as f:
                async for chunk in comm.stream():
                    if chunk["type"] == "audio":
                        f.write(chunk["data"])
                    elif chunk["type"] == "WordBoundary":
                        start = chunk["offset"] / 1e7
                        dur = chunk["duration"] / 1e7
                        raw_words.append({"text": chunk["text"], "start": start, "end": start + dur})
            if mp3_path.stat().st_size > 1000:
                break
        except Exception as e:
            print(f"  Retry {attempt+1} for seg {seg['id']} after error: {e}")
            await asyncio.sleep(1.5 * (attempt + 1))
    else:
        raise RuntimeError(f"Failed to synthesize segment {seg['id']} after 5 attempts")

    await asyncio.sleep(0.4)

    # Convert to clean 48kHz mono wav and trim leading/trailing edge-tts silence padding
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-i",
            str(mp3_path),
            "-af",
            "silenceremove=start_periods=1:start_silence=0.03:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_silence=0.05:start_threshold=-45dB,areverse",
            "-ar",
            "48000",
            "-ac",
            "1",
            str(wav_path),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    dur = probe_duration(wav_path)
    return {"wav": str(wav_path), "duration": dur, "raw_words": raw_words}


async def main():
    results = []
    for seg in SEGMENTS:
        res = await synth_segment(seg)
        results.append(res)
        print(f"Seg {seg['id']:02d} ({seg['key']}): {res['duration']:.2f}s | {len(res['raw_words'])} boundaries")

    # Assemble master voiceover timeline and map display words evenly/proportionally
    cursor = 0.25  # brief 0.25s visual hook lead-in
    shots = []
    all_words = []
    concat_parts = []

    for seg, res in zip(SEGMENTS, results):
        start_t = cursor
        speech_dur = res["duration"]
        end_t = start_t + speech_dur + seg["pause_after"]

        # Map display_words onto the speech span using character-weighted timing (or raw_words if exact)
        disp = seg["display_words"]
        raw = res["raw_words"]
        if raw and len(raw) >= 2:
            speech_start = raw[0]["start"]
            speech_end = raw[-1]["end"]
        else:
            speech_start = 0.05
            speech_end = max(0.2, speech_dur - 0.1)

        total_chars = sum(max(2, len(w)) for w in disp)
        w_cursor = start_t + speech_start
        span = max(0.3, speech_end - speech_start)
        seg_words = []
        for w in disp:
            w_dur = span * (max(2, len(w)) / total_chars)
            w_entry = {
                "word": w,
                "start": round(w_cursor, 3),
                "end": round(w_cursor + w_dur, 3),
                "emphasis": seg["emphasis"].get(w, "white"),
                "shot": seg["id"],
            }
            seg_words.append(w_entry)
            all_words.append(w_entry)
            w_cursor += w_dur

        shots.append(
            {
                "id": seg["id"],
                "key": seg["key"],
                "start": round(start_t if seg["id"] > 1 else 0.0, 3),
                "speech_start": round(start_t, 3),
                "speech_end": round(start_t + speech_dur, 3),
                "end": round(end_t, 3),
                "eyebrow": seg["eyebrow"],
                "headline": seg["headline"],
                "subhead": seg["subhead"],
                "text": seg["text"],
                "words": seg_words,
            }
        )
        concat_parts.append((start_t, res["wav"]))
        cursor = end_t

    total_duration = round(cursor, 3)
    print(f"Total timeline duration: {total_duration:.2f}s")

    # Mix all speech segments onto a single 48kHz wav at exact timestamps using numpy/scipy
    import numpy as np
    from scipy.io import wavfile

    sr = 48000
    total_samples = int(total_duration * sr)
    master_voice = np.zeros(total_samples, dtype=np.float32)

    for start_t, wav_path in concat_parts:
        s_sr, data = wavfile.read(wav_path)
        assert s_sr == sr
        arr = data.astype(np.float32) / 32768.0
        idx = int(start_t * sr)
        end_idx = min(total_samples, idx + len(arr))
        master_voice[idx:end_idx] += arr[: end_idx - idx]

    # Gentle editorial voice polish: normalize to -3 dBFS
    peak = np.max(np.abs(master_voice)) + 1e-9
    master_voice = master_voice * (0.72 / peak)
    wavfile.write(BUILD / "voice.wav", sr, (master_voice * 32767).astype(np.int16))

    # Group words into crisp 3-5 word karaoke lines (matching @chiendatinhtrai bottom captions)
    caption_lines = []
    for sh in shots:
        ws = sh["words"]
        i = 0
        while i < len(ws):
            chunk = ws[i : i + 4]
            # Avoid 1-word orphan at the end of a shot
            if len(ws) - (i + 4) == 1:
                chunk = ws[i : i + 5]
                i += 5
            else:
                i += 4
            caption_lines.append(
                {
                    "shot": sh["id"],
                    "start": chunk[0]["start"],
                    "end": chunk[-1]["end"] + 0.12,
                    "words": chunk,
                }
            )

    timeline = {
        "fps": 30,
        "width": 720,
        "height": 1280,
        "duration": total_duration,
        "total_frames": int(round(total_duration * 30)),
        "shots": shots,
        "captions": caption_lines,
    }
    with open(BUILD / "timeline.json", "w", encoding="utf-8") as f:
        json.dump(timeline, f, ensure_ascii=False, indent=2)
    print(f"Saved build/voice.wav and build/timeline.json ({timeline['total_frames']} frames)")


if __name__ == "__main__":
    asyncio.run(main())

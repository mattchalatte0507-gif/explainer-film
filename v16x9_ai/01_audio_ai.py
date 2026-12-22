#!/usr/bin/env python3
"""
Step 1: Synthesize 3m20s+ Vietnamese Voiceover with VieNeu-TTS v3 Turbo (48 kHz)
        Main Narrator: Hải Đăng (+ brief fun character cameos: Trúc Ly, Adam bựa)
        + Compose Kurzgesagt-style atmospheric synth/marimba BGM + cut-synced SFX
        + Export timeline_ai_16x9.json, audio_ai_16x9.wav, audio_ai_16x9.m4a
"""
import json
import math
import os
import subprocess
import time
import numpy as np
import soundfile as sf
from vieneu import Vieneu

ROOT = os.path.dirname(os.path.abspath(__file__))
BUILD = os.path.join(ROOT, "build")
VO_DIR = os.path.join(BUILD, "vo_clips")
os.makedirs(VO_DIR, exist_ok=True)

SR = 48000

# 48 crisp, engaging, Kurzgesagt-paced cuts across 5 chapters (~3m20s total)
# Each tuple: (id, chapter, scene, sub, voice, sfx, pause_after, text)
SCRIPT = [
    # ==================== CHƯƠNG 1: HOOK & CÚ ĐẶT CƯỢC $1.000 TỶ ====================
    ("c01", 1, "feed_core", 0, "Hải Đăng", "whoosh", 0.25,
     "Hãy tưởng tượng bạn đang nuôi một đứa trẻ đặc biệt. Mới biết nói được vài năm, nhưng mỗi ngày nó đòi ăn hết cả gia tài."),
    ("c02", 1, "feed_core", 1, "Trúc Ly", "pop", 0.20,
     "Nữa đi! Cho thêm chip GPU đi!"),
    ("c03", 1, "feed_core", 2, "Hải Đăng", "coin", 0.30,
     "Đó chính xác là những gì đang diễn ra tại Thung lũng Silicon năm 2026."),
    ("c03b", 1, "chapter_card", 1, "Hải Đăng", "chime", 0.35,
     "Chương một: Cú đặt cược một nghìn tỷ đô."),
    ("c04", 1, "bigtech_race", 0, "Hải Đăng", "whoosh", 0.25,
     "Bốn ông lớn Microsoft, Google, Amazon và Meta đang đua nhau xúc tiền vào một cuộc chơi chưa từng có trong lịch sử."),
    ("c05", 1, "bigtech_race", 1, "Hải Đăng", "ding", 0.30,
     "Tổng mức đầu tư hạ tầng AI toàn cầu đang chạm ngưỡng một nghìn tỷ đô la."),
    ("c06", 1, "apollo_scale", 0, "Hải Đăng", "whoosh", 0.25,
     "Để dễ hình dung: toàn bộ chương trình Apollo đưa con người lên Mặt Trăng, quy đổi theo tiền hiện nay, tốn khoảng 280 tỷ đô."),
    ("c07", 1, "apollo_scale", 1, "Hải Đăng", "boom", 0.35,
     "Nghĩa là Big Tech đang chi gấp ba phẩy năm lần chi phí lên Mặt Trăng, chỉ để xây nhà cho trí tuệ nhân tạo."),
    ("c08", 1, "split_question", 0, "Hải Đăng", "whoosh", 0.25,
     "Câu hỏi khiến cả thế giới mất ngủ lúc này là: họ đang xây dựng mạng lưới điện mới của thế kỷ 21..."),
    ("c09", 1, "split_question", 1, "Hải Đăng", "crack", 0.45,
     "...hay đang tự tay thổi quả bong bóng tài chính lớn nhất lịch sử nhân loại?"),

    # ==================== CHƯƠNG 2: TIỀN CHẢY ĐI ĐÂU? & CƠN KHÁT ĐIỆN HẠT NHÂN ====================
    ("c10", 2, "chapter_card", 2, "Hải Đăng", "chime", 0.35,
     "Chương hai: Một nghìn tỷ đô thật sự chảy đi đâu?"),
    ("c11", 2, "cutaway_chips", 0, "Hải Đăng", "pop", 0.25,
     "Khác với cơn sốt tiền ảo hay mấy trang web rỗng ruột năm 2000, tiền lần này không hề bốc hơi trên giấy."),
    ("c12", 2, "cutaway_chips", 1, "Hải Đăng", "coin", 0.25,
     "Nó hóa thành ba thứ cực kỳ vật lý. Thứ nhất là hàng triệu con chip GPU mạnh nhất hành tinh."),
    ("c13", 2, "cutaway_chips", 2, "Hải Đăng", "pop", 0.25,
     "Mỗi con chip giá bằng cả một chiếc xe hơi, xếp kín hàng chục nghìn tủ máy chủ sáng đèn ngày đêm."),
    ("c14", 2, "cutaway_dc", 0, "Hải Đăng", "whoosh", 0.25,
     "Thứ hai là những siêu trung tâm dữ liệu khổng lồ, rộng bằng cả chục sân vận động cộng lại."),
    ("c15", 2, "cutaway_dc", 1, "Hải Đăng", "zap", 0.30,
     "Để ngăn dàn máy này chảy thành nước, người ta phải bơm cả hệ thống làm mát bằng chất lỏng chạy liên tục 24 trên 7."),
    ("c16", 2, "nuclear_wakeup", 0, "Hải Đăng", "whoosh", 0.25,
     "Nhưng cú ngoặt bất ngờ nhất nằm ở thứ ba: điện năng!"),
    ("c17", 2, "nuclear_wakeup", 1, "Hải Đăng", "zap", 0.25,
     "Gần 200 tỷ đô đang được đổ thẳng vào hạ tầng lưới điện, vì lưới điện cũ đơn giản là không gánh nổi."),
    ("c18", 2, "nuclear_wakeup", 2, "Hải Đăng", "boing", 0.20,
     "Khát điện đến mức các đại gia công nghệ phải đi gõ cửa, đánh thức cả những nhà máy điện hạt nhân đã ngủ đông từ lâu."),
    ("c19", 2, "nuclear_wakeup", 3, "Adam bựa", "zap", 0.25,
     "Ê từ từ thôi mấy ông ơi! Tui mới ngủ dậy mà bắt gánh 835 mê-ga-oát luôn hả?!"),
    ("c20", 2, "nuclear_wakeup", 4, "Hải Đăng", "ding", 0.35,
     "Một trung tâm dữ liệu AI cỡ lớn giờ đây ngốn điện ngang ngửa cả một thành phố hàng trăm nghìn dân."),

    # ==================== CHƯƠNG 3: RỦI RO CHẾT NGƯỜI — BONG BÓNG & KHẤU HAO 3 NĂM ====================
    ("c21", 3, "chapter_card", 3, "Hải Đăng", "chime", 0.35,
     "Chương ba: Vậy tại sao Phố Wall lại đang toát mồ hôi hột?"),
    ("c22", 3, "tsunami_boat", 0, "Hải Đăng", "wave", 0.25,
     "Hãy nhìn vào phép tính đơn giản nhất trong kinh doanh: bỏ ra bao nhiêu, và thu về được bao nhiêu."),
    ("c23", 3, "tsunami_boat", 1, "Hải Đăng", "boom", 0.25,
     "Một bên là cơn sóng thần đầu tư một nghìn tỷ đô la đang đổ ập xuống."),
    ("c24", 3, "tsunami_boat", 2, "Hải Đăng", "pop", 0.20,
     "Còn bên kia, tổng doanh thu thực tế mà người dùng và doanh nghiệp trả cho phần mềm AI hiện tại..."),
    ("c25", 3, "tsunami_boat", 3, "Adam bựa", "boing", 0.25,
     "Nhìn giống chiếc thuyền giấy che ô vàng đứng trước sóng thần vậy trời!"),
    ("c26", 3, "tsunami_boat", 4, "Hải Đăng", "whoosh", 0.30,
     "Khoảng cách giữa số tiền đã chi và lợi nhuận thu về vẫn còn xa tít tắp."),
    ("c27", 3, "rail_vs_gpu", 0, "Hải Đăng", "whoosh", 0.25,
     "Nhưng cơn ác mộng thật sự của giới tài chính còn nằm ở một từ rất khô khan: khấu hao."),
    ("c28", 3, "rail_vs_gpu", 1, "Hải Đăng", "ding", 0.25,
     "Thế kỷ 19, khi người ta xây cầu đường sắt hay kéo dây điện, công trình đó đứng vững và kiếm tiền suốt 50 năm."),
    ("c29", 3, "rail_vs_gpu", 2, "Hải Đăng", "crack", 0.25,
     "Còn chip AI thì sao? Chỉ sau ba đến năm năm chạy hết công suất, thế hệ chip mới ra đời mạnh gấp nhiều lần."),
    ("c30", 3, "rail_vs_gpu", 3, "Hải Đăng", "boom", 0.35,
     "Đống phần cứng hàng trăm tỷ đô cũ kỹ kia nhanh chóng biến thành một ngọn núi rác công nghệ mất giá từng ngày."),
    ("c31", 3, "prisoner_dilemma", 0, "Hải Đăng", "whoosh", 0.25,
     "Thế nhưng, nghịch lý là không một ông lớn nào dám dừng lại."),
    ("c32", 3, "prisoner_dilemma", 1, "Hải Đăng", "pop", 0.35,
     "Vì chi quá tay thì cùng lắm mất tiền, còn chậm một nhịp trong cuộc đua AI thì có nguy cơ bị xóa sổ mãi mãi."),

    # ==================== CHƯƠNG 4: BƯỚC NGOẶT — KỶ NGUYÊN AI AGENT ====================
    ("c33", 4, "chapter_card", 4, "Hải Đăng", "chime", 0.35,
     "Chương bốn: Con bài lật ngược thế cờ mang tên AI ây-giần."),
    ("c34", 4, "chatbot_to_agent", 0, "Hải Đăng", "pop", 0.25,
     "Nếu AI chỉ dừng lại ở mức chatbot giúp bạn viết email hay tóm tắt tài liệu, bong bóng này chắc chắn sẽ vỡ."),
    ("c35", 4, "chatbot_to_agent", 1, "Hải Đăng", "whoosh", 0.25,
     "Nhưng làn sóng mới đang chuyển dịch từ công cụ hỏi đáp sang những đồng nghiệp số biết tự hành động."),
    ("c36", 4, "agents_future", 0, "Hải Đăng", "ding", 0.25,
     "Hãy tưởng tượng một con người bình thường, ngồi uống cà phê, chỉ huy cả một đội quân trợ lý AI."),
    ("c37", 4, "agents_future", 1, "Hải Đăng", "pop", 0.25,
     "Một trợ lý tự viết và sửa lỗi lập trình. Một trợ lý phân tích dữ liệu. Một trợ lý lo vận hành và chăm sóc khách hàng."),
    ("c38", 4, "agents_future", 2, "Hải Đăng", "boing", 0.20,
     "Dĩ nhiên, thỉnh thoảng vẫn có vài anh bạn bị ảo giác nhẹ..."),
    ("c39", 4, "agents_future", 3, "Trúc Ly", "pop", 0.25,
     "Báo cáo sếp, em vừa tính ra Trái Đất hình vuông ạ!"),
    ("c40", 4, "agents_future", 4, "Hải Đăng", "ding", 0.35,
     "Nhưng chỉ cần công nghệ này giúp năng suất toàn cầu tăng thêm vài phần trăm, nó sẽ mở ra hàng nghìn tỷ đô giá trị thật."),

    # ==================== CHƯƠNG 5: KẾT LUẬN KURZGESAGT — HẠ TẦNG Ở LẠI ====================
    ("c41", 5, "chapter_card", 5, "Hải Đăng", "chime", 0.35,
     "Chương năm: Vậy cuối cùng, đây là bong bóng hay tương lai?"),
    ("c42", 5, "history_bubbles", 0, "Hải Đăng", "whoosh", 0.25,
     "Câu trả lời thú vị nhất nằm trong lịch sử: rất có thể là cả hai!"),
    ("c43", 5, "history_bubbles", 1, "Hải Đăng", "crack", 0.25,
     "Những năm 1840, bong bóng đường sắt ở Anh từng sụp đổ thê thảm. Năm 2000, bong bóng đót-com thổi bay hàng nghìn công ty."),
    ("c44", 5, "history_bubbles", 2, "Hải Đăng", "ding", 0.30,
     "Rất nhiều nhà đầu tư đã cháy túi. Nhưng khi cơn bão đi qua, đường ray tàu hỏa và cáp quang internet vẫn nằm nguyên ở đó."),
    ("c45", 5, "orbit_finale", 0, "Hải Đăng", "whoosh", 0.30,
     "Và chính đống hạ tầng xây quá tay ấy đã tạo ra nền kinh tế hiện đại mà chúng ta đang sống hôm nay."),
    ("c46", 5, "orbit_finale", 1, "Hải Đăng", "chime", 0.35,
     "Bong bóng tài chính rồi có thể vỡ. Những công ty chạy theo phong trào rồi sẽ biến mất."),
    ("c47", 5, "orbit_finale", 2, "Hải Đăng", "boom", 0.30,
     "Nhưng lưới điện mới, siêu trung tâm dữ liệu, và trí tuệ nhân tạo giá siêu rẻ sẽ ở lại với nhân loại."),
    ("c48", 5, "orbit_finale", 3, "Hải Đăng", "chime", 0.85,
     "Còn bạn nghĩ sao? Đây là cú vỡ bong bóng thế kỷ hay bình minh của kỷ nguyên mới? Hãy bình luận ngay bên dưới nhé!"),
]


def make_sfx(kind: str, sr: int = SR) -> np.ndarray:
    """Procedural clean Kurzgesagt-style animation foley SFX."""
    rng = np.random.default_rng(abs(hash(kind)) % 100000)
    if kind == "whoosh":
        dur = 0.28
        t = np.linspace(0, dur, int(sr * dur), endpoint=False)
        noise = rng.standard_normal(len(t))
        # Soft bandpass via moving difference + lowpass
        kernel = np.hanning(31); kernel /= kernel.sum()
        smooth = np.convolve(noise, kernel, mode="same")
        env = np.sin(np.pi * t / dur) ** 1.6
        sweep = np.sin(2 * np.pi * (180 + 420 * (t / dur)) * t) * 0.25
        return (0.14 * env * (smooth * 1.8 + sweep)).astype(np.float32)
    elif kind == "pop":
        dur = 0.12
        t = np.linspace(0, dur, int(sr * dur), endpoint=False)
        f = 320 + 680 * np.exp(-t * 38)
        env = np.exp(-t * 34) * np.minimum(1.0, t / 0.005)
        return (0.20 * env * np.sin(2 * np.pi * np.cumsum(f) / sr)).astype(np.float32)
    elif kind == "coin" or kind == "ding":
        dur = 0.36
        t = np.linspace(0, dur, int(sr * dur), endpoint=False)
        env = np.exp(-t * 9.5) * np.minimum(1.0, t / 0.006)
        f1 = 987.77 if kind == "coin" else 880.0
        f2 = 1318.51 if kind == "coin" else 1320.0
        sig = np.where(t < 0.075, np.sin(2 * np.pi * f1 * t), np.sin(2 * np.pi * f2 * t))
        return (0.16 * env * (sig + 0.35 * np.sin(4 * np.pi * f2 * t))).astype(np.float32)
    elif kind == "chime":
        dur = 0.65
        t = np.linspace(0, dur, int(sr * dur), endpoint=False)
        env = np.exp(-t * 4.8) * np.minimum(1.0, t / 0.01)
        sig = (np.sin(2 * np.pi * 523.25 * t)
               + 0.7 * np.sin(2 * np.pi * 659.25 * t)
               + 0.55 * np.sin(2 * np.pi * 783.99 * t)
               + 0.35 * np.sin(2 * np.pi * 1046.5 * t))
        return (0.11 * env * sig).astype(np.float32)
    elif kind == "boom":
        dur = 0.48
        t = np.linspace(0, dur, int(sr * dur), endpoint=False)
        f = 130 * np.exp(-t * 6.5) + 38
        env = np.exp(-t * 6.2) * np.minimum(1.0, t / 0.008)
        return (0.28 * env * np.sin(2 * np.pi * np.cumsum(f) / sr)).astype(np.float32)
    elif kind == "zap":
        dur = 0.22
        t = np.linspace(0, dur, int(sr * dur), endpoint=False)
        f = 1100 - 750 * (t / dur) + 180 * np.sin(2 * np.pi * 55 * t)
        env = np.exp(-t * 11) * np.minimum(1.0, t / 0.005)
        sig = np.tanh(2.5 * np.sin(2 * np.pi * np.cumsum(f) / sr))
        return (0.14 * env * sig).astype(np.float32)
    elif kind == "crack":
        dur = 0.24
        t = np.linspace(0, dur, int(sr * dur), endpoint=False)
        noise = rng.standard_normal(len(t))
        env = np.exp(-t * 22) * (1.0 + 0.6 * (t > 0.08) * np.exp(-(t - 0.08) * 35))
        return (0.18 * env * noise).astype(np.float32)
    elif kind == "boing":
        dur = 0.32
        t = np.linspace(0, dur, int(sr * dur), endpoint=False)
        f = 220 + 260 * np.sin(2 * np.pi * 12 * t) * np.exp(-t * 5) + 140 * (t / dur)
        env = np.exp(-t * 7.5) * np.minimum(1.0, t / 0.008)
        return (0.19 * env * np.sin(2 * np.pi * np.cumsum(f) / sr)).astype(np.float32)
    elif kind == "wave":
        dur = 0.55
        t = np.linspace(0, dur, int(sr * dur), endpoint=False)
        noise = rng.standard_normal(len(t))
        k = np.hanning(85); k /= k.sum()
        smooth = np.convolve(noise, k, mode="same")
        env = np.sin(np.pi * t / dur) ** 1.3
        return (0.20 * env * smooth * 2.4).astype(np.float32)
    return np.zeros(int(sr * 0.1), dtype=np.float32)


def compose_kurzgesagt_bgm(total_dur: float, sr: int = SR) -> np.ndarray:
    """
    Lush, optimistic Kurzgesagt-inspired electronic marimba + warm pad + soft pulse BGM.
    Key: C Major / A Minor (C5, G4, A4, F4 progression @ 112 BPM).
    """
    n_samples = int(math.ceil(total_dur * sr))
    t = np.arange(n_samples, dtype=np.float32) / sr
    bgm = np.zeros(n_samples, dtype=np.float32)

    bpm = 112.0
    beat_dur = 60.0 / bpm
    step_dur = beat_dur / 2.0  # eighth notes

    # Chord progression (4 bars, each 1 bar = 4 beats): Am -> F -> C -> G
    chords = [
        [220.00, 261.63, 329.63, 440.00],  # Am
        [174.61, 220.00, 261.63, 349.23],  # F
        [261.63, 329.63, 392.00, 523.25],  # C
        [196.00, 246.94, 293.66, 392.00],  # G
    ]
    arp_pattern = [0, 1, 2, 3, 2, 1, 3, 2]

    # 1. Warm evolving synth pad (smooth chord swells)
    bar_dur = beat_dur * 4.0
    n_bars = int(math.ceil(total_dur / bar_dur))
    for b in range(n_bars):
        c_idx = b % len(chords)
        freqs = chords[c_idx]
        s0 = int(b * bar_dur * sr)
        s1 = min(n_samples, int((b + 1) * bar_dur * sr))
        if s1 <= s0:
            break
        lt = np.arange(s1 - s0, dtype=np.float32) / sr
        env = np.minimum(1.0, lt / 0.25) * np.minimum(1.0, (bar_dur - lt) / 0.25)
        env = np.clip(env, 0.0, 1.0)
        pad = np.zeros(s1 - s0, dtype=np.float32)
        for f in freqs[:3]:
            pad += np.sin(2 * np.pi * f * lt) + 0.25 * np.sin(2 * np.pi * (f * 2.0) * lt)
        # Subtle bass root
        bass_f = freqs[0] * 0.5
        pad += 0.9 * np.sin(2 * np.pi * bass_f * lt)
        bgm[s0:s1] += 0.032 * env * pad

    # 2. Playful Kurzgesagt plucked synth marimba arpeggio (eighth notes)
    n_steps = int(math.ceil(total_dur / step_dur))
    pl_len = int(0.28 * sr)
    pl_t = np.arange(pl_len, dtype=np.float32) / sr
    pl_env = np.exp(-pl_t * 11.5) * np.minimum(1.0, pl_t / 0.005)
    for st in range(n_steps):
        bar = st // 8
        c_idx = bar % len(chords)
        note_f = chords[c_idx][arp_pattern[st % 8]] * 2.0
        s0 = int(st * step_dur * sr)
        s1 = min(n_samples, s0 + pl_len)
        ln = s1 - s0
        if ln <= 0:
            break
        pluck = (np.sin(2 * np.pi * note_f * pl_t[:ln])
                 + 0.22 * np.sin(2 * np.pi * note_f * 2.0 * pl_t[:ln])) * pl_env[:ln]
        vel = 1.0 if (st % 2 == 0) else 0.65
        bgm[s0:s1] += 0.042 * vel * pluck

    # 3. Gentle heartbeat kick on beats 1 & 3
    k_len = int(0.14 * sr)
    k_t = np.arange(k_len, dtype=np.float32) / sr
    k_f = 115.0 * np.exp(-k_t * 24.0) + 46.0
    kick = 0.055 * np.exp(-k_t * 18.0) * np.sin(2 * np.pi * np.cumsum(k_f) / sr)
    n_beats = int(math.ceil(total_dur / beat_dur))
    for bt in range(n_beats):
        if bt % 2 != 0:
            continue
        s0 = int(bt * beat_dur * sr)
        s1 = min(n_samples, s0 + k_len)
        bgm[s0:s1] += kick[:s1 - s0]

    # Fade in/out smoothly
    fi = min(n_samples, int(1.2 * sr))
    fo = min(n_samples, int(2.0 * sr))
    bgm[:fi] *= np.linspace(0, 1, fi, dtype=np.float32)
    bgm[-fo:] *= np.linspace(1, 0, fo, dtype=np.float32)
    return bgm


# Frame-accurate SFX offsets (seconds after cut.start) synced to exact visual impacts in engine_kurz_film.js
SFX_EVENTS = {
    "c02": [("pop", 0.02)],
    "c05": [("boom", 0.05), ("coin", 0.35)],
    "c06": [("boom", 0.62)],                 # Apollo ignition at p=0.10
    "c07": [("ding", 0.25)],                 # 3.5x AI towers + kinetic phrase
    "c09": [("crack", 0.60)],                # Soap bubble cracks at exact lt=0.60s
    "c03b": [("chime", 0.04)],
    "c10": [("chime", 0.04)],
    "c13": [("pop", 0.05)],                  # GPU chip matrix pop
    "c15": [("wave", 0.10)],                 # Liquid cooling flush
    "c18": [("zap", 0.60), ("boing", 0.62)], # Power plug slams tower at exact lt=0.60s
    "c19": [("boing", 0.04)],                # 835 MW speech bubble pop
    "c21": [("chime", 0.04)],
    "c23": [("wave", 0.25), ("boom", 0.70)], # Tsunami reveal pull-back
    "c24": [("pop", 0.05)],                  # Tiny yellow umbrella pops open
    "c25": [("boing", 0.04)],                # Paper boat bubble pop
    "c29": [("crack", 0.15)],                # GPU chip rain starts
    "c33": [("chime", 0.04)],
    "c35": [("zap", 0.08), ("chime", 0.25)], # Agent burst at exact lt=0.25s
    "c38": [("pop", 0.05)],                  # Square Earth conjured
    "c39": [("boing", 0.04)],                # Square Earth bubble pop
    "c41": [("chime", 0.04)],
    "c43": [("crack", 0.60), ("pop", 0.62), ("crack", 2.80), ("pop", 2.82)],  # 1840s & 2000 bubble pops!
    "c46": [("chime", 0.08)],
    "c48": [("chime", 0.15)],
}


def main():
    t0 = time.time()
    tts = None
    sr = SR

    clips = []
    timeline = []
    cursor = 0.40  # 0.4s clean intro breath

    for i, (cid, ch, scene, sub, voice, sfx_name, pause_after, text) in enumerate(SCRIPT, 1):
        clip_path = os.path.join(VO_DIR, f"{cid}.wav")
        if os.path.exists(clip_path):
            wav, file_sr = sf.read(clip_path, dtype="float32")
            if wav.ndim > 1:
                wav = wav.mean(axis=1)
        else:
            if tts is None:
                print(f"[audio] Loading VieNeu-TTS v3 Turbo (48 kHz)...")
                tts = Vieneu()
                sr = getattr(tts, "sample_rate", SR)
            ts = time.time()
            wav = tts.infer(text, voice=voice)
            wav = np.asarray(wav, dtype=np.float32).flatten()
            amp = np.abs(wav)
            nz = np.where(amp > 0.008)[0]
            if len(nz) > 0:
                s_idx = max(0, nz[0] - int(0.03 * sr))
                e_idx = min(len(wav), nz[-1] + int(0.05 * sr))
                wav = wav[s_idx:e_idx]
            peak = np.max(np.abs(wav)) + 1e-8
            wav = wav * (0.86 / peak)
            sf.write(clip_path, wav, sr)
            print(f"  [{i:02d}/{len(SCRIPT)}] {cid} ({voice}): {len(wav)/sr:.2f}s in {time.time()-ts:.2f}s")

        dur = len(wav) / sr
        start = cursor
        end = start + dur + pause_after
        timeline.append({
            "id": cid,
            "chapter": ch,
            "scene": scene,
            "sub": sub,
            "voice": voice,
            "sfx": sfx_name,
            "start": round(start, 3),
            "vo_end": round(start + dur, 3),
            "end": round(end, 3),
            "text": text,
        })
        clips.append((cid, scene, start, wav))
        cursor = end

    total_dur = cursor + 0.60
    print(f"[audio] Total duration: {total_dur:.2f}s ({total_dur/60:.2f} min) across {len(timeline)} cuts")

    # Assemble VO + Frame-Accurate SFX + Sidechain-Ducked Kurzgesagt BGM
    n_samples = int(math.ceil(total_dur * sr))
    vo_track = np.zeros(n_samples, dtype=np.float32)
    sfx_track = np.zeros(n_samples, dtype=np.float32)
    duck_mask = np.zeros(n_samples, dtype=np.float32)

    sfx_cache = {}
    def add_sfx(name, at_sec, gain=1.0):
        if name not in sfx_cache:
            sfx_cache[name] = make_sfx(name, sr)
        sfx = sfx_cache[name]
        fx0 = max(0, int(at_sec * sr))
        fx1 = min(n_samples, fx0 + len(sfx))
        if fx1 > fx0:
            sfx_track[fx0:fx1] += sfx[:fx1 - fx0] * gain

    prev_scene = None
    for cid, scene, start, wav in clips:
        s0 = int(start * sr)
        s1 = min(n_samples, s0 + len(wav))
        vo_track[s0:s1] += wav[:s1 - s0]
        d0 = max(0, s0 - int(0.08 * sr))
        d1 = min(n_samples, s1 + int(0.12 * sr))
        duck_mask[d0:d1] = 1.0

        # Subtle iris-wipe whoosh ONLY when switching to a brand-new visual scene
        if prev_scene is not None and scene != prev_scene and scene != "chapter_card":
            add_sfx("whoosh", start + 0.02, gain=0.65)
        prev_scene = scene

        # Exact frame-synced animation impact SFX
        for sfx_name, offset in SFX_EVENTS.get(cid, []):
            add_sfx(sfx_name, start + offset, gain=0.95)

    win = int(0.18 * sr)
    kernel = np.ones(win, dtype=np.float32) / win
    smooth_speech = np.convolve(duck_mask, kernel, mode="same")
    bgm_gain = 0.90 - 0.56 * np.clip(smooth_speech, 0.0, 1.0)

    bgm_track = compose_kurzgesagt_bgm(total_dur, sr) * bgm_gain
    mix = vo_track * 0.96 + bgm_track + sfx_track * 0.80
    mix = np.tanh(mix * 1.05) * 0.94

    wav_out = os.path.join(BUILD, "audio_ai_16x9.wav")
    m4a_out = os.path.join(BUILD, "audio_ai_16x9.m4a")
    tl_out = os.path.join(BUILD, "timeline_ai_16x9.json")

    sf.write(wav_out, mix, sr)
    subprocess.run(
        ["ffmpeg", "-y", "-i", wav_out, "-c:a", "aac", "-b:a", "192k", "-ar", "48000", m4a_out],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )

    with open(tl_out, "w", encoding="utf-8") as f:
        json.dump({"duration": round(total_dur, 3), "fps": 30, "cuts": timeline}, f, ensure_ascii=False, indent=2)

    print(f"[audio] DONE in {time.time()-t0:.1f}s -> {m4a_out} & {tl_out}")

if __name__ == "__main__":
    main()

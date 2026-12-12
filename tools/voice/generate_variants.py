#!/usr/bin/env python3
"""Generate voice quality variants for comparison.

Creates three variants of three representative clips:
  v1  default settings (the earlier samples)
  v2  more diffusion steps, stronger guidance, trimmed silence (two takes)
  v3  slower and expressive

Output: tools/voice/variants/<variant>/<clip>.wav
"""
import os
import subprocess

from silma_tts.api import SilmaTTS

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
REF = os.path.join(ROOT, "tools", "voice", "ref", "ar.ref.24k.wav")
OUT = os.path.join(ROOT, "tools", "voice", "variants")

REF_TEXT = (
    "ويدقق النظر في القرآن الكريم وسائر الكتب السماوية "
    "ويتبع مسالك الرسل العظام عليهم الصلاة والسلام."
)

CLIPS = {
    "letter_ghain": "غين",
    "word_ghazal": "غزال",
    "phrase_well_done": "أحسنت",
}

VARIANTS = [
    ("v1", dict(nfe_step=16, speed=1.0, remove_silence=False, seed=42)),
    ("v2a", dict(nfe_step=48, cfg_strength=2.5, speed=0.95, remove_silence=True, seed=42)),
    ("v2b", dict(nfe_step=48, cfg_strength=2.5, speed=0.95, remove_silence=True, seed=7)),
    ("v3", dict(nfe_step=32, cfg_strength=2.0, speed=0.85, remove_silence=True, seed=42)),
]


def main():
    tts = SilmaTTS()
    for name, params in VARIANTS:
        folder = os.path.join(OUT, name)
        os.makedirs(folder, exist_ok=True)
        for clip, text in CLIPS.items():
            wav = os.path.join(folder, f"{clip}.wav")
            mp3 = os.path.join(folder, f"{clip}.mp3")
            tts.infer(
                ref_file=REF,
                ref_text=REF_TEXT,
                gen_text=text,
                file_wave=wav,
                show_info=lambda *a, **k: None,
                **params,
            )
            subprocess.run(
                ["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-codec:a", "libmp3lame", "-qscale:a", "4", mp3],
                check=True,
            )
            print(f"generated {name}/{clip}")


if __name__ == "__main__":
    main()

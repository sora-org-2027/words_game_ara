#!/usr/bin/env python3
"""Compare bare Arabic text with explicitly vocalized text (تشكيل).

The model adds tashkeel automatically when the text has none, and that
path also speeds the speech up by 1.3. Writing the harakat ourselves
keeps the text exactly as intended. This script renders both forms of
the same clips so they can be compared by ear.

Output: tools/voice/tashkeel/<form>/<clip>.mp3
"""
import os
import subprocess

from silma_tts.api import SilmaTTS

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
REF = os.path.join(ROOT, "tools", "voice", "ref", "ar.ref.24k.wav")
OUT = os.path.join(ROOT, "tools", "voice", "tashkeel")

REF_TEXT = (
    "ويدقق النظر في القرآن الكريم وسائر الكتب السماوية "
    "ويتبع مسالك الرسل العظام عليهم الصلاة والسلام."
)

CLIPS = {
    "letter_ghain": ("غين", "غَيْن"),
    "letter_qaf": ("قاف", "قَاف"),
    "word_ghazal": ("غزال", "غَزَال"),
    "phrase_well_done": ("أحسنت", "أَحْسَنْت"),
    "phrase_try_again": ("حاول مرة أخرى", "حَاوِلْ مَرَّةً أُخْرَى"),
}

PARAMS = dict(nfe_step=32, cfg_strength=2.0, speed=0.95, remove_silence=True, seed=42)


def main():
    tts = SilmaTTS()
    for form, index in (("bare", 0), ("vocalized", 1)):
        folder = os.path.join(OUT, form)
        os.makedirs(folder, exist_ok=True)
        for clip, texts in CLIPS.items():
            wav = os.path.join(folder, f"{clip}.wav")
            mp3 = os.path.join(folder, f"{clip}.mp3")
            tts.infer(
                ref_file=REF,
                ref_text=REF_TEXT,
                gen_text=texts[index],
                file_wave=wav,
                show_info=lambda *a, **k: None,
                **PARAMS,
            )
            subprocess.run(
                ["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-codec:a", "libmp3lame", "-qscale:a", "4", mp3],
                check=True,
            )
            os.remove(wav)
            print(f"generated {form}/{clip}")


if __name__ == "__main__":
    main()

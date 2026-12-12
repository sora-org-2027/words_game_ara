#!/usr/bin/env python3
"""Generate every letter name of the game, with manual harakat only.

The model's automatic tashkeel runs whenever the text carries fewer than
three harakat, which is exactly the case for two-letter names such as
غَيْن. That path can also change the vowels. Here the automatic tashkeel
is disabled and the harakat are written by hand.

Each letter is rendered in two forms:
  plain  the name alone, e.g. غَيْن
  al     the name with the article, e.g. الغَيْن

Output: tools/voice/letters/<form>/<key>.mp3
"""
import os
import subprocess

from silma_tts.api import SilmaTTS

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
REF = os.path.join(ROOT, "tools", "voice", "ref", "ar.ref.24k.wav")
OUT = os.path.join(ROOT, "tools", "voice", "letters")

REF_TEXT = (
    "ويدقق النظر في القرآن الكريم وسائر الكتب السماوية "
    "ويتبع مسالك الرسل العظام عليهم الصلاة والسلام."
)

LETTERS = {
    "ghain": ("غَيْن", "الغَيْن"),
    "zay": ("زَاي", "الزَّاي"),
    "alef": ("أَلِف", "الأَلِف"),
    "lam": ("لَام", "اللَّام"),
    "mim": ("مِيم", "المِيم"),
    "sin": ("سِين", "السِّين"),
    "nun": ("نُون", "النُّون"),
    "waw": ("وَاو", "الوَاو"),
    "kaf": ("كَاف", "الكَاف"),
    "qaf": ("قَاف", "القَاف"),
    "ra": ("رَاء", "الرَّاء"),
    "dal": ("دَال", "الدَّال"),
    "ba": ("بَاء", "البَاء"),
}

PARAMS = dict(
    nfe_step=32,
    cfg_strength=2.0,
    speed=0.9,
    remove_silence=True,
    seed=42,
    force_tashkeel=False,
)


def main():
    tts = SilmaTTS()
    for form, index in (("plain", 0), ("al", 1)):
        folder = os.path.join(OUT, form)
        os.makedirs(folder, exist_ok=True)
        for key, texts in LETTERS.items():
            wav = os.path.join(folder, f"{key}.wav")
            mp3 = os.path.join(folder, f"{key}.mp3")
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
            print(f"generated {form}/{key}")


if __name__ == "__main__":
    main()

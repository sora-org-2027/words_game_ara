#!/usr/bin/env python3
"""Build the final voice clips that ship with the game.

Every clip uses hand-written harakat with the model's automatic tashkeel
disabled. That threshold is the reason some short names were re-vocalized
by the model in earlier runs, which changed their pronunciation. It also
speeds speech up by 1.3x, so it is bypassed for every clip here.

Letter names are used without the article, since the article form was
mispronounced for some letters. The word qird uses seed 3, the take the
developer confirmed says the kasra correctly.

Output: public/assets/audio/voice/<name>.mp3
"""
import os
import shutil
import subprocess
import sys

from silma_tts.api import SilmaTTS

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
REF = os.path.join(ROOT, "tools", "voice", "ref", "ar.ref.24k.wav")
OUT = os.path.join(ROOT, "public", "assets", "audio", "voice")
os.makedirs(OUT, exist_ok=True)

REF_TEXT = (
    "ويدقق النظر في القرآن الكريم وسائر الكتب السماوية "
    "ويتبع مسالك الرسل العظام عليهم الصلاة والسلام."
)

CLIPS = {
    "letter_ghain": ("غَيْن", {}),
    "letter_zay": ("زَاي", {}),
    "letter_alef": ("أَلِف", {}),
    "letter_lam": ("لَام", {}),
    "letter_mim": ("مِيم", {}),
    "letter_sin": ("سِين", {}),
    "letter_nun": ("نُون", {}),
    "letter_waw": ("وَاو", {}),
    "letter_kaf": ("كَاف", {}),
    "letter_qaf": ("قَاف", {}),
    "letter_ra": ("رَاء", {}),
    "letter_dal": ("دَال", {}),
    "letter_ba": ("بَاء", {}),
    "word_ghazal": ("غَزَال", {}),
    "word_qird": ("قِرْد", {"seed": 3}),
    "word_kalb": ("كَلْب", {}),
    "phrase_well_done": ("أَحْسَنْت", {}),
    "phrase_try_again": ("حَاوِلْ مَرَّةً أُخْرَى", {}),
}

PARAMS = dict(
    nfe_step=32,
    cfg_strength=2.0,
    speed=0.9,
    remove_silence=True,
    seed=42,
    force_tashkeel=False,
)


def find_reference():
    """Use the local reference clip, or copy it from the installed package."""
    if os.path.exists(REF):
        return REF
    for base in sys.path:
        if not base.endswith("site-packages"):
            continue
        candidate = os.path.join(
            base, "silma_tts", "infer", "ref_audio_samples", "ar.ref.24k.wav"
        )
        if os.path.exists(candidate):
            os.makedirs(os.path.dirname(REF), exist_ok=True)
            shutil.copy2(candidate, REF)
            return REF
    sys.exit(
        "Reference audio not found. "
        "Copy ar.ref.24k.wav from the silma_tts package into tools/voice/ref."
    )


def main():
    ref = find_reference()
    tts = SilmaTTS()
    for name, (text, extra) in CLIPS.items():
        wav = os.path.join(OUT, f"{name}.wav")
        mp3 = os.path.join(OUT, f"{name}.mp3")
        tts.infer(
            ref_file=ref,
            ref_text=REF_TEXT,
            gen_text=text,
            file_wave=wav,
            show_info=lambda *a, **k: None,
            **{**PARAMS, **extra},
        )
        subprocess.run(
            ["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-codec:a", "libmp3lame", "-qscale:a", "4", mp3],
            check=True,
        )
        os.remove(wav)
        print(f"built {name}: {text}")


if __name__ == "__main__":
    main()

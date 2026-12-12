#!/usr/bin/env python3
"""Generate the voice sample clips with SILMA TTS.

Run from the repository root with the project environment:

    tools/voice/.venv/bin/python tools/voice/generate_samples.py

The clips are written to tools/voice/samples. The reference voice is the
sample that ships with the package. Letter names are spelled out so the
model reads them correctly.
"""

import os
import shutil
import sys

from silma_tts.api import SilmaTTS

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SAMPLES = os.path.join(ROOT, "tools", "voice", "samples")
REF_DIR = os.path.join(ROOT, "tools", "voice", "ref")
os.makedirs(SAMPLES, exist_ok=True)

REF_TEXT = (
    "ويدقق النظر في القرآن الكريم وسائر الكتب السماوية "
    "ويتبع مسالك الرسل العظام عليهم الصلاة والسلام."
)


def find_reference():
    local = os.path.join(REF_DIR, "ar.ref.24k.wav")
    if os.path.exists(local):
        return local
    for base in sys.path:
        if not base.endswith("site-packages"):
            continue
        candidate = os.path.join(
            base, "silma_tts", "infer", "ref_audio_samples", "ar.ref.24k.wav"
        )
        if os.path.exists(candidate):
            os.makedirs(REF_DIR, exist_ok=True)
            shutil.copy2(candidate, local)
            return local
    sys.exit(
        "Reference audio not found. "
        "Copy ar.ref.24k.wav from the silma_tts package into tools/voice/ref."
    )


CLIPS = {
    "letter_alef": "ألف",
    "letter_ba": "باء",
    "letter_dal": "دال",
    "letter_ra": "راء",
    "letter_zay": "زاي",
    "letter_ghain": "غين",
    "letter_qaf": "قاف",
    "letter_kaf": "كاف",
    "letter_lam": "لام",
    "word_ghazal": "غزال",
    "word_qird": "قرد",
    "word_kalb": "كلب",
    "phrase_well_done": "أحسنت",
    "phrase_try_again": "حاول مرة أخرى",
}


def main():
    ref_file = find_reference()
    tts = SilmaTTS()
    for name, text in CLIPS.items():
        out = os.path.join(SAMPLES, f"{name}.wav")
        tts.infer(
            ref_file=ref_file,
            ref_text=REF_TEXT,
            gen_text=text,
            file_wave=out,
            seed=None,
            speed=1,
        )
        print(f"generated {name}")


if __name__ == "__main__":
    main()

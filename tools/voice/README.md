# Voice clips

The game ships 18 clips in `public/assets/audio/voice`:

- 13 letter names
- 3 words (one per level)
- 2 phrases: «أحسنت» and «حاول مرة أخرى»

They are generated locally with SILMA TTS. Nothing is downloaded at run
time and the game needs no network.

## Regenerating

```bash
tools/voice/.venv/bin/python tools/voice/build_voice.py
```

The script writes the MP3s in place. It needs `ffmpeg` and the reference
clip; if `tools/voice/ref/ar.ref.24k.wav` is missing it is copied from the
installed `silma_tts` package.

## Rules that matter

- **Write the harakat by hand.** The pipeline applies its own tashkeel to
  any text with fewer than three harakat, which re-vocalizes short names
  and changes their vowels. It also speeds speech up by 1.3x. Every clip
  here disables that path (`force_tashkeel=False`) and spells the harakat
  out.
- **Letter names ship without the article.** Forms such as «الغَيْن» were
  mispronounced for some letters.
- **`قِرْد` uses seed 3.** Other seeds read the kasra as a damma; this
  take was chosen by ear.
- The letter `غ` and the word `قرد` were the two that needed several
  takes; keep that in mind if a clip is ever regenerated.

## Review pages

`compare.html`, `letters.html`, `final-check.html` and `qird.html` are
development aids for listening tests. They point at working folders that
are not committed (`variants/`, `tashkeel/`, `piper-out/`, `letters/`,
`qird/`), so they only work on a machine where those were generated.

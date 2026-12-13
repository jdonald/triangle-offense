# Triangle Offense

A 16-bit basketball math game for early elementary students. Big Trig, center for the
Samos Triangles, teaches the **triangle inequality** in the first half of the season;
Pythagoras himself takes over in the second half for **squares, square roots and the
Pythagorean theorem**.

**Play:** https://jdonald.github.io/triangle-offense/

## The season

| # | Game | Skill |
|---|------|-------|
| 1 | Triangle or Pancake? | Can three lengths make a triangle? |
| 2 | The Longest Pass | Longest whole-number third side (add, take away 1) |
| 3 | The Shortest Pass | Shortest whole-number third side (subtract, add 1) |
| 4 | Every Open Pass | Select all possible third sides |
| 5 | The Sneaky One | Sides 8 and 1 with whole numbers: only one answer |
| 6 | vs. The Flat Pancakes | Typed-answer review |
| 7 | Square Up | Squares up to 13 × 13 |
| 8 | Root Hunt | Square roots |
| 9 | The Long Side | Hypotenuse, step by step (3-4-5, 6-8-10, 5-12-13) |
| 10 | Famous Teams | Pythagorean triples and their multiples |
| 11 | The Missing Leg | Finding a leg by subtracting |
| 12 | Pythagoras' Championship | Typed-answer review |

A first-try answer with no hint scores 3 points; each miss gives the other team 2.
Every lesson can be skipped, hints are one tap away, and a grown-up checkbox on the
schedule unlocks every game.

## Install on iPhone or iPad

Open the link in **Safari**, tap **Share**, then **Add to Home Screen**. The game runs
full screen. On first launch it downloads every voice clip in the background (about
3.6 MB), and after that it plays fully offline. Progress is saved on the device. The
schedule screen shows when all the clips are saved.

## Voices

Lessons, Big Trig's reactions and the result screens are recorded with Microsoft neural
voices through [edge-tts](https://github.com/rany2/edge-tts):

- **Big Trig:** `en-US-AndrewMultilingualNeural`, pitch −10 Hz, then resampled to 85% for
  a bigger, slower voice
- **Pythagoras:** `el-GR-NestorasNeural` (Greek) at −3% rate
- **Flat Pancake:** `en-US-EmmaMultilingualNeural`, resampled up to 112%

Questions and worked solutions change every game, so the device's speech voice reads
those. A grown-up can switch all narration to device voices (works offline with no
download) at the bottom of the season schedule.

To change a line, edit it in `index.html` (`CUTS` for lessons, `LINES` for Big Trig's
other lines) and re-record. Only changed lines are re-recorded:

```
pip install edge-tts      # needs ffmpeg and node on PATH
python3 tools/record.py
```

## Files

Everything is static: `index.html` (the whole game), `sw.js` (offline cache),
`manifest.webmanifest`, `audio/` (recordings plus `manifest.json`), `icons/` and `fonts/`.
`tools/` holds the recording script. No build step.

Fonts: [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P) and
[Atkinson Hyperlegible](https://fonts.google.com/specimen/Atkinson+Hyperlegible),
both under the SIL Open Font License.

The halftime quote is Shaquille O'Neal's; Big Trig is an original character.

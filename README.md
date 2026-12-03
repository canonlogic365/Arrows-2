# Arrow Escape

Play: https://canonlogic365.github.io/Arrows-2/

Tap arrows to slide them off the board. Clear the board to win.

## Puzzle Pack (`/pack/`)
6 games: **Slide & Merge**, **Arrow Push**, **Block Drop**, **Merge Drop**, **Color Sort**, and Arrow Escape (opened inside the pack).
- Play: `/pack/` on this site. Add it to the home screen for app mode.
- Every level is built backwards from a solved board, so all of them can be cleared.
- Source + level generator: `pack-src/` (`node gen2.js sm 3 > sm.json`, then `python3 build.py`).
- Publishing: every push to `main` is copied to `gh-pages` automatically (`.github/workflows/publish.yml`).

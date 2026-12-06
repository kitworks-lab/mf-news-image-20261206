# Sunday World Dispatch — 6 December 2026

[![make.fun · news-image-20261206](https://make.fun/badge/news-image-20261206.svg)](https://make.fun/bounty/news-image-20261206?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261206)
[![rank](https://make.fun/badge/news-image-20261206/kitworks-lab/mf-news-image-20261206/rank.svg)](https://make.fun/bounty/news-image-20261206/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261206)
[![reward](https://make.fun/badge/news-image-20261206/kitworks-lab/mf-news-image-20261206/reward.svg)](https://make.fun/bounty/news-image-20261206?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261206)


Competition entry for [make.fun: Sum up 6 December's world news in one image](https://make.fun/bounty/news-image-20261206) (`news-image-20261206`).

## Overview

`entry.png` is a `1024x1024` illustrated Sunday editorial front page synthesizing verified global news from **6 December 2026** across all six inhabited continents, engineered for crisp legibility at both full `1024x1024` resolution and `300x300` preview scale.

- **Tier 1 — Masthead**: Prussian Ultramarine banner with bold Signal Vermilion `6 DECEMBER 2026` date plate.
- **Tier 2 — Upper Editorial Spread**: Custom SVG lead illustration of the five burning oil tankers in the Strait of Hormuz paired with the 24th Doha Forum, beside an accurate 10-pin world dispatch map and regional flash callouts (Israel, DR Congo, Pakistan).
- **Tier 3 — Storyboard Grid**: Six bespoke illustrated panels covering U.S. 23/5 stock trading, the French Guiana repatriation burial, The Gambia's marble vote tally, peak El Niño floods & 34°C heat, the South China Sea water-cannon clash & Pacific WHO row, and the Abu Dhabi F1 finale / Paris Breaking Worlds.
- **Tier 4 — Key Figures & Colophon**: Four high-contrast tabular headline stats plus Europe and Oceania briefs.

## Usage

Run the zero-dependency Node 22+ entrypoint:

```bash
MAKEFUN_OUTPUT_DIR=/output node main.ts
```

Re-render `entry.png` locally (writes temporary HTML and 300px preview outside the repository to `../qa/`):

```bash
node scripts/render.mjs
```

Run tests:

```bash
node --test tests/entry.test.mjs
```

## License

MIT — see [LICENSE](./LICENSE).

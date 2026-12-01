# Third-Party Notices

This project (`《鹈鹕测试》`) is written cleanly from scratch. It uses the following third-party open-source packages and external tools under their respective licenses:

- **p5.js** (`p5`, v2.x) — LGPL-2.1 — https://p5js.org
  Loaded as an unmodified standalone library file (`node_modules/p5/lib/p5.min.js`).
- **p5.brush** (v3.x) — MIT — https://github.com/acamposuribe/p5.brush
  Copyright (c) Alejandro Campos Uribe. Used for natural media brush strokes, watercolor washes, and hatching on WebGL surfaces.
- **puppeteer-core** — Apache-2.0 — https://pptr.dev
  Development/render-pipeline dependency for deterministic headless frame capture and offline Web Audio rendering.
- **ffmpeg-static** / **FFmpeg** — GPL-3.0-or-later (ffmpeg-static npm wrapper) / LGPL-2.1+ or GPL-2.0+ (FFmpeg) — https://ffmpeg.org
  Invoked strictly as an external command-line tool during build/export to mux rendered frames and audio into MP4; never bundled into web code.

## Reference & Inspiration Note

- Inspired by the short procedural animation *Superman in Flight* and the workflow architecture of `meme67-art-history` (MIT code license; media all rights reserved).
- Zero code, media, frames, audio, briefs, compositions, or gags were copied from `meme67-art-history`.
- All art-history references in this work pay homage exclusively to public-domain historical art traditions and public-domain works; all modern UI/software/game/platform interfaces and names depicted are completely fictional.

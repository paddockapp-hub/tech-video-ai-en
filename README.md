# ShortsMaking — Engineering Shorts Studio (English)

Pick an engineering field, or type your own topic. The studio writes a 5-act
English script and builds a 55-second, 9:16, 1080×1920 3D short with narration,
captions and a one-click MP4 download. Everything renders in the browser.

**No login. No payments. No credits.** Open the page and press make.

This repository is the English twin of the Korean studio
(`paddockapp-hub/tech-video-ai1`). Both projects hold the same code. Only the
language layer differs: `src/lib/language.ts` selects the module, and
`src/lib/language.en.ts` holds every English word plus the English script
writer. The Korean module (`language.ko.ts`) is not in this repository.

## Run

```bash
npm install
cp .env.example .env   # optional, see below
npm run dev
```

Open the URL Vite prints (default http://127.0.0.1:5173). With no env at all the
studio still runs: English template writer, browser voice, browser library.

## Build and check

```bash
npm run typecheck   # tsc --noEmit
npm run build       # typecheck + vite build -> dist/
npm run preview     # serve dist/ with the /api/tts bridge
```

## What needs what

| Feature | Needs | Without it |
| --- | --- | --- |
| 3D stage, captions, MP4 export | nothing | — |
| Script writing | nothing | — (English template writer) |
| NVIDIA narration | narration bridge with `NVIDIA_API_KEY` (server side) | browser speech voice |
| Episode library | nothing | — (stored in this browser) |

Script writing uses the English template writer only. The Korean AI script API
used by the Korean studio is not called here, so the output is always English.

Narration tries the site's own `/api/tts` first, then the Supabase `tts-proxy`
when configured, then the public narration endpoint of the Korean studio. The
line language picks the voice: English lines use the English Magpie voice.
Every bridge may fail; then the browser voice speaks, or the episode plays music
and captions only.

## Language split

- `src/lib/copy.ts` — the `Copy` shape every language module must implement.
- `src/lib/language.ts` — one line: `export * from './language.en';`
- `src/lib/language.en.ts` — every English word, the sample topics, the field
  labels and the English script writer.

To make another language, copy `language.en.ts`, translate the `UI` object and
the written acts, and point `language.ts` at the new file. No other file changes.

## Deploy

Live site: https://paddockapp-hub.github.io/tech-video-ai-en/
(static build with `--base=/tech-video-ai-en/` on the `gh-pages` branch).

Vercel serves this as-is: `vercel.json` sets the Vite build, the `dist` output
and the `api/tts.ts` narration function. Add `NVIDIA_API_KEY` in
Project → Settings → Environment Variables. Without it narration falls back to
the browser voice (or the public narration endpoint) and video export still
works.

Any static host also works (GitHub Pages, Netlify, S3). Narration then has no
local `/api/tts`, so it uses the next bridge or the browser voice.

## Notes

- Video export runs in the browser. Keep the tab in front while it encodes.
- 1080×1920 H.264 + AAC, 30 FPS, 55 seconds.
- `dist/` and `renders/` are build output and are not committed.

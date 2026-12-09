# FORGE — Engineering Shorts Studio (English)

Pick an engineering field, or type your own topic. FORGE writes a 5-act English
script and builds a 55-second, 9:16, 1080×1920 3D short with narration,
captions and a one-click MP4 download. Everything renders in the browser.

**No login. No payments. No credits.** Open the page and press make.

This is the English twin of the Korean studio. Both projects share the same
code. Only `src/lib/language.ts` and `src/lib/language.en.ts` differ.

## Run

```bash
npm install
cp .env.example .env   # fill in what you have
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
| NVIDIA narration | `NVIDIA_API_KEY` (server side) | browser speech voice |
| Episode library | nothing | — (stored in this browser) |

The AI Korean script function of the Korean studio is not used here. This build
writes scripts with the English template writer.

## Language split

- `src/lib/copy.ts` — the `Copy` shape every language module must implement.
- `src/lib/language.ts` — one line: `export * from './language.en';`
- `src/lib/language.en.ts` — every English word, the sample topics, the field
  labels and the English script writer.

To make another language, copy `language.en.ts`, translate the `UI` object and
the written acts, and point `language.ts` at the new file. No other file changes.

## Deploy

Vercel serves this as-is: `vercel.json` sets the Vite build, the `dist` output
and the `api/tts.ts` narration function. Add `NVIDIA_API_KEY` in
Project → Settings → Environment Variables. Without it narration falls back to
the browser voice and video export still works.

## Notes

- Video export runs in the browser. Keep the tab in front while it encodes.
- 1080×1920 H.264 + AAC, 30 FPS, 55 seconds.
- `dist/` and `renders/` are build output and are not committed.

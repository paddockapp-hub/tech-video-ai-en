# Project memory

## Product

- FORGE is an engineering shorts studio, English build. A user picks a field or
  types a topic, and the app writes a 5-act English script and renders a
  55-second, 9:16, 1080x1920 3D short with narration, captions and a one-click
  MP4 download. All rendering happens in the browser.
- No login, no payments, no credits, no database.
- This repository is the English twin of the Korean studio
  (`paddockapp-hub/tech-video-ai1`). The code is the same; only the language
  module differs.

## Story and look

- Five acts: hook, extreme conditions, failure or mystery, experiment and root
  cause, engineering solution. Build topics ("how to build X the simple way")
  become five build steps instead.
- Look: bright 3D diorama on a pale ground with a light sky, subject-specific
  props, slow camera push, bold outlined captions.

## Architecture

- Vite 7 + React 18 + TypeScript, Tailwind, `lucide-react`, `@/` alias for `src/`.
- `src/lib/copy.ts` defines the `Copy` interface (every visible string) and the
  `LangModule` contract.
- `src/lib/generator.ts` is the shared engine: duration, pacing, motif picker,
  scene plumbing, camera presets. Do not put words in it.
- `src/lib/language.ts` switches the language (one line).
- `src/lib/language.en.ts` holds every English word plus the English script
  writer. A new language means one new file plus the one-line switch.
- `src/three/*` draws the stage, `src/lib/score.ts` builds the music,
  `src/export/*` encodes H.264 + AAC with `mp4-muxer`.
- Narration: `src/lib/tts.ts` tries `/api/tts` (and the Supabase `tts-proxy`
  when configured). `api/tts.ts` is the Vercel Node function that holds the
  `nvapi-` key and returns WAV. Every bridge may fail; then the browser voice
  speaks, or the episode plays score and captions only.
- Library: `src/lib/episodes.ts` keeps up to 20 episodes in `localStorage`.

## Rules for future changes

- Keep the app runnable with no env at all.
- Keep the English and Korean projects in step: put new text in the language
  module, put logic in the shared files.
- Do not add login, payments, analytics or a database.
- Do not add UI, icon or theme packages; use `lucide-react` and Tailwind.
- Never put the NVIDIA key in the client or in a `VITE_` variable.
- Keep the runtime at 55 seconds and the frame at 1080x1920.

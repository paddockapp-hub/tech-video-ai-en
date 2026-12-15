# Project memory

## Product

- ShortsMaking is an engineering shorts studio, English build. A user picks a
  field or types a topic, and the app writes a 5-act English script and renders
  a 55-second, 9:16, 1080x1920 3D short with narration, captions and a one-click
  MP4 download. All rendering happens in the browser.
- No login, no payments, no credits, no database.
- This repository is the English twin of the Korean studio
  (`paddockapp-hub/tech-video-ai1`). Both hold the same code; only the language
  layer differs. The Korean module `src/lib/language.ko.ts` is not here.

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
  scene plumbing, camera presets, narration rate helpers. Do not put words in it.
- `src/lib/language.ts` switches the language (one line).
- `src/lib/language.en.ts` holds every English word, the sample topics, the
  field labels and the English script writer. A new language means one new file
  plus the one-line switch.
- `src/lib/scriptPlan.ts` is the shared plan client. Its public endpoint returns
  Korean plans, so this build's `createScript` does not call it.
- `src/lib/tts.ts` narrates through a bridge list: site `/api/tts`, Supabase
  `tts-proxy` when configured, then the public studio endpoint. The voice
  follows the line language. `api/tts.ts` is the Vercel Node function that holds
  the `nvapi-` key and returns WAV.
- `src/lib/voice.ts` plays the clip, fits it to its scene and falls back to the
  browser voice.
- `src/three/*` draws the stage, `src/lib/score.ts` builds the music,
  `src/export/*` encodes H.264 + AAC with `mp4-muxer`.
- Library: `src/lib/episodes.ts` keeps up to 20 episodes in `localStorage`.

## Rules for future changes

- Keep the app runnable with no env at all.
- Keep the English and Korean projects in step: put new text in the language
  module, put logic in the shared files.
- Do not add login, payments, analytics or a database.
- Do not add UI, icon or theme packages; use `lucide-react` and Tailwind.
- Never put the NVIDIA key in the client or in a `VITE_` variable.
- Keep the runtime at 55 seconds and the frame at 1080x1920.

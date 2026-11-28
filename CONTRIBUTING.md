# Contributing

## Requirements

- Windows 10/11 x64
- Node.js `^22.19` or `>=24`
- Python / ComfyUI only if you run generation; not needed for UI/build tests
- DSH Desktop only if you run the panel inside DSH

## Setup

```powershell
cd workstation
npm ci
npm test
node packages/plugin/scripts/build.mjs
node packages/plugin/scripts/smoke.mjs
npm run doctor
```

`npm run doctor` is read-only. It checks config paths, Python, ffmpeg, model catalog and ports.

## Rules

- Do not commit `config.json`, `models/`, `tools/`, `projects/` outputs, voice data, or generated images.
- Keep `@ws/core` free of UI/Node-browser imports; keep UI free of Node modules (type-only imports allowed).
- Add a test when changing config parsing, catalog/download behavior, or job state.
- New model downloads go through `scripts/comic/catalog.json`; never hardcode a personal path.
- Keep the plugin's client bundle free of React copies and Tailwind preflight.

## Pull requests

- One focused change per PR.
- Include the command output for `npm test` and `build` in the description.
- For UI changes, include a screenshot at 1440px and 390px.
- Do not add model weights or third-party binaries to the repo.

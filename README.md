# Sign

[![CI](https://github.com/edfrias/Sign/actions/workflows/ci.yml/badge.svg)](https://github.com/edfrias/Sign/actions/workflows/ci.yml)

An installable web app (PWA) for learning Spanish Sign Language (LSE): short lessons, spaced-repetition
quizzes and **hands-free handshape practice with the camera**. Everything runs in the browser, and the
camera image never leaves the device.

![Camera practice: the detected hand is matched against the letter A while the hold bar fills up](docs/screenshots/camera.webp)

<p>
  <img src="docs/screenshots/learn.webp" width="32%" alt="Learn screen with the path of alphabet lessons">
  <img src="docs/screenshots/lesson.webp" width="32%" alt="Lesson for the letter A with a zoom on the hand">
  <img src="docs/screenshots/quiz.webp" width="32%" alt="Quiz: a photo of a sign and four possible answers">
</p>

<sub>Sign photos: Fundación CNSE, Banco de imágenes y signos LSE, CC BY-NC-SA 3.0. In the camera screenshot,
a virtual webcam is streaming one of those photos.</sub>

## What it does

- **568 signs** in 86 lessons: the 30-letter manual alphabet and 538 vocabulary signs.
- **Camera practice** for the 18 static letters. Hold the sign for a second and it moves on, with no
  calibration and no need to touch anything.
- **Daily review** based on the SM-2 algorithm, with a daily goal and a streak.
- **Works offline**, with no account, backend, cookies or analytics. Progress can be exported and imported.
- **Interface in Spanish, Catalan and English.** Sign content stays in Spanish, as in its source.

## How it is built

React 18, TypeScript, Vite, React Router, Dexie (IndexedDB), i18next, MediaPipe and hand-written CSS.

- **Recognition without a trained model.** MediaPipe returns 21 hand landmarks. They are normalised and
  compared with templates taken from the official photos using nearest neighbour, so a new static letter
  needs a photo, not a dataset. See [`src/vision`](src/vision).
- **Private by design.** Fonts, the WASM runtime and the hand model are self-hosted: the app makes no
  third-party requests.
- **Light install.** About 1.5 MB is precached; photos and the hand detector (~22 MB) are cached on first use.
- **Accessibility is checked, not assumed.** axe-core runs on every main screen in light and dark mode, in CI.
- **No invented signs.** All content comes from Fundación CNSE, and a test fails if a photo lacks attribution.

## Run it

```bash
corepack enable
pnpm install
pnpm dev      # http://localhost:5173
```

`pnpm test`, `pnpm typecheck` and `pnpm a11y` run the checks. The rest is in the
[development guide](docs/06-development.md).

## Status

Work in progress. The camera has only been tested with a virtual webcam so far, so its tolerance still needs
tuning with real hands. Letters and signs with movement are learnt from photos only. American Sign Language
is a small sample to prove that the content model supports more languages. Next steps are in the
[roadmap](docs/03-roadmap.md).

## Built with AI

Sign was written with Claude Code under my direction and review. The commits are co-authored accordingly, and
the project instructions are in [CLAUDE.md](CLAUDE.md).

## Documentation

[Analysis](docs/01-analysis.md) · [Architecture](docs/02-architecture.md) · [Roadmap](docs/03-roadmap.md) ·
[Content sources](docs/04-sources.md) · [UI redesign](docs/05-rediseno-ui.md) (Spanish) ·
[Development](docs/06-development.md)

## Licence

- **Code**: [MIT](LICENSE).
- **Sign content and photos** (`content/`, `public/media/` and the photos in the screenshots): from Fundación
  CNSE, **CC BY-NC-SA 3.0**, no commercial use. See [content/LICENSE.md](content/LICENSE.md). The app as a whole
  cannot be used commercially while it includes them. Sign is not affiliated with Fundación CNSE.
- **MediaPipe hand model**: © Google, Apache License 2.0 ([details](docs/04-sources.md#bundled-software-models)).

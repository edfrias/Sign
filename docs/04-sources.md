# 04 · Content sources (LSE)

Reviewed on 2026-11-10 (DILSE legal notice read the same day). Licences can change: check them again before importing new material.

## Summary

| Source | What it offers | Licence | Use in Sign |
|---|---|---|---|
| [Banco de imágenes y signos LSE](https://www.fundacioncnse.org/educa/bancolse/index.php) (Fundación CNSE) | ~540 signs of infant/primary-school vocabulary in 29 sections + fingerspelling A–Z (including CH, LL, Ñ, RR). Per sign: a photo of the sign and a drawing, downloadable as PNG | **CC BY-NC-SA 3.0**, educational non-commercial use | ✅ **Fully imported** (alphabet + vocabulary), with attribution |
| [DILSE](https://fundacioncnse-dilse.org/) (Fundación CNSE) | Standard LSE dictionary: a video of every sign | **Contradictory**: the footer says «Contenido original de Fundación CNSE · Licencia CC BY-NC-SA 3.0», but the [legal notice](https://fundacioncnse-dilse.org/paginas/aviso-legal.php) only allows downloads for personal, private, non-profit use and forbids distribution and transformation | 🔗 Reference and links only. **Do not import videos** until Fundación CNSE confirms in writing that the CC licence covers them |
| [dilse.bartol.es](https://dilse.bartol.es/terminos/) | **Unofficial** mirror of DILSE: 10,929 entries with definition, image and video (`.mov` hosted on fundacioncnse-dilse.org). Stable URLs: `/terminos/<word>-<id>.html` | States CC BY-NC-SA 3.0 (Fundación CNSE data) | 🔗 For searching and linking. Always credit Fundación CNSE as the author, not the mirror |
| [Spread the Sign](https://www.spreadthesign.com/es.es/alphabet/22/) (European Sign Language Centre) | MP4 video of each letter of the LSE alphabet and a multi-language dictionary (useful for ASL and others) | © with no published open licence | 🔗 Link only. Do not download or embed |
| [Sématos](https://www.sematos.eu/es/lse) | ~6,000 LSE signs on video, also LSF, LSC and ISL; includes games | © Sématos. Its terms forbid systematic downloading and redistributing videos | 🔗 Link only, as an external resource |

## Grammar references (LSE)

Reviewed on 2026-12-31. For learning the grammar before teaching sentences; nothing from them is included in Sign.

| Source | What it offers | Conditions | Use in Sign |
|---|---|---|---|
| [GramLSE](https://cnlse.es/es/recursos/gramlse/indice) (CNLSE) | Online LSE grammar, still being written. In syntax only the noun phrase chapter has a page; sentence structure is listed but not linked. Verb agreement is available under morphology | The [legal notice](https://cnlse.es/es/legal/aviso-y-privacidad/cnlse_avisolegal.pdf) of cnlse.es only allows personal, private, non-profit use and forbids transformation and hosting on other servers. Anything else needs written consent from Fundación CNSE | 📖 Study only. Do not copy text, images or videos |
| Herrero Blanco, Á. (2009), [*Gramática didáctica de la lengua de signos española (LSE)*](https://cnlse.es/es/recursos/biblioteca/gramatica-didactica-de-la-lengua-de-signos-espanola-lse), Ediciones SM, ISBN 978-84-675-9809-4 | Progressive grammar with more than 1,100 examples and exercises with solutions, suitable for self-study. On paper | No open licence stated: treat as all rights reserved | 📖 Study only. Do not copy examples or photos |

Grammar rules can be explained in our own words, citing the source. Example sentences must be our own and
checked by an LSE signer before they are published.

## What CC BY-NC-SA 3.0 implies

- **BY**: every image or video must credit "Fundación CNSE", with a link to the source and to the licence.
  The `media.credit` / `media.license` fields of the model exist for this.
- **NC**: the app cannot be used commercially (no ads, no sales) while it includes this material.
- **SA**: derived content (`content/` and `public/media/`) must be published under the same licence.
  The app's **code** can use a different licence, because it is independent of the content.

## Imported material

| What | Origin | How to regenerate it |
|---|---|---|
| 30 alphabet photos (`public/media/lse/alfabeto/*.webp`, 640×640, ~466 KB in total) | Banco LSE, `.../dactilologico/descarga/<letter>.png` | `pnpm import:alphabet` |
| 538 vocabulary signs in 11 units / 29 sections (`public/media/lse/vocabulario/*.webp`, 640×640, ~9.7 MB) and the generated `content/lse/signs.bancolse.json` + `units.bancolse.json` | Every section page of Banco LSE → each sign's page → its photo in `descarga(s)/<sign>.png` | `pnpm import:vocabulary` (`--force` to download everything again) |

The vocabulary importer:
- takes the sign names from the site's general list, which is more precise than the section pages
  ("Banco (Empresa)" / "Banco (Asiento)"), and fixes one typo of the site ("Atmoférico");
- tries each candidate photo, since some pages link to files that do not exist (`sed-imgaen.png`);
- falls back to the general list when a section links to a broken page (Levantarse);
- drops exact duplicates (same name and same photo: "Comida 2"), marks real variants
  (`"variant": "Variante 2"`, e.g. Bañador) and lets different words with an identical photo share one
  file (Alimento = Comida, Fruta = Manzana = Postre, Baño = Cuarto de baño). The quiz never offers two
  options with the same name or the same photo.

All vocabulary signs are marked `dynamic` (almost all have movement arrows) and have no text
description: the photo is the reference. They are `verified: true` because the photo comes from
Fundación CNSE. The four greetings written by hand earlier (hola, gracias, adiós, por favor) were
removed in favour of the Banco LSE ones.

The text descriptions of the alphabet were written from those photos. Where the handshape was too
subtle to describe reliably (F, K, S, T, H, Y), only the photo is shown.
The letters with a movement arrow in the photo (CH, G, H, J, LL, Ñ, RR, V, W, X, Y, Z) are marked
as `dynamic` and do not appear in camera practice.

## Attribution in the app

- Every photo shows a caption with: authorship (linked to its original page), licence (linked to the
  Creative Commons legal text) and a link to **Créditos** (Credits).
- The footer of every screen links to Fundación CNSE, to the licence and to `/creditos`.
- The `/creditos` page lists authorship, source, licence, changes made, licence of the derived
  content, a non-affiliation notice, the original page of each image, and the link-only sources.
- `src/content/content.test.ts` fails if any third-party image lacks authorship, a licence with a
  link (`src/content/licenses.ts`) or an original page.

## Bundled software models

- **MediaPipe Hand Landmarker** (`public/mediapipe/hand_landmarker.task`, float16, version 1), by Google,
  **Apache License 2.0**, as stated in the official model card ("Licensed under", page 2):
  `https://storage.googleapis.com/mediapipe-assets/Model%20Card%20Hand%20Tracking%20(Lite_Full)%20with%20Fairness%20Oct%202021.pdf`
  (checked on 2026-11-30; PDF SHA-256 `43127ff8a92e22717f0d8c30dab3efef4641a29cbf50b15ae3de001be94ab76b`).
  The MediaPipe repository's LICENSE covers the code only; the model's licence comes from the model card.
  Sign's use (recognising handshapes for practice) is within its intended uses ("Gesture recognition",
  "Hand control"); the card rules out surveillance and identity recognition. Apache 2.0 requires giving
  recipients the licence text: `/creditos` links to it and to the model card. Downloaded unchanged from
  `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`
  (SHA-256 `fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1`). To update it, download the new
  version to the same path and update this note. It is served by the app itself: no request goes to Google.
- The MediaPipe **WASM runtime** comes from the `@mediapipe/tasks-vision` npm package (Apache 2.0) and is not
  committed (see `docs/02-architecture.md`).

## Technical notes

- **Fingerspelling images**: there are several variants per letter at
  `.../bancolse/dactilologico/descarga/<letter>-imagen.png`, `<letter>-dibujo.png`, `<letter>-sinlogo.png`.
  The photo of the sign is the most useful for learning; the drawing works as an icon.
- **DILSE videos**: they are `.mov`. Safari and Chrome usually play them, Firefox not always.
  If imported, convert them to MP4 (H.264) or WebM. Do not hotlink them from the app: it uses
  Fundación CNSE's bandwidth and does not work offline.
- **Verification**: a sign becomes `"verified": true` once it has been checked against DILSE or Banco LSE.
  Record this in the `source` field.

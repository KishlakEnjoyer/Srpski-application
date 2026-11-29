# Srpski brand and first-run guide

The masthead and browser tab use the supplied Srpski emblem from `apps/learner/public/icon.png`. The full-size square derivative in `content/brand/srpski-icon.png` keeps the book and graduation cap inside the transparent app-icon canvas. The Tauri icon command uses this file to produce the packaged macOS ICNS, the Windows ICO and the configured PNG sizes. [Tauri app-icon documentation](https://v2.tauri.app/develop/icons/).

The first-run guide introduces Mile in Russian or English. The transparent portrait and quoted lines sit directly in the page above the lesson or section being introduced. The guide leads through the home page, course, vocabulary and review, and can launch the first lesson. Its position is a small interface preference stored locally per profile. Skipping or finishing closes the guide, and the learner can replay it from Settings. The guide assets are bundled for offline use.

Mile appears on Home even when the tour is closed. The same transparent portrait layout pairs Mile with a randomly drawn Serbian line from the starter pack. The line follows the learner’s script setting. The learner can reveal the translation or draw a different line, which hides the translation again.

## Asset paths

- `apps/learner/public/brand/mile-welcome.png` shows Mile waving.
- `apps/learner/public/brand/mile-study.png` shows Mile reading.
- `apps/learner/public/brand/mile-practice.png` shows Mile holding study cards.
- `content/brand/srpski-icon.png` is the desktop icon master.
- `apps/learner/src-tauri/icons/icon.icns` and `apps/learner/src-tauri/icons/icon.ico` are the packaged system icons.

The three Mile poses use the built-in image generation tool with the supplied mascot as the identity reference. The optimized PNGs retain a transparent background.

## Image prompts

### welcome

```text
Use case: identity-preserve. Product mascot pose for the Srpski Serbian learning app. The attached image is the exact character reference, not a layout to reproduce. Preserve the same friendly ivory and silver tabby cat, eyes and facial proportions, Serbian tricolor red beret, red-blue-white scarf, brown crossbody satchel, striped tail, black line art and polished cartoon shading. Render only one full-body character, centered, generous transparent padding around ears, paws and tail. Preserve an actual transparent background and clean edges; no cast background, text, lettering, symbols, frame or watermark. New pose: cat stands facing the learner with a warm grin and raises one empty mitten-like paw in a friendly wave. Relax the other paw naturally beside the satchel. The body and tail remain visible. No book or cards.
```

### study

```text
Use case: identity-preserve. Product mascot pose for the Srpski Serbian learning app. The attached image is the exact character reference, not a layout to reproduce. Preserve the same friendly ivory and silver tabby cat, eyes and facial proportions, Serbian tricolor red beret, red-blue-white scarf, brown crossbody satchel, striped tail, black line art and polished cartoon shading. Render only one full-body character, centered, generous transparent padding around ears, paws and tail. Preserve an actual transparent background and clean edges; no cast background, text, lettering, symbols, frame or watermark. New pose: cat sits with its striped tail curled to the side, holding an open unlettered navy book with both paws, looking down at it with cheerful concentration. The pages are blank cream with fine subtle paper texture. All limbs posed naturally. The beret, scarf and satchel remain recognizable.
```

### practice

```text
Use case: identity-preserve. Product mascot pose for the Srpski Serbian learning app. The attached image is the exact character reference, not a layout to reproduce. Preserve the same friendly ivory and silver tabby cat, eyes and facial proportions, Serbian tricolor red beret, red-blue-white scarf, brown crossbody satchel, striped tail, black line art and polished cartoon shading. Render only one full-body character, centered, generous transparent padding around ears, paws and tail. Preserve an actual transparent background and clean edges; no cast background, text, lettering, symbols, frame or watermark. New pose: cat kneels playfully in three-quarter view with a bright encouraging smile. It presents a small fan of two plain color-coded blank study cards in one paw and gestures toward the cards with the other. The cards contain no artwork or lettering. Keep the tricolor accessories and characteristic curled striped tail.
```

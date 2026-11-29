# Curriculum images

The learner bundles PNG, JPEG and WebP images from `apps/learner/public/media`. The lesson presents the flag in its original 3:2 proportions. Vocabulary images appear alongside words and after a review answer is shown.

## Attach a vocabulary image

Run this command from the repository root after installing the project dependencies.

```sh
pnpm content:attach-image word.school "/path/to/school.jpg" "Здание школы" "School building"
pnpm content:check
```

Find each target word ID in `content/seed/starter.json`. Supply a short description in Russian and English. The import checks file format, accepts up to 1 MiB, stores a copy with a content hash in its filename and updates the curriculum pack. The development learner loads the updated pack after a refresh. Rebuild for the updated image to appear in the packaged learner. The authenticated Content Studio is tracked in the roadmap.

## Bundled assets

- `serbia-flag.png` is the public-domain Wikimedia Commons rendering of Serbia's state flag. [Flag file and reuse information](https://commons.wikimedia.org/wiki/File:Flag_of_Serbia.svg), [Government of Serbia national symbols](https://www.srbija.gov.rs/tekst/en/130128/national).
- `word.tea-72fe5386b6678efd.jpg`, `word.house-ff433db5d359a598.jpg` and `word.frog-e96732f2b1326178.jpg` are 384-pixel illustrations generated with the built-in image generation tool and packaged as JPEGs.

## Image prompts

### tea

Use case: photorealistic-natural. A square, minimal editorial photograph for a Serbian vocabulary flashcard, closely framed on a clear, handleless glass cup of amber black tea. A single visible tea bag string immediately clarifies that it is tea. Soft natural side light on a muted lavender-blue tabletop. The cup sits centered with generous margins and reads unmistakably at small size. Real textures and natural shadows. No text, branding, person, collage, or border.

### house

Use case: photorealistic-natural. A square, minimal editorial photograph for a Serbian vocabulary flashcard of one small, detached, cream stucco house in Serbia, viewed from the front at a slight angle, with a small red clay tile roof and a clear front door. Whole house in the center with generous margins, natural daylight, quiet pale blue sky, realistic residential surroundings. The house is unmistakable at small thumbnail size. No people, signage, lettering, branding, illustration, collage, or border.

### frog

Use case: photorealistic-natural. A square editorial wildlife macro photograph for a Serbian beginner vocabulary flashcard showing one recognizably green European pond frog, full body in clear three-quarter side view, perched on a broad lily pad on still water. Compose the frog centered with gentle lavender-toned reflections and a simple soft backdrop, natural daylight and realistic anatomy. Readable at small thumbnail size. No words, branding, collage, or borders.

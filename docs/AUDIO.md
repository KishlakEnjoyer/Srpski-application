# Serbian pronunciation

The starter package opens course words in Google Translate with Serbian selected as the source language. Use the speaker on the Serbian side. The link sends the authored Cyrillic form when opened. Personal dictionary entries stay local. [Google Translate help](https://support.google.com/translate/answer/6142468?co=GENIE.Platform%3DDesktop)

Import Google Cloud audio to play a word inside Srpski and unlock its listening exercises. The starter package includes 14 listening prompts that become available as their audio is added. The playback speed applies across the current session. On the web, a controlled service worker saves complete audio files requested during playback, so downloaded clips can replay offline while the browser retains them. The desktop build embeds imported audio files.

## Google Cloud for content authors

The official Google Cloud Text-to-Speech API supports Serbian Cyrillic `sr-RS`. The import command defaults to `sr-RS-Chirp3-HD-Kore` and accepts `--voice sr-RS-Standard-B`. Synthesis requires a Google Cloud project with billing and the Text-to-Speech API enabled. The playback identity of the public Translate voice is separate from the voice IDs in the Cloud API. [Serbian voice list](https://docs.cloud.google.com/text-to-speech/docs/list-voices-and-types) · [Pricing](https://cloud.google.com/text-to-speech/pricing)

Preview the request count and character count from the repository root.

```sh
pnpm content:google-audio --dry-run all
```

Sign in locally using Application Default Credentials, then synthesize a small set for pronunciation review. Use the billing project ID in the command. [Google authentication](https://docs.cloud.google.com/text-to-speech/docs/authentication)

```sh
gcloud auth application-default login
pnpm content:google-audio --project YOUR_PROJECT_ID word.tea word.house word.school
pnpm content:check
```

Use `all` in place of the word IDs to synthesize the bundled dictionary. The command sends only the selected Cyrillic forms in the starter package and deduplicates identical forms within the run. It skips entries already using the selected Google voice, writes content-addressed MP3 files and updates the starter manifest when all requested clips succeed. The command also accepts a short-lived access token in `SRPSKI_GOOGLE_ACCESS_TOKEN` and reads `GOOGLE_CLOUD_PROJECT` when `--project` is omitted. Credentials stay in the authoring environment. Rebuild Srpski to distribute new tracks. Check pronunciation with a Serbian speaker before marking newly synthesized entries as reviewed. [Text-to-speech API](https://docs.cloud.google.com/text-to-speech/docs/reference/rest/v1/text/synthesize)

Use `dialogues` in place of `all` to generate every Mile line in the dialogue catalog. To generate one line, pass its reply exercise ID, for example `exercise.dialogue.cafe.1`. Until a line has a bundled track, the speaker opens its Cyrillic text in Google Translate.

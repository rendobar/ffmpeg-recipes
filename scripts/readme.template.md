# FFmpeg cheat sheet: tested recipes

[![check](https://github.com/{{repo}}/actions/workflows/check.yml/badge.svg)](https://github.com/{{repo}}/actions/workflows/check.yml)

{{recipeCount}} FFmpeg recipes with {{commandCount}} tested commands for converting, compressing, cutting, captioning and mixing audio. Each command was run on real footage and is listed with what it produced, such as the file size, the run time and a VMAF quality score. A weekly CI job reruns them on the latest FFmpeg 8 and 9 builds. The test files are public, so you can run every command as written.

- **Find a command:** use the [cheat sheet](#cheat-sheet) below, or press Ctrl+F.
- **Fix an error:** [ERRORS.md](ERRORS.md) has FFmpeg error messages with their cause and fix.
- **Look up a flag:** [GLOSSARY.md](GLOSSARY.md) explains `-c copy`, `-crf`, `-ss`, `-map` and the other flags the recipes use.
- **Get a test file:** [SAMPLES.md](SAMPLES.md) lists {{sampleCount}} public sample videos, audio files, images and subtitles.
- **Use it with an LLM or agent:** [see below](#use-it-with-an-llm-or-agent).

## What a result looks like

Frames from two measured outputs. Each recipe's page on rendobar.com shows the rest.

{{pictures}}

## Contents

{{index}}

## Use it with an LLM or agent

- **Any chat or agent:** give it [`llms-full.txt`]({{raw}}/llms-full.txt): the cheat sheet, the glossary and the errors in one plain-text file, about 55 KB. Paste the text or give it the URL. [`llms.txt`]({{raw}}/llms.txt) links every recipe file with its variants and gotchas.
- **Claude Code:** install the skill as a plugin, and Claude reads the matching recipe before it writes an FFmpeg command.

  ```
  /plugin marketplace add {{repo}}
  /plugin install ffmpeg-recipes@rendobar
  ```

- **Other agents that read `SKILL.md` files:** copy [`skills/ffmpeg-recipes/`](skills/ffmpeg-recipes/) into the agent's skills folder.
- **Code:** [`recipes.json`](recipes.json) holds every recipe as data.

## Sample files

Public test files on `cdn.rendobar.com`. They need no account, so use them in your own commands, tests, tutorials and bug reports. FFmpeg reads a URL the same way as a local file:

```sh
ffmpeg -i https://cdn.rendobar.com/samples/sintel-720p-20s.mp4 -t 5 -c copy clip.mp4
```

{{samples}}

[SAMPLES.md](SAMPLES.md) lists all {{sampleCount}} files, grouped by recipe. The footage is Sintel by the Blender Foundation, CC BY 3.0, so keep that credit when you publish something made from these files.

## Cheat sheet

Each recipe starts with one `curl` call that downloads its test files. Run it in an empty folder, then run the commands there.

{{cheatsheet}}

## Run a command locally

1. Install FFmpeg 8.0 or newer with `ffmpeg` and `ffprobe` on your PATH. Check with `ffmpeg -version`.
2. Make an empty folder and run the recipe's `curl` call from the [cheat sheet](#cheat-sheet) in it. It downloads that recipe's test files, which are public and need no account.
3. Run the command in that folder. The output lands next to the inputs, under the name the command gives it.

The commands are written for a POSIX shell such as bash or zsh. FFmpeg asks before it overwrites a file, so add `-y` after `ffmpeg` to rerun a command in the same folder.

## Test

`node scripts/check.mjs` downloads each recipe's inputs into a temp folder, runs its answer commands in bash with your local `ffmpeg`, and fails if a command exits with an error or writes no output. Add `--all` to run the variants too, or name recipes to run only those: `node scripts/check.mjs trim-video crop-video`. It needs Node 22.18 or newer and bash. CI runs `--all` every Monday on FFmpeg 8.1 and 9.1.

## Run any of these as an API call

Rendobar runs the same FFmpeg command as a job. Send the command with the URLs of its inputs and the job returns a hosted output file. It needs a Rendobar API key in `RENDOBAR_API_KEY`.

{{api}}

More on the [FFmpeg API](https://rendobar.com/ffmpeg/).

## How this repo is built

`scripts/generate.mjs` builds this README, `SAMPLES.md`, the files under `recipes/`, `recipes.json`, `llms.txt`, `llms-full.txt` and `skills/ffmpeg-recipes/` from the recipe data behind [rendobar.com/ffmpeg/recipes](https://rendobar.com/ffmpeg/recipes/). `ERRORS.md` and `GLOSSARY.md` are written by hand, and so is the list of general-purpose samples in `scripts/samples.json`.

## Credits

The footage is [Sintel](https://durian.blender.org/) by the Blender Foundation, licensed CC BY 3.0. Each recipe notes how its clips were cut or changed for the test. The font in the text recipes is [Inter](https://rsms.me/inter/), under the SIL Open Font License.

## License

MIT for the commands, scripts and text. The footage keeps its CC BY 3.0 license and the font its SIL Open Font License.

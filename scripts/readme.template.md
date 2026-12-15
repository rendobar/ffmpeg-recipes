# FFmpeg cheat sheet: tested recipes

[![check](https://github.com/{{repo}}/actions/workflows/check.yml/badge.svg)](https://github.com/{{repo}}/actions/workflows/check.yml)

{{recipeCount}} FFmpeg recipes and {{commandCount}} commands for converting, compressing, cutting, captioning and mixing audio. Each command was run on real footage and is listed with what it produced, such as the file size, the run time and a VMAF quality score. A weekly CI job reruns the answers and variants on the latest FFmpeg 8 and 9 builds.

- **Find a command:** use the [cheat sheet](#cheat-sheet) below, or press Ctrl+F.
- **Fix an error:** [ERRORS.md](ERRORS.md) has FFmpeg error messages with their cause and fix.
- **Look up a flag:** [GLOSSARY.md](GLOSSARY.md) explains `-c copy`, `-crf`, `-ss`, `-map` and the other flags the recipes use.
- **Use it with an LLM or agent:** [see below](#use-it-with-an-llm-or-agent).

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

## Cheat sheet

{{cheatsheet}}

## Run a command locally

1. Install FFmpeg 8.0 or newer with `ffmpeg` and `ffprobe` on your PATH. Check with `ffmpeg -version`.
2. Open a recipe and download the files listed under **Inputs** into one folder. They are public URLs and need no account. Each recipe ends with a `curl` line that fetches all of them.
3. Run the command from that folder. The output lands next to the inputs, under the name the command gives it.

The commands are written for a POSIX shell such as bash or zsh. FFmpeg asks before it overwrites a file, so add `-y` after `ffmpeg` to rerun a command in the same folder.

## Test

`node scripts/check.mjs` downloads each recipe's inputs into a temp folder, runs its answer commands in bash with your local `ffmpeg`, and fails if a command exits with an error or writes no output. Add `--all` to run the variants too, or name recipes to run only those: `node scripts/check.mjs trim-video crop-video`. It needs Node 22.18 or newer and bash. CI runs `--all` every Monday on FFmpeg 8.1 and 9.1. Commands with known-broken inputs are listed in `SKIP` at the top of the script and printed with the reason.

## Run any of these as an API call

Rendobar runs the same FFmpeg command as a job. Send the command with the URLs of its inputs and the job returns a hosted output file. It needs a Rendobar API key in `RENDOBAR_API_KEY`.

{{api}}

More on the [FFmpeg API](https://rendobar.com/ffmpeg/).

## How this repo is built

`scripts/generate.mjs` builds this README, the files under `recipes/`, `recipes.json`, `llms.txt`, `llms-full.txt` and `skills/ffmpeg-recipes/` from the recipe data behind [rendobar.com/ffmpeg/recipes](https://rendobar.com/ffmpeg/recipes/). `ERRORS.md` and `GLOSSARY.md` are written by hand.

## Credits

The footage is [Sintel](https://durian.blender.org/) by the Blender Foundation, licensed CC BY 3.0. Each recipe notes how its clips were cut or changed for the test.

## License

MIT for the commands, scripts and text. The footage keeps its CC BY 3.0 license.

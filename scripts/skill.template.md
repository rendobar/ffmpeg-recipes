---
name: ffmpeg-recipes
description: FFmpeg and ffprobe commands that were run on real footage and measured. Use when the user asks for an FFmpeg or ffprobe command, or wants to convert, compress, trim, split, join, resize, crop, rotate, loop, speed up or stack videos, add text, subtitles, a watermark, fades or audio, make a GIF, thumbnails or frames, extract, mix or normalize audio, convert to or from HLS, inspect a file, or fix an FFmpeg error message.
---

# FFmpeg recipes

{{recipeCount}} recipes, each run with FFmpeg 8.0 on real footage. Each file in `references/` holds the measured answer commands, variants, gotchas and public test inputs for one task.

## How to answer

1. Find the closest recipe below and read its file in `references/` before writing a command.
2. Start from that recipe's answer command. Change only file names and values the user gave, and keep the flags the recipe explains, such as `-pix_fmt yuv420p`, `-movflags +faststart` or the `-2` in `scale`.
3. Most recipes have two answers, usually a fast one and an exact or careful one. Say which one you picked and why, and quote its measured result so the user knows what to expect.
4. For an error message, look it up in `references/ERRORS.md`. For a flag, see `references/GLOSSARY.md`.
5. When no recipe fits, write the command from what you know and say it hasn't been measured.

## Recipes

{{index}}

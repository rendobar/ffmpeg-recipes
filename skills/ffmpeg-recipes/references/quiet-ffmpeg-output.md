# Make FFmpeg output quieter

Put `-loglevel error` before the input. A command that works then prints nothing, and one that fails still prints why. FFmpeg writes its log to stderr, so the flag changes what you see and leaves the output file as it was. Every command below ran on the same 10-second clip.

Measured 2026-12-24. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### Silent: Print nothing unless something goes wrong <a id="task-error"></a>

Scripts and jobs. Success prints nothing and a failure prints its error.

```sh
ffmpeg -loglevel error -i in.mp4 -c:v libx264 -crf 23 -c:a copy out.mp4
```

**Result:** Nothing on stderr, 0 bytes, and exit code 0. The output file is the same size as the one the default command wrote. _(re-encode, 1.0 s, 1.7 MB, 10 s long)_

- stderr: 0 bytes

### Progress only: Print only the progress line <a id="task-progress-only"></a>

You want to watch a long encode and nothing else.

```sh
ffmpeg -loglevel error -stats -i in.mp4 -c:v libx264 -crf 23 -c:a copy out.mp4
```

**Result:** 237 bytes on stderr: one running update and the final progress line, and nothing else. The running update ends in a carriage return, so on a terminal the next one overwrites it. _(re-encode, 1.0 s, 1.7 MB, 10 s long)_

- stderr: 237 bytes

## Variants

### Print the default log, for comparison <a id="task-default"></a>

```sh
ffmpeg -i in.mp4 -c:v libx264 -crf 23 -c:a copy out.mp4
```

**Result:** 6503 bytes on stderr in 67 lines: the version and build banner, the input's streams, the encoder's settings, the progress line and a block of encoder statistics at the end. _(re-encode, 1.1 s, 1.7 MB, 10 s long)_

### Hide the version and build banner <a id="task-banner"></a>

```sh
ffmpeg -hide_banner -i in.mp4 -c:v libx264 -crf 23 -c:a copy out.mp4
```

**Result:** 4092 bytes in 57 lines. The version, build, configuration and library lines are gone. The input description, the encoder lines and the progress line stay. _(re-encode, 1.1 s, 1.7 MB, 10 s long)_

### Hide the banner and the running progress updates <a id="task-banner-nostats"></a>

```sh
ffmpeg -hide_banner -nostats -i in.mp4 -c:v libx264 -crf 23 -c:a copy out.mp4
```

**Result:** 3974 bytes in 57 lines. The updates printed during the encode are gone, but the final progress line, the input description and every encoder line remain. _(re-encode, 1.0 s, 1.7 MB, 10 s long)_

### Add -nostats to -loglevel error <a id="task-error-nostats"></a>

```sh
ffmpeg -loglevel error -nostats -i in.mp4 -c:v libx264 -crf 23 -c:a copy out.mp4
```

**Result:** 0 bytes, the same as `-loglevel error` alone. On this build `-nostats` adds nothing at that level. _(re-encode, 987 ms, 1.7 MB, 10 s long)_

### Print warnings and errors only <a id="task-warning"></a>

```sh
ffmpeg -loglevel warning -i in.mp4 -c:v libx264 -crf 23 -c:a copy out.mp4
```

**Result:** 0 bytes. This clip raises no warning, so it looks the same as `error`. The Opus gotcha below shows what `warning` adds. _(re-encode, 1.1 s, 1.7 MB, 10 s long)_

### Print nothing at all <a id="task-quiet"></a>

```sh
ffmpeg -loglevel quiet -i in.mp4 -c:v libx264 -crf 23 -c:a copy out.mp4
```

**Result:** 0 bytes and exit code 0, the same as `error` on a command that works. The difference shows when a command fails, below. _(re-encode, 1.0 s, 1.7 MB, 10 s long)_

## Gotchas

### Do I need -nostats with -loglevel error? <a id="nostats"></a>

Not on this build. With and without `-nostats`, stderr was empty at `-loglevel error`:

```sh
ffmpeg -loglevel error -nostats -i in.mp4 -c:v libx264 -crf 23 -c:a copy out.mp4
```

**Result:** 0 bytes. Without `-nostats` it was also 0 bytes.

At the default level the flag removes the progress updates printed during the encode, though the final progress line stays. `-hide_banner` alone left 4092 bytes in 57 lines, and adding `-nostats` left 3974 bytes in the same 57 lines.

To keep the progress line while everything else stays quiet, add `-stats`:

```sh
ffmpeg -loglevel error -stats -i in.mp4 -c:v libx264 -crf 23 -c:a copy out.mp4
```

**Result:** 237 bytes: one running update and the final progress line, and nothing else.

Only the pinned build n9.0.2-62-gac1c6e003f was run. To check your own build, run the same command with `2> log.txt` and look at the size of the file.

### Does -loglevel quiet hide errors? <a id="failures"></a>

Yes, and the exit code is then the only sign. Scaling the clip to 641 pixels wide gives libx264 an odd width, which it refuses:

```sh
ffmpeg -i in.mp4 -vf scale=641:-2 -c:v libx264 -c:a copy out.mp4
```

**Result:** Exit code 187 and 4332 bytes of log in 39 lines.

```sh
ffmpeg -loglevel error -i in.mp4 -vf scale=641:-2 -c:v libx264 -c:a copy out.mp4
```

**Result:** Exit code 187 and 954 bytes in 9 lines. The first line, from libx264, reads `width not divisible by 2 (641x274)` and names the cause.

```sh
ffmpeg -loglevel quiet -i in.mp4 -vf scale=641:-2 -c:v libx264 -c:a copy out.mp4
```

**Result:** Exit code 187 and 0 bytes. Nothing says why it failed.

Use `-loglevel error` in scripts so a failure explains itself, and read the exit code either way. [The ffprobe recipe](get-video-info.md) measures the same trade-off for `-v quiet` and `-v error`.

### What does -loglevel error leave out? <a id="warnings"></a>

Warnings. Writing the audio as Opus without a bitrate is allowed, and FFmpeg says what it chose:

```sh
ffmpeg -loglevel warning -i in.mp4 -c:v copy -c:a libopus out.mp4
```

**Result:** 69 bytes in one line from libopus, which ends `No bit rate set. Defaulting to 96000 bps.` The output was 3044220 bytes.

```sh
ffmpeg -loglevel error -i in.mp4 -c:v copy -c:a libopus out.mp4
```

**Result:** 0 bytes, and a file of the same size, 3044220 bytes. The one line that told you the bitrate is gone.

If a script should notice a default being applied, use `-loglevel warning`. At the default level the same command printed 4227 bytes.

### Does a quieter log make FFmpeg faster? <a id="speed"></a>

These runs do not show it. The eight encoding rows on this page took between 987 and 1121 ms, best of three, and the default log was the slowest. One clip on one machine cannot say whether that gap is the flags or the machine, so the page makes no speed claim.

## Inputs

Public files, no account needed. Download them into one folder and run the commands there.

- [`in.mp4`](https://cdn.rendobar.com/examples/crop-video/in.mp4): 10 s of Sintel, 1280x546, 24 fps, H.264 and AAC.

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/crop-video/in.mp4
```

## See the output

The pictures of each output are on the full page: [https://rendobar.com/ffmpeg/recipes/quiet-ffmpeg-output/](https://rendobar.com/ffmpeg/recipes/quiet-ffmpeg-output/)

## Related

- [FFprobe commands for video info, streams and JSON](get-video-info.md)
- [Check a video file for corruption with FFmpeg](check-video-corruption.md)
- [Compress a video with FFmpeg](compress-video.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0.

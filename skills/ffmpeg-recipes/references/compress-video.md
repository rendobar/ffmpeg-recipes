# Compress a video with FFmpeg

Re-encode with `-crf 28`. Higher CRF means a smaller file and a softer picture, and on the test clip 28 cut the size to a third. When the file has to fit a limit, work out a bitrate from the size and the duration and encode in two passes.

Measured 2026-11-15. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### Smaller: Compress a video, keep it watchable <a id="task-crf"></a>

You want a smaller file and the exact size does not matter.

```sh
ffmpeg -i in.mp4 -c:v libx264 -crf 28 -c:a copy out.mp4
```

**Result:** 34.6 MB down to 11.9 MB, a third of the size. VMAF 93.5 against the input. Audio copied as it was. _(re-encode, 6.8 s, 11.9 MB, 40 s long)_

- Size: 34% of the input
- VMAF: 93.5

### Target size: Compress to under 8 MB <a id="task-target-size"></a>

The file has to fit an upload or attachment limit.

```sh
ffmpeg -y -i in.mp4 -c:v libx264 -b:v 1424k -pass 1 -an -f null - && ffmpeg -y -i in.mp4 -c:v libx264 -b:v 1424k -pass 2 -c:a aac -b:a 128k out.mp4
```

**Result:** 7.91 MB, under the 8 MB line. VMAF 89.7. The bitrate is 8 MB over 40 s, cut by 3%, minus 128k for audio. _(re-encode, 7.8 s, 7.9 MB, 40 s long)_

- Target: 8 MB, landed 7.91 MB
- VMAF: 89.7

## Variants

### Compress with little visible loss <a id="task-crf-23"></a>

```sh
ffmpeg -i in.mp4 -c:v libx264 -crf 23 -c:a copy out.mp4
```

**Result:** 21.5 MB, 62% of the input. VMAF 97.7. CRF 23 is libx264's default when you give no `-crf`. _(re-encode, 7.8 s, 21.5 MB, 40 s long)_

### Compress to under 25 MB <a id="task-under-25mb"></a>

```sh
ffmpeg -y -i in.mp4 -c:v libx264 -b:v 4722k -pass 1 -an -f null - && ffmpeg -y -i in.mp4 -c:v libx264 -b:v 4722k -pass 2 -c:a aac -b:a 128k out.mp4
```

**Result:** 24.5 MB, VMAF 98.4. Same math as the 8 MB command. 25 MB over 40 s, cut by 3%, minus 128k. _(re-encode, 9.8 s, 24.5 MB, 40 s long)_

### Compress smaller with H.265 <a id="task-hevc"></a>

```sh
ffmpeg -i in.mp4 -c:v libx265 -crf 28 -tag:v hvc1 -c:a copy out.mp4
```

**Result:** 9.2 MB at VMAF 94.3. Smaller than H.264 CRF 28 and scored higher. `-tag:v hvc1` writes the `hvc1` tag ([why it matters](encode-h264.md#hvc1)). Without it FFmpeg 8.0 wrote `hev1`. _(re-encode, 13.8 s, 9.2 MB, 40 s long)_

### Downscale to 1280 and compress <a id="task-downscale"></a>

```sh
ffmpeg -i in.mp4 -vf scale=1280:-2 -c:v libx264 -crf 28 -c:a copy out.mp4
```

**Result:** 1280x546, 5.9 MB. VMAF 83.7 measured at 1920, close to CRF 33 at full size (6.9 MB, VMAF 84.3). _(re-encode, 3.6 s, 5.9 MB, 40 s long)_

### Make it tiny, under 3 MB <a id="task-under-3mb"></a>

```sh
ffmpeg -y -i in.mp4 -vf scale=854:-2 -c:v libx264 -b:v 400k -pass 1 -an -f null - && ffmpeg -y -i in.mp4 -vf scale=854:-2 -c:v libx264 -b:v 400k -pass 2 -c:a aac -b:a 96k out.mp4
```

**Result:** 854x364, 2.5 MB, VMAF 66.5. At this size, fewer pixels look better than more. Compare the last two pictures above. _(re-encode, 3.4 s, 2.5 MB, 40 s long)_

## Gotchas

### Which CRF should I use? <a id="which-crf"></a>

Each step of 5 on the CRF scale cut the file by 40% to 45% on the test clip. Same input, `-preset medium`, scored against the input:

- **CRF 18:** 35.8 MB, VMAF 99.3. Bigger than the 34.6 MB input.
- **CRF 23:** 21.5 MB, VMAF 97.7.
- **CRF 28:** 11.9 MB, VMAF 93.5.
- **CRF 33:** 6.9 MB, VMAF 84.3.

CRF 18 is often called visually lossless. On a file that is already compressed it buys nothing. It came out bigger than the input and still scored below 100, because a re-encode can only lose quality.

Start at 23. Move to 28 if the file is still too big, and stop before 33, where VMAF fell below 85.

[How much each CRF step saves](https://rendobar.com/blog/ffmpeg-crf-measured/) runs CRF 18 to 32 on a second clip and times each encode.

### How do I compress to a specific file size? <a id="target-size"></a>

CRF cannot promise a size, so give the encoder a bitrate instead. Get the duration first:

```sh
ffprobe -v error -show_entries format=duration -of csv=p=0 in.mp4
```

**Result:** 40.000000

Then take the target in kilobits, divide by the seconds and subtract the audio bitrate. 8 MB is 64,000 kilobits. 64,000 / 40 = 1600k in total, minus 128k audio leaves 1472k for video.

That exact figure missed. Both encoders overshot their average a little:

```sh
ffmpeg -y -i in.mp4 -c:v libx264 -b:v 1472k -pass 1 -an -f null - && ffmpeg -y -i in.mp4 -c:v libx264 -b:v 1472k -pass 2 -c:a aac -b:a 128k out.mp4
```

**Result:** 8,154,523 bytes, 1.9% over 8 MB. Video came out at 1495k and AAC at 130k. With 3% taken off the total (1424k video) the file was 7,912,998 bytes, under the line.

The first pass reads the whole clip so the second can spend bits where the picture needs them. `-f null -` throws the first pass away without a platform path like `/dev/null` or `NUL`.

Two-pass hits the size and says nothing about how the file looks. [Hitting a target file size with a quality floor](https://rendobar.com/blog/compress-video-target-size/) walks through a CRF search that keeps the size and scores each candidate with VMAF.

### Does a slower preset make a smaller file? <a id="preset"></a>

At the same CRF the presets do not give the same quality, so compare size and score together. CRF 23 on the test clip:

- **ultrafast:** 64.0 MB, VMAF 97.1. Almost twice the input.
- **veryfast:** 17.8 MB, VMAF 94.6. Smaller, but it scored lower, so the saving came from quality.
- **medium** (the default): 21.5 MB, VMAF 97.7.
- **slow:** 21.0 MB, VMAF 97.7.
- **veryslow:** 19.9 MB, VMAF 97.7. 7% smaller than medium at the same score.

Slower presets bought a few percent at equal quality and took much longer. `ultrafast` made the biggest file of all, so never use it to make a file smaller.

[All nine x264 presets at CRF 23](https://rendobar.com/blog/x264-presets-measured/) shows the same ultrafast cliff on a second clip, and that the middle presets do not shrink in order of effort.

### Should I lower the resolution to hit a size? <a id="resolution"></a>

Only when the budget is tight. At 1472k, about the 8 MB target, full 1920 width scored VMAF 90.2 and the same bitrate at 1280 wide scored 89.2, both scaled back to 1920 to compare. The full-size picture won.

At 400k it flipped. Full width scored 55.1 and broke into blocks, 1280 wide scored 65.0, and 854 wide scored 66.5. On this clip the switch came somewhere between 2.6 MB and 8 MB for 40 s. For a small target, encode both sizes and compare.

## Inputs

Public files, no account needed. Download them into one folder and run the commands there.

- [`in.mp4`](https://cdn.rendobar.com/examples/compress-video/in.mp4): 40 s of Sintel, 1920x818, 24 fps, H.264 and AAC, 34.6 MB.

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/compress-video/in.mp4
```

## See the output

The pictures of each output are on the full page: [https://rendobar.com/ffmpeg/recipes/compress-video/](https://rendobar.com/ffmpeg/recipes/compress-video/)

## Related

- [Resize a video with FFmpeg](resize-video.md)
- [Encode H.264 and H.265 with FFmpeg](encode-h264.md)
- [Make an MP4 that plays everywhere with FFmpeg](web-playable-mp4.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0.

# Encode H.264 and H.265 with FFmpeg

For H.264, run `ffmpeg -i in.mp4 -c:v libx264 -crf 23 -c:a copy out.mp4`. CRF sets the quality: lower is better and bigger, and each step of 5 changed the size by 39 to 45% on our clip. For H.265 use `libx265`, whose default is CRF 28, and add `-tag:v hvc1` so Apple players accept the file.

Measured 2026-11-15. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### H.264: Encode to H.264 at good quality <a id="task-h264"></a>

Plays on every device. CRF 23 and the default `medium` preset are a sound start.

```sh
ffmpeg -i in.mp4 -c:v libx264 -crf 23 -c:a copy out.mp4
```

**Result:** VMAF 97.6, SSIM 0.981. 8.7 MB for 30 s of 1280x546, about a third of the CRF 14 input. _(re-encode, 3.0 s, 8.7 MB, 30 s long)_

- VMAF: 97.6
- Profile: High, yuv420p

### H.265: Encode to H.265 (HEVC) that plays on Apple devices <a id="task-h265"></a>

Less than half the size of H.264 CRF 23, with a small quality loss. Slower to encode.

```sh
ffmpeg -i in.mp4 -c:v libx265 -crf 28 -tag:v hvc1 -c:a copy out.mp4
```

**Result:** VMAF 94.9 at 4.1 MB. The video track is tagged `hvc1`. Without the flag it is `hev1`. _(re-encode, 6.3 s, 4.1 MB, 30 s long)_

- VMAF: 94.9
- Tag: hvc1

## Variants

### Encode at high quality (CRF 18) <a id="task-crf18"></a>

```sh
ffmpeg -i in.mp4 -c:v libx264 -crf 18 -c:a copy out.mp4
```

**Result:** VMAF 99.1, SSIM 0.990. 1.8x the size of CRF 23. _(re-encode, 3.4 s, 16.1 MB, 30 s long)_

### Encode smaller (CRF 28) <a id="task-crf28"></a>

```sh
ffmpeg -i in.mp4 -c:v libx264 -crf 28 -c:a copy out.mp4
```

**Result:** VMAF 93.8, SSIM 0.965. 43% smaller than CRF 23. _(re-encode, 2.5 s, 5.0 MB, 30 s long)_

### Same quality, smaller file (slower preset) <a id="task-veryslow"></a>

```sh
ffmpeg -i in.mp4 -c:v libx264 -crf 23 -preset veryslow -c:a copy out.mp4
```

**Result:** VMAF 97.7 against 97.6 for `medium`, in a file 9.6% smaller. _(re-encode, 15.4 s, 7.9 MB, 30 s long)_

### Encode as fast as possible <a id="task-ultrafast"></a>

```sh
ffmpeg -i in.mp4 -c:v libx264 -crf 23 -preset ultrafast -c:a copy out.mp4
```

**Result:** VMAF 97.7, but 24.5 MB: 2.8x the `medium` file for the same quality. _(re-encode, 713 ms, 24.5 MB, 30 s long)_

### Put a keyframe exactly every 2 seconds <a id="task-keyframes"></a>

```sh
ffmpeg -i in.mp4 -c:v libx264 -crf 23 -g 48 -sc_threshold 0 -c:a copy out.mp4
```

**Result:** 15 keyframes at 0, 2, 4 ... 28 s and no others. `-g` counts frames, so 48 is 2 s at 24 fps. _(re-encode, 3.0 s, 9.4 MB, 30 s long)_

### Cap the bitrate for streaming <a id="task-maxrate"></a>

```sh
ffmpeg -i in.mp4 -c:v libx264 -crf 23 -maxrate 2M -bufsize 4M -c:a copy out.mp4
```

**Result:** The busiest second of video holds 3.5 Mb, against 7.8 Mb without the cap. VMAF 96.4, down from 97.6. _(re-encode, 2.9 s, 6.6 MB, 30 s long)_

## Gotchas

### Which CRF should I use? <a id="which-crf"></a>

Start at 23, the libx264 default, and move in steps of 2 or 3. On the test clip, with the default preset:

- **CRF 18:** 16.1 MB, VMAF 99.1. For a master or a file you will edit again.
- **CRF 23:** 8.7 MB, VMAF 97.6. The general-purpose setting.
- **CRF 28:** 5.0 MB, VMAF 93.8. Detail starts to go in textured areas.
- **CRF 33:** 3.0 MB, VMAF 84.6. The texture loss shows without zooming in.

libx265 uses a different scale. Its default CRF 28 gave 4.1 MB at VMAF 94.9, smaller and better than libx264 at the same number. Do not carry a CRF value from one encoder to the other.

### Does a slower preset give better quality? <a id="presets"></a>

At the same CRF, a slower preset mostly gives a smaller file at the same quality. `veryslow` scored VMAF 97.7 against 97.6 for `medium`, in a 9.6% smaller file. `ultrafast` also scored 97.7 but needed 2.8x the bytes.

CRF is not exactly the same quality across presets, though:

```sh
ffmpeg -i in.mp4 -c:v libx264 -crf 23 -preset veryfast -c:a copy out.mp4
```

**Result:** 7.5 MB, 15% smaller than `medium`, at VMAF 95.2 instead of 97.6. The file is smaller because it is worse.

Compare presets by a quality metric, not by size at one CRF. Pick the slowest preset your time budget allows, then set CRF for the size you want.

### Why won't my H.265 MP4 play in QuickTime or on an iPhone? <a id="hvc1"></a>

Check the codec tag. libx265 in MP4 is tagged `hev1` by default. The FFmpeg change that added the `hvc1` option says QuickTime requires `hvc1`. The two files we encoded differ only in that tag: same size, same video MD5.

Fixing an existing file does not need a re-encode:

```sh
ffmpeg -i hev1.mp4 -c copy -tag:v hvc1 out.mp4
```

**Result:** Run on the `hev1` file, it wrote the `hvc1` version in a copy. The video packets hash the same before and after.

### Why does -g 48 not give a keyframe every 2 seconds? <a id="gop"></a>

`-g` is the longest allowed gap, not a fixed interval. libx264 still adds a keyframe at each scene cut. On the test clip `-g 48` gave 20 keyframes, and 9 of them fell between the 2 s marks, because each scene cut restarts the count.

Add `-sc_threshold 0` to turn scene-cut keyframes off. That gave exactly 15, every 2.000 s, which is what HLS and DASH segmenters need. The cost: 9.4 MB instead of 8.7 MB at the same CRF.

[What a short keyframe interval costs](https://rendobar.com/blog/ffmpeg-keyframe-interval-cost/) measures the bytes each shorter GOP adds and the flags that keep HLS segments aligned.

## Inputs

Public files, no account needed. Download them into one folder and run the commands there.

- [`in.mp4`](https://cdn.rendobar.com/examples/encode-h264/in.mp4): 30 s of Sintel, 1280x546, 24 fps, H.264 at CRF 14 (26.4 MB), AAC stereo.

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/encode-h264/in.mp4
```

## See the output

The pictures of each output are on the full page: [https://rendobar.com/ffmpeg/recipes/encode-h264/](https://rendobar.com/ffmpeg/recipes/encode-h264/)

## Related

- [Compress a video with FFmpeg](compress-video.md)
- [Convert video to WebM with FFmpeg](convert-to-webm.md)
- [Make an MP4 that plays everywhere with FFmpeg](web-playable-mp4.md)
- [Convert MOV, MKV, WebM or AVI to MP4 with FFmpeg](convert-to-mp4.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0. Cut to 30 s and scaled to 1280x546 by us.

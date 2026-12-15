# Resize a video with FFmpeg

Use `-vf scale=1280:-2`. FFmpeg sets the width to 1280 and picks the height that keeps the shape, rounded to an even number so H.264 accepts it. For an exact frame size like 1280x720, scale to fit inside it and pad the rest with black.

Measured 2026-11-15. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### Keep shape: Resize to 1280 wide, keep the shape <a id="task-keep-aspect"></a>

You want a smaller (or larger) copy and the height can be whatever fits.

```sh
ffmpeg -i in.mp4 -vf scale=1280:-2 -c:a copy out.mp4
```

**Result:** 1280x546. The exact height would be 545.33, and `-2` rounds it to the nearest even number. Audio copied untouched. _(re-encode, 1.2 s, 3.7 MB, 10 s long)_

- Size out: 1280x546
- Shape: 2.35:1, same as the input

### Exact box: Resize into exactly 1280x720 with black bars <a id="task-fixed-box"></a>

The player, platform or template needs one exact frame size.

```sh
ffmpeg -i in.mp4 -vf "scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2" -c:a copy out.mp4
```

**Result:** 1280x720. The picture is 1280x545 in the middle, with black bars above and below. Nothing stretched, nothing cut. _(re-encode, 1.2 s, 3.5 MB, 10 s long)_

- Size out: 1280x720
- Picture: 1280x545, bars top and bottom

## Variants

### Resize to 720 high, keep the shape <a id="task-by-height"></a>

```sh
ffmpeg -i in.mp4 -vf scale=-2:720 -c:a copy out.mp4
```

**Result:** 1690x720. Put `-2` on the side you do not care about. _(re-encode, 1.7 s, 6.0 MB, 10 s long)_

### Make it half the size <a id="task-half"></a>

```sh
ffmpeg -i in.mp4 -vf scale=iw/2:-2 -c:a copy out.mp4
```

**Result:** 960x410. `iw/2:ih/2` would ask for 960x409 and fail, because 818 / 2 is odd. _(re-encode, 752 ms, 2.0 MB, 10 s long)_

### Fill 1280x720 and crop the overflow <a id="task-fill"></a>

```sh
ffmpeg -i in.mp4 -vf "scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720" -c:a copy out.mp4
```

**Result:** 1280x720, no bars. The picture scales to 1690x720 and loses 205 px on each side. _(re-encode, 1.4 s, 4.4 MB, 10 s long)_

### Fit inside 1280x720 without bars <a id="task-fit"></a>

```sh
ffmpeg -i in.mp4 -vf scale=1280:720:force_original_aspect_ratio=decrease:force_divisible_by=2 -c:a copy out.mp4
```

**Result:** 1280x546, byte for byte the same file as `scale=1280:-2`. Without `force_divisible_by=2` it asks for 1280x545 and libx264 refuses. _(re-encode, 1.2 s, 3.7 MB, 10 s long)_

### Shrink only if wider than 1280 <a id="task-no-upscale"></a>

```sh
ffmpeg -i in.mp4 -vf "scale='min(1280,iw)':-2" -c:a copy out.mp4
```

**Result:** 1280x546 from the 1920 input. With `min(2560,iw)` the same command left it at 1920x818, so small videos are never blown up. _(re-encode, 1.2 s, 3.7 MB, 10 s long)_

### Resize with a sharper scaler <a id="task-lanczos"></a>

```sh
ffmpeg -i in.mp4 -vf scale=1280:-2:flags=lanczos -c:a copy out.mp4
```

**Result:** 1280x546, 2.1% bigger than the default bicubic at the same CRF, with slightly sharper edges in the 4x zoom. _(re-encode, 1.2 s, 3.8 MB, 10 s long)_

## Gotchas

### Why do I get "height not divisible by 2"? <a id="divisible-by-2"></a>

H.264 and HEVC store colour at half resolution in both directions, so they need even widths and heights. `-1` keeps the shape exactly and does not round to an even number:

```sh
ffmpeg -i in.mp4 -vf scale=1280:-1 out.mp4
```

**Result:** Fails: `[libx264] height not divisible by 2 (1280x545)`, then `Conversion failed!`. libx265 fails the same way with its own message. A WebM with VP9 accepted the odd height.

Use `-2` instead of `-1`. It keeps the shape and rounds to the nearest even number: 545.33 became 546. Any `-n` works the same way, so `-4` or `-16` gives a height divisible by 4 or 16.

When you size with `force_original_aspect_ratio`, there is no `-2` to write. Add `force_divisible_by=2` to the same filter.

### Why does my 1280x720 video still play wide? <a id="sar"></a>

Because `scale` protects the shape on its own. With both sizes forced, it writes a pixel aspect ratio that makes players show the old shape again:

```sh
ffmpeg -i in.mp4 -vf scale=1280:720 out.mp4
```

**Result:** 1280x720 stored, with a sample aspect ratio of 540:409. Chrome reported the video as 1690x720 and drew it 2.35:1, not 16:9.

Tools that ignore the pixel aspect ratio show the same file squeezed. If you really want 1280x720 square pixels, add `setsar=1` and accept the distortion in the proof above. If you want it to look right, use the box or fill command.

### Which scaling algorithm should I use? <a id="flags"></a>

The default is bicubic. `flags=lanczos` keeps a little more fine detail when you shrink, which the 4x crops above show on the lashes and hair. It cost 2.1% more bytes at the same CRF on this clip, so for footage people watch closely it is worth adding.

[lanczos vs bicubic and the other scaling flags](https://rendobar.com/blog/ffmpeg-scaling-flags-measured/) compares their file size and encode time on a 720p to 480p downscale.

## Inputs

Public files, no account needed. Download them into one folder and run the commands there.

- [`in.mp4`](https://cdn.rendobar.com/examples/resize-video/in.mp4): 10 s of Sintel, 1920x818, 24 fps, H.264 and AAC.

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/resize-video/in.mp4
```

## See the output

The pictures of each output are on the full page: [https://rendobar.com/ffmpeg/recipes/resize-video/](https://rendobar.com/ffmpeg/recipes/resize-video/)

## Related

- [Crop a video with FFmpeg](crop-video.md)
- [Compress a video with FFmpeg](compress-video.md)
- [Rotate a video with FFmpeg](rotate-video.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0.

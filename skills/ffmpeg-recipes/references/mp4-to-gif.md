# Convert MP4 to GIF with FFmpeg

Cut the clip with `-ss` and `-t`, lower the frame rate and width, and build a palette from the clip itself with `palettegen` and `paletteuse` in one command. Every GIF below is the real file these commands wrote from the same 3 seconds of video.

Measured 2026-11-15. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### Best quality: Convert 3 seconds of video to a high quality GIF <a id="task-palette"></a>

The default choice. A palette made from your clip, error-diffusion dithering, no colour cast.

```sh
ffmpeg -ss 78 -t 3 -i in.mp4 -vf "fps=10,scale=480:-1:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse" out.gif
```

**Result:** 480x205, 30 frames, loops forever. A 256-colour palette built from this clip. _(re-encode, 799 ms, 2.6 MB, 3 s long)_

- Frames: 30 at 480x205
- Colours: 256 from the clip

### Smaller: Make the GIF smaller <a id="task-small"></a>

The file has a size limit. Fewer colours and ordered dithering compress better.

```sh
ffmpeg -ss 78 -t 3 -i in.mp4 -vf "fps=10,scale=480:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=64[p];[b][p]paletteuse=dither=bayer" out.gif
```

**Result:** Same size and frame rate, 64 colours, 35% smaller than the 256-colour GIF. A fine crosshatch shows in flat areas. _(re-encode, 516 ms, 1.7 MB, 3 s long)_

- Frames: 30 at 480x205
- Colours: 64

## Variants

### Make a smaller GIF, 320 wide <a id="task-width"></a>

```sh
ffmpeg -ss 78 -t 3 -i in.mp4 -vf "fps=10,scale=320:-1:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse" out.gif
```

**Result:** 320x137, 1.2 MB, 45% of the 480-wide file. Width is the biggest size lever you have. _(re-encode, 512 ms, 1.2 MB, 3 s long)_

### Make a smoother GIF, 20 fps <a id="task-smooth"></a>

```sh
ffmpeg -ss 78 -t 3 -i in.mp4 -vf "fps=20,scale=480:-1:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse" out.gif
```

**Result:** 60 frames, 5.2 MB. Twice the frames gave 1.96 times the file. _(re-encode, 1.2 s, 5.2 MB, 3 s long)_

### Make the GIF play once, no loop <a id="task-once"></a>

```sh
ffmpeg -ss 78 -t 3 -i in.mp4 -vf "fps=10,scale=480:-1:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse" -loop -1 out.gif
```

**Result:** The same frames without the looping block, 19 bytes smaller. Without that block a GIF plays once. _(re-encode, 781 ms, 2.6 MB, 3 s long)_

### Turn dithering off <a id="task-no-dither"></a>

```sh
ffmpeg -ss 78 -t 3 -i in.mp4 -vf "fps=10,scale=480:-1:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=none" out.gif
```

**Result:** 2.5 MB, 7% smaller than the default dithering, with no dither noise. Bottom right in the zoom above. _(re-encode, 595 ms, 2.5 MB, 3 s long)_

### Use ordered (Bayer) dithering <a id="task-bayer"></a>

```sh
ffmpeg -ss 78 -t 3 -i in.mp4 -vf "fps=10,scale=480:-1:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=bayer:bayer_scale=3" out.gif
```

**Result:** 2.5 MB. A regular pattern instead of noise, 5% smaller than the default dithering. _(re-encode, 598 ms, 2.5 MB, 3 s long)_

### Give every frame its own palette <a id="task-per-frame"></a>

```sh
ffmpeg -ss 78 -t 3 -i in.mp4 -vf "fps=10,scale=480:-1:flags=lanczos,split[a][b];[a]palettegen=stats_mode=single[p];[b][p]paletteuse=new=1" out.gif
```

**Result:** 2.6 MB, 2% smaller than one shared palette on this single shot. _(re-encode, 1.8 s, 2.6 MB, 3 s long)_

## Gotchas

### Why does my GIF look grainy or off-colour? <a id="no-palette"></a>

You converted without a palette. GIF holds 256 colours per frame, and without `palettegen` FFmpeg uses one fixed set for every video:

```sh
ffmpeg -ss 78 -t 3 -i in.mp4 -vf "fps=10,scale=480:-1" out.gif
```

**Result:** 1.4 MB, with a coloured crosshatch over skin and stone and a cast on the bright sky. Compare the first two GIFs above.

The palette version came out 1.9 times bigger, 2.6 MB, because its smoother dithering compresses worse. That is the price of the better picture. Cut the size with width, frame rate or `max_colors`, not by dropping the palette.

### Why is my GIF so big? <a id="size"></a>

GIF has no motion prediction. Each frame is a paletted picture squeezed with LZW. Converting with no options keeps the full size and frame rate:

```sh
ffmpeg -ss 78 -t 3 -i in.mp4 out.gif
```

**Result:** 22.2 MB for 3 seconds: 72 frames at 1280x546.

The same 3 seconds as an H.264 MP4 at 480 wide was 206 KB. The 480-wide palette GIF is 12.8 times that. What moved the size on this clip:

- **Width:** 640 wide 4.6 MB, 480 wide 2.6 MB, 320 wide 1.2 MB.
- **Frame rate:** 20 fps made the file 1.96 times the 10 fps one.
- **Colours:** `max_colors=64` took it to 1.8 MB, and 1.7 MB with `dither=bayer`.
- **Not much:** `stats_mode=diff` with `diff_mode=rectangle` made no difference here, 2.6 MB.

### How do I make a GIF loop, or play only once? <a id="loop"></a>

FFmpeg loops GIFs forever by default. It writes a NETSCAPE2.0 block into the file, which is what browsers read. `-loop -1` leaves the block out, so the GIF plays once and stops on its last frame.

`-loop` is an output option, so put it after the filters, right before the output name.

## Inputs

Public files, no account needed. Download them into one folder and run the commands there.

- [`in.mp4`](https://cdn.rendobar.com/examples/mp4-to-gif/in.mp4): 2 minutes of Sintel, 1280x546, 24 fps, H.264.

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/mp4-to-gif/in.mp4
```

## See the output

The pictures of each output are on the full page: [https://rendobar.com/ffmpeg/recipes/mp4-to-gif/](https://rendobar.com/ffmpeg/recipes/mp4-to-gif/)

## Related

- [Trim a video with FFmpeg](trim-video.md)
- [Extract frames from a video with FFmpeg](video-to-frames.md)
- [Resize a video with FFmpeg](resize-video.md)
- [Change video frame rate with FFmpeg](change-frame-rate.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0.

# Add a watermark to a video with FFmpeg

Feed the logo in as a second input and draw it with `overlay=W-w-24:H-h-24` for the bottom-right corner with a 24 px margin. Scale the logo first, and add `format=rgba,colorchannelmixer=aa=0.6` for 60% opacity. The video is re-encoded, so copy the audio with `-c:a copy`.

Measured 2026-11-15. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### Fixed size: Put a logo in the bottom-right corner <a id="task-corner"></a>

You know the video size and want the logo at an exact pixel size.

```sh
ffmpeg -i in.mp4 -i logo.png -filter_complex "[1:v]scale=96:-1[logo];[0:v][logo]overlay=W-w-24:H-h-24" -c:a copy out.mp4
```

**Result:** A 96x96 logo 24 px in from the right and bottom edges on all 720 frames. The audio is copied untouched. _(re-encode, 2.8 s, 8.7 MB, 30 s long)_

- Logo: 96x96, 24 px from the corner
- Audio: Copied, not re-encoded

### Relative size: Size the logo to the video and make it 60% opaque <a id="task-relative"></a>

Videos of different sizes go through the same command and the logo should keep its share of the frame.

```sh
ffmpeg -i in.mp4 -i logo.png -filter_complex "[1:v][0:v]scale=rw/10:-1,format=rgba,colorchannelmixer=aa=0.6[logo];[0:v][logo]overlay=W-w-24:H-h-24" -c:a copy out.mp4
```

**Result:** The logo is 128 px wide, a tenth of the 1280 px frame, at 60% opacity. The same command on a 3840x2160 video drew it 384 px wide. _(re-encode, 2.8 s, 8.8 MB, 30 s long)_

- Logo width: 10% of the video
- Opacity: 60%

## Variants

### Put a transparent watermark in the center <a id="task-center"></a>

```sh
ffmpeg -i in.mp4 -i logo.png -filter_complex "[1:v]scale=320:-1,format=rgba,colorchannelmixer=aa=0.3[logo];[0:v][logo]overlay=(W-w)/2:(H-h)/2" -c:a copy out.mp4
```

**Result:** A 320 px logo at 30% opacity in the middle of the frame for the whole 30 s. _(re-encode, 2.8 s, 8.7 MB, 30 s long)_

### Show the watermark only between two times <a id="task-time-range"></a>

```sh
ffmpeg -i in.mp4 -i logo.png -filter_complex "[1:v]scale=96:-1[logo];[0:v][logo]overlay=W-w-24:H-h-24:enable='between(t,5,15)'" -c:a copy out.mp4
```

**Result:** No logo at 4.9 s, logo at 5.0 s, gone again at 15.1 s. The rest of the frame is the same as the corner command. _(re-encode, 2.8 s, 8.7 MB, 30 s long)_

### Fade the watermark in and out <a id="task-fade-logo"></a>

```sh
ffmpeg -i in.mp4 -loop 1 -i logo.png -filter_complex "[1:v]scale=96:-1,format=rgba,fade=t=in:st=1:d=1:alpha=1,fade=t=out:st=27:d=1:alpha=1[logo];[0:v][logo]overlay=W-w-24:H-h-24:shortest=1" -c:a copy out.mp4
```

**Result:** No logo at 0.5 s, half visible at 1.5 s, solid from 2 s to 27 s, half at 27.5 s, gone at 28.5 s. 30.0 s long, 720 frames. _(re-encode, 2.9 s, 8.7 MB, 30 s long)_

### Watermark an image <a id="task-photo"></a>

```sh
ffmpeg -i photo.jpg -i logo.png -filter_complex "[1:v]scale=96:-1[logo];[0:v][logo]overlay=W-w-24:H-h-24" -q:v 2 out.jpg
```

**Result:** A 1280x546 JPEG with the logo in the corner. `-q:v 2` keeps it close to the input's 126 KB. _(re-encode, 82 ms, 126 KB)_

### Add a text watermark <a id="task-text"></a>

```sh
ffmpeg -i in.mp4 -vf "drawtext=fontfile=Inter.ttf:text='rendobar.com':fontsize=28:fontcolor=white@0.7:x=w-tw-24:y=h-th-24" -c:a copy out.mp4
```

**Result:** The text in the bottom-right corner at 70% opacity. `tw` and `th` are the text size. More text options on [Add text to a video](add-text-to-video.md). _(re-encode, 2.8 s, 8.7 MB, 30 s long)_

### Watermark without losing quality <a id="task-quality"></a>

```sh
ffmpeg -i in.mp4 -i logo.png -filter_complex "[1:v]scale=96:-1[logo];[0:v][logo]overlay=W-w-24:H-h-24" -c:v libx264 -crf 18 -preset slow -c:a copy out.mp4
```

**Result:** 13.7 MB against 8.7 MB for the default settings and 12.4 MB for the input. A lower `-crf` keeps more detail and makes a bigger file. _(re-encode, 5.3 s, 13.7 MB, 30 s long)_

## Gotchas

### Why does overlay fail with Invalid argument under -vf? <a id="vf-overlay"></a>

`-vf` builds a filter graph with one input, the video it is attached to, and `overlay` needs two. Adding `-i logo.png` does not help, because `-vf` cannot see the second input. Every image watermark on this page uses `-filter_complex` with `[0:v]` and `[1:v]` labels for that reason.

[Why FFmpeg overlay fails under -vf](https://rendobar.com/blog/ffmpeg-watermark-video/) traces the failed watermark jobs behind that error and when `drawtext` is the right fit for `-vf`.

### Why does FFmpeg never finish when I add -loop 1 to the logo? <a id="loop-never-ends"></a>

A PNG input is one frame. `overlay` repeats the last frame of the logo until the video ends, so a still logo needs no `-loop` at all. With `-loop 1` the logo becomes an endless stream and `overlay` keeps going after the video runs out:

```sh
ffmpeg -i in.mp4 -loop 1 -i logo.png -filter_complex "[1:v]scale=96:-1[logo];[0:v][logo]overlay=W-w-24:H-h-24" -c:a copy -t 45 out.mp4
```

**Result:** Capped with `-t 45`, the output held 45.0 s of video (1080 frames) for a 30 s input. The last 15 s are one frozen frame. Without the cap the run does not end.

You need `-loop 1` when the logo has to change over time, as in a fade. Then add `shortest=1` to `overlay` so it stops with the video. That command came out at 30.0 s and 720 frames.

### How do I make the watermark semi-transparent? <a id="opacity"></a>

Scale the alpha channel of the logo with `colorchannelmixer=aa=0.5` and put `format=rgba` in front of it. `format=rgba` makes sure there is an alpha channel to scale. A PNG with transparency already has one. A JPEG does not, and without `format=rgba` the `aa` setting is ignored: the logo came out fully opaque on a solid black square (left crop above).

`overlay=...:alpha=0.5` is not an opacity setting. FFmpeg 8.0 accepts it without a warning, and the frame came out identical to one without it.

A JPEG logo also has no transparent background. If the background is one flat colour, cut it out with `colorkey` before fading:

```sh
ffmpeg -i in.mp4 -i logo.jpg -filter_complex "[1:v]scale=192:-1,colorkey=black:0.2,colorchannelmixer=aa=0.5[logo];[0:v][logo]overlay=W-w-24:H-h-24" -c:a copy out.mp4
```

**Result:** The black square is gone and the mark is drawn at 50% opacity, the right crop above. 30.0 s, 720 frames.

### How do I scale the logo to the video size? Is scale2ref still the way? <a id="scale2ref"></a>

Give `scale` the video as a second input and use `rw` and `rh`, the width and height of that reference: `[1:v][0:v]scale=rw/10:-1[logo]`. The logo came out 128 px wide on the 1280 px clip and 384 px on a 3840x2160 frame, a tenth of the width both times.

The older `scale2ref` filter still runs on FFmpeg 8.0 but logs a warning:

```sh
ffmpeg -i in.mp4 -i logo.png -filter_complex "[1:v][0:v]scale2ref=w=iw/8:h=ow/mdar[logo][base];[base][logo]overlay=W-w-24:H-h-24" -c:a copy out.mp4
```

**Result:** scale2ref is deprecated, use scale=rw:rh instead

Watch for `scale=iw*0.1:-1` on the logo input. There `iw` is the width of the logo, not the video, so the size does not follow the video at all.

## Inputs

Public files, no account needed. Download them into one folder and run the commands there.

- [`in.mp4`](https://cdn.rendobar.com/examples/add-watermark/in.mp4): 30 seconds of Sintel, 1280x546, 24 fps, H.264 and AAC.
- [`logo.png`](https://cdn.rendobar.com/examples/add-watermark/logo.png): The Rendobar mark, white on transparent, 512x512 RGBA PNG.
- [`logo.jpg`](https://cdn.rendobar.com/examples/add-watermark/logo.jpg): The same mark on black, saved as JPEG, so it has no alpha channel.
- [`photo.jpg`](https://cdn.rendobar.com/examples/add-watermark/photo.jpg): One frame of the film, 1280x546 JPEG.
- [`Inter.ttf`](https://cdn.rendobar.com/examples/add-watermark/Inter.ttf): Inter, an open-licence font, for the text watermark.

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/add-watermark/in.mp4 \
  -o logo.png https://cdn.rendobar.com/examples/add-watermark/logo.png \
  -o logo.jpg https://cdn.rendobar.com/examples/add-watermark/logo.jpg \
  -o photo.jpg https://cdn.rendobar.com/examples/add-watermark/photo.jpg \
  -o Inter.ttf https://cdn.rendobar.com/examples/add-watermark/Inter.ttf
```

## See the output

The pictures of each output are on the full page: [https://rendobar.com/ffmpeg/recipes/add-watermark/](https://rendobar.com/ffmpeg/recipes/add-watermark/)

## Related

- [Add text to a video with FFmpeg](add-text-to-video.md)
- [Add subtitles to a video with FFmpeg](add-subtitles.md)
- [Resize a video with FFmpeg](resize-video.md)
- [Stack videos side by side with FFmpeg](stack-videos.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0.

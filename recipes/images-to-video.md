# Make a video from images with FFmpeg

Name your images `img001.png`, `img002.png` and so on, set how long each one shows with `-framerate`, and add `-pix_fmt yuv420p` so the video plays everywhere. For a different duration per image, list them in a concat file. Every command below ran on the same six stills, and the timelines show where each slide really starts.

Measured 2026-11-15. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### Sequence: Turn numbered images into a video, one second each <a id="task-sequence"></a>

Every image shows for the same time. Set it with -framerate: 1 is one second each, 1/2 is two.

```sh
ffmpeg -framerate 1 -i img%03d.png -c:v libx264 -r 30 -pix_fmt yuv420p out.mp4
```

**Result:** 6.000 s at 30 fps, 180 frames. The picture changes at exactly 1, 2, 3, 4 and 5 s. _(re-encode, 459 ms, 1.0 MB, 6 s long)_

- Slides change at: 1, 2, 3, 4, 5 s
- Frames: 180 at 30 fps

### Per image: Give each image its own duration <a id="task-durations"></a>

Each image needs its own duration. The concat list sets them, with one trick for the last image.

```sh
ffmpeg -f concat -i list.txt -vf fps=30 -c:v libx264 -pix_fmt yuv420p out.mp4
```

**Result:** 10.000 s. Slides change at exactly 3, 4, 6, 7 and 8 s, and the last one holds its full 2 s. _(re-encode, 688 ms, 1.1 MB, 10 s long)_

- Slides change at: 3, 4, 6, 7, 8 s
- Last slide: 8 to 10 s

## Variants

### Show each image for 2 seconds <a id="task-seconds-each"></a>

```sh
ffmpeg -framerate 1/2 -i img%03d.png -c:v libx264 -r 30 -pix_fmt yuv420p out.mp4
```

**Result:** 12.000 s, a new slide at 2, 4, 6, 8 and 10 s. `-framerate` is images per second, so `1/2` is one image every two seconds. _(re-encode, 626 ms, 1.1 MB, 12 s long)_

### Add music and stop when the images end <a id="task-music"></a>

```sh
ffmpeg -framerate 1/2 -i img%03d.png -i music.m4a -c:v libx264 -r 30 -pix_fmt yuv420p -c:a copy -shortest out.mp4
```

**Result:** Video and audio both 12.000 s. The music is 15 s, and `-shortest` cut it where the last slide ends. _(re-encode, 622 ms, 1.4 MB, 12 s long)_

### Start from a later image <a id="task-start-number"></a>

```sh
ffmpeg -framerate 1 -start_number 3 -i img%03d.png -c:v libx264 -r 30 -pix_fmt yuv420p out.mp4
```

**Result:** 4.000 s, `img003.png` to `img006.png`. Without `-start_number` FFmpeg looks for a first file numbered 0 to 4. _(re-encode, 342 ms, 684 KB, 4 s long)_

### Use images with an odd width or height <a id="task-odd-size"></a>

```sh
ffmpeg -framerate 1 -i odd%03d.png -c:v libx264 -r 30 -vf "pad=ceil(iw/2)*2:ceil(ih/2)*2" -pix_fmt yuv420p out.mp4
```

**Result:** 1279x545 stills in, 1280x546 video out. `pad` adds one black row and one black column. _(re-encode, 283 ms, 475 KB, 3 s long)_

## Gotchas

### Why won't my video play in a browser? <a id="wont-play"></a>

You left out `-pix_fmt yuv420p`. With PNG input, libx264 keeps the full colour detail of the images:

```sh
ffmpeg -framerate 1 -i img%03d.png -c:v libx264 out.mp4
```

**Result:** yuv444p, profile High 4:4:4 Predictive, 6 frames at 1 fps. Chrome rates that profile as not power efficient, which means software decoding. See [web-playable MP4](web-playable-mp4.md).

Add `-pix_fmt yuv420p` and the same stills give the High profile every player supports. Add `-r 30` too, so the file has a normal frame rate instead of one frame per second.

### Why is the last image too short with the concat demuxer? <a id="last-image"></a>

FFmpeg ignores the `duration` of the last entry. It holds the final picture for as long as the gap before it. This list asks for 3, 1, 2, 1, 1 and 2 s:

```sh
ffmpeg -f concat -i list-plain.txt -vf fps=30 -c:v libx264 -pix_fmt yuv420p out.mp4
```

**Result:** 9.000 s, not 10. The last still showed for 1 s, the same as the one before it. Changing the fifth still to 3 s made the last one 3 s too.

So list the last image twice. Give the first line half its time and leave the second without a duration, and the hold adds the other half. `list.txt` ends like this:

```sh
file 'img006.png'
duration 1
file 'img006.png'
```

**Result:** 10.000 s, the last still from 8 to 10 s.

Use `-vf fps=30`, not `-r 30`, with the concat demuxer. With `-r 30` every slide changed one frame early, at 2.967 s instead of 3.

### Why does -pattern_type glob fail? <a id="glob"></a>

Glob patterns need a function Windows does not have, so Windows builds of FFmpeg leave it out:

```sh
ffmpeg -framerate 1 -pattern_type glob -i "*.png" -c:v libx264 -r 30 -pix_fmt yuv420p out.mp4
```

**Result:** "Pattern type 'glob' was selected but globbing is not supported by this libavformat build". Nothing was written.

Number your files and use `img%03d.png`, which works on every build. On Linux and macOS glob works, but it sorts by name, so `img10.png` comes before `img2.png` unless the numbers are zero-padded.

### How do I fix "width not divisible by 2"? <a id="odd"></a>

H.264 with `yuv420p` needs even dimensions. The 1279x545 stills failed before a single frame was written:

```sh
ffmpeg -framerate 1 -i odd%03d.png -c:v libx264 -r 30 -pix_fmt yuv420p out.mp4
```

**Result:** "width not divisible by 2 (1279x545)" and "Conversion failed!".

Pad up to the next even size with `pad=ceil(iw/2)*2:ceil(ih/2)*2`, as in the task above. It keeps every pixel and adds at most one line of black, on the right and at the bottom.

## Inputs

Public files, no account needed. Download them into one folder and run the commands there.

- [`img001.png`](https://cdn.rendobar.com/examples/images-to-video/img001.png): Still from Sintel, 1280x546 PNG (img002.png to img006.png are five more). Read through `img%03d.png`, `list.txt`, `list-plain.txt`.
- [`img002.png`](https://cdn.rendobar.com/examples/images-to-video/img002.png): Still from Sintel, 1280x546 PNG. Read through `img%03d.png`, `list.txt`, `list-plain.txt`.
- [`img003.png`](https://cdn.rendobar.com/examples/images-to-video/img003.png): Still from Sintel, 1280x546 PNG. Read through `img%03d.png`, `list.txt`, `list-plain.txt`.
- [`img004.png`](https://cdn.rendobar.com/examples/images-to-video/img004.png): Still from Sintel, 1280x546 PNG. Read through `img%03d.png`, `list.txt`, `list-plain.txt`.
- [`img005.png`](https://cdn.rendobar.com/examples/images-to-video/img005.png): Still from Sintel, 1280x546 PNG. Read through `img%03d.png`, `list.txt`, `list-plain.txt`.
- [`img006.png`](https://cdn.rendobar.com/examples/images-to-video/img006.png): Still from Sintel, 1280x546 PNG. Read through `img%03d.png`, `list.txt`, `list-plain.txt`.
- [`list.txt`](https://cdn.rendobar.com/examples/images-to-video/list.txt): Concat list: six stills at 3, 1, 2, 1, 1 and 2 s.
- [`list-plain.txt`](https://cdn.rendobar.com/examples/images-to-video/list-plain.txt): The same list written the obvious way.
- [`odd001.png`](https://cdn.rendobar.com/examples/images-to-video/odd001.png): Three stills cropped to 1279x545 (odd001 to odd003). Read through `odd%03d.png`.
- [`odd002.png`](https://cdn.rendobar.com/examples/images-to-video/odd002.png): Still cropped to 1279x545. Read through `odd%03d.png`.
- [`odd003.png`](https://cdn.rendobar.com/examples/images-to-video/odd003.png): Still cropped to 1279x545. Read through `odd%03d.png`.
- [`music.m4a`](https://cdn.rendobar.com/examples/images-to-video/music.m4a): 15 s of the film's soundtrack, AAC.

```sh
curl --create-dirs \
  -o img001.png https://cdn.rendobar.com/examples/images-to-video/img001.png \
  -o img002.png https://cdn.rendobar.com/examples/images-to-video/img002.png \
  -o img003.png https://cdn.rendobar.com/examples/images-to-video/img003.png \
  -o img004.png https://cdn.rendobar.com/examples/images-to-video/img004.png \
  -o img005.png https://cdn.rendobar.com/examples/images-to-video/img005.png \
  -o img006.png https://cdn.rendobar.com/examples/images-to-video/img006.png \
  -o list.txt https://cdn.rendobar.com/examples/images-to-video/list.txt \
  -o list-plain.txt https://cdn.rendobar.com/examples/images-to-video/list-plain.txt \
  -o odd001.png https://cdn.rendobar.com/examples/images-to-video/odd001.png \
  -o odd002.png https://cdn.rendobar.com/examples/images-to-video/odd002.png \
  -o odd003.png https://cdn.rendobar.com/examples/images-to-video/odd003.png \
  -o music.m4a https://cdn.rendobar.com/examples/images-to-video/music.m4a
```

## See the output

The pictures of each output are on the full page: [https://rendobar.com/ffmpeg/recipes/images-to-video/](https://rendobar.com/ffmpeg/recipes/images-to-video/)

## Related

- [Turn an image and audio into a video with FFmpeg](image-to-video.md)
- [Extract frames from a video with FFmpeg](video-to-frames.md)
- [Add audio to a video with FFmpeg](add-audio-to-video.md)
- [Convert MP4 to GIF with FFmpeg](mp4-to-gif.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0. Stills taken from the film by us.

# Crop a video with FFmpeg

Use `-vf crop=w:h:x:y`. The first two numbers are the size to keep, the last two are where its top-left corner sits. Leave out `x:y` and FFmpeg takes the middle of the frame. Crop always re-encodes the video, and the audio can be copied as it is.

Measured 2026-12-23. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### Region: Crop an area out of the frame <a id="task-region"></a>

You know the exact rectangle to keep, in pixels.

```sh
ffmpeg -i in.mp4 -vf crop=480:270:560:40 -c:a copy out.mp4
```

**Result:** 480x270, the area that starts 560 px from the left and 40 px from the top. Audio copied. _(re-encode, 314 ms, 552 KB, 10 s long)_

- Size out: 480x270
- Corner: x 560, y 40

### Vertical: Crop 16:9 or wider to vertical 9:16 <a id="task-vertical"></a>

You need a 9:16 clip for phones out of a wide video.

```sh
ffmpeg -i in.mp4 -vf crop=ih*9/16:ih:640:0 -c:a copy out.mp4
```

**Result:** 306x546, full height, starting 640 px in where the girl stands. `ih*9/16` is 307.1, and crop rounded it to 306. _(re-encode, 371 ms, 749 KB, 10 s long)_

- Size out: 306x546
- Kept: 24% of the width

## Variants

### Crop the centre to 9:16 <a id="task-vertical-center"></a>

```sh
ffmpeg -i in.mp4 -vf crop=ih*9/16:ih -c:a copy out.mp4
```

**Result:** 306x546 from the middle of the frame, x 487. Fine when the subject is centred. Here it cut the girl in half. _(re-encode, 358 ms, 740 KB, 10 s long)_

### Crop to a centred square <a id="task-square"></a>

```sh
ffmpeg -i in.mp4 -vf crop=ih:ih -c:a copy out.mp4
```

**Result:** 546x546, the middle of the frame. For a wide video the height is the short side. _(re-encode, 543 ms, 1.1 MB, 10 s long)_

### Crop a wider video to 16:9 <a id="task-to-16-9"></a>

```sh
ffmpeg -i in.mp4 -vf crop=ih*16/9:ih -c:a copy out.mp4
```

**Result:** 970x546, 155 px off each side of the 2.35:1 frame. _(re-encode, 749 ms, 1.5 MB, 10 s long)_

### Trim 50 px off every edge <a id="task-edges"></a>

```sh
ffmpeg -i in.mp4 -vf crop=iw-100:ih-100 -c:a copy out.mp4
```

**Result:** 1180x446. Centred, so 50 px go from each side. _(re-encode, 681 ms, 1.4 MB, 10 s long)_

### Keep the left half <a id="task-left-half"></a>

```sh
ffmpeg -i in.mp4 -vf crop=iw/2:ih:0:0 -c:a copy out.mp4
```

**Result:** 640x546. `iw/2` is half the input width, and `0:0` pins the corner to the top-left. _(re-encode, 492 ms, 925 KB, 10 s long)_

### Crop to 9:16 and scale to 1080x1920 <a id="task-phone"></a>

```sh
ffmpeg -i in.mp4 -vf crop=ih*9/16:ih:640:0,scale=1080:1920,setsar=1 -c:a copy out.mp4
```

**Result:** 1080x1920 with square pixels. The 306 px crop is blown up 3.5 times, so it is soft. Crop from the highest resolution you have. _(re-encode, 2.7 s, 3.9 MB, 10 s long)_

### Find the black bars <a id="task-detect"></a>

```sh
ffmpeg -i letterbox.mp4 -vf cropdetect=round=2 -f null -
```

**Result:** Prints a `crop=` line per frame. It settled on `crop=1280:546:0:86` once the shot brightened, 5 s in. Read the last line. _(read-only, 187 ms)_

### Remove the black bars <a id="task-remove-bars"></a>

```sh
ffmpeg -i letterbox.mp4 -vf crop=1280:546:0:86 -c:a copy out.mp4
```

**Result:** 1280x546. Rows 86 and 631 of the input were the first and last rows of picture, so nothing was lost. _(re-encode, 863 ms, 1.7 MB, 10 s long)_

### Crop without re-encoding <a id="task-no-reencode"></a>

```sh
ffmpeg -i in.mp4 -c copy -bsf:v h264_metadata=crop_left=640:crop_right=334 out.mp4
```

**Result:** Reads as 306x546 in ffprobe and in Chrome. The file is as big as the input, because the full frame is still in it. _(stream copy, 14 ms, 3.1 MB, 10 s long)_

## Gotchas

### How do the four crop numbers work? <a id="crop-numbers"></a>

`crop=w:h:x:y`. `w` and `h` are the size of the area you keep. `x` and `y` are the position of its top-left corner, counted from the top-left of the frame. Leave out `x` and `y` and the area is centred.

Each value can be an expression. `iw` and `ih` are the input width and height, so `crop=iw/2:ih:0:0` keeps the left half and `crop=iw-100:ih-100` trims 50 px from every edge.

A centred crop is a guess about where the subject is. In the proof above the centred 9:16 cut the girl in half. Grab a frame, find the subject's position, and set `x` yourself:

```sh
ffmpeg -ss 3 -i in.mp4 -frames:v 1 frame.png
```

**Result:** A 1280x546 PNG of the frame 3 s in, the one the proof above uses to place the crops.

### Can I crop without re-encoding? <a id="no-reencode"></a>

Not with the crop filter. Any filter means decoding and encoding the video again. For H.264 there is a bitstream filter that writes crop values into the stream header instead, and leaves the picture data alone:

```sh
ffmpeg -i in.mp4 -c copy -bsf:v h264_metadata=crop_left=640:crop_right=334 out.mp4
```

**Result:** ffprobe reported 306x546, and Chrome 159 played it at 306x546 with the girl in frame. The file was 3.1 MB, the same as the input. The re-encoded crop of the same area was 0.75 MB.

The cropped-away pixels are still in the file and still downloaded. Use it when you need the original quality and speed matters more than size. HEVC has the same thing as `hevc_metadata`.

### Why does cropdetect cut off part of my picture? <a id="cropdetect"></a>

Two reasons, both seen on the letterboxed test clip.

Dark scenes read as bars. The first 5 s of the clip have a dark cloth on the left, and cropdetect reported `crop=848:544:428:88` there, which would throw away a third of the width. Only when the shot brightened did it settle on the full width. Run it over the whole video and use the last value it prints, or skip into a bright scene with `-ss`.

The default `round=16` makes the size a multiple of 16. That gave `crop=1280:544:0:88`, two rows short, and both of the missing rows were picture. `cropdetect=round=2` gave `crop=1280:546:0:86`, which matches the picture row for row.

### Do the crop sizes have to be even? <a id="odd-sizes"></a>

No, crop rounds them for you. On a 1920x1080 test pattern, `crop=607:1080` came out 606 wide and `crop=ih*9/16:ih` (607.5) came out 608. The encoder never saw an odd width.

The catch is that the output is a pixel off what you typed. If you need the exact size, use even numbers. `exact=1` turns the rounding off, and then libx264 stopped with `width not divisible by 2 (607x1080)`.

## Inputs

Public files, no account needed. Download them into one folder and run the commands there.

- [`in.mp4`](https://cdn.rendobar.com/examples/crop-video/in.mp4): 10 s of Sintel, 1280x546, 24 fps, H.264 and AAC.
- [`letterbox.mp4`](https://cdn.rendobar.com/examples/crop-video/letterbox.mp4): The same clip inside a 1280x720 frame with black bars above and below.

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/crop-video/in.mp4 \
  -o letterbox.mp4 https://cdn.rendobar.com/examples/crop-video/letterbox.mp4
```

## See the output

The pictures of each output are on the full page: [https://rendobar.com/ffmpeg/recipes/crop-video/](https://rendobar.com/ffmpeg/recipes/crop-video/)

## Related

- [Resize a video with FFmpeg](resize-video.md)
- [Rotate a video with FFmpeg](rotate-video.md)
- [Stack videos side by side with FFmpeg](stack-videos.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0.

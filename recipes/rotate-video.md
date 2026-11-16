# Rotate a video with FFmpeg

Use `-vf transpose=1` to turn the picture 90 degrees clockwise, or `transpose=2` for counterclockwise. That re-encodes. To rotate instantly, keep the pixels and set the rotation flag players read. Put `-display_rotation -90` before `-i` and add `-c copy`.

Measured 2026-11-15. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### Re-encode: Rotate 90 degrees clockwise <a id="task-clockwise"></a>

The rotation must hold in every player, editor and upload pipeline.

```sh
ffmpeg -i in.mp4 -vf transpose=1 -c:a copy out.mp4
```

**Result:** 546x1280. The pixels are turned, so every player and editor shows it upright. _(re-encode, 952 ms, 2.9 MB, 10 s long)_

- Size out: 546x1280
- Rotation flag: none

### Instant: Rotate 90 degrees clockwise without re-encoding <a id="task-no-reencode"></a>

You want it fast and lossless, and the file plays in a player that reads the flag.

```sh
ffmpeg -display_rotation -90 -i in.mp4 -c copy out.mp4
```

**Result:** Still 1280x546 inside, with a rotation of -90 in the header. Chrome played it as 546x1280, turned clockwise. _(stream copy, 84 ms, 6.4 MB, 10 s long)_

- Pixels: 1280x546, untouched
- Chrome shows: 546x1280

## Variants

### Rotate 90 degrees counterclockwise <a id="task-counterclockwise"></a>

```sh
ffmpeg -i in.mp4 -vf transpose=2 -c:a copy out.mp4
```

**Result:** 546x1280, the left edge now at the bottom. _(re-encode, 934 ms, 2.9 MB, 10 s long)_

### Rotate 180 degrees, upside down <a id="task-180"></a>

```sh
ffmpeg -i in.mp4 -vf hflip,vflip -c:a copy out.mp4
```

**Result:** 1280x546, upside down. The same pixels as `transpose=1,transpose=1`. _(re-encode, 1.0 s, 2.9 MB, 10 s long)_

### Flip horizontally, mirror image <a id="task-mirror"></a>

```sh
ffmpeg -i in.mp4 -vf hflip -c:a copy out.mp4
```

**Result:** 1280x546, left and right swapped. Use `vflip` to flip top to bottom. _(re-encode, 1.0 s, 3.7 MB, 10 s long)_

### Fix a sideways phone video for good <a id="task-phone-upright"></a>

```sh
ffmpeg -i phone.mp4 -c:a copy out.mp4
```

**Result:** 540x960 upright pixels and no rotation flag. No filter needed, FFmpeg applies the flag when it decodes. _(re-encode, 800 ms, 2.7 MB, 10 s long)_

### Remove the rotation flag <a id="task-remove-flag"></a>

```sh
ffmpeg -display_rotation 0 -i phone.mp4 -c copy out.mp4
```

**Result:** Same bytes of video, flag gone. Chrome played it 960x540, lying on its side, which is what the pixels hold. _(stream copy, 80 ms, 4.3 MB, 10 s long)_

### Rotate by any angle <a id="task-any-angle"></a>

```sh
ffmpeg -i in.mp4 -vf rotate=10*PI/180 -c:a copy out.mp4
```

**Result:** 1280x546, tilted 10 degrees clockwise. The frame size stays, so the corners are cut and filled black. _(re-encode, 1.2 s, 2.9 MB, 10 s long)_

## Gotchas

### Which transpose value do I need? <a id="transpose-values"></a>

Four values, checked pixel for pixel on the test clip:

- **transpose=1:** 90 degrees clockwise.
- **transpose=2:** 90 degrees counterclockwise.
- **transpose=0:** counterclockwise and flipped top to bottom, the same as `transpose=2,vflip`.
- **transpose=3:** clockwise and flipped top to bottom, the same as `transpose=1,vflip`.

There is no value for 180. Use `hflip,vflip` or `transpose=1,transpose=1`, which gave identical pixels. The names `clock` and `cclock` work in place of 1 and 2.

### How do I rotate without re-encoding? <a id="no-reencode"></a>

Write a rotation flag and copy the streams. `-display_rotation` goes before `-i`, and it counts counterclockwise, so clockwise is negative:

```sh
ffmpeg -display_rotation -90 -i in.mp4 -c copy out.mp4
```

**Result:** ffprobe showed the pixels still 1280x546 with `rotation=-90`. Chrome played it 546x1280, and FFmpeg decoded it to the same picture as `transpose=1`.

The old way, still in most answers online, does nothing on FFmpeg 8.0:

```sh
ffmpeg -i in.mp4 -c copy -metadata:s:v rotate=90 out.mp4
```

**Result:** No rotation in the output. ffprobe found no display matrix and Chrome played it landscape, unchanged.

A flag only works where something reads it. If a tool shows your file sideways, re-encode with `transpose` so the pixels themselves are turned.

### Why is my phone video rotated twice? <a id="rotated-twice"></a>

Phones store portrait video on its side and add a rotation flag. When FFmpeg re-encodes, it applies the flag first, so the frames reaching your filters are already upright. Adding a transpose on top turns them again:

```sh
ffmpeg -i phone.mp4 -vf transpose=1 -c:a copy out.mp4
```

**Result:** 960x540, lying on its side. The clip was already 540x960 upright before `transpose` ran.

For a phone video that only looks wrong in one tool, a plain re-encode with no filter fixes it, as in the task above. To filter the stored pixels instead of the upright picture, put `-noautorotate` before `-i`.

## Inputs

Public files, no account needed. Download them into one folder and run the commands there.

- [`in.mp4`](https://cdn.rendobar.com/examples/rotate-video/in.mp4): 10 s of Sintel, 1280x546, 24 fps, H.264 and AAC.
- [`phone.mp4`](https://cdn.rendobar.com/examples/rotate-video/phone.mp4): A portrait clip stored like a phone recording: 960x540 on its side, with a -90 rotation flag.

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/rotate-video/in.mp4 \
  -o phone.mp4 https://cdn.rendobar.com/examples/rotate-video/phone.mp4
```

## See the output

The pictures of each output are on the full page: [https://rendobar.com/ffmpeg/recipes/rotate-video/](https://rendobar.com/ffmpeg/recipes/rotate-video/)

## Related

- [Crop a video with FFmpeg](crop-video.md)
- [Resize a video with FFmpeg](resize-video.md)
- [Remove and edit metadata with FFmpeg](strip-metadata.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0.

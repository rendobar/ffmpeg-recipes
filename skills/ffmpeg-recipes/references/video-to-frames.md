# Extract frames from a video with FFmpeg

Use the `fps` filter with a numbered file name: `ffmpeg -i in.mp4 -vf fps=1:round=up -q:v 2 frame_%04d.jpg`. Add `round=up` so the frames land on whole seconds, and `-q:v 2` so the JPEGs are sharp. Every command below ran on a 2-minute clip with the frame number burned in, so you can see which frames each one wrote.

Measured 2026-11-15. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### Per second: Extract one frame per second <a id="task-per-second"></a>

A frame at each second, for previews, datasets or picking a still.

```sh
ffmpeg -i in.mp4 -vf fps=1:round=up -q:v 2 frame_%04d.jpg
```

**Result:** 120 JPEGs, `frame_0001.jpg` to `frame_0120.jpg`. Each is the frame exactly on the second: 0:00.000, 0:01.000, 0:02.000 and on. _(re-encode, 1.0 s, 14.5 MB)_

- Images: 120, frames 0, 24, 48...
- Per image: 120 KB average

### Every frame: Extract every frame <a id="task-every-frame"></a>

You need all of them, for frame-by-frame work. Mind the disk space.

```sh
ffmpeg -i in.mp4 -q:v 2 frame_%04d.jpg
```

**Result:** 2880 JPEGs, one per frame, 336 MB from a 30 MB video. _(re-encode, 3.3 s, 336.3 MB)_

- Images: 2880
- Per image: 117 KB average

## Variants

### Extract one frame every 10 seconds <a id="task-every-n-seconds"></a>

```sh
ffmpeg -i in.mp4 -vf fps=1/10:round=up -q:v 2 frame_%04d.jpg
```

**Result:** 12 JPEGs at 0:00, 0:10, 0:20 and on to 1:50. Without `round=up` they came out at 0:04.958, 0:14.958, 5 s late. _(re-encode, 911 ms, 1.4 MB)_

### Extract only the keyframes <a id="task-keyframes"></a>

```sh
ffmpeg -skip_frame nokey -i in.mp4 -fps_mode vfr -q:v 2 frame_%04d.jpg
```

**Result:** 12 JPEGs, the keyframes at every 10 s. The decoder skips all the other frames, so it decoded 12 frames instead of 2880. Where keyframes fall depends on how the video was encoded. _(re-encode, 188 ms, 1.4 MB)_

### Extract every frame between 1:00 and 1:05 <a id="task-range"></a>

```sh
ffmpeg -ss 60 -i in.mp4 -t 5 -q:v 2 frame_%04d.jpg
```

**Result:** 120 JPEGs, 5 s at 24 fps. The first is frame 1440, exactly 1:00.000. _(re-encode, 217 ms, 20.4 MB)_

### Extract every 48th frame <a id="task-every-nth"></a>

```sh
ffmpeg -i in.mp4 -vf "select=not(mod(n\,48))" -fps_mode vfr -q:v 2 frame_%04d.jpg
```

**Result:** 60 JPEGs: frames 0, 48, 96 and on. `n` counts frames, not seconds. _(re-encode, 915 ms, 7.4 MB)_

### Extract lossless PNG frames <a id="task-png"></a>

```sh
ffmpeg -i in.mp4 -vf fps=1:round=up frame_%04d.png
```

**Result:** 120 PNGs, 84 MB. The same frames as `-q:v 2` JPEGs took 14 MB, so PNG cost 5.8 times the space. _(re-encode, 1.4 s, 84.3 MB)_

### Name each image by its second <a id="task-name-by-second"></a>

```sh
ffmpeg -i in.mp4 -vf fps=1:round=up -frame_pts 1 -q:v 2 frame_%04d.jpg
```

**Result:** `frame_0000.jpg` to `frame_0119.jpg`. The number in each name is the second the frame comes from. _(re-encode, 960 ms, 14.5 MB)_

### Extract smaller frames, 640 wide <a id="task-smaller"></a>

```sh
ffmpeg -i in.mp4 -vf "fps=1:round=up,scale=640:-2" -q:v 2 frame_%04d.jpg
```

**Result:** 120 JPEGs at 640x274, 4.6 MB in total, a third of the full-size set. _(re-encode, 929 ms, 4.6 MB)_

## Gotchas

### Does fps=1 give the frame at each second? <a id="fps-or-r"></a>

No. With default rounding, `fps=1` keeps the last frame before each half second. On a 24 fps clip that is 0:00.458, 0:01.458 and so on. `fps=1/10` was worse: 0:04.958, 0:14.958, nearly 5 s after each mark.

`round=up` moves every pick onto the second itself. The proof above shows all three.

`-r 1` as an output option is a different mechanism. It drops and duplicates frames to hit 1 fps:

```sh
ffmpeg -i in.mp4 -r 1 frame_%04d.jpg
```

**Result:** 122 images for 120 s. The first two are frames 0 and 1, 1/24 s apart, then 0:00.875, 0:01.875 and on.

### Why do my extracted JPEGs look blocky? <a id="quality"></a>

FFmpeg's default JPEG quality is low. Without `-q:v`, the `fps=1` set averaged 27 KB per image and showed blocks in skin and hair. With `-q:v 2` the same set averaged 115 KB and looked clean.

`-q:v` runs from 2 (best) to 31. PNG ignores it, because PNG is lossless.

### Why does select write thousands of duplicate frames? <a id="too-many"></a>

Image outputs default to a constant frame rate. When `select` drops frames, FFmpeg fills the gaps by repeating the ones it kept:

```sh
ffmpeg -i in.mp4 -vf "select=not(mod(n\,48))" frame_%04d.jpg
```

**Result:** 2879 images instead of 60, mostly copies.

Add `-fps_mode vfr` and FFmpeg writes only the frames the filter passed. Older answers use `-vsync`, the deprecated name of `-fps_mode`.

### PNG or JPG for extracted frames? <a id="png-or-jpg"></a>

- **JPEG with `-q:v 2`:** 120 KB per frame here. Right for previews, thumbnails, labelling and most computer vision work.
- **PNG:** 703 KB per frame, 5.8 times the JPEG. Right when the frames go back into an edit or a quality comparison, where any loss counts.

## Inputs

Public files, no account needed. Download them into one folder and run the commands there.

- [`in.mp4`](https://cdn.rendobar.com/examples/video-to-frames/in.mp4): 2 minutes of Sintel, 1280x546, 24 fps, timecode and frame number burned in, a keyframe every 10 s.

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/video-to-frames/in.mp4
```

## See the output

The pictures of each output are on the full page: [https://rendobar.com/ffmpeg/recipes/video-to-frames/](https://rendobar.com/ffmpeg/recipes/video-to-frames/)

## Related

- [Extract a thumbnail from a video with FFmpeg](video-thumbnail.md)
- [Make a contact sheet from a video with FFmpeg](video-to-images-grid.md)
- [Make a video from images with FFmpeg](images-to-video.md)
- [Change video frame rate with FFmpeg](change-frame-rate.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0. Timecode added by us.

# Make a contact sheet from a video with FFmpeg

Sample frames with `fps` or `select`, shrink them with `scale`, and lay them out with `tile`: `ffmpeg -i in.mp4 -vf "fps=1/10,scale=320:-2,tile=4x3" -frames:v 1 -q:v 2 out.jpg`. Pick the interval so the samples fill the grid: 120 s at one frame per 10 s is 12 tiles. Every sheet below came from the same 2-minute clip.

Measured 2026-11-15. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### Quick: Make a 4x3 contact sheet, one frame every 10 seconds <a id="task-grid"></a>

A preview of the whole video in one image.

```sh
ffmpeg -i in.mp4 -vf "fps=1/10,scale=320:-2,tile=4x3" -frames:v 1 -q:v 2 out.jpg
```

**Result:** One 1280x408 JPEG, 12 tiles of 320x136. The frames come from 0:04.958, 0:14.958 and so on to 1:54.958. _(re-encode, 975 ms, 133 KB)_

- Tiles: 12 of 320x136
- Sheet: 1280x408

### Labelled: Add the time to every tile, with spacing <a id="task-labelled"></a>

You need to know where each tile comes from, or want gaps between tiles.

```sh
ffmpeg -i in.mp4 -vf "select='eq(mod(n\,240)\,120)',scale=320:-2,drawtext=fontfile=Inter.ttf:text='%{pts\:hms}':x=8:y=8:fontsize=16:fontcolor=white:box=1:boxcolor=black@0.6:boxborderw=4,tile=4x3:padding=4:margin=4" -frames:v 1 -q:v 2 out.jpg
```

**Result:** 1300x424 with a 4 px gap and border. Frames from the middle of each 10 s, 0:05 to 1:55, each labelled with its real time. _(re-encode, 950 ms, 155 KB)_

- Labels: match the frame, checked
- Sheet: 1300x424

## Variants

### One tile per scene <a id="task-scenes"></a>

```sh
ffmpeg -i in.mp4 -vf "select='gt(scene,0.3)',scale=320:-2,tile=5x4" -frames:v 1 -q:v 2 out.jpg
```

**Result:** 1600x544, 20 tiles, the first frame after each cut. A threshold of 0.4 found 17 cuts on the same clip. _(re-encode, 867 ms, 261 KB)_

### One typical frame per 10 seconds <a id="task-representative"></a>

```sh
ffmpeg -i in.mp4 -vf "thumbnail=240,scale=320:-2,tile=4x3" -frames:v 1 -q:v 2 out.jpg
```

**Result:** 12 tiles. Each is the frame closest to the average colour histogram of its 240-frame batch. _(re-encode, 1.1 s, 138 KB)_

### Every 240th frame <a id="task-every-nth"></a>

```sh
ffmpeg -i in.mp4 -vf "select='not(mod(n\,240))',scale=320:-2,tile=4x3" -frames:v 1 -q:v 2 out.jpg
```

**Result:** Frames 0, 240, 480 and on, exactly 0:00, 0:10, 0:20. The 0:30 tile is black, because frame 720 falls on black between two shots. _(re-encode, 907 ms, 126 KB)_

### A grid of the keyframes <a id="task-keyframes"></a>

```sh
ffmpeg -skip_frame nokey -i in.mp4 -vf "scale=320:-2,tile=6x6" -frames:v 1 -q:v 2 out.jpg
```

**Result:** 31 keyframes in a 6x6 grid, 5 cells empty. All 20 cuts the scene detector found are among them, because the encoder starts a keyframe at each shot change. _(re-encode, 329 ms, 345 KB)_

### Sprite sheets for a video scrubber <a id="task-sprites"></a>

```sh
ffmpeg -i in.mp4 -vf "fps=1/2,scale=160:-2,tile=6x5" -q:v 2 sheet_%02d.jpg
```

**Result:** Two 960x340 sheets, `sheet_01.jpg` and `sheet_02.jpg`, 30 tiles each, one frame per 2 s in reading order. _(re-encode, 1.0 s, 222 KB)_

### Save the sheet as PNG <a id="task-png"></a>

```sh
ffmpeg -i in.mp4 -vf "fps=1/10,scale=320:-2,tile=4x3" -frames:v 1 out.png
```

**Result:** The same 1280x408 sheet, lossless, 790 KB. The `-q:v 2` JPEG was 133 KB. _(re-encode, 990 ms, 790 KB)_

## Gotchas

### How do I pick the interval to fill the grid? <a id="interval"></a>

Divide the duration by the number of tiles. 120 s over a 4x3 grid is one frame every 10 s, `fps=1/10`. Get the duration first:

```sh
ffprobe -v error -show_entries format=duration -of csv=p=0 in.mp4
```

**Result:** 120.000000

Too few frames leaves black cells: `fps=1/10` into `tile=5x5` filled 12 of 25. Too many and `tile` starts a second sheet, which needs a pattern name or `-frames:v 1`, below.

### Why are my tile timestamps wrong? <a id="labels"></a>

`drawtext` after `fps` prints the time of the `fps` filter's own grid, not the time the frame came from. `fps=1/10` took the frame at 0:14.958 and labelled it 0:10. Moving the grid with `start_time=5` made it worse: the frame from 0:05 was labelled 0:10.

`select` keeps each frame's own timestamp, so label after `select`, as the second answer does. `eq(mod(n\,240)\,120)` keeps frame 120 of every 240, the middle of each 10 s at 24 fps.

### Why do I get "Cannot write more than one file with the same name"? <a id="same-name"></a>

Your samples made more than one sheet. `tile=4x3` emits a sheet every 12 frames, and a single file name can hold one:

```sh
ffmpeg -i in.mp4 -vf "fps=1/8,scale=320:-2,tile=4x3" -q:v 2 out.jpg
```

**Result:** 15 samples, two sheets, and FFmpeg 8.0 stopped with this error.

Add `-frames:v 1` to keep only the first sheet, or name the output `sheet_%02d.jpg` to keep them all.

## Inputs

Public files, no account needed. Download them into one folder and run the commands there.

- [`in.mp4`](https://cdn.rendobar.com/examples/video-to-images-grid/in.mp4): 2 minutes of Sintel, 1280x546, 24 fps.
- [`Inter.ttf`](https://cdn.rendobar.com/examples/video-to-images-grid/Inter.ttf): Inter, an open font (SIL OFL), for the timestamps.

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/video-to-images-grid/in.mp4 \
  -o Inter.ttf https://cdn.rendobar.com/examples/video-to-images-grid/Inter.ttf
```

## See the output

The pictures of each output are on the full page: [https://rendobar.com/ffmpeg/recipes/video-to-images-grid/](https://rendobar.com/ffmpeg/recipes/video-to-images-grid/)

## Related

- [Extract a thumbnail from a video with FFmpeg](video-thumbnail.md)
- [Extract frames from a video with FFmpeg](video-to-frames.md)
- [Stack videos side by side with FFmpeg](stack-videos.md)
- [Convert MP4 to GIF with FFmpeg](mp4-to-gif.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0.

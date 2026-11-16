# Extract a thumbnail from a video with FFmpeg

Put `-ss` before `-i`, then `-frames:v 1` and `-q:v 2` for a sharp JPEG: `ffmpeg -ss 65 -i in.mp4 -frames:v 1 -q:v 2 out.jpg`. That grabbed frame 1560, exactly 1:05.000. Every command below ran on a clip with the frame number burned in, so each picture shows which frame you get.

Measured 2026-11-15. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### At a time: Grab the frame at 1:05 <a id="task-at-time"></a>

You know the moment you want. Exact to the frame and only decodes from the keyframe before it.

```sh
ffmpeg -ss 65 -i in.mp4 -frames:v 1 -q:v 2 out.jpg
```

**Result:** One 1280x546 JPEG of frame 1560, exactly 1:05.000. _(re-encode, 166 ms, 162 KB)_

- Frame: 1560, 1:05.000
- Resolution: 1280x546

### Representative: Let FFmpeg pick a good frame from 1:00 to 1:10 <a id="task-representative"></a>

You want a frame that looks typical of a stretch of video, not a fixed moment.

```sh
ffmpeg -ss 60 -i in.mp4 -vf thumbnail=240 -frames:v 1 -q:v 2 out.jpg
```

**Result:** Frame 1488 (1:02.000), the dragon on the roof. The filter scored all 240 frames of the window and kept the one closest to their average. _(re-encode, 245 ms, 169 KB)_

- Picked: frame 1488, 1:02.000
- Scored: 240 frames

## Variants

### Grab the first frame <a id="task-first"></a>

```sh
ffmpeg -i in.mp4 -frames:v 1 -q:v 2 out.jpg
```

**Result:** Frame 0, 0:00.000. Without `-ss` FFmpeg starts at the beginning, so no `select` filter is needed. _(re-encode, 103 ms, 38 KB)_

### Grab the last frame <a id="task-last"></a>

```sh
ffmpeg -sseof -1 -i in.mp4 -update 1 -q:v 2 out.jpg
```

**Result:** Frame 2879, 1:59.958, the last of 2880. You never need the duration. _(re-encode, 187 ms, 94 KB)_

### Grab a frame at hh:mm:ss.ms <a id="task-timestamp"></a>

```sh
ffmpeg -ss 00:01:05.5 -i in.mp4 -frames:v 1 -q:v 2 out.jpg
```

**Result:** Frame 1572, 1:05.500. `-ss` takes seconds or `hh:mm:ss` with a fraction. _(re-encode, 156 ms, 163 KB)_

### Grab frame number 1560 <a id="task-frame-number"></a>

```sh
ffmpeg -i in.mp4 -vf "select=eq(n\,1560)" -frames:v 1 -q:v 2 out.jpg
```

**Result:** The same file as `-ss 65`, byte for byte. `n` counts from 0, and FFmpeg decodes every frame before it. _(re-encode, 525 ms, 162 KB)_

### Grab a small thumbnail, 320 wide <a id="task-small"></a>

```sh
ffmpeg -ss 65 -i in.mp4 -frames:v 1 -vf scale=320:-2 -q:v 2 out.jpg
```

**Result:** 320x136, 17 KB. `-2` keeps the height even. `scale=320:-1` gave 320x137. _(re-encode, 146 ms, 17 KB)_

### Save it as PNG <a id="task-png"></a>

```sh
ffmpeg -ss 65 -i in.mp4 -frames:v 1 out.png
```

**Result:** Lossless, 903 KB, 5.6 times the `-q:v 2` JPEG. `-q:v` does nothing for PNG. _(re-encode, 184 ms, 903 KB)_

### Save it as WebP <a id="task-webp"></a>

```sh
ffmpeg -ss 65 -i in.mp4 -frames:v 1 out.webp
```

**Result:** 71 KB at the encoder's default quality of 75. `-quality 80` gave 89 KB. _(re-encode, 190 ms, 71 KB)_

## Gotchas

### -ss before -i or after it? <a id="ss-position"></a>

Before. Both give the exact frame when the output is an image, because FFmpeg decodes and discards everything before your time either way. The difference is where it starts decoding.

```sh
ffmpeg -i in.mp4 -ss 65 -frames:v 1 -q:v 2 out.jpg
```

**Result:** Frame 1560, the same 161,860 bytes as `-ss 65` before `-i`. After `-i`, FFmpeg decoded all 1560 frames to get there. Before `-i`, it jumped to the keyframe at frame 1440 and decoded from there.

On a long video the gap grows with the timestamp. A frame at 1:30:00 after `-i` means decoding an hour and a half of video first.

### What -q:v value should I use for a JPEG? <a id="quality"></a>

`-q:v` runs from 2 (best) to 31 (worst). Here is the 1:05 frame at each setting:

- `-q:v 2`: 162 KB. `-q:v 1` wrote the same file, byte for byte, so 2 is the real top.
- `-q:v 5`: 88 KB.
- `-q:v 10`: 51 KB.
- `-q:v 31`: 23 KB, with visible blocks in the hair and skin.
- No `-q:v` at all: 68 KB. FFmpeg's default JPEG is softer than most people expect.

Use 2 for a poster or a frame you will edit, 5 for a page thumbnail. The proof above shows the same crop at 2 and 31.

### Why does the thumbnail filter pick a frame from the first few seconds? <a id="thumbnail-filter"></a>

It works in batches. `thumbnail` reads 100 frames, keeps the one whose colour histogram is closest to the batch average, and moves to the next batch. Stop after one frame and you get the winner of the first 100 frames, which here was frame 2 of a dark opening shot.

Seek to where the good material is and set the batch to the length you want judged:

```sh
ffmpeg -ss 60 -i in.mp4 -vf thumbnail=240 -frames:v 1 -q:v 2 out.jpg
```

**Result:** Frame 1488, the dragon on the roof.

Judging the whole clip in one batch did not help. `fps=1,thumbnail=120` picked frame 2819, the middle of a crossfade between two shots. The average of a whole film is rarely a good picture.

### Why do I get "Cannot write more than one file with the same name"? <a id="same-name"></a>

Your command makes more than one frame and the output is a single file name. FFmpeg 8.0 stops with this error. Add `-frames:v 1`, or `-update 1` if you want the last frame to win.

A common cause is two `-vf` options. FFmpeg keeps only the last one, so a `select` in the first is silently dropped. This command is from a highly voted answer on the first-frame question:

```sh
ffmpeg -i in.mp4 -vf "select=eq(n\,0)" -vf scale=320:-2 -q:v 3 out.jpg
```

**Result:** FFmpeg warned that only `-filter:v scale=320:-2` would be used, then failed with the error above. Put both filters in one `-vf`, separated by a comma, and add `-frames:v 1`.

## Inputs

Public files, no account needed. Download them into one folder and run the commands there.

- [`in.mp4`](https://cdn.rendobar.com/examples/video-thumbnail/in.mp4): 2 minutes of Sintel, 1280x546, 24 fps, timecode and frame number burned in.

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/video-thumbnail/in.mp4
```

## See the output

The pictures of each output are on the full page: [https://rendobar.com/ffmpeg/recipes/video-thumbnail/](https://rendobar.com/ffmpeg/recipes/video-thumbnail/)

## Related

- [Extract frames from a video with FFmpeg](video-to-frames.md)
- [Make a contact sheet from a video with FFmpeg](video-to-images-grid.md)
- [Trim a video with FFmpeg](trim-video.md)
- [Convert MP4 to GIF with FFmpeg](mp4-to-gif.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0. Timecode added by us.

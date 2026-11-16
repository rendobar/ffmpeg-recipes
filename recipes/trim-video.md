# Trim a video with FFmpeg

Put `-ss` before `-i`. Add `-c copy` for an instant cut that starts on the nearest keyframe, or re-encode for a cut that starts on the exact frame. Every command on this page ran on the same 2-minute clip, and the results below are what came out.

Measured 2026-11-15. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### Fast: Cut 30 seconds from 1:05, fast <a id="task-fast"></a>

Instant and lossless. Starts on the nearest keyframe, which players hide.

```sh
ffmpeg -ss 65 -i in.mp4 -t 30 -c copy out.mp4
```

**Result:** Plays from 1:05. The file also holds the 5 s back to the 1:00 keyframe, hidden by an edit list. _(stream copy, 101 ms, 13.6 MB, 30.21 s long)_

- First frame: 1:05 in players, 1:00 in the file

### Exact: Cut 30 seconds from 1:05, frame-exact <a id="task-exact"></a>

Starts on the exact frame everywhere. Re-encodes, so it takes longer.

```sh
ffmpeg -ss 65 -i in.mp4 -t 30 -c:v libx264 -crf 20 -c:a aac out.mp4
```

**Result:** Starts on frame 1560, exactly 1:05.000, and runs exactly 30.000 s. _(re-encode, 3.0 s, 12.5 MB, 30 s long)_

- First frame: 1:05.000, frame 1560

## Variants

### Cut from one time to another <a id="task-to"></a>

```sh
ffmpeg -ss 65 -to 95 -i in.mp4 -c copy out.mp4
```

**Result:** The same file as `-t 30`, byte for byte. `-to` before `-i` is a position in the input. _(stream copy, 90 ms, 13.6 MB, 30.21 s long)_

### Keep the first 10 seconds <a id="task-first"></a>

```sh
ffmpeg -i in.mp4 -t 10 -c copy out.mp4
```

**Result:** 0:00 to 0:10. The start is a keyframe, so stream copy is exact here. _(stream copy, 79 ms, 1.8 MB, 10.08 s long)_

### Keep the last 10 seconds <a id="task-last"></a>

```sh
ffmpeg -sseof -10 -i in.mp4 -c copy out.mp4
```

**Result:** 1:50 to 2:00. `-sseof` counts back from the end, so you never need the duration. _(stream copy, 77 ms, 2.2 MB, 10 s long)_

### Remove a section from the middle <a id="task-middle"></a>

```sh
ffmpeg -i in.mp4 -filter_complex "[0:v]trim=0:30,setpts=PTS-STARTPTS[v0];[0:a]atrim=0:30,asetpts=PTS-STARTPTS[a0];[0:v]trim=60,setpts=PTS-STARTPTS[v1];[0:a]atrim=60,asetpts=PTS-STARTPTS[a1];[v0][a0][v1][a1]concat=n=2:v=1:a=1[v][a]" -map "[v]" -map "[a]" -c:v libx264 -crf 20 -c:a aac out.mp4
```

**Result:** 0:30 to 1:00 gone, 90.0 s left, picture and sound still in step. _(re-encode, 8.1 s, 26.6 MB, 90 s long)_

### Join several clips into one <a id="task-clips"></a>

```sh
ffmpeg -i in.mp4 -filter_complex "[0:v]trim=10:15,setpts=PTS-STARTPTS[v0];[0:a]atrim=10:15,asetpts=PTS-STARTPTS[a0];[0:v]trim=40:45,setpts=PTS-STARTPTS[v1];[0:a]atrim=40:45,asetpts=PTS-STARTPTS[a1];[v0][a0][v1][a1]concat=n=2:v=1:a=1[v][a]" -map "[v]" -map "[a]" -c:v libx264 -crf 20 -c:a aac out.mp4
```

**Result:** 0:10 to 0:15, then 0:40 to 0:45, in one 10.0 s file. _(re-encode, 1.2 s, 1.9 MB, 10 s long)_

### Cut the audio only <a id="task-audio"></a>

```sh
ffmpeg -ss 65 -i in.mp4 -t 30 -vn -c:a copy out.m4a
```

**Result:** 30.0 s of AAC, copied, no video. Audio frames are 21 ms, so copy cuts close to exact. _(stream copy, 80 ms, 579 KB, 30.02 s long)_

### Split into equal parts <a id="task-split"></a>

```sh
ffmpeg -i in.mp4 -map 0 -c copy -f segment -segment_time 30 -reset_timestamps 1 part_%03d.mp4
```

**Result:** Four 30 s files, `part_000` to `part_003`. Each part starts on a keyframe, so each cut is exact. _(stream copy, 114 ms, 29.9 MB, 120 s long)_

## Gotchas

### Put -ss before -i or after it? <a id="ss-position"></a>

Before. With `-ss` before `-i`, FFmpeg jumps straight to the time in the input. With it after, FFmpeg reads from the start of the file and drops everything until it gets there.

With `-c copy` the difference shows up in the picture. Copied video can only start on a keyframe. Before `-i`, FFmpeg starts at the keyframe before your time and writes an edit list so players skip ahead. After `-i`, the audio starts on time and the video waits for the next keyframe. On the test clip the sound started at once and the picture 5 s later, at 1:10.

With a re-encode, `-ss` before `-i` is exact as well as fast. FFmpeg decodes from the keyframe and discards the frames before your time, so the first frame written is the one you asked for.

### -t or -to? <a id="t-or-to"></a>

`-t 30` is a duration: keep 30 seconds. `-to 95` is a position, and which timeline it counts on depends on where you put it.

Before `-i`, `-to` is a time in the input. `-ss 65 -to 95 -i in.mp4` gave the same file as `-ss 65 -i in.mp4 -t 30`, byte for byte. After `-i`, it counts on the output, which `-ss` has already reset to zero:

```sh
ffmpeg -ss 65 -i in.mp4 -to 95 -c copy out.mp4
```

**Result:** 55 s, not 30. It ran to the end of the clip, because 95 s of output was more than was left.

Use `-t` when you know how long the clip is, and put `-to` before `-i` when you know where it ends.

### Why does my cut start black, frozen or out of sync? <a id="black-frames"></a>

Almost always a `-c copy` cut that does not start on a keyframe. The fix depends on what you need:

- **A clip that plays right in a browser or player:** keep `-c copy` and move `-ss` before `-i`. It skips decoding and encoding, so it finishes long before the re-encode.
- **A clip that starts on the exact frame everywhere,** including editors and tools that ignore edit lists: re-encode. That is the only way to start between keyframes.

To see where a copy cut can start, list the keyframes first:

```sh
ffprobe -select_streams v -skip_frame nokey -show_entries frame=pts_time -of csv in.mp4
```

**Result:** On the test clip: 0:00, 0:10, 0:20 and every 10 s to 1:50. A copy cut starting on any of those times is exact.

## Inputs

Public files, no account needed. Download them into one folder and run the commands there.

- [`in.mp4`](https://cdn.rendobar.com/examples/trim-video/in.mp4): 2 minutes of Sintel, 1280x546, 24 fps, a keyframe every 10 s.

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/trim-video/in.mp4
```

## See the output

The pictures of each output are on the full page: [https://rendobar.com/ffmpeg/recipes/trim-video/](https://rendobar.com/ffmpeg/recipes/trim-video/)

## Related

- [Merge and concatenate videos with FFmpeg](concat-videos.md)
- [Extract a thumbnail from a video with FFmpeg](video-thumbnail.md)
- [Extract audio from a video with FFmpeg](extract-audio.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0. Timecode added by us.

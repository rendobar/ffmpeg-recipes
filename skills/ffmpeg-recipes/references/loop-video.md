# Loop a video with FFmpeg

Put `-stream_loop` before `-i`: `-stream_loop 3` plays the file four times, `-stream_loop -1` forever until `-t` or `-shortest` stops it. Add `-c copy` and it takes no time at all. For passes that land on the exact frame, loop the decoded video with the `loop` and `aloop` filters instead.

Measured 2026-11-15. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### Fast: Loop a video 4 times, fast <a id="task-fast"></a>

Copies the clip as many times as you ask. Each pass comes out 21 ms long.

```sh
ffmpeg -stream_loop 3 -i clip.mp4 -c copy out.mp4
```

**Result:** Four plays in one file, 384 frames, copied. `3` means three more passes after the first. Each pass runs 4.021 s, not 4.000. _(stream copy, 88 ms, 6.5 MB, 16.06 s long)_

- Plays: 4, from -stream_loop 3
- Pass starts: 0, 4.021, 8.043, 12.064 s

### Exact: Loop a video 4 times, frame-exact <a id="task-exact"></a>

Every pass starts on the exact frame. Re-encodes, so it takes longer.

```sh
ffmpeg -i clip.mp4 -filter_complex "[0:v]loop=loop=3:size=96[v];[0:a]aloop=loop=3:size=192000[a]" -map "[v]" -map "[a]" -c:v libx264 -crf 20 -c:a aac out.mp4
```

**Result:** Four plays, video exactly 16.000 s. The passes start at 4.000, 8.000 and 12.000. _(re-encode, 1.4 s, 6.3 MB, 16.01 s long)_

- Plays: 4, from loop=3
- Pass starts: 0, 4, 8, 12 s

## Variants

### Loop a video to a set length <a id="task-duration"></a>

```sh
ffmpeg -stream_loop -1 -i clip.mp4 -t 30 -c copy out.mp4
```

**Result:** 30.11 s: seven and a half passes. `-1` loops forever and `-t 30` stops it. A copy ends on a whole packet, so it can run a little past 30. _(stream copy, 86 ms, 12.1 MB, 30.11 s long)_

### Loop a video until the audio ends <a id="task-to-audio"></a>

```sh
ffmpeg -stream_loop -1 -i clip.mp4 -i voice.m4a -map 0:v -map 1:a -c copy -shortest out.mp4
```

**Result:** The 4 s picture repeats under 30 s of dialogue. Video 29.96 s, audio 30.00 s. `-shortest` ends it with the voice. _(stream copy, 89 ms, 12.1 MB, 30 s long)_

### Loop audio to the length of a video <a id="task-audio-under"></a>

```sh
ffmpeg -i in.mp4 -stream_loop -1 -i bed.m4a -map 0:v -map 1:a -c copy -shortest out.mp4
```

**Result:** The 6 s music bed plays five times under 30 s of picture. Video 30.00 s, audio 29.99 s. _(stream copy, 78 ms, 5.9 MB, 30 s long)_

### Make a boomerang that plays forward then back <a id="task-boomerang"></a>

```sh
ffmpeg -i clip.mp4 -filter_complex "[0:v]reverse[r];[0:v][r]concat=n=2:v=1:a=0[v]" -map "[v]" -c:v libx264 -crf 20 out.mp4
```

**Result:** 8.00 s, 192 frames: forward to frame 1919, then back to 1824. No sound. `reverse` holds the whole clip in memory, so keep it short. _(re-encode, 789 ms, 3.1 MB, 8 s long)_

### Hold the last frame for 3 more seconds <a id="task-freeze"></a>

```sh
ffmpeg -i clip.mp4 -vf tpad=stop_mode=clone:stop_duration=3 -af apad=pad_dur=3 -c:v libx264 -crf 20 -c:a aac out.mp4
```

**Result:** 7.00 s of picture: the clip, then its last frame for 3 s. `apad` adds 3 s of silence so the sound lasts as long. _(re-encode, 552 ms, 1.6 MB, 7.01 s long)_

## Gotchas

### Does -stream_loop 3 play the video 3 times or 4? <a id="count"></a>

Four. The number counts the extra passes after the first one. On the test clip `-stream_loop 3` gave 384 frames, four times the clip's 96.

`-stream_loop -1` loops forever, so always pair it with something that ends the output: `-t` for a length, or `-shortest` and a second input that has an end. It is an input option, so it goes before the `-i` it applies to.

### Why is my looped file longer than N times the clip? <a id="drift"></a>

The clip is 4.000 s, four passes should be 16.000 s, and the copied loop came out 16.064 s. Each pass started 21 ms after the last one ended: 4.021, 8.043, 12.064.

21 ms is 1024 samples at 48 kHz, one AAC frame. AAC files start with that much encoder priming, and `-stream_loop` counts it on every pass. Re-encoding after `-stream_loop` does not remove it:

```sh
ffmpeg -stream_loop 3 -i clip.mp4 -c:v libx264 -crf 20 -c:a aac out.mp4
```

**Result:** 16.083 s of video and 16.106 s of audio. The gaps were already in the timestamps before the encoder saw them.

For an exact loop, replay decoded frames with `loop` and `aloop`, as in the Exact answer. Its passes start at 4.000, 8.000 and 12.000.

### Why does -vf loop=3 do nothing? <a id="loop-filter"></a>

The `loop` filter only replays the frames it holds, and `size`, the number it holds, defaults to 0:

```sh
ffmpeg -i clip.mp4 -vf loop=3 -c:v libx264 -crf 20 -c:a aac out.mp4
```

**Result:** 4.00 s, 96 frames. The same length as the clip, no loop.

- **`loop`** needs `size` in frames. The clip is 96 frames, 4 s at 24 fps, so `size=96`. The filter keeps them in memory, up to 32767 frames.
- **`aloop`** needs `size` in samples. 4 s at 48 kHz is `size=192000`.
- Both count extra passes like `-stream_loop`: `loop=3` plays four times.

### Why does my boomerang stutter where it turns around? <a id="boomerang-turn"></a>

The last frame of the forward half is also the first frame of the reversed half. On the test clip frame 1919 showed at 3.958 s and again at 4.000 s, so the picture holds for two frames. Drop the first frame of the reversed copy:

```sh
ffmpeg -i clip.mp4 -filter_complex "[0:v]reverse,trim=start_frame=1,setpts=PTS-STARTPTS[r];[0:v][r]concat=n=2:v=1:a=0[v]" -map "[v]" -c:v libx264 -crf 20 out.mp4
```

**Result:** 7.96 s, 191 frames. The turn now reads frame 1918, 1919, 1918, 1917.

## Inputs

Public files, no account needed. Download them into one folder and run the commands there.

- [`clip.mp4`](https://cdn.rendobar.com/examples/loop-video/clip.mp4): 4 s of Sintel with timecode and frame number burned in, 1280x546, 24 fps, AAC 48 kHz.
- [`voice.m4a`](https://cdn.rendobar.com/examples/loop-video/voice.m4a): 30 s of dialogue from Sintel, AAC.
- [`in.mp4`](https://cdn.rendobar.com/examples/loop-video/in.mp4): 30 s of Sintel, 1280x546, picture only.
- [`bed.m4a`](https://cdn.rendobar.com/examples/loop-video/bed.m4a): 6 s of the Sintel score, AAC.

```sh
curl --create-dirs \
  -o clip.mp4 https://cdn.rendobar.com/examples/loop-video/clip.mp4 \
  -o voice.m4a https://cdn.rendobar.com/examples/loop-video/voice.m4a \
  -o in.mp4 https://cdn.rendobar.com/examples/loop-video/in.mp4 \
  -o bed.m4a https://cdn.rendobar.com/examples/loop-video/bed.m4a
```

## See the output

The pictures of each output are on the full page: [https://rendobar.com/ffmpeg/recipes/loop-video/](https://rendobar.com/ffmpeg/recipes/loop-video/)

## Related

- [Merge and concatenate videos with FFmpeg](concat-videos.md)
- [Add audio to a video with FFmpeg](add-audio-to-video.md)
- [Change video speed with FFmpeg](change-video-speed.md)
- [Convert MP4 to GIF with FFmpeg](mp4-to-gif.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0. Timecode added by us.

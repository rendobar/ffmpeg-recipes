# Change video frame rate with FFmpeg

Use `-vf fps=30`. FFmpeg repeats or drops frames to hit the new rate and the video keeps its length and speed. If you want every original frame played at the new rate instead, retime with `setpts`, and the video gets shorter or longer.

Measured 2026-11-15. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### Same length: Change 24 fps to 30 fps, same speed <a id="task-same-length"></a>

Normal playback at a new rate, for a platform or an edit timeline.

```sh
ffmpeg -i in.mp4 -vf fps=30 -c:a copy out.mp4
```

**Result:** 300 frames over 10.0 s, at 30 fps. Every fifth frame is a repeat of the one before, and the sound is untouched. _(re-encode, 1.0 s, 2.2 MB, 10 s long)_

- Frames: 240 in, 300 out
- Length: 10.0 s, unchanged

### Same frames: Play the same frames at 30 fps, faster <a id="task-same-frames"></a>

Every frame must survive, as in a timelapse or a high-speed clip.

```sh
ffmpeg -i in.mp4 -vf setpts=0.8*PTS -r 30 -af atempo=1.25 out.mp4
```

**Result:** All 240 frames, none added or dropped, now 8.0 s long. `atempo=1.25` speeds the sound up by the same amount so it stays in sync. _(re-encode, 934 ms, 1.8 MB, 8.02 s long)_

- Frames: 240 in, 240 out
- Length: 10.0 s to 8.0 s

## Variants

### Change 60 fps to 30 fps <a id="task-60-to-30"></a>

```sh
ffmpeg -i in60.mp4 -vf fps=30 -c:a copy out.mp4
```

**Result:** 300 frames over 10.0 s. Every even frame kept, every odd frame dropped. _(re-encode, 1.1 s, 2.1 MB, 10 s long)_

### Change 24 fps to 60 fps by repeating frames <a id="task-24-to-60"></a>

```sh
ffmpeg -i in.mp4 -vf fps=60 -c:a copy out.mp4
```

**Result:** 600 frames over 10.0 s. Each source frame shown two or three times in turn. Motion looks as it did at 24 fps. _(re-encode, 1.4 s, 2.3 MB, 10 s long)_

### Make 24 fps smooth at 60 fps <a id="task-interpolate"></a>

```sh
ffmpeg -i in.mp4 -vf minterpolate=fps=60 -c:a copy out.mp4
```

**Result:** 596 frames, video 9.93 s. Most frames are new, built from motion between source frames. The last four frames were missing, and it was by far the slowest command on this page. _(re-encode, 47.4 s, 2.5 MB, 10 s long)_

### Blend frames to 60 fps <a id="task-blend"></a>

```sh
ffmpeg -i in.mp4 -vf minterpolate=fps=60:mi_mode=blend -c:a copy out.mp4
```

**Result:** 596 frames, video 9.93 s. In-between frames are cross-fades, not motion estimates. _(re-encode, 1.7 s, 2.5 MB, 10 s long)_

### Change frame rate without re-encoding <a id="task-no-reencode"></a>

```sh
ffmpeg -itsscale 0.8 -i in.mp4 -an -c copy out.mp4
```

**Result:** All 240 frames at 30 fps, 8.0 s, video copied untouched. A retime only. It plays faster, and the audio is dropped because it would no longer match. _(stream copy, 86 ms, 3.0 MB, 8.01 s long)_

## Gotchas

### Does changing the frame rate change the speed? <a id="speed"></a>

Not with the `fps` filter. It keeps every timestamp and adds or removes frames to fill the new rate, so 10 s stays 10 s.

`setpts`, `-itsscale` and `-r` before `-i` do the opposite. They keep every frame and change when each one plays. The last one catches people out, because it changes the video and leaves the audio alone:

```sh
ffmpeg -r 30 -i in.mp4 -c:a copy out.mp4
```

**Result:** 240 frames, video 8.0 s, audio still 10.0 s. Picture and sound drift apart from the first frame.

If you retime on purpose, retime the audio with it, as the second answer above does with `atempo`.

### -r or the fps filter? <a id="r-or-fps"></a>

The `fps` filter. For 24 to 30 they made identical frames. For 60 to 30 they did not:

```sh
ffmpeg -i in60.mp4 -r 30 -c:a copy out.mp4
```

**Result:** 302 frames and 10.07 s of video, against 300 frames and 10.0 s from `-vf fps=30`. `-r` kept frames 0, 1, 2 and 3 in a row, then every odd frame, so the start runs slow for a moment.

Here `fps=30` kept frames 0, 2, 4 and on, evenly. `-r` as an output option still sets the rate the file is written at, but let the filter choose the frames.

### Can I change the frame rate without re-encoding? <a id="no-reencode"></a>

Only by retiming. Copying the stream means copying every frame, so the count cannot change, and 240 frames at 30 fps last 8 s instead of 10. `-itsscale 0.8` before `-i` did that in a fraction of the encode time, with the video untouched.

To keep the length and change the rate, the encoder has to make or drop frames. There is no copy mode for that.

### Is minterpolate worth the time? <a id="minterpolate"></a>

Compare the run times of the three 60 fps tasks above. Motion interpolation was the slowest command on this page by a wide margin, on a 10 s clip at 1280x546.

What you get is new in-between frames, and new kinds of error. Fast movement smeared (see the zoom above), the burned-in timecode got two sets of digits, and both minterpolate modes came out 4 frames short of `fps=60`. Use it for a short clip that has to look smooth, check the output frame by frame, and use `fps=60` for everything else.

## Inputs

Public files, no account needed. Download them into one folder and run the commands there.

- [`in.mp4`](https://cdn.rendobar.com/examples/change-frame-rate/in.mp4): 10 s of Sintel, 1280x546, 24 fps, timecode and frame number burned in.
- [`in60.mp4`](https://cdn.rendobar.com/examples/change-frame-rate/in60.mp4): The same 10 s at 60 fps, 600 frames, with a 60 fps frame counter.

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/change-frame-rate/in.mp4 \
  -o in60.mp4 https://cdn.rendobar.com/examples/change-frame-rate/in60.mp4
```

## See the output

The pictures of each output are on the full page: [https://rendobar.com/ffmpeg/recipes/change-frame-rate/](https://rendobar.com/ffmpeg/recipes/change-frame-rate/)

## Related

- [Change video speed with FFmpeg](change-video-speed.md)
- [Extract frames from a video with FFmpeg](video-to-frames.md)
- [Trim a video with FFmpeg](trim-video.md)
- [Remove duplicate frames with FFmpeg](remove-duplicate-frames.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0. Timecode, frame numbers and the 60 fps version made by us.

# Fade video in and out with FFmpeg

Use `fade` for the picture and `afade` for the sound, with `d` for the length and `st` for the start time. A fade out needs `st` set to the clip length minus the fade, so read the length with ffprobe first. To crossfade two clips, use `xfade` and `acrossfade` with `offset` set to the first clip's length minus the transition.

Measured 2026-11-15. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### Fade in: Fade in from black, picture and sound <a id="task-fade-in"></a>

The clip should start from black. Nothing to work out.

```sh
ffmpeg -i in.mp4 -vf fade=t=in:d=1 -af afade=t=in:d=1 out.mp4
```

**Result:** Frame 0 is black. The picture reaches full brightness at 1.0 s and the sound rises with it over the same second. _(re-encode, 1.0 s, 1.6 MB, 10.01 s long)_

- Brightness at 0.5 s: 40.6, source 65.6
- Brightness at 1.0 s: 64.4, source 64.3

### In and out: Fade in at the start and out at the end <a id="task-fade-in-out"></a>

Both ends fade. You need the clip length for the fade out.

```sh
ffmpeg -i in.mp4 -vf "fade=t=in:d=1,fade=t=out:st=9:d=1" -af "afade=t=in:d=1,afade=t=out:st=9:d=1" out.mp4
```

**Result:** In from black over 0 to 1 s, out to black over 9 to 10 s, sound faded in step. 240 frames, same as the input. _(re-encode, 1.0 s, 1.6 MB, 10.01 s long)_

- Brightness at 9.5 s: 64.7, source 112.6
- Sound at 9.9 s: -78.5 dB, source -54.4 dB

## Variants

### Fade the picture only and keep the audio as it is <a id="task-video-only"></a>

```sh
ffmpeg -i in.mp4 -vf "fade=t=in:d=1,fade=t=out:st=9:d=1" -c:a copy out.mp4
```

**Result:** Same picture as the in-and-out command. The audio stream is copied untouched. _(re-encode, 1.0 s, 1.6 MB, 10 s long)_

### Fade the audio only <a id="task-audio-only"></a>

```sh
ffmpeg -i in.mp4 -af "afade=t=in:d=2,afade=t=out:st=8:d=2" -c:v copy out.mp4
```

**Result:** Two-second fades on the sound. The video is copied, so the picture is identical to the input. _(re-encode, 325 ms, 2.4 MB, 10.01 s long)_

### Fade from and to white <a id="task-white"></a>

```sh
ffmpeg -i in.mp4 -vf "fade=t=in:d=1:c=white,fade=t=out:st=9:d=1:c=white" -c:a copy out.mp4
```

**Result:** Frame 0 is white (brightness 235, the top of the range). The last frame is 229.7. _(re-encode, 1.3 s, 1.6 MB, 10 s long)_

### Crossfade two clips <a id="task-crossfade"></a>

```sh
ffmpeg -i a.mp4 -i b.mp4 -filter_complex "[0:v][1:v]xfade=transition=fade:duration=1:offset=3[v];[0:a][1:a]acrossfade=d=1[a]" -map "[v]" -map "[a]" out.mp4
```

**Result:** 7.0 s of video (168 frames) and 7.02 s of audio. The clips overlap for 1 s from 3 s, picture and sound together. _(re-encode, 984 ms, 1.6 MB, 7.02 s long)_

### Use a wipe or slide instead of a fade <a id="task-wipe"></a>

```sh
ffmpeg -i a.mp4 -i b.mp4 -filter_complex "[0:v][1:v]xfade=transition=wipeleft:duration=1:offset=3[v];[0:a][1:a]acrossfade=d=1[a]" -map "[v]" -map "[a]" out.mp4
```

**Result:** Same length and timing as the crossfade. `wipeleft` is one of the names `xfade` takes, along with `dissolve`, `slideleft`, `circleopen` and others. _(re-encode, 948 ms, 1.4 MB, 7.02 s long)_

### Crossfade three clips in a row <a id="task-three-clips"></a>

```sh
ffmpeg -i a.mp4 -i b.mp4 -i in.mp4 -filter_complex "[0:v][1:v]xfade=transition=fade:duration=1:offset=3[ab];[ab][2:v]xfade=transition=fade:duration=1:offset=6[v];[0:a][1:a]acrossfade=d=1[aab];[aab][2:a]acrossfade=d=1[a]" -map "[v]" -map "[a]" out.mp4
```

**Result:** 4 + 4 + 10 s minus two 1 s overlaps: 16.0 s of video, 384 frames. The second offset is 6, the 7 s the first pair makes minus 1. _(re-encode, 2.0 s, 3.2 MB, 16.03 s long)_

## Gotchas

### How do I fade out at the end of a video? <a id="fade-out-end"></a>

Give `fade=t=out` a start time. `st` defaults to 0, so without it the fade out runs over the first second and the rest of the video stays black:

```sh
ffmpeg -i in.mp4 -vf fade=t=out:d=1 -c:a copy out.mp4
```

**Result:** Brightness 69.5 on frame 0, 41.1 at 0.5 s, then 16 (black) from 1 s to the end of the 10 s file.

`fade` cannot count back from the end, so read the length first and set `st` to the length minus the fade:

```sh
ffprobe -v error -show_entries format=duration -of csv=p=0 in.mp4
```

**Result:** 10.000000, so a 1 s fade out takes `st=9`.

### Why does xfade fail with a size or timebase error? <a id="xfade-mismatch"></a>

`xfade` needs both clips at the same size, frame rate and timebase. Clips from different cameras or exports rarely match. With the second clip scaled down, FFmpeg stopped with:

**Result:** First input link main parameters (size 1280x546) do not match the corresponding second input link xfade parameters (size 640x274)

With the second clip at 30 fps:

**Result:** First input link main timebase (1/12288) do not match the corresponding second input link xfade timebase (1/30)

Bring both inputs to one size, frame rate, pixel aspect and timebase before `xfade`:

```sh
ffmpeg -i a.mp4 -i b.mp4 -filter_complex "[0:v]fps=24,scale=1280:546,setsar=1,settb=AVTB[x];[1:v]fps=24,scale=1280:546,setsar=1,settb=AVTB[y];[x][y]xfade=transition=fade:duration=1:offset=3[v];[0:a][1:a]acrossfade=d=1[a]" -map "[v]" -map "[a]" out.mp4
```

**Result:** 7.0 s, 168 frames at 24 fps. We also ran it with the second clip turned into 30 fps first, and it worked. `settb` alone was not enough there: FFmpeg then stopped on the frame rate.

### Why are picture and sound out of step after a crossfade? <a id="xfade-offset"></a>

`xfade` starts the transition at `offset`. `acrossfade` always overlaps the end of the first clip. They only line up when `offset` is the first clip's length minus the transition. With two 4 s clips and `offset=2`:

```sh
ffmpeg -i a.mp4 -i b.mp4 -filter_complex "[0:v][1:v]xfade=transition=fade:duration=1:offset=2[v];[0:a][1:a]acrossfade=d=1[a]" -map "[v]" -map "[a]" out.mp4
```

**Result:** 6.0 s of video against 7.02 s of audio. The picture cut a second out of a.mp4 and the sound did not.

For a chain, each offset is the length of everything joined so far minus the transition. In the three-clip command the first pair makes 7 s, so the second offset is 6.

## Inputs

Public files, no account needed. Download them into one folder and run the commands there.

- [`in.mp4`](https://cdn.rendobar.com/examples/fade-in-out/in.mp4): 10 seconds of Sintel, one shot, 1280x546, 24 fps, AAC 48 kHz.
- [`a.mp4`](https://cdn.rendobar.com/examples/fade-in-out/a.mp4): 4 seconds of Sintel, a wide shot over the city, same format.
- [`b.mp4`](https://cdn.rendobar.com/examples/fade-in-out/b.mp4): 4 seconds of Sintel, the girl and the dragon, same format.

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/fade-in-out/in.mp4 \
  -o a.mp4 https://cdn.rendobar.com/examples/fade-in-out/a.mp4 \
  -o b.mp4 https://cdn.rendobar.com/examples/fade-in-out/b.mp4
```

## See the output

The pictures of each output are on the full page: [https://rendobar.com/ffmpeg/recipes/fade-in-out/](https://rendobar.com/ffmpeg/recipes/fade-in-out/)

## Related

- [Merge and concatenate videos with FFmpeg](concat-videos.md)
- [Trim a video with FFmpeg](trim-video.md)
- [Mute part of a video with FFmpeg](mute-audio-section.md)
- [Loop a video with FFmpeg](loop-video.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0.

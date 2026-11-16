# Change video speed with FFmpeg

Divide the timestamps with `setpts` to change the picture speed, and set `atempo` to the same factor so the sound keeps up. `setpts=PTS/2` with `atempo=2` doubles the speed, `setpts=2*PTS` with `atempo=0.5` halves it. Every command below ran on the same 20-second clip.

Measured 2026-11-15. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### Faster: Play a video twice as fast <a id="task-faster"></a>

Speed up picture and sound together. The voice keeps its pitch.

```sh
ffmpeg -i in.mp4 -vf setpts=PTS/2 -af atempo=2 out.mp4
```

**Result:** 10.08 s with sound. 242 frames at 24 fps: FFmpeg dropped every other frame to keep the frame rate. _(re-encode, 1.2 s, 3.2 MB, 10.08 s long)_

- Length: 20 s in, 10.08 s out
- Frames: 480 in, 242 out

### Slower: Play a video at half speed <a id="task-slower"></a>

Slow down picture and sound together. No frames are invented.

```sh
ffmpeg -i in.mp4 -vf setpts=2*PTS -af atempo=0.5 out.mp4
```

**Result:** 40.01 s with sound. All 480 frames, each held twice as long, so the file is 12 fps. _(re-encode, 2.1 s, 7.0 MB, 40.01 s long)_

- Length: 20 s in, 40.01 s out
- Frame rate: 24 in, 12 out

## Variants

### Speed up by 1.5x <a id="task-one-and-a-half"></a>

```sh
ffmpeg -i in.mp4 -vf setpts=PTS/1.5 -af atempo=1.5 out.mp4
```

**Result:** 13.38 s, 321 frames at 24 fps. Any factor works the same way: divide in `setpts`, multiply in `atempo`. _(re-encode, 1.5 s, 3.9 MB, 13.38 s long)_

### Speed up by 4x <a id="task-four"></a>

```sh
ffmpeg -i in.mp4 -vf setpts=PTS/4 -af atempo=4 out.mp4
```

**Result:** 5.08 s of picture, 4.99 s of sound, from one `atempo`. No chaining needed on FFmpeg 8.0. _(re-encode, 855 ms, 2.1 MB, 5.08 s long)_

### Slow down to quarter speed <a id="task-quarter"></a>

```sh
ffmpeg -i in.mp4 -vf setpts=4*PTS -af atempo=0.5,atempo=0.5 out.mp4
```

**Result:** 79.99 s at 6 fps. `atempo` stops at 0.5, so two of them in a row make 0.25. _(re-encode, 2.5 s, 9.4 MB, 79.99 s long)_

### Make a 10x timelapse with no sound <a id="task-timelapse"></a>

```sh
ffmpeg -i in.mp4 -vf setpts=PTS/10 -an out.mp4
```

**Result:** 2.08 s, 50 frames. FFmpeg kept 1 frame in 10 to stay at 24 fps. `-an` drops the sound. _(re-encode, 555 ms, 1.2 MB, 2.08 s long)_

### Speed up the picture and remove the sound <a id="task-video-only"></a>

```sh
ffmpeg -i in.mp4 -vf setpts=PTS/2 -an out.mp4
```

**Result:** 10.08 s, video only. Without `-an` the sound stays at full length: see the first question below. _(re-encode, 1.2 s, 3.1 MB, 10.08 s long)_

### Make smooth slow motion with new frames <a id="task-smooth"></a>

```sh
ffmpeg -t 5 -i in.mp4 -vf "minterpolate=fps=48,setpts=2*PTS" -af atempo=0.5 out.mp4
```

**Result:** The first 5 s become 9.97 s at 24 fps, every frame a new picture. `minterpolate` estimates motion for every pixel, so try it on a short clip first. _(re-encode, 12.7 s, 1.4 MB, 9.97 s long)_

### Change speed without re-encoding <a id="task-copy"></a>

```sh
ffmpeg -itsscale 0.5 -i in.mp4 -an -c copy out.mp4
```

**Result:** 10.02 s at 48 fps, all 480 frames copied untouched. Only the timestamps changed. The sound has to go. _(stream copy, 78 ms, 7.1 MB, 10.02 s long)_

### Speed up one part of a video <a id="task-part"></a>

```sh
ffmpeg -i in.mp4 -filter_complex "[0:v]trim=0:5,setpts=PTS-STARTPTS[v0];[0:a]atrim=0:5,asetpts=PTS-STARTPTS[a0];[0:v]trim=5:15,setpts=(PTS-STARTPTS)/2[v1];[0:a]atrim=5:15,asetpts=PTS-STARTPTS,atempo=2[a1];[0:v]trim=15,setpts=PTS-STARTPTS[v2];[0:a]atrim=15,asetpts=PTS-STARTPTS[a2];[v0][a0][v1][a1][v2][a2]concat=n=3:v=1:a=1[v][a]" -map "[v]" -map "[a]" out.mp4
```

**Result:** 0:00 to 0:05 at normal speed, 0:05 to 0:15 at 2x, the rest normal: 15.04 s in one pass, no temporary files. _(re-encode, 1.6 s, 4.3 MB, 15.04 s long)_

## Gotchas

### Why is my sped-up video still the same length? <a id="same-length"></a>

`setpts` only changes the picture. The sound keeps its own timing unless you change it too:

```sh
ffmpeg -i in.mp4 -vf setpts=PTS/2 out.mp4
```

**Result:** The video stream ends at 10.08 s, the audio at 20.01 s, and the file is 20.01 s long. Players hold the last frame for the second half while the sound plays at normal speed.

Add `-af atempo=2` to speed the sound up with it, or `-an` to drop it.

### Is atempo limited to 0.5 to 2.0? <a id="atempo-range"></a>

Not on current builds. FFmpeg 8.0 accepts 0.5 to 100 in one `atempo`, and `atempo=4` gave 4.99 s of sound from 20 s. Older answers chain `atempo=2,atempo=2` for 4x, which still works.

Slower than 0.5 is still out of range:

```sh
ffmpeg -i in.mp4 -vf setpts=4*PTS -af atempo=0.25 out.mp4
```

**Result:** Fails before writing anything: `Value 0.250000 for parameter 'tempo' out of range [0.5 - 100]`.

Chain two filters whose product is the factor you want: `atempo=0.5,atempo=0.5` for 0.25.

### Why does my slow motion look choppy? <a id="choppy"></a>

Half speed has half as many pictures per second. `setpts=2*PTS` keeps all 480 frames and writes a 12 fps file. Adding `-r 24` does not add motion:

```sh
ffmpeg -i in.mp4 -vf setpts=2*PTS -af atempo=0.5 -r 24 out.mp4
```

**Result:** 959 frames at 24 fps, and every other frame is a copy of the one before. The luma difference between neighbours alternated between about 3.2 and 0.04.

For new in-between pictures, interpolate first and slow down second, as in the smooth slow motion task above. Each frame then differed from the last by about 1.8, half a real step. It estimates motion for every pixel, which is why the task above runs it on the first 5 s only.

### Can I change the speed without re-encoding? <a id="no-reencode"></a>

For the picture, yes. `-itsscale` before `-i` multiplies the input timestamps, and `-c copy` keeps every frame as it was:

```sh
ffmpeg -itsscale 0.5 -i in.mp4 -an -c copy out.mp4
```

**Result:** 10.02 s, 48 fps, 480 frames, the video bytes untouched.

The sound cannot follow. A copied AAC stream plays at the speed it was encoded at, so drop it with `-an`, or re-encode the audio with `atempo` in a second step.

## Inputs

Public files, no account needed. Download them into one folder and run the commands there.

- [`in.mp4`](https://cdn.rendobar.com/examples/change-video-speed/in.mp4): 20 s of Sintel, 1280x546, 24 fps, 480 frames, H.264 and AAC.

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/change-video-speed/in.mp4
```

## See the output

The pictures of each output are on the full page: [https://rendobar.com/ffmpeg/recipes/change-video-speed/](https://rendobar.com/ffmpeg/recipes/change-video-speed/)

## Related

- [Change video frame rate with FFmpeg](change-frame-rate.md)
- [Trim a video with FFmpeg](trim-video.md)
- [Loop a video with FFmpeg](loop-video.md)
- [Convert MP4 to GIF with FFmpeg](mp4-to-gif.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0.

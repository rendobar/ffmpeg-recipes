# Stack videos side by side with FFmpeg

Use `hstack` for side by side, `vstack` for top and bottom and `xstack` for a grid. `hstack` needs every input at the same height and `vstack` at the same width, so scale the odd one first with `scale=-2:H`. Stacking builds a new picture, so the video is always re-encoded. Map the audio you want with `-map`.

Measured 2026-11-15. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### Same size: Put two videos side by side <a id="task-side-by-side"></a>

The clips share a height. Nothing to prepare.

```sh
ffmpeg -i a.mp4 -i b.mp4 -filter_complex "[0:v][1:v]hstack=inputs=2[v]" -map "[v]" -map 0:a -c:v libx264 -crf 20 -c:a copy out.mp4
```

**Result:** 1280x272, 10.0 s, 240 frames. a.mp4 on the left, b.mp4 on the right, sound from a.mp4. _(re-encode, 762 ms, 1.8 MB, 10 s long)_

- Frame: 1280x272 from two 640x272
- Audio: a.mp4's track, copied

### Any size: Put two videos of different sizes side by side <a id="task-any-size"></a>

The clips differ in height, frame rate or length. Scale and retime the odd one first.

```sh
ffmpeg -i a.mp4 -i phone.mp4 -filter_complex "[1:v]scale=-2:272,fps=24[p];[0:v][p]hstack=inputs=2[v]" -map "[v]" -map 0:a -c:v libx264 -crf 20 -c:a copy out.mp4
```

**Result:** 794x272 at a steady 24 fps. The vertical clip is scaled to 154x272 and holds its last frame after its 4 s run out. _(re-encode, 491 ms, 967 KB, 10 s long)_

- Frame: 794x272, 24 fps
- Short clip: Holds its last frame from 0:04

## Variants

### Stack two videos top and bottom <a id="task-top-bottom"></a>

```sh
ffmpeg -i a.mp4 -i b.mp4 -filter_complex "[0:v][1:v]vstack=inputs=2[v]" -map "[v]" -map 0:a -c:v libx264 -crf 20 -c:a copy out.mp4
```

**Result:** 640x544: a.mp4 above b.mp4. `vstack` needs the same width where `hstack` needs the same height. _(re-encode, 553 ms, 1.8 MB, 10 s long)_

### Make a 2x2 grid of four videos <a id="task-grid"></a>

```sh
ffmpeg -i a.mp4 -i b.mp4 -i c.mp4 -i d.mp4 -filter_complex "[0:v][1:v][2:v][3:v]xstack=inputs=4:grid=2x2[v]" -map "[v]" -map 0:a -c:v libx264 -crf 20 -c:a copy out.mp4
```

**Result:** 1280x544. `grid=2x2` places the inputs left to right, then top to bottom, with no layout to write. _(re-encode, 1.1 s, 4.0 MB, 10.04 s long)_

### Put three videos in a grid <a id="task-three-grid"></a>

```sh
ffmpeg -i a.mp4 -i b.mp4 -i c.mp4 -filter_complex "[0:v][1:v][2:v]xstack=inputs=3:layout=0_0|w0_0|0_h0:fill=black[v]" -map "[v]" -map 0:a -c:v libx264 -crf 20 -c:a copy out.mp4
```

**Result:** 1280x544 with a.mp4 top left, b.mp4 top right, c.mp4 bottom left and the fourth cell black. `w0` and `h0` are the first input's width and height. _(re-encode, 852 ms, 2.5 MB, 10 s long)_

### Put three videos in a row <a id="task-three-wide"></a>

```sh
ffmpeg -i a.mp4 -i b.mp4 -i c.mp4 -filter_complex "[0:v][1:v][2:v]hstack=inputs=3[v]" -map "[v]" -map 0:a -c:v libx264 -crf 20 -c:a copy out.mp4
```

**Result:** 1920x272. Set `inputs` to the number of clips. _(re-encode, 1.1 s, 2.5 MB, 10 s long)_

### Add a line between the two videos <a id="task-border"></a>

```sh
ffmpeg -i a.mp4 -i b.mp4 -filter_complex "[0:v]pad=iw+8:ih:0:0:color=white[l];[l][1:v]hstack=inputs=2[v]" -map "[v]" -map 0:a -c:v libx264 -crf 20 -c:a copy out.mp4
```

**Result:** 1288x272 with an 8 px white strip between the two clips. `pad` widens the left clip before it is stacked. _(re-encode, 760 ms, 1.9 MB, 10 s long)_

### Keep the sound of both videos <a id="task-both-audio"></a>

```sh
ffmpeg -i a.mp4 -i b.mp4 -filter_complex "[0:v][1:v]hstack=inputs=2[v];[0:a][1:a]amix=inputs=2[a]" -map "[v]" -map "[a]" -c:v libx264 -crf 20 -c:a aac out.mp4
```

**Result:** One stereo track with both soundtracks mixed. amix halves each input by default, see [mix two audio tracks](mix-audio.md). _(re-encode, 794 ms, 1.8 MB, 10.01 s long)_

### Stop when the shorter video ends <a id="task-shortest"></a>

```sh
ffmpeg -i a.mp4 -i phone.mp4 -filter_complex "[1:v]scale=-2:272,fps=24[p];[0:v][p]hstack=inputs=2:shortest=1[v]" -map "[v]" -map 0:a -c:v libx264 -crf 20 -c:a copy -shortest out.mp4
```

**Result:** 4.0 s, the length of phone.mp4. `shortest=1` ends the picture and `-shortest` cuts the copied audio to match. _(re-encode, 312 ms, 487 KB, 4 s long)_

## Gotchas

### "Input 1 height does not match input 0 height": how do I fix it? <a id="height-mismatch"></a>

`hstack` refuses inputs of different heights:

```sh
ffmpeg -i a.mp4 -i phone.mp4 -filter_complex hstack out.mp4
```

**Result:** Input 1 height 640 does not match input 0 height 272. No output.

Scale the odd one to the other's height with `scale=-2:272`. Use `-2`, not `-1`. With `-1` the vertical clip came out 153 wide, the stacked frame 793 wide, and libx264 stopped with "width not divisible by 2 (793x272)". `-2` rounds to an even width, 154.

### Why is my stacked video 120 fps or choppy? <a id="frame-rate"></a>

The inputs have different frame rates. hstack emits a frame whenever any input has a new one, so a 24 fps clip next to a 30 fps clip gives an uneven stream:

```sh
ffmpeg -i a.mp4 -i phone.mp4 -filter_complex "[1:v]scale=-2:272[p];[0:v][p]hstack=inputs=2[v]" -map "[v]" -map 0:a -c:v libx264 -crf 20 -c:a copy out.mp4
```

**Result:** ffprobe reports 120 fps. The file holds 336 frames in 9.92 s, an average of 33.9 per second, at uneven intervals.

Add `fps=24` to the odd input, as in the second command at the top. The same stack then came out at 24 fps with 240 frames in 10.0 s.

### Where does the audio come from? <a id="audio"></a>

Stacking filters only touch video. When you label the filter output and map it, FFmpeg writes only what you map, so add `-map 0:a` for the first clip's sound or mix both as in the task above.

With no `-map` at all, `-filter_complex hstack` still produced an audio track: a.mp4's sound, re-encoded to AAC at -36.0 LUFS against -35.9 in the source. FFmpeg picked it on its own. Map it yourself so the choice does not depend on the inputs' order.

## Inputs

Public files, no account needed. Download them into one folder and run the commands there.

- [`a.mp4`](https://cdn.rendobar.com/examples/stack-videos/a.mp4): 10 s of Sintel, the girl with the fruit, 640x272, 24 fps.
- [`b.mp4`](https://cdn.rendobar.com/examples/stack-videos/b.mp4): 10 s of Sintel, the dragon on the roof, 640x272, 24 fps.
- [`c.mp4`](https://cdn.rendobar.com/examples/stack-videos/c.mp4): 10 s of Sintel, the city and an alley, 640x272, 24 fps.
- [`d.mp4`](https://cdn.rendobar.com/examples/stack-videos/d.mp4): 10 s of Sintel, the rooftops, 640x272, 24 fps.
- [`phone.mp4`](https://cdn.rendobar.com/examples/stack-videos/phone.mp4): A 4 s vertical clip, 360x640, 30 fps.

```sh
curl --create-dirs \
  -o a.mp4 https://cdn.rendobar.com/examples/stack-videos/a.mp4 \
  -o b.mp4 https://cdn.rendobar.com/examples/stack-videos/b.mp4 \
  -o c.mp4 https://cdn.rendobar.com/examples/stack-videos/c.mp4 \
  -o d.mp4 https://cdn.rendobar.com/examples/stack-videos/d.mp4 \
  -o phone.mp4 https://cdn.rendobar.com/examples/stack-videos/phone.mp4
```

## See the output

The pictures of each output are on the full page: [https://rendobar.com/ffmpeg/recipes/stack-videos/](https://rendobar.com/ffmpeg/recipes/stack-videos/)

## Related

- [Resize a video with FFmpeg](resize-video.md)
- [Merge and concatenate videos with FFmpeg](concat-videos.md)
- [Add a watermark to a video with FFmpeg](add-watermark.md)
- [Mix two audio tracks with FFmpeg](mix-audio.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0.

# Overlay video on video with FFmpeg

For picture in picture, scale the second video with `scale` and place it on the first with `overlay=W-w-24:H-h-24` for the bottom-right corner. Add `eof_action=pass` so a shorter inset disappears when it ends instead of freezing on its last frame, and pick the sound with `-map`. The picture is re-encoded, the main audio can be copied.

Measured 2026-11-16. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### Corner: Put a video in the bottom-right corner of another <a id="task-corner"></a>

The inset plays from the start in the bottom-right corner.

```sh
ffmpeg -i main.mp4 -i inset.mp4 -filter_complex "[1:v]scale=320:-2[pip];[0:v][pip]overlay=W-w-24:H-h-24:eof_action=pass[v]" -map "[v]" -map 0:a -c:v libx264 -crf 20 -c:a copy out.mp4
```

**Result:** 20.0 s at 1280x720. The 640x360 inset shrinks to 320x180, 24 px from the right and bottom edges, plays from 0:00 to 0:10 and then leaves the main video clear. _(re-encode, 2.1 s, 6.2 MB, 20 s long)_

- Inset: 320x180 at 936,516
- After 0:10: Gone, no frozen frame

### Timed: Start the inset at 0:05 with a white border <a id="task-timed"></a>

The inset starts later and gets a border.

```sh
ffmpeg -i main.mp4 -i inset.mp4 -filter_complex "[1:v]scale=320:-2,pad=iw+8:ih+8:4:4:white,setpts=PTS-STARTPTS+5/TB[pip];[0:v][pip]overlay=W-w-24:H-h-24:eof_action=pass[v]" -map "[v]" -map 0:a -c:v libx264 -crf 20 -c:a copy out.mp4
```

**Result:** The corner is empty until 0:05.000, then the inset plays from its first frame inside 4 px of white. Its last frame shows at 0:14.958 and it is gone at 0:15.000. _(re-encode, 2.2 s, 6.2 MB, 20 s long)_

- Inset appears: 0:05.000, on its first frame
- Border: 4 px white, 328x188

## Variants

### Put the inset in the top-left corner <a id="task-top-left"></a>

```sh
ffmpeg -i main.mp4 -i inset.mp4 -filter_complex "[1:v]scale=320:-2[pip];[0:v][pip]overlay=24:24:eof_action=pass[v]" -map "[v]" -map 0:a -c:v libx264 -crf 20 -c:a copy out.mp4
```

**Result:** 24 px from the top and left. `W-w-24:24` put it top right, `24:H-h-24` bottom left and `(W-w)/2:(H-h)/2` in the centre, each checked on a frame. _(re-encode, 2.1 s, 6.5 MB, 20 s long)_

### Size the inset relative to the main video <a id="task-relative-size"></a>

```sh
ffmpeg -i main.mp4 -i inset.mp4 -filter_complex "[0:v]split[m][r];[1:v][r]scale=rw/4:-2[pip];[m][pip]overlay=W-w-24:H-h-24:eof_action=pass[v]" -map "[v]" -map 0:a -c:v libx264 -crf 20 -c:a copy out.mp4
```

**Result:** `scale` reads the main video's width from its second input as `rw`, so `rw/4` gave 320x180 on the 1280x720 main. The file is byte for byte the first command's. _(re-encode, 2.1 s, 6.2 MB, 20 s long)_

### Round the inset's corners <a id="task-rounded"></a>

```sh
ffmpeg -i main.mp4 -i inset.mp4 -filter_complex "[1:v]scale=320:-2,format=yuva420p,geq=lum='p(X,Y)':a='if(gt(abs(W/2-X),W/2-16)*gt(abs(H/2-Y),H/2-16),if(lte(hypot(16-(W/2-abs(W/2-X)),16-(H/2-abs(H/2-Y))),16),255,0),255)'[pip];[0:v][pip]overlay=W-w-24:H-h-24:eof_action=pass[v]" -map "[v]" -map 0:a -c:v libx264 -crf 20 -c:a copy out.mp4
```

**Result:** Corners with a 16 px radius. `format=yuva420p` adds an alpha channel, `geq` sets it to 0 outside the rounded corners, and `overlay` lets the main video show there. Change all five 16s to change the radius. _(re-encode, 2.3 s, 6.2 MB, 20 s long)_

### Show the inset only between 0:02 and 0:08 <a id="task-between"></a>

```sh
ffmpeg -i main.mp4 -i inset.mp4 -filter_complex "[1:v]scale=320:-2[pip];[0:v][pip]overlay=W-w-24:H-h-24:enable='between(t,2,8)'[v]" -map "[v]" -map 0:a -c:v libx264 -crf 20 -c:a copy out.mp4
```

**Result:** The corner shows the inset from frame 48 (0:02.000) to frame 192 (0:08.000), both ends included. It shows the inset's own 0:02 to 0:08, because `enable` switches it on and off without moving it in time. _(re-encode, 2.0 s, 6.2 MB, 20 s long)_

### Use the inset's sound instead <a id="task-inset-audio"></a>

```sh
ffmpeg -i main.mp4 -i inset.mp4 -filter_complex "[1:v]scale=320:-2[pip];[0:v][pip]overlay=W-w-24:H-h-24:eof_action=pass[v]" -map "[v]" -map 1:a -c:v libx264 -crf 20 -c:a copy out.mp4
```

**Result:** The 10.0 s audio track of inset.mp4 in a 20.0 s file. The last 10 s have no sound. _(re-encode, 2.0 s, 6.1 MB, 20 s long)_

### Keep both soundtracks <a id="task-both-audio"></a>

```sh
ffmpeg -i main.mp4 -i inset.mp4 -filter_complex "[1:v]scale=320:-2,pad=iw+8:ih+8:4:4:white,setpts=PTS-STARTPTS+5/TB[pip];[0:v][pip]overlay=W-w-24:H-h-24:eof_action=pass[v];[1:a]adelay=5s:all=1[ia];[0:a][ia]amix=inputs=2:duration=first:normalize=0[a]" -map "[v]" -map "[a]" -c:v libx264 -crf 20 -c:a aac out.mp4
```

**Result:** One track with both. `adelay=5s` starts the inset's sound at 0:05 with its picture, and `normalize=0` keeps the main audio at its own level. Subtracting main.mp4 left -61 to -64 dBFS before 0:05 and the inset's -43 to -46 dBFS from 0:05 to 0:15. _(re-encode, 2.1 s, 6.2 MB, 20.01 s long)_

### Loop a short inset for the whole video <a id="task-loop"></a>

```sh
ffmpeg -i main.mp4 -stream_loop -1 -i inset.mp4 -filter_complex "[1:v]scale=320:-2[pip];[0:v][pip]overlay=W-w-24:H-h-24:shortest=1[v]" -map "[v]" -map 0:a -c:v libx264 -crf 20 -c:a copy out.mp4
```

**Result:** The 10 s inset plays twice and restarts on its first frame at 0:10. `shortest=1` ends the picture with main.mp4 at 20.0 s, since the looped input never ends. _(re-encode, 2.2 s, 6.5 MB, 20 s long)_

### Make the inset semi-transparent <a id="task-transparent"></a>

```sh
ffmpeg -i main.mp4 -i inset.mp4 -filter_complex "[1:v]scale=320:-2,format=yuva420p,colorchannelmixer=aa=0.6[pip];[0:v][pip]overlay=W-w-24:H-h-24:eof_action=pass[v]" -map "[v]" -map 0:a -c:v libx264 -crf 20 -c:a copy out.mp4
```

**Result:** The inset at 60% opacity, with the main video showing through it. `colorchannelmixer=aa=0.6` scales the alpha channel that `format=yuva420p` adds. _(re-encode, 2.3 s, 6.5 MB, 20 s long)_

## Gotchas

### Why does the inset freeze on its last frame? <a id="frozen"></a>

When the inset ends before the main video, `overlay` repeats its last frame until the main video ends. That is the default, `eof_action=repeat`:

```sh
ffmpeg -i main.mp4 -i inset.mp4 -filter_complex "[1:v]scale=320:-2[pip];[0:v][pip]overlay=W-w-24:H-h-24[v]" -map "[v]" -map 0:a -c:v libx264 -crf 20 -c:a copy out.mp4
```

**Result:** From 0:10 to 0:20 the corner shows the inset's last frame, 0:09.958, in every frame checked. The main video keeps playing behind it.

Add `eof_action=pass` to drop the inset when it ends, as the commands at the top do. To end the whole video with the inset instead, use `shortest=1` in `overlay` and `-shortest` for the copied audio. That gave a 10.0 s file.

### How do I start the inset at a later time? <a id="start-time"></a>

Shift its timestamps with `setpts=PTS-STARTPTS+5/TB`, as in the second command at the top. `enable` looks like the same thing and is not: it shows the inset from 0:05, but the inset has been playing since 0:00.

```sh
ffmpeg -i main.mp4 -i inset.mp4 -filter_complex "[1:v]scale=320:-2[pip];[0:v][pip]overlay=W-w-24:H-h-24:enable='gte(t,5)'[v]" -map "[v]" -map 0:a -c:v libx264 -crf 20 -c:a copy out.mp4
```

**Result:** At 0:05.000 the corner shows the inset's frame from 0:05, so its first 5 s never appear. From 0:10 it freezes on its last frame.

`-itsoffset 5` before `-i inset.mp4` delays the picture the same way `setpts` does. It does not carry through `amix`: mixed with the main audio after `-itsoffset 5`, the inset's sound still started at 0:00. Delay the sound with `adelay`, as in the both-soundtracks task.

### Which audio ends up in the output? <a id="audio"></a>

The one you map. `-map 0:a` keeps the main video's sound and `-map 1:a` the inset's. A mapped track keeps its own length, so the inset's 10.0 s of audio ended at 0:10 in a 20.0 s file.

With no `-map` at all, FFmpeg chose for you. Both inputs have stereo tracks, and it took the first input's: main.mp4's sound at -31.6 LUFS, re-encoded to AAC, where the inset's measures -40.5 LUFS. Map the track yourself so the choice does not depend on the order of the inputs.

## Inputs

Public files, no account needed. Download them into one folder and run the commands there.

- [`main.mp4`](https://cdn.rendobar.com/examples/picture-in-picture/main.mp4): 20 s of Sintel, 1280x720, 24 fps: the city from above, the alley, the girl.
- [`inset.mp4`](https://cdn.rendobar.com/examples/picture-in-picture/inset.mp4): 10 s of Sintel, 640x360, 24 fps: the baby dragon and the girl.

```sh
curl --create-dirs \
  -o main.mp4 https://cdn.rendobar.com/examples/picture-in-picture/main.mp4 \
  -o inset.mp4 https://cdn.rendobar.com/examples/picture-in-picture/inset.mp4
```

## See the output

The pictures of each output are on the full page: [https://rendobar.com/ffmpeg/recipes/picture-in-picture/](https://rendobar.com/ffmpeg/recipes/picture-in-picture/)

## Related

- [Add a watermark to a video with FFmpeg](add-watermark.md)
- [Add a blurred background to a video with FFmpeg](blurred-background-video.md)
- [Stack videos side by side with FFmpeg](stack-videos.md)
- [Mix two audio tracks with FFmpeg](mix-audio.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0. Cropped to 16:9 by us.

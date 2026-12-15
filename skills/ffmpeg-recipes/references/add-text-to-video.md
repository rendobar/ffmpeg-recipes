# Add text to a video with FFmpeg

Use the `drawtext` filter with a font file, the text, a size, a colour and a position: `x=(w-tw)/2` centers it. Add `box=1` for a background. Inside the text, write a colon as `\:`, and put anything with apostrophes in a file and pass it with `textfile`.

Measured 2026-11-15. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### Centered: Put text in the center of a video <a id="task-center"></a>

A title or label in the middle of the frame.

```sh
ffmpeg -i in.mp4 -vf "drawtext=fontfile=Inter.ttf:text='Sintel':fontsize=64:fontcolor=white:x=(w-tw)/2:y=(h-th)/2" -c:a copy out.mp4
```

**Result:** White 64 px text centered on every frame. `tw` and `th` are the width and height of the rendered text. _(re-encode, 2.1 s, 5.6 MB, 20 s long)_

- Position: x=(w-tw)/2, y=(h-th)/2
- Audio: Copied, not re-encoded

### Caption: Add a caption at the bottom on a dark box <a id="task-caption"></a>

Text over moving footage that has to stay readable on any background.

```sh
ffmpeg -i in.mp4 -vf "drawtext=fontfile=Inter.ttf:text='The dragon wakes up':fontsize=36:fontcolor=white:box=1:boxcolor=black@0.5:boxborderw=16:x=(w-tw)/2:y=h-th-48" -c:a copy out.mp4
```

**Result:** The line sits 48 px above the bottom on a half-transparent black box with 16 px of padding. It stays readable on the bright shots and the dark ones. _(re-encode, 1.9 s, 5.5 MB, 20 s long)_

- Box: black@0.5, 16 px padding
- Position: Centered, 48 px from the bottom

## Variants

### Burn in a timecode <a id="task-timecode"></a>

```sh
ffmpeg -i in.mp4 -vf "drawtext=fontfile=Inter.ttf:timecode='00\:00\:00\:00':rate=24:fontsize=32:fontcolor=white:box=1:boxcolor=black@0.6:boxborderw=8:x=24:y=24" -c:a copy out.mp4
```

**Result:** 00:00:00:00 on the first frame, 00:00:19:23 on the last. Without `rate` FFmpeg stops with "Valid timecode frame rate must be specified". _(re-encode, 1.9 s, 5.6 MB, 20 s long)_

### Show the running time <a id="task-running-time"></a>

```sh
ffmpeg -i in.mp4 -vf "drawtext=fontfile=Inter.ttf:text='%{pts\:hms}':fontsize=32:fontcolor=white:box=1:boxcolor=black@0.6:boxborderw=8:x=24:y=24" -c:a copy out.mp4
```

**Result:** Hours, minutes, seconds and milliseconds of each frame: 00:00:08.500 at 8.5 s. _(re-encode, 2.0 s, 5.6 MB, 20 s long)_

### Show the frame number <a id="task-frame-number"></a>

```sh
ffmpeg -i in.mp4 -vf "drawtext=fontfile=Inter.ttf:text='Frame %{frame_num}':fontsize=32:fontcolor=white:box=1:boxcolor=black@0.6:boxborderw=8:x=w-tw-24:y=24" -c:a copy out.mp4
```

**Result:** Counts from Frame 0. At 8.5 s it reads Frame 204. `%{n}` gave the same numbers. _(re-encode, 1.8 s, 5.6 MB, 20 s long)_

### Show text only between two times <a id="task-between"></a>

```sh
ffmpeg -i in.mp4 -vf "drawtext=fontfile=Inter.ttf:text='Scales':fontsize=64:fontcolor=white:x=(w-tw)/2:y=(h-th)/2:enable='between(t,2,6)'" -c:a copy out.mp4
```

**Result:** No text at 1.9 s, text from 2.0 s through 6.0 s, gone at 6.1 s. _(re-encode, 1.8 s, 5.6 MB, 20 s long)_

### Add several lines of text <a id="task-multi-line"></a>

```sh
ffmpeg -i in.mp4 -vf "drawtext=fontfile=Inter.ttf:textfile=text.txt:text_align=C:line_spacing=12:fontsize=36:fontcolor=white:box=1:boxcolor=black@0.5:boxborderw=16:x=(w-tw)/2:y=h-th-40" -c:a copy out.mp4
```

**Result:** Both lines of text.txt, centered on one box, 12 px apart. The colon and the apostrophe came out as typed. _(re-encode, 1.8 s, 5.6 MB, 20 s long)_

### Size the text to the video <a id="task-relative-size"></a>

```sh
ffmpeg -i in.mp4 -vf "drawtext=fontfile=Inter.ttf:text='Sintel':fontsize=h/8:fontcolor=white:x=(w-tw)/2:y=(h-th)/2" -c:a copy out.mp4
```

**Result:** `fontsize` takes an expression. "Sintel" measured 169x52 px on this 546-line video and 335x103 px on a 1080-line frame. _(re-encode, 1.7 s, 5.6 MB, 20 s long)_

### Scroll text across the screen <a id="task-scroll"></a>

```sh
ffmpeg -i in.mp4 -vf "drawtext=fontfile=Inter.ttf:text='Sintel, Blender Foundation, 2010':fontsize=36:fontcolor=white:box=1:boxcolor=black@0.5:boxborderw=12:x=w-mod(t*200\,w+tw):y=h-th-40" -c:a copy out.mp4
```

**Result:** The line enters from the right and moves left 200 px a second, then comes round again. The comma inside `mod()` is written `\,` so the filter does not split there. _(re-encode, 1.8 s, 6.0 MB, 20 s long)_

## Gotchas

### How do I escape colons and apostrophes in drawtext? <a id="escaping"></a>

A colon ends an option in a filter, even inside quotes. This fails before any frame is read:

```sh
ffmpeg -i in.mp4 -vf "drawtext=fontfile=Inter.ttf:text='Scales: day 1':fontsize=40:fontcolor=white" -c:a copy out.mp4
```

**Result:** No option name near ' day 1:fontsize=40:fontcolor=white'

Write it as `\:` and the text draws: `text='Scales\: day 1'`. The same goes for the colons in `%{pts\:hms}` and in a timecode.

Apostrophes are worse because they are also the filter's quote mark. With `text=She\'s here` the apostrophe opened a quote and swallowed the rest of the filter: the frame showed `Shes here:fontsize=36:fontcolor=white:box=1:...` in small black type in the top-left corner. Other escapes we tried dropped the apostrophe and drew "Shes here".

Put the text in a file instead. `textfile=text.txt` drew `Scales: day 1` and `She's not giving up` exactly as typed, on two lines, with no escaping at all.

### Why does the timestamp start at zero when I cut with -ss? <a id="running-time-ss"></a>

`-ss` before `-i` resets the timestamps, so `%{pts\:hms}` counts from the cut, not from the start of the source:

```sh
ffmpeg -ss 5 -i in.mp4 -vf "drawtext=fontfile=Inter.ttf:text='%{pts\:hms}':fontsize=40:fontcolor=white" -c:a copy out.mp4
```

**Result:** The first frame reads 00:00:00.000, although it is 5 s into in.mp4.

Add the offset to the expansion, `%{pts\:hms\:5}`, or keep the source timestamps with `-copyts` before `-i`. Both made the first frame read 00:00:05.000.

### Why does fontfile fail with a Windows path? <a id="font-path"></a>

The colon after the drive letter ends the option, so FFmpeg reads the rest of the path as the next one:

```sh
ffmpeg -i in.mp4 -vf "drawtext=fontfile=C:/Windows/Fonts/arial.ttf:text=Hi:fontsize=40" -c:a copy out.mp4
```

**Result:** No option name near '/Windows/Fonts/arial.ttf:text=Hi:fontsize=40'

Escape the colon and quote the path: `fontfile='C\:/Windows/Fonts/arial.ttf'`. That ran. A font file next to the video, as in every command on this page, needs neither. Rendobar fetches `Inter.ttf` with the video, so the same command runs there.

## Inputs

Public files, no account needed. Download them into one folder and run the commands there.

- [`in.mp4`](https://cdn.rendobar.com/examples/add-text-to-video/in.mp4): 20 seconds of Sintel, 1280x546, 24 fps, H.264 and AAC.
- [`Inter.ttf`](https://cdn.rendobar.com/examples/add-text-to-video/Inter.ttf): Inter, an open-licence font. Every command loads it with fontfile.
- [`text.txt`](https://cdn.rendobar.com/examples/add-text-to-video/text.txt): Two lines of text with a colon and an apostrophe.

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/add-text-to-video/in.mp4 \
  -o Inter.ttf https://cdn.rendobar.com/examples/add-text-to-video/Inter.ttf \
  -o text.txt https://cdn.rendobar.com/examples/add-text-to-video/text.txt
```

## See the output

The pictures of each output are on the full page: [https://rendobar.com/ffmpeg/recipes/add-text-to-video/](https://rendobar.com/ffmpeg/recipes/add-text-to-video/)

## Related

- [Add subtitles to a video with FFmpeg](add-subtitles.md)
- [Add a watermark to a video with FFmpeg](add-watermark.md)
- [Trim a video with FFmpeg](trim-video.md)
- [Extract a thumbnail from a video with FFmpeg](video-thumbnail.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0.

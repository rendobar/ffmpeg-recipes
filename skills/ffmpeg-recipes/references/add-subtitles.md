# Add subtitles to a video with FFmpeg

For a track viewers can turn off, mux the SRT in with `-c copy -c:s mov_text`. Nothing is re-encoded, so the command ran in 60 ms on our test machine. To make the text part of the picture, burn it with `-vf subtitles=subs.srt` and style it with `force_style`. Every command below ran on the same 40-second clip.

Measured 2026-12-25. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### Soft: Add an SRT file as a subtitle track in MP4 <a id="task-soft"></a>

Viewers can switch the subtitles on and off. No re-encode.

```sh
ffmpeg -i in.mp4 -i subs.srt -map 0 -map 1 -c copy -c:s mov_text -metadata:s:s:0 language=eng out.mp4
```

**Result:** Video and audio copied, a third stream of `mov_text` tagged `eng` and on by default. _(stream copy, 60 ms, 7.8 MB, 40 s long)_

- Subtitle stream: mov_text, eng, default
- Video and audio: Copied, not re-encoded

### Burned in: Burn subtitles into the video <a id="task-burn"></a>

The text has to show everywhere, including players and sites with no subtitle support.

```sh
ffmpeg -i in.mp4 -vf subtitles=subs.srt -c:a copy out.mp4
```

**Result:** All ten lines drawn into the picture in white with a black outline. The video is re-encoded, the audio copied. _(re-encode, 3.4 s, 5.4 MB, 40 s long)_

- Default style: White, black outline
- Video: Re-encoded

## Variants

### Change the font, size and colour of burned subtitles <a id="task-style"></a>

```sh
ffmpeg -i in.mp4 -vf "subtitles=subs.srt:fontsdir=.:force_style='FontName=Inter,FontSize=22,PrimaryColour=&H00FFFF&,Outline=2,MarginV=30'" -c:a copy out.mp4
```

**Result:** Yellow Inter with a 2-unit outline, 30 units up from the bottom. `fontsdir=.` makes libass load Inter.ttf from the folder. _(re-encode, 4.1 s, 5.4 MB, 40 s long)_

### Put a background box behind subtitles <a id="task-box"></a>

```sh
ffmpeg -i in.mp4 -vf "subtitles=subs.srt:fontsdir=.:force_style='FontName=Inter,FontSize=18,BorderStyle=3,Outline=8,OutlineColour=&H80000000&,MarginV=24'" -c:a copy out.mp4
```

**Result:** Each cue sits on a half-transparent black box sized to the text. _(re-encode, 4.1 s, 5.3 MB, 40 s long)_

### Move subtitles to the top <a id="task-top"></a>

```sh
ffmpeg -i in.mp4 -vf "subtitles=subs.srt:force_style='Alignment=6,MarginV=24'" -c:a copy out.mp4
```

**Result:** Every cue at the top center, 24 units below the edge. _(re-encode, 3.7 s, 5.3 MB, 40 s long)_

### Add subtitles to MKV, on by default <a id="task-mkv"></a>

```sh
ffmpeg -i in.mp4 -i subs.srt -map 0 -map 1 -c copy -metadata:s:s:0 language=eng -disposition:s:0 default out.mkv
```

**Result:** The SRT goes in as SubRip, unchanged, tagged `eng` with the default flag set. Without `-disposition` the flag was 0. _(stream copy, 80 ms, 7.8 MB, 40.02 s long)_

### Delay the subtitles by 1.5 seconds <a id="task-delay"></a>

```sh
ffmpeg -i in.mp4 -itsoffset 1.5 -i subs.srt -map 0 -map 1 -c copy -c:s mov_text out.mp4
```

**Result:** The first line now appears at 1.500 s instead of 0.000 s. `-itsoffset` shifts only the input it is written before. _(stream copy, 60 ms, 7.8 MB, 40 s long)_

### Burn the subtitle track already inside a video <a id="task-from-mkv"></a>

```sh
ffmpeg -i in.mkv -vf subtitles=in.mkv -c:a copy out.mp4
```

**Result:** The SubRip track inside in.mkv drawn into the picture. The decoded video matches the burn of subs.srt frame for frame. _(re-encode, 3.8 s, 5.4 MB, 40.04 s long)_

## Gotchas

### Why are my burned subtitles so big, or so small? <a id="font-size"></a>

`FontSize` is not in pixels. libass lays SRT subtitles out on a 288-line canvas and scales that canvas to the video height, so the same number grows with the resolution. We burned the cue "A dragon." with `FontSize=24` onto blank frames of four sizes and measured the text with the `bbox` filter:

- 640x272: 20 px tall
- 1280x546: 39 px tall
- 1920x818: 58 px tall
- 1080x1920 (vertical): 134 px tall

To work in pixels, set `PlayResY` to the video height. The canvas then matches the frame:

```sh
ffmpeg -i in.mp4 -vf "subtitles=subs.srt:force_style='FontSize=24,PlayResY=546'" -c:a copy out.mp4
```

**Result:** On a blank 1280x546 frame, "A dragon." came out 22 px tall, against 39 px without `PlayResY`. The command above ran on in.mp4 in full.

### Why does -c copy fail when I add an SRT to an MP4? <a id="mp4-copy"></a>

MP4 has no slot for SubRip. With `-c copy` FFmpeg tries to copy the SRT as it is and stops before writing anything:

```sh
ffmpeg -i in.mp4 -i subs.srt -map 0 -map 1 -c copy out.mp4
```

**Result:** Could not find tag for codec subrip in stream #2, codec not currently supported in container

Add `-c:s mov_text` after `-c copy`. Video and audio are still copied, only the subtitles are converted. MKV takes SubRip as it is, so the same command with `out.mkv` works without it.

Check the default flag too. The MP4 `mov_text` track came out with `default=1`. The MKV SubRip track came out with `default=0`, which many players read as off. `-disposition:s:0 default` sets it.

### Why does the subtitles filter fail with a Windows path? <a id="windows-path"></a>

The colon after the drive letter ends the filename. FFmpeg reads the rest as the next option, `original_size`:

```sh
ffmpeg -i in.mp4 -vf "subtitles=D:/rendobar/_recipe-media/cdn/add-subtitles/subs.srt" -c:a copy out.mp4
```

**Result:** Unable to parse "original_size" option value "/rendobar/_recipe-media/cdn/add-subtitles/subs.srt" as image size

Escape the colon and quote the path inside the filter. The pin is a Linux build with no drive letters, so we ran this on a folder named `clips:2026`, which has the same colon:

```sh
ffmpeg -i in.mp4 -vf "subtitles='/tmp/clips\:2026/subs.srt'" -c:a copy out.mp4
```

**Result:** Runs and burns the subtitles, with output byte for byte the same as the burn above. A path with no colon, like `subs.srt`, needs neither.

An `https` URL has the same colon problem. Unescaped, `subtitles=https://cdn.rendobar.com/examples/add-subtitles/subs.srt` failed with the same `original_size` error. [Burning subtitles into a video with FFmpeg](https://rendobar.com/blog/ffmpeg-burn-subtitles/) covers the escaping for paths and URLs.

## Inputs

Public files, no account needed. Download them into one folder and run the commands there.

- [`in.mp4`](https://cdn.rendobar.com/examples/add-subtitles/in.mp4): The first 40 seconds of Sintel, 1280x546, 24 fps, H.264 and AAC.
- [`subs.srt`](https://cdn.rendobar.com/examples/add-subtitles/subs.srt): The film's English subtitles for those 40 seconds, 10 cues, UTF-8.
- [`in.mkv`](https://cdn.rendobar.com/examples/add-subtitles/in.mkv): in.mp4 with subs.srt already inside as a SubRip track.
- [`Inter.ttf`](https://cdn.rendobar.com/examples/add-subtitles/Inter.ttf): Inter, an open-licence font, loaded by the styled commands through fontsdir.

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/add-subtitles/in.mp4 \
  -o subs.srt https://cdn.rendobar.com/examples/add-subtitles/subs.srt \
  -o in.mkv https://cdn.rendobar.com/examples/add-subtitles/in.mkv \
  -o Inter.ttf https://cdn.rendobar.com/examples/add-subtitles/Inter.ttf
```

## See the output

The pictures of each output are on the full page: [https://rendobar.com/ffmpeg/recipes/add-subtitles/](https://rendobar.com/ffmpeg/recipes/add-subtitles/)

## Related

- [Add text to a video with FFmpeg](add-text-to-video.md)
- [Add a watermark to a video with FFmpeg](add-watermark.md)
- [Remove audio from a video with FFmpeg](remove-audio.md)
- [Convert MOV, MKV, WebM or AVI to MP4 with FFmpeg](convert-to-mp4.md)
- [Extract subtitles from MKV and MP4 with FFmpeg](extract-subtitles.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0.

# Extract subtitles from MKV and MP4 with FFmpeg

Run `ffmpeg -i in.mkv -map 0:s:0 -c copy out.srt` to extract the first subtitle track from an MKV as an SRT file. `0:s:0` counts subtitle tracks only, from zero, and `-c copy` writes the cues unchanged. Leave out `-c copy` when the format changes: an MP4's mov_text track, or output to WebVTT or ASS.

Measured 2026-11-16. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### First track: Extract the first subtitle track from an MKV <a id="task-first"></a>

The file has one subtitle track, or you already know which one you want.

```sh
ffmpeg -i in.mkv -map 0:s:0 -c copy out.srt
```

**Result:** All 13 English cues, 0:00.000 to 1:54.250. The file is byte for byte the SRT that went into the MKV. _(stream copy, 71 ms, 1 KB)_

- Cues: 13 of 13
- Against the source SRT: byte for byte

### By language: Extract the subtitle track in one language <a id="task-language"></a>

The file has several languages and you want one by its tag, wherever it sits.

```sh
ffmpeg -i in.mkv -map 0:s:m:language:spa -c copy out.srt
```

**Result:** The Spanish track, 13 cues in UTF-8, picked by its `spa` tag. It is the same file `-map 0:3` gives, without looking up where the track sits. _(stream copy, 68 ms, 1 KB)_

- Picked: track 0:3, spa
- Cues: 13 of 13

## Variants

### List the subtitle tracks in a file <a id="task-list"></a>

```sh
ffprobe -v error -select_streams s -show_entries stream=index,codec_name:stream_tags=language,title -of csv=p=0 in.mkv
```

**Result:** Three lines, one per track: `2,subrip,eng,English`, `3,subrip,spa,Spanish (test track)`, `4,ass,eng,English (styled)`. The first number is the stream index `-map 0:2` takes. _(read-only, 67 ms)_

### Extract subtitles from an MP4 to SRT <a id="task-mp4"></a>

```sh
ffmpeg -i in.mp4 -map 0:s:0 out.srt
```

**Result:** 13 cues, byte for byte the source SRT. The MP4 stores them as mov_text, so FFmpeg converts them, which is why there is no `-c copy`. _(re-encode, 67 ms, 1 KB)_

### Extract subtitles to WebVTT (.vtt) <a id="task-vtt"></a>

```sh
ffmpeg -i in.mkv -map 0:s:0 out.vtt
```

**Result:** A `WEBVTT` file with all 13 cues, 101 bytes smaller than the SRT because WebVTT drops the cue numbers and the hours when they are zero. _(re-encode, 71 ms, 1 KB)_

### Extract an ASS track and keep its styling <a id="task-ass-copy"></a>

```sh
ffmpeg -i in.mkv -map 0:s:2 -c copy out.ass
```

**Result:** 13 `Dialogue` lines and the track's own `Style: Default,Georgia,22` line, unchanged. Converting this track to SRT instead turns the style into `font` tags on every cue. _(stream copy, 82 ms, 2 KB)_

### Convert an SRT track to ASS <a id="task-to-ass"></a>

```sh
ffmpeg -i in.mkv -map 0:s:0 out.ass
```

**Result:** 13 `Dialogue` lines under FFmpeg's default style, Arial 16 in white. Restyle every cue at once by editing that one `Style:` line. _(re-encode, 70 ms, 2 KB)_

### Extract every subtitle track, one file each <a id="task-all-files"></a>

```sh
ffmpeg -i in.mkv -map 0:s:0 -c copy eng.srt -map 0:s:1 -c copy spa.srt -map 0:s:2 -c copy eng.ass
```

**Result:** `eng.srt`, `spa.srt` and `eng.ass` from one read of the file. Each `-map` applies to the output named after it. `-map 0:s out_%d.srt` does not do this: it fails with "srt muxer does not support more than one stream of type subtitle". _(stream copy, 71 ms, 3 KB)_

### Extract all subtitle tracks into one file <a id="task-all-mkv"></a>

```sh
ffmpeg -i in.mkv -map 0:s -c copy subs.mkv
```

**Result:** A 4 KB MKV with only the three subtitle tracks, their language and title tags kept. Name it `.mkv`: FFmpeg 8.0 stops on `subs.mks` with "Unable to choose an output format". _(stream copy, 71 ms, 4 KB, 114.25 s long)_

### Convert an SRT file to WebVTT <a id="task-srt-to-vtt"></a>

```sh
ffmpeg -i subs.srt subs.vtt
```

**Result:** 13 cues in WebVTT, identical to the file extracted straight from the MKV to `.vtt`. _(re-encode, 67 ms, 1 KB)_

## Gotchas

### Why does -c copy fail on an MP4's subtitles? <a id="mov-text"></a>

MP4 stores text subtitles as mov_text, and an `.srt` file can only hold SRT. A copy would put mov_text in an SRT file, so FFmpeg refuses:

```sh
ffmpeg -i in.mp4 -map 0:s:0 -c copy out.srt
```

**Result:** "Unsupported subtitles codec: mov_text", then "Could not write header". The out.srt it leaves behind is empty.

Drop `-c copy` and FFmpeg converts the cues. From our MP4 that gave an SRT identical, byte for byte, to the one we muxed in. The same goes for any change of format: SRT to WebVTT, SRT to ASS, ASS to SRT.

### -map 0:s:1 or -map 0:3, which number picks the track? <a id="which-number"></a>

Both work, counted differently. `0:3` is the stream index, counting video and audio too, the number ffprobe prints. `0:s:1` counts subtitle tracks only. In our MKV the Spanish track is `0:3` and `0:s:1`, and both gave the same file.

Mix them up and the map points past the last track. Taking ffprobe's 3 as a subtitle number:

```sh
ffmpeg -i in.mkv -map 0:s:3 -c copy out.srt
```

**Result:** "Stream map '' matches no streams", and nothing is written. The MKV has three subtitle tracks, `0:s:0` to `0:s:2`.

A language tag avoids the counting: `-map 0:s:m:language:spa`. When two tracks share the tag, as our English SRT and English ASS do, `language:eng` maps both and the SRT output fails with "srt muxer does not support more than one stream of type subtitle". Use the index then.

### Why are lines missing after converting an SRT? <a id="encoding"></a>

The file is not UTF-8. FFmpeg reads text subtitles as UTF-8 and silently skips every cue it cannot decode, with exit code 0. Our Latin-1 copy of the Spanish track:

```sh
ffmpeg -i latin1.srt out.vtt
```

**Result:** 7 of 13 cues written. All six cues with á, é, ó or ¿ are gone, and the log says "Invalid UTF-8 in decoded subtitles text; maybe missing -sub_charenc option".

Name the encoding before `-i`:

```sh
ffmpeg -sub_charenc ISO-8859-1 -i latin1.srt out.vtt
```

**Result:** 13 of 13 cues, written as UTF-8 with every accent in place.

### Can FFmpeg turn PGS or DVD subtitles into SRT? <a id="bitmap"></a>

No. PGS (Blu-ray) and VobSub (DVD) tracks are pictures of text, and FFmpeg converts subtitles text to text or picture to picture, never across. It says so when asked for the other direction, a text track into the DVD picture format:

```sh
ffmpeg -i in.mkv -map 0:s:0 -c:s dvdsub out.mkv
```

**Result:** "Subtitle encoding currently only possible from text to text or bitmap to bitmap". Nothing is written.

## Inputs

Public files, no account needed. Download them into one folder and run the commands there.

- [`in.mkv`](https://cdn.rendobar.com/examples/extract-subtitles/in.mkv): 2 minutes of Sintel, 854x364, with three subtitle tracks: English SRT, a Spanish SRT test track we translated, English ASS with a styled font.
- [`in.mp4`](https://cdn.rendobar.com/examples/extract-subtitles/in.mp4): The same 2 minutes with the English and Spanish cues as mov_text, the text subtitle format MP4 holds.
- [`subs.srt`](https://cdn.rendobar.com/examples/extract-subtitles/subs.srt): The film's English subtitles for those 2 minutes, 13 cues, UTF-8.
- [`latin1.srt`](https://cdn.rendobar.com/examples/extract-subtitles/latin1.srt): The Spanish test track saved as ISO-8859-1 (Latin-1), the way older subtitle files often are.

```sh
curl --create-dirs \
  -o in.mkv https://cdn.rendobar.com/examples/extract-subtitles/in.mkv \
  -o in.mp4 https://cdn.rendobar.com/examples/extract-subtitles/in.mp4 \
  -o subs.srt https://cdn.rendobar.com/examples/extract-subtitles/subs.srt \
  -o latin1.srt https://cdn.rendobar.com/examples/extract-subtitles/latin1.srt
```

## See the output

The pictures of each output are on the full page: [https://rendobar.com/ffmpeg/recipes/extract-subtitles/](https://rendobar.com/ffmpeg/recipes/extract-subtitles/)

## Related

- [Add subtitles to a video with FFmpeg](add-subtitles.md)
- [FFprobe commands for video info, streams and JSON](get-video-info.md)
- [Convert MOV, MKV, WebM or AVI to MP4 with FFmpeg](convert-to-mp4.md)
- [Remove and edit metadata with FFmpeg](strip-metadata.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0. Scaled to 854x364 by us. Spanish subtitles translated by us as a test track.

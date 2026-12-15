# Convert MOV, MKV, WebM or AVI to MP4 with FFmpeg

If the file already holds H.264 or H.265 video and AAC audio, run `ffmpeg -i in.mov -c copy out.mp4`. It moves the streams into MP4 without touching them. WebM holds VP9 and Opus, so re-encode it with `-c:v libx264 -c:a aac`. For an MKV, add `-map 0 -c:s mov_text` or the extra audio tracks and the subtitles get left behind.

Measured 2026-11-15. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### Remux: Convert MOV to MP4 without re-encoding <a id="task-remux"></a>

The codecs already fit MP4. Nothing is re-encoded, so nothing is lost.

```sh
ffmpeg -i in.mov -c copy out.mp4
```

**Result:** H.264 and AAC moved into MP4 untouched. The video and audio packets hash the same as in the MOV. _(stream copy, 82 ms, 4.5 MB, 30 s long)_

- Video and audio: Same packets, same MD5
- Duration: 30.000 s, as in the MOV

### Re-encode: Convert WebM to H.264 MP4 <a id="task-reencode"></a>

The source is VP9, Opus, MPEG-4 Part 2 or anything else you need as H.264 and AAC.

```sh
ffmpeg -i in.webm -c:v libx264 -crf 23 -c:a aac out.mp4
```

**Result:** VP9 became H.264 and Opus became AAC at 128 kb/s. 3.2 MB out of a 2.0 MB WebM. _(re-encode, 2.2 s, 3.2 MB, 30.01 s long)_

- Video: VP9 to H.264, CRF 23
- Audio: Opus to AAC, 128 kb/s

## Variants

### Convert MKV to MP4 and keep every track <a id="task-mkv-all-tracks"></a>

```sh
ffmpeg -i in.mkv -map 0 -c copy -c:s mov_text out.mp4
```

**Result:** All 4 streams: H.264, AAC, AC-3 and the subtitles as `mov_text`. All 8 cues read back from the MP4. _(stream copy, 84 ms, 5.2 MB, 30.04 s long)_

### Convert MKV to MP4 without the subtitles <a id="task-mkv-no-subs"></a>

```sh
ffmpeg -i in.mkv -map 0 -c copy -sn out.mp4
```

**Result:** Video and both audio tracks copied, subtitles left out. `-sn` also works with `-map 0`. _(stream copy, 81 ms, 5.2 MB, 30.04 s long)_

### Put WebM video into MP4 without re-encoding <a id="task-webm-copy"></a>

```sh
ffmpeg -i in.webm -c copy out.mp4
```

**Result:** Works on FFmpeg 8.0 with no `-strict` flag. The MP4 holds VP9 (`vp09`) and Opus, not H.264 and AAC. _(stream copy, 74 ms, 2.0 MB, 30.02 s long)_

### Convert AVI to MP4 <a id="task-avi"></a>

```sh
ffmpeg -i in.avi -c:v libx264 -crf 23 -c:a aac out.mp4
```

**Result:** MPEG-4 Part 2 and MP3 became H.264 and AAC. 4.2 MB out of a 6.0 MB AVI. _(re-encode, 2.2 s, 4.2 MB, 30.04 s long)_

### Convert AVI to MP4 without re-encoding <a id="task-avi-copy"></a>

```sh
ffmpeg -i in.avi -c copy out.mp4
```

**Result:** Copied as MPEG-4 Part 2 (`mp4v`) and MP3. Valid MP4, but the video is still the old Xvid codec. _(stream copy, 80 ms, 5.9 MB, 30.04 s long)_

## Gotchas

### Why are my subtitles and second audio track gone after converting MKV to MP4? <a id="missing-tracks"></a>

Without `-map`, FFmpeg picks one video and one audio stream and ignores the rest. `-c copy` only says how to treat the streams it picked. On the test MKV:

```sh
ffmpeg -i in.mkv -c copy out.mp4
```

**Result:** Exit code 0, no warning. The MP4 holds the video and the AAC track. The AC-3 track and the subtitles are gone.

`-map 0` selects every stream. Add it and the copy fails instead, because MP4 cannot store SRT:

```sh
ffmpeg -i in.mkv -map 0 -c copy out.mp4
```

**Result:** "Could not find tag for codec subrip in stream #3, codec not currently supported in container". FFmpeg left a 0-byte out.mp4 behind.

Convert only the subtitle track with `-c:s mov_text`, the text format MP4 supports, and copy the rest. Or drop subtitles with `-sn`. Both are in the table above.

### Can I convert WebM to MP4 with -c copy? <a id="webm-copy"></a>

FFmpeg 8.0 writes VP9 and Opus into MP4 without complaint. Older answers say Opus in MP4 needs `-strict -2`. It does not on 8.0.

Copying does not turn VP9 into H.264, though. The 2.0 MB output is the same VP9 video and Opus audio in a different box. When the point of the conversion is a file that H.264 players can open, re-encode with `-c:v libx264 -c:a aac`.

### Does ffmpeg -i in.mov out.mp4 re-encode? <a id="default-reencodes"></a>

Yes. With no codec options FFmpeg picks its default MP4 encoders, libx264 and the native AAC encoder, even when the source codecs would fit as they are:

```sh
ffmpeg -i in.mov out.mp4
```

**Result:** "h264 (native) -> h264 (libx264)" in the log. 3.5 MB instead of the 4.5 MB copy, from a second lossy encode at CRF 23.

Check the codecs first. If they already fit, `-c copy` is lossless:

```sh
ffprobe -v error -show_entries stream=codec_type,codec_name -of csv=p=0 in.mkv
```

**Result:** `h264,video`, `aac,audio`, `ac3,audio`, `subrip,subtitle`. H.264, AAC and AC-3 copy into MP4. SubRip needs `mov_text`.

## Inputs

Public files, no account needed. Download them into one folder and run the commands there.

- [`in.mov`](https://cdn.rendobar.com/examples/convert-to-mp4/in.mov): 30 s of Sintel in MOV, H.264 + AAC, 1280x546.
- [`in.webm`](https://cdn.rendobar.com/examples/convert-to-mp4/in.webm): The same 30 s in WebM, VP9 + Opus.
- [`in.mkv`](https://cdn.rendobar.com/examples/convert-to-mp4/in.mkv): The same 30 s in MKV: H.264, an AAC and an AC-3 audio track, English SRT subtitles.
- [`in.avi`](https://cdn.rendobar.com/examples/convert-to-mp4/in.avi): The same 30 s in AVI, MPEG-4 Part 2 (Xvid) + MP3.

```sh
curl --create-dirs \
  -o in.mov https://cdn.rendobar.com/examples/convert-to-mp4/in.mov \
  -o in.webm https://cdn.rendobar.com/examples/convert-to-mp4/in.webm \
  -o in.mkv https://cdn.rendobar.com/examples/convert-to-mp4/in.mkv \
  -o in.avi https://cdn.rendobar.com/examples/convert-to-mp4/in.avi
```

## See the output

The pictures of each output are on the full page: [https://rendobar.com/ffmpeg/recipes/convert-to-mp4/](https://rendobar.com/ffmpeg/recipes/convert-to-mp4/)

## Related

- [Make an MP4 that plays everywhere with FFmpeg](web-playable-mp4.md)
- [Encode H.264 and H.265 with FFmpeg](encode-h264.md)
- [Add subtitles to a video with FFmpeg](add-subtitles.md)
- [Convert HLS m3u8 to MP4 with FFmpeg](hls-to-mp4.md)
- [Batch convert all files in a folder with FFmpeg](batch-convert-videos.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0. Cut to 30 s and written into each container by us.

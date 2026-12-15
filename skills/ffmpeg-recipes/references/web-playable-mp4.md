# Make an MP4 that plays everywhere with FFmpeg

Encode with `-c:v libx264 -profile:v high -pix_fmt yuv420p -c:a aac -movflags +faststart`. That gives 8-bit 4:2:0 H.264, the kind Chrome hands to the hardware decoder in our test, AAC audio, and the index (the `moov` box) at the front so playback can start before the download ends. If the file is already H.264 and AAC, `-c copy -movflags +faststart` moves the index without re-encoding.

Measured 2026-11-15. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### Fix in place: Move the moov atom to the front without re-encoding <a id="task-faststart"></a>

The file is already H.264 and AAC and only needs to start faster. No re-encode.

```sh
ffmpeg -i in.mp4 -c copy -movflags +faststart out.mp4
```

**Result:** Same size, same packets: the stream MD5 is identical before and after. The moov box moved from byte 12,591,177 to byte 40. _(stream copy, 100 ms, 12.6 MB, 30 s long)_

- moov box: byte 12,591,177 to byte 40
- Media data: Unchanged, same MD5

### Full encode: Convert any video to an MP4 that plays everywhere <a id="task-encode"></a>

The source is a camera or editor file, 10-bit, 4:2:2 or 4:4:4, PCM audio, or you are not sure.

```sh
ffmpeg -i in.mov -c:v libx264 -crf 23 -profile:v high -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart out.mp4
```

**Result:** H.264 High at level 3.1, 8-bit 4:2:0, AAC at 128 kb/s, moov at byte 40. From a 23.9 MB MOV of 4:2:2 10-bit video and PCM audio. _(re-encode, 3.0 s, 9.4 MB, 30 s long)_

- Video: H.264 High, 8-bit 4:2:0
- Audio: AAC 128 kb/s

## Variants

### Write a fragmented MP4 for streaming or a pipe <a id="task-fragmented"></a>

```sh
ffmpeg -i in.mp4 -c copy -movflags +frag_keyframe+empty_moov out.mp4
```

**Result:** 12 fragments, one per keyframe, behind a 1,258-byte moov with no sample table. It also writes to stdout, where `+faststart` fails. _(stream copy, 97 ms, 12.6 MB, 30.08 s long)_

### Fix "width not divisible by 2" <a id="task-odd-size"></a>

```sh
ffmpeg -i odd.mp4 -vf "scale=trunc(iw/2)*2:trunc(ih/2)*2" -c:v libx264 -crf 23 -pix_fmt yuv420p -c:a aac -movflags +faststart out.mp4
```

**Result:** 853x481 became 852x480, H.264 High 4:2:0. Without the scale, libx264 stops with "width not divisible by 2 (853x481)". _(re-encode, 576 ms, 1.3 MB, 6.02 s long)_

### Make a web MP4 in H.265 <a id="task-hevc"></a>

```sh
ffmpeg -i in.mov -c:v libx265 -crf 28 -tag:v hvc1 -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart out.mp4
```

**Result:** H.265 Main, 8-bit 4:2:0, tagged `hvc1`, AAC, moov at byte 36. 51% of the H.264 file's size. _(re-encode, 6.4 s, 4.8 MB, 30 s long)_

### Make a small MP4 for phones <a id="task-small"></a>

```sh
ffmpeg -i in.mov -vf scale=-2:360 -c:v libx264 -crf 26 -pix_fmt yuv420p -c:a aac -b:a 96k -movflags +faststart out.mp4
```

**Result:** 844x360, H.264 High at level 3.0, AAC 96 kb/s, moov first. A third of the size of the 1280 version. _(re-encode, 1.7 s, 3.1 MB, 30 s long)_

## Gotchas

### How do I check whether the moov atom is at the start? <a id="check-moov"></a>

Ask ffprobe for its trace log and keep the top-level boxes. Each line ends with the box size, its offset in the file and the file size:

```sh
ffprobe -v trace -i in.mp4 2>&1 | grep "parent:'root'"
```

**Result:** ftyp at 8, free at 40, mdat at 48, moov at 12,591,177. The moov comes after the media, so the file is not fast-start.

Run it on the faststart output and the order flips: ftyp at 8, moov at 40, then free and mdat. If moov comes before mdat, the file starts fast.

### My MP4 already plays in Chrome. Why bother with yuv420p? <a id="works-in-chrome"></a>

Because desktop Chrome forgives a lot. Chrome 157 on Windows played 5 s cuts of all four test files in a plain video tag: 8-bit 4:2:0, 10-bit 4:2:2, 4:4:4 and the MOV with PCM audio. Its own media APIs tell a different story:

- **H.264 High 4:2:0:** `canPlayType` says "probably", and `mediaCapabilities` reports it power efficient, so the hardware decodes it.
- **High 4:2:2 and High 4:4:4:** "maybe", supported but not power efficient. That is software decoding.
- **PCM in MP4 (`ipcm`):** `canPlayType` returns an empty string and Media Source Extensions refuse it, and MSE is what streaming players feed.

Re-encoding does not fix this by itself. Without `-pix_fmt yuv420p`, libx264 kept the 10-bit 4:2:2 of in.mov and wrote High 4:2:2. Adding `-profile:v high` without it stops the encode with "high profile doesn't support 4:2:2". Set both.

[yuv420p vs yuv444p](https://rendobar.com/blog/yuv420p-chroma-subsampling-cost/) compares the pixel formats on file size and on why the others fail in QuickTime and Safari.

### faststart or fragmented MP4? <a id="faststart-vs-frag"></a>

Use `+faststart` for a file people download or stream from a URL. It rewrites the finished file once to move the index, so it needs to seek in its output.

Use `+frag_keyframe+empty_moov` when the output is a pipe or a live upload. Writing to stdout with `+faststart` failed with "muxer does not support non seekable output". The fragmented version wrote all 12.6 MB to the pipe.

## Inputs

Public files, no account needed. Download them into one folder and run the commands there.

- [`in.mp4`](https://cdn.rendobar.com/examples/web-playable-mp4/in.mp4): 30 s of Sintel, 1280x546, H.264 High + AAC, written the default way with the moov box at the end.
- [`in.mov`](https://cdn.rendobar.com/examples/web-playable-mp4/in.mov): The same 30 s as a MOV with H.264 4:2:2 10-bit (High 4:2:2) and 16-bit PCM audio.
- [`odd.mp4`](https://cdn.rendobar.com/examples/web-playable-mp4/odd.mp4): 6 s at 853x481, H.264 4:4:4, an odd size.

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/web-playable-mp4/in.mp4 \
  -o in.mov https://cdn.rendobar.com/examples/web-playable-mp4/in.mov \
  -o odd.mp4 https://cdn.rendobar.com/examples/web-playable-mp4/odd.mp4
```

## See the output

The pictures of each output are on the full page: [https://rendobar.com/ffmpeg/recipes/web-playable-mp4/](https://rendobar.com/ffmpeg/recipes/web-playable-mp4/)

## Related

- [Convert MOV, MKV, WebM or AVI to MP4 with FFmpeg](convert-to-mp4.md)
- [Encode H.264 and H.265 with FFmpeg](encode-h264.md)
- [Compress a video with FFmpeg](compress-video.md)
- [Resize a video with FFmpeg](resize-video.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0. Cut to 30 s and re-encoded into the test formats by us.

# Merge and concatenate videos with FFmpeg

Write the files into `list.txt` as `file 'a.mp4'` lines and run `ffmpeg -f concat -i list.txt -c copy out.mp4`. That copies the streams and only works when every clip has the same codec, size, frame rate and audio format. When they differ, use the `concat` filter and bring every clip to one size, frame rate and sample rate first.

Measured 2026-11-15. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### Fast: Join clips that share codec, size and frame rate <a id="task-fast"></a>

Every clip came from the same camera or the same encoder settings. Nothing is re-encoded.

```sh
ffmpeg -f concat -i list.txt -c copy out.mp4
```

**Result:** a.mp4 then b.mp4, 20.02 s, both streams copied. The output is 920 bytes smaller than the two inputs together. _(stream copy, 98 ms, 5.9 MB, 20.02 s long)_

- Length: 20.02 s from two 10 s clips
- Quality: Identical to the inputs, streams copied

### Any inputs: Join clips with different sizes, frame rates or audio <a id="task-mixed"></a>

The clips differ in size, frame rate, sample rate or channels. Re-encodes everything.

```sh
ffmpeg -i a.mp4 -i phone.mp4 -filter_complex "[1:v]scale=1280:546:force_original_aspect_ratio=decrease,pad=1280:546:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=24[v1];[1:a]aresample=48000,aformat=channel_layouts=stereo[a1];[0:v][0:a][v1][a1]concat=n=2:v=1:a=1[v][a]" -map "[v]" -map "[a]" -c:v libx264 -crf 20 -c:a aac out.mp4
```

**Result:** 14.0 s at 1280x546, 24 fps, AAC 48 kHz stereo. The vertical clip sits in the middle with black bars on both sides. _(re-encode, 1.4 s, 3.0 MB, 14.02 s long)_

- Length: 14.0 s from 10 s plus 4 s
- Output format: 1280x546, 24 fps, 48 kHz stereo

## Variants

### Join two files without a list file <a id="task-no-list"></a>

```sh
ffmpeg -i a.mp4 -i b.mp4 -filter_complex "[0:v][0:a][1:v][1:a]concat=n=2:v=1:a=1[v][a]" -map "[v]" -map "[a]" -c:v libx264 -crf 20 -c:a aac out.mp4
```

**Result:** The same 20 s join as the list file, re-encoded. Name every input with `-i` and set `n` to the number of clips. _(re-encode, 2.0 s, 6.0 MB, 20.01 s long)_

### Join with a crossfade <a id="task-crossfade"></a>

```sh
ffmpeg -i a.mp4 -i b.mp4 -filter_complex "[0:v][1:v]xfade=transition=fade:duration=1:offset=9[v];[0:a][1:a]acrossfade=d=1[a]" -map "[v]" -map "[a]" -c:v libx264 -crf 20 -c:a aac out.mp4
```

**Result:** 19.0 s, one second shorter than a hard cut, because the clips overlap for the fade. `offset` is the first clip's length minus `duration`. _(re-encode, 2.4 s, 6.8 MB, 19.01 s long)_

### Join a clip that has no audio track <a id="task-no-audio"></a>

```sh
ffmpeg -i a.mp4 -i mute.mp4 -f lavfi -t 10 -i anullsrc=r=48000:cl=stereo -filter_complex "[0:v][0:a][1:v][2:a]concat=n=2:v=1:a=1[v][a]" -map "[v]" -map "[a]" -c:v libx264 -crf 20 -c:a aac out.mp4
```

**Result:** 20.0 s with sound for the first 10 s and silence for the second. `anullsrc` stands in for the missing track, cut to the silent clip's 10 s. _(re-encode, 1.9 s, 5.9 MB, 20.01 s long)_

### Join only the audio of the clips <a id="task-audio-only"></a>

```sh
ffmpeg -f concat -i list.txt -vn -c:a copy out.m4a
```

**Result:** 20.02 s of AAC from both files, copied, no video. _(stream copy, 92 ms, 325 KB, 20.02 s long)_

## Gotchas

### Why does concat say "Unsafe file name"? <a id="unsafe-file-name"></a>

The concat demuxer rejects any path in the list that starts with `/` or `.`, or holds a character other than letters, digits, `_`, `-`, `.` and `/`. Spaces, drive letters, absolute paths and URLs all count. So does the `./` that `find .` puts in front of every name:

```sh
ffmpeg -f concat -i list-find.txt -c copy out.mp4
```

**Result:** Unsafe file name './a.mp4', then "Error opening input: Operation not permitted". No output.

Add `-safe 0` before `-i` to accept any path. The same list then joined into a 20.02 s file. Or write plain relative names, as in `list.txt`, and leave the check on.

### Can I join clips of different sizes or frame rates with -c copy? <a id="mismatched-copy"></a>

No. The concat demuxer does not check, so it gives you a file instead of an error. Joining a.mp4 (1280x546, 24 fps, 48 kHz stereo) with phone.mp4 (720x1280, 30 fps, 44.1 kHz mono):

```sh
ffmpeg -f concat -i list-mixed.txt -c copy out.mp4
```

**Result:** Exit code 0 and a run of "Non-monotonic DTS" warnings. The file claims 17.5 s for 14 s of footage, the audio stops at 12.9 s, and the vertical frames sit in a track that says 1280x546.

Re-encode with the concat filter instead, after bringing every clip to the first one's size, frame rate, sample rate and channel layout. That is the second command at the top of this page.

### "Input link parameters do not match": what does concat want? <a id="parameters-do-not-match"></a>

The concat filter needs every video input at the same size and sample aspect ratio. Feed it the raw clips and it stops before writing a frame:

```sh
ffmpeg -i a.mp4 -i phone.mp4 -filter_complex "[0:v][0:a][1:v][1:a]concat=n=2:v=1:a=1[v][a]" -map "[v]" -map "[a]" out.mp4
```

**Result:** Input link in0:v0 parameters (size 720x1280, SAR 1:1) do not match the corresponding output link in0:v0 parameters (1280x546, SAR 1:1).

Same size is not enough. `scale` adjusts the sample aspect ratio to keep the shape, so a scaled clip can come out at 1280x546 with a SAR like 2457:2456 and fail the same way. That is why the command at the top ends the chain with `setsar=1`.

### Does the concat: protocol work with MP4? <a id="concat-protocol"></a>

No, and it fails quietly. `concat:` glues the files byte for byte, which suits MPEG-TS but not MP4, where each file carries its own index.

```sh
ffmpeg -i "concat:a.mp4|b.mp4" -c copy out.mp4
```

**Result:** Exit code 0 and a 10.0 s file: a.mp4 only. b.mp4 was dropped without a warning.

For MP4 files, use the concat demuxer with a list file, or the concat filter.

## Inputs

Public files, no account needed. Download them into one folder and run the commands there.

- [`a.mp4`](https://cdn.rendobar.com/examples/concat-videos/a.mp4): 10 s of Sintel, 1280x546, 24 fps, AAC 48 kHz stereo.
- [`b.mp4`](https://cdn.rendobar.com/examples/concat-videos/b.mp4): Another 10 s of Sintel with the same settings as a.mp4.
- [`phone.mp4`](https://cdn.rendobar.com/examples/concat-videos/phone.mp4): A 4 s vertical clip, 720x1280, 30 fps, AAC 44.1 kHz mono.
- [`mute.mp4`](https://cdn.rendobar.com/examples/concat-videos/mute.mp4): b.mp4 with its audio track removed.
- [`list.txt`](https://cdn.rendobar.com/examples/concat-videos/list.txt): Two lines: file 'a.mp4' and file 'b.mp4'.
- [`list-mixed.txt`](https://cdn.rendobar.com/examples/concat-videos/list-mixed.txt): Two lines: file 'a.mp4' and file 'phone.mp4'.
- [`list-find.txt`](https://cdn.rendobar.com/examples/concat-videos/list-find.txt): The same files written as ./a.mp4 and ./b.mp4.

```sh
curl --create-dirs \
  -o a.mp4 https://cdn.rendobar.com/examples/concat-videos/a.mp4 \
  -o b.mp4 https://cdn.rendobar.com/examples/concat-videos/b.mp4 \
  -o phone.mp4 https://cdn.rendobar.com/examples/concat-videos/phone.mp4 \
  -o mute.mp4 https://cdn.rendobar.com/examples/concat-videos/mute.mp4 \
  -o list.txt https://cdn.rendobar.com/examples/concat-videos/list.txt \
  -o list-mixed.txt https://cdn.rendobar.com/examples/concat-videos/list-mixed.txt \
  -o list-find.txt https://cdn.rendobar.com/examples/concat-videos/list-find.txt
```

## See the output

The pictures of each output are on the full page: [https://rendobar.com/ffmpeg/recipes/concat-videos/](https://rendobar.com/ffmpeg/recipes/concat-videos/)

## Related

- [Trim a video with FFmpeg](trim-video.md)
- [Fade video in and out with FFmpeg](fade-in-out.md)
- [Resize a video with FFmpeg](resize-video.md)
- [Change video frame rate with FFmpeg](change-frame-rate.md)
- [Create a blank video with FFmpeg](create-blank-video.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0.

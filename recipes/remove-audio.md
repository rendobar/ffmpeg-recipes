# Remove audio from a video with FFmpeg

Add `-an` to drop the audio and `-c:v copy` to keep the video as it is. To remove only some tracks, select everything with `-map 0` and subtract what you do not want, like `-map -0:a:0`. Every command below ran on the same files, and the stream lists come from ffprobe.

Measured 2026-12-19. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### All audio: Remove all audio from an MP4 <a id="task-an"></a>

Drops every audio track and copies the video untouched.

```sh
ffmpeg -i in.mp4 -an -c:v copy out.mp4
```

**Result:** Video only. The video stream is identical to the input's (same md5). _(stream copy, 50 ms, 7.1 MB, 60 s long)_

- Video: Unchanged, same md5

### Keep the rest: Remove all audio and keep every other stream <a id="task-map-negative"></a>

Drops the audio and keeps every other stream, subtitles included.

```sh
ffmpeg -i in.mkv -map 0 -map -0:a -c copy out.mkv
```

**Result:** Both audio tracks gone. The video and the subtitle track are still there, copied. _(stream copy, 60 ms, 7.1 MB, 60.02 s long)_

- Left: Video and subtitles

## Variants

### Keep the video stream only <a id="task-video-only"></a>

```sh
ffmpeg -i in.mkv -map 0:v -c copy out.mkv
```

**Result:** Video only. The subtitles go too, which `-an` would have kept. _(stream copy, 60 ms, 7.1 MB, 60.02 s long)_

### Remove one audio track <a id="task-drop-one"></a>

```sh
ffmpeg -i in.mkv -map 0 -map -0:a:0 -c copy -disposition:a:0 default out.mkv
```

**Result:** The stereo AAC track is gone. The AC-3 track, now `0:a:0`, is marked default, and the subtitles stay. _(stream copy, 90 ms, 7.9 MB, 60.02 s long)_

### Remove an audio track by its title <a id="task-by-title"></a>

```sh
ffmpeg -i in.mkv -map 0 -map "-0:a:m:title:Mono (AC-3)" -c copy out.mkv
```

**Result:** The track titled Mono (AC-3) is gone. The stereo AAC track stays default, with the video and the subtitles. _(stream copy, 100 ms, 8.4 MB, 60.03 s long)_

### Keep one audio track and drop the others <a id="task-keep-one"></a>

```sh
ffmpeg -i in.mkv -map 0:v -map 0:a:1 -c copy out.mkv
```

**Result:** Video plus the second audio track, the mono AC-3. Nothing else. _(stream copy, 80 ms, 7.9 MB, 60.02 s long)_

### Remove subtitles <a id="task-subtitles"></a>

```sh
ffmpeg -i in.mkv -map 0 -map -0:s -c copy out.mkv
```

**Result:** Video and both audio tracks, no subtitle track. _(stream copy, 110 ms, 9.2 MB, 60.03 s long)_

### Change the default audio track <a id="task-default-track"></a>

```sh
ffmpeg -i in.mkv -map 0 -c copy -disposition:a:0 0 -disposition:a:1 default out.mkv
```

**Result:** All streams kept. The AC-3 track is default now and the AAC track is not. _(stream copy, 110 ms, 9.2 MB, 60.03 s long)_

### Remove audio and re-encode the video <a id="task-reencode"></a>

```sh
ffmpeg -i in.mp4 -an out.mp4
```

**Result:** Video only, but every frame was decoded and encoded again with libx264. The video stream's md5 no longer matches the input's. _(re-encode, 4.8 s, 7.3 MB, 60 s long)_

### Replace the audio with silence <a id="task-silent"></a>

```sh
ffmpeg -i in.mp4 -f lavfi -i anullsrc=r=48000:cl=stereo -map 0:v -map 1:a -c:v copy -c:a aac -shortest out.mp4
```

**Result:** A stereo AAC track of silence, 60.0 s like the video. For players or tools that expect an audio track. _(re-encode, 160 ms, 7.2 MB, 60 s long)_

### List the tracks before you pick <a id="task-list"></a>

```sh
ffprobe -v error -show_entries stream=index,codec_type,codec_name,channels:stream_tags=title:stream_disposition=default -of compact in.mkv
```

**Result:** Four lines: h264 video at index 0, AAC stereo at 1 (default), AC-3 mono at 2, SubRip at 3. _(read-only, 17 ms)_

## Gotchas

### -an or -map 0 -map -0:a? <a id="an-or-map"></a>

Both remove the audio. They differ in what else survives. On `in.mkv`:

- `-an -c copy`: video and subtitles, 7,136,551 bytes, the same size as `-map 0 -map -0:a`.
- `-map 0 -map -0:a -c copy`: video and subtitles.
- `-map 0:v -c copy`: video only.

Without `-map`, FFmpeg keeps one stream per type, so `-an` works when a file has one stream of each. With `-map 0`, every stream is kept, and the minus signs say which to drop. Use `-map 0` when a file carries several subtitle or data tracks.

### Why does no audio play by default after I removed a track? <a id="no-default"></a>

Default is a flag on each track. Remove the track that had it and no track has it.

```sh
ffmpeg -i in.mkv -map 0 -map -0:a:0 -c copy out.mkv
```

**Result:** The AC-3 track is left with `default=0`. No audio track in the file is marked default.

Set the flag in the same command. Track numbers count the output, so the AC-3 track is now `a:0`:

```sh
ffmpeg -i in.mkv -map 0 -map -0:a:0 -c copy -disposition:a:0 default out.mkv
```

**Result:** `default=1` on the AC-3 track.

### Does removing audio re-encode the video? <a id="reencode"></a>

Only if you leave out `-c:v copy`. FFmpeg then decodes and encodes every frame with its default encoder.

```sh
ffmpeg -i in.mp4 -an out.mp4
```

**Result:** Re-encoded with libx264: 7,288,717 bytes, and the video stream's md5 no longer matches the input. With `-c:v copy` the md5 matches.

## Inputs

Public files, no account needed. Download them into one folder and run the commands there.

- [`in.mp4`](https://cdn.rendobar.com/examples/remove-audio/in.mp4): 60 s of Sintel, 1280x546, one AAC stereo track.
- [`in.mkv`](https://cdn.rendobar.com/examples/remove-audio/in.mkv): The same 60 s with stereo AAC (default), a mono AC-3 track and English subtitles.

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/remove-audio/in.mp4 \
  -o in.mkv https://cdn.rendobar.com/examples/remove-audio/in.mkv
```

## See the output

The pictures of each output are on the full page: [https://rendobar.com/ffmpeg/recipes/remove-audio/](https://rendobar.com/ffmpeg/recipes/remove-audio/)

## Related

- [Extract audio from a video with FFmpeg](extract-audio.md)
- [Add audio to a video with FFmpeg](add-audio-to-video.md)
- [Mute part of a video with FFmpeg](mute-audio-section.md)
- [Remove and edit metadata with FFmpeg](strip-metadata.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0. Second audio track (mono AC-3) made by us.

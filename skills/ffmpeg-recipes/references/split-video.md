# Split a video into parts with FFmpeg

Use the segment muxer. `-f segment -segment_time 25` with `-c copy` writes numbered parts in one pass, each starting on a keyframe. For parts of the exact length, re-encode and force a keyframe at every cut. Every command below ran on the same 2-minute clip, and the results are what came out.

Measured 2026-11-16. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### Fast: Split into 25-second parts, fast <a id="task-fast"></a>

Instant and lossless. Each part starts on a keyframe, so lengths follow the keyframes.

```sh
ffmpeg -i in.mp4 -c copy -map 0 -f segment -segment_time 25 -reset_timestamps 1 part_%03d.mp4
```

**Result:** Five parts of 30, 20, 30, 20 and 20 s, not 25. With `-c copy` each cut waits for the next keyframe, and this clip has one every 10 s. _(stream copy, 103 ms, 29.9 MB, 120.02 s long)_

- Part lengths: 30, 20, 30, 20, 20 s

### Exact: Split into 25-second parts, exact <a id="task-exact"></a>

Every part is the length you asked for. Re-encodes, so it takes longer.

```sh
ffmpeg -i in.mp4 -c:v libx264 -crf 20 -force_key_frames "expr:gte(t,n_forced*25)" -c:a aac -map 0 -f segment -segment_time 25 -reset_timestamps 1 part_%03d.mp4
```

**Result:** Five parts of 25, 25, 25, 25 and 20 s, starting on frames 0, 600, 1200, 1800 and 2400. The forced keyframes put a cut exactly every 25 s. _(re-encode, 9.8 s, 34.8 MB, 120.02 s long)_

- Part lengths: 25, 25, 25, 25, 20 s

## Variants

### List where each part starts and ends <a id="task-list"></a>

```sh
ffmpeg -i in.mp4 -c copy -map 0 -f segment -segment_time 25 -segment_list parts.csv -reset_timestamps 1 part_%03d.mp4
```

**Result:** The same five parts, plus `parts.csv` with one row each, like `part_001.mp4,30.083333,50.083333`. The times sit 0.083 s after the cuts because this clip stores its first frame at 0.083 s. _(stream copy, 106 ms, 29.9 MB, 120.02 s long)_

### Split into 3 equal parts <a id="task-n-parts"></a>

```sh
ffmpeg -i in.mp4 -c copy -map 0 -f segment -segment_time $(ffprobe -v error -show_entries format=duration -of csv=p=0 in.mp4 | awk '{print $1/3}') -reset_timestamps 1 part_%03d.mp4
```

**Result:** Three parts of 40 s each. `awk` divides the duration by 3. The cuts at 0:40 and 1:20 fall on keyframes in this clip. In a file where they do not, each cut moves to the next keyframe. _(stream copy, 181 ms, 29.9 MB, 120.02 s long)_

### Split at given times <a id="task-times"></a>

```sh
ffmpeg -i in.mp4 -c copy -map 0 -f segment -segment_times 45,95 -reset_timestamps 1 part_%03d.mp4
```

**Result:** Asked for cuts at 0:45 and 1:35, got 0:50 and 1:40, so the parts ran 50, 50 and 20 s. Stream copy moves each cut to the next keyframe. _(stream copy, 101 ms, 29.9 MB, 120.02 s long)_

### Split at exact times <a id="task-times-exact"></a>

```sh
ffmpeg -i in.mp4 -c:v libx264 -crf 20 -force_key_frames 45,95 -c:a aac -map 0 -f segment -segment_times 45,95 -reset_timestamps 1 part_%03d.mp4
```

**Result:** Cuts at exactly 0:45 and 1:35: parts of 45, 50 and 25 s. `-force_key_frames` takes the same list of times as `-segment_times`. _(re-encode, 9.4 s, 34.9 MB, 120.02 s long)_

### Split the audio into chunks <a id="task-audio"></a>

```sh
ffmpeg -i in.mp4 -vn -c:a copy -f segment -segment_time 30 -reset_timestamps 1 part_%03d.m4a
```

**Result:** Four 30 s AAC files, copied, no video. A fifth file of 21 ms holds the last audio frame, because the audio runs a little past 2:00. _(stream copy, 83 ms, 2.0 MB, 120.02 s long)_

### Split at each chapter <a id="task-chapters"></a>

```sh
ffmpeg -i chapters.mp4 -c copy -f segment -segment_times $(ffprobe -v error -show_entries chapter=end_time -of csv=p=0 chapters.mp4 | tr -d "\r" | paste -sd,) -reset_timestamps 1 chapter_%d.mp4
```

**Result:** Three files of 30, 50 and 40 s, one per chapter, with 720, 1200 and 960 frames: all 2880, none twice. ffprobe lists the chapter ends and `paste` joins them with commas. `tr` strips the Windows line endings. _(stream copy, 186 ms, 6.3 MB, 120.02 s long)_

## Gotchas

### Why are my parts not the length I asked for? <a id="uneven-parts"></a>

With `-c copy`, a part can only start on a keyframe. The segment muxer cuts at the first keyframe at or after each multiple of `-segment_time`. This clip has a keyframe every 10 s, so `-segment_time 25` cut at 0:30, 0:50, 1:20 and 1:40, and the parts ran 30, 20, 30, 20 and 20 s.

List the keyframes to see where a copy cut can land:

```sh
ffprobe -v error -select_streams v -skip_frame nokey -show_entries frame=pts_time -of csv=p=0 in.mp4
```

**Result:** 0, 10, 20 and every 10 s up to 110. A `-segment_time` that is a multiple of 10 gives equal parts here. For any other length, re-encode with `-force_key_frames`.

### Why does each part not start at 0? <a id="reset-timestamps"></a>

Without `-reset_timestamps 1`, each part keeps the timestamps it had in the source, so the second part of a split starts where it sat in the original.

```sh
ffmpeg -i in.mp4 -c copy -map 0 -f segment -segment_time 25 part_%03d.mp4
```

**Result:** `part_001.mp4` starts at 30.014 s and `part_004.mp4` at 100.008 s. With `-reset_timestamps 1`, parts 1 to 4 start at 0.000 s.

### Can FFmpeg split a video by file size? <a id="by-size"></a>

Not in one command. The segment muxer cuts by time only. `-fs` stops writing at a size, so it gives you the first part and nothing after it:

```sh
ffmpeg -i in.mp4 -c copy -fs 10M part.mp4
```

**Result:** One file of 10,266,317 bytes holding the first 58.1 s. `-fs 10M` means 10,000,000 bytes, and the file came out 266 KB over.

Equal times do not give equal sizes on a stream copy either. Three 40 s parts of this clip came out at 6.2, 13.4 and 10.3 MB, because busy scenes take more bits. Cap the bit rate while you re-encode and the sizes even out:

```sh
ffmpeg -i in.mp4 -c:v libx264 -b:v 1500k -maxrate 1500k -bufsize 3000k -force_key_frames "expr:gte(t,n_forced*40)" -c:a aac -b:a 128k -f segment -segment_time 40 -reset_timestamps 1 part_%03d.mp4
```

**Result:** Three 40 s parts of 7.1, 7.7 and 7.6 MB. 1,500 kbps of video plus 128 kbps of audio is 8.1 MB per 40 s, so every part stayed under that.

### Segment muxer, or one -ss and -to command per part? <a id="segment-or-loop"></a>

The segment muxer. It reads the file once and puts every frame in exactly one part. A loop of `-ss` and `-to` with `-c copy` is the top Stack Overflow answer for splitting by chapter, and on this clip the parts overlapped:

```sh
n=0; ffprobe -v error -show_entries chapter=start_time,end_time -of csv=p=0 chapters.mp4 | tr -d "\r" | while IFS=, read start end; do n=$((n+1)); ffmpeg -nostdin -y -ss "$start" -to "$end" -i chapters.mp4 -c copy -map_chapters -1 "chapter_$n.mp4"; done
```

**Result:** 722, 1202 and 960 frames, 2884 for a clip of 2880, so 4 frames ended up in two files. The segment muxer command above gave 720, 1200 and 960.

If you do loop, keep `-map_chapters -1`. Without it the three files carried 3, 3 and 2 chapter marks copied from the source, at shifted times.

## Inputs

Public files, no account needed. Download them into one folder and run the commands there.

- [`in.mp4`](https://cdn.rendobar.com/examples/split-video/in.mp4): 2 minutes of Sintel, 1280x546, 24 fps, timecode burned in, a keyframe every 10 s.
- [`chapters.mp4`](https://cdn.rendobar.com/examples/split-video/chapters.mp4): The same 2 minutes at 640x274 with chapters at 0:00, 0:30 and 1:20.

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/split-video/in.mp4 \
  -o chapters.mp4 https://cdn.rendobar.com/examples/split-video/chapters.mp4
```

## See the output

The pictures of each output are on the full page: [https://rendobar.com/ffmpeg/recipes/split-video/](https://rendobar.com/ffmpeg/recipes/split-video/)

## Related

- [Trim a video with FFmpeg](trim-video.md)
- [Merge and concatenate videos with FFmpeg](concat-videos.md)
- [Extract audio from a video with FFmpeg](extract-audio.md)
- [FFprobe commands for video info, streams and JSON](get-video-info.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0. Timecode and chapters added by us.

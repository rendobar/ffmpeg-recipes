# Get video duration and info with ffprobe

Use ffprobe, which ships with FFmpeg. `-show_entries` picks the fields, `-of csv=p=0` prints a bare value and `-of json` prints JSON. Every command below ran on the same 60-second clip, and each result is what it printed.

Measured 2026-11-15. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### One value: Get the duration in seconds <a id="task-duration"></a>

You need one number in a script. It prints the value with no labels.

```sh
ffprobe -v error -show_entries format=duration -of csv=p=0 in.mp4
```

**Result:** Prints `60.000000` and nothing else, ready for a script. _(read-only, 86 ms)_

- Prints: 60.000000
- Swap the field: width, height, r_frame_rate

### JSON: Get duration, size, codecs, resolution, fps and frame count as JSON <a id="task-json"></a>

You need several fields at once and will parse them in code.

```sh
ffprobe -v error -show_entries format=duration,size,bit_rate:stream=codec_type,codec_name,width,height,r_frame_rate,nb_frames,sample_rate,channels -of json in.mp4
```

**Result:** 659 bytes of JSON: h264 1280x546 at `24/1` with 1440 frames, aac at 48000 Hz in 2 channels, duration `60.000000`, size `17637003`, bit rate `2351600`. _(read-only, 74 ms)_

- Streams: h264 1280x546, aac 48 kHz
- Frames: 1440 at 24/1

## Variants

### Get the resolution as WIDTHxHEIGHT <a id="task-resolution"></a>

```sh
ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=s=x:p=0 in.mp4
```

**Result:** Prints `1280x546`. `s=x` sets the separator, `p=0` drops the section name. _(read-only, 74 ms)_

### Get the frame rate <a id="task-fps"></a>

```sh
ffprobe -v error -select_streams v:0 -show_entries stream=r_frame_rate,avg_frame_rate -of csv=p=0 in.mp4
```

**Result:** Prints `24/1,24/1`. Both are fractions, so a 29.97 fps file prints `30000/1001`. Divide in your code. _(read-only, 72 ms)_

### Get the frame count from the header <a id="task-frames-header"></a>

```sh
ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 in.mp4
```

**Result:** Prints `1440`, read from the MP4 index without touching the video data. _(read-only, 79 ms)_

### Count frames by reading packets <a id="task-frames-packets"></a>

```sh
ffprobe -v error -select_streams v:0 -count_packets -show_entries stream=nb_read_packets -of csv=p=0 in.mp4
```

**Result:** Prints `1440`. Reads every packet but decodes none, and works on MKV where `nb_frames` is empty. _(read-only, 79 ms)_

### Count frames by decoding every one <a id="task-frames-decode"></a>

```sh
ffprobe -v error -select_streams v:0 -count_frames -show_entries stream=nb_read_frames -of csv=p=0 in.mp4
```

**Result:** Prints `1440`, the same number, after decoding the whole stream. The slowest row on this page. _(read-only, 2.1 s)_

### List the codec of every stream <a id="task-codecs"></a>

```sh
ffprobe -v error -show_entries stream=codec_name,codec_type -of csv=p=0 in.mp4
```

**Result:** Prints `h264,video` and `aac,audio`, one line per stream. _(read-only, 70 ms)_

### Get the bitrate of the file and of each stream <a id="task-bitrate"></a>

```sh
ffprobe -v error -show_entries format=bit_rate:stream=codec_type,bit_rate -of csv=p=0 in.mp4
```

**Result:** Prints `video,2215287`, `audio,130562`, then `2351600` for the whole file. All in bits per second. _(read-only, 70 ms)_

### Get the duration as hours:minutes:seconds <a id="task-hms"></a>

```sh
ffprobe -v error -sexagesimal -show_entries format=duration -of csv=p=0 in.mp4
```

**Result:** Prints `0:01:00.000000`. _(read-only, 68 ms)_

### Get the rotation of a phone video <a id="task-rotation"></a>

```sh
ffprobe -v error -select_streams v:0 -show_entries stream=width,height:stream_side_data=rotation -of json phone.mp4
```

**Result:** Returns `width` 1280, `height` 720 and a `side_data_list` entry with `rotation` 90. Players show it 720x1280. _(read-only, 77 ms)_

## Gotchas

### Which frame count should I trust? <a id="frame-count"></a>

On an MP4 all three agree. `nb_frames`, `-count_packets` and `-count_frames` each printed 1440 for the test clip. They differ in what they read and in where they work.

- **`nb_frames`** comes from the container's index. Nothing is read beyond the header.
- **`-count_packets`** reads every packet in the stream and counts them. No decoding.
- **`-count_frames`** decodes every frame. Use it only when you need the number of frames a decoder actually produces.

Matroska has no per-stream frame count in its header, so the fast way comes back empty:

```sh
ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames,duration -of csv=p=0 in.mkv
```

**Result:** `N/A,N/A`. The same streams in MP4 gave 1440 and 60.000000.

```sh
ffprobe -v error -select_streams v:0 -count_packets -show_entries stream=nb_read_packets -of csv=p=0 in.mkv
```

**Result:** `1440`. Counting packets works on any container, so use it when you cannot know the format in advance.

### Why is the stream duration N/A in an MKV? <a id="mkv-duration"></a>

Matroska stores durations per file and as a `DURATION` tag per stream, not in the stream header ffprobe reads. Ask the format instead:

```sh
ffprobe -v error -show_entries format=duration -of csv=p=0 in.mkv
```

**Result:** `60.021000`. The MP4 of the same streams says `60.000000`. Matroska counts the end of the last audio frame.

The per-stream value is a tag: `-show_entries stream_tags=DURATION` printed `00:01:00.021000000`, as text.

### Why does ffprobe say my portrait video is landscape? <a id="rotation"></a>

`width` and `height` describe the picture as stored. Phones store most portrait video sideways and add a rotation for players to apply. FFmpeg 8.0 reports it in side data, not as the old `rotate` tag:

```sh
ffprobe -v error -select_streams v:0 -show_entries stream=width,height:stream_side_data=rotation -of json phone.mp4
```

**Result:** `width` 1280, `height` 720, `rotation` 90. Swap width and height when the rotation is 90 or -90.

You do not need to rotate anything yourself when you process the file. FFmpeg applies the rotation as it decodes: a frame extracted from phone.mp4 came out 720x1280.

### Why are the values printed in a different order than I asked? <a id="field-order"></a>

`-show_entries` picks which fields to print, not their order. ffprobe prints them in its own order:

```sh
ffprobe -v error -select_streams v:0 -show_entries stream=height,width -of csv=p=0 in.mp4
```

**Result:** `1280,546`. Width first, though the command asked for height first.

With `-of csv`, read fields by position in ffprobe's order, or switch to `-of json` or `-of default=nw=1` and read them by name. The format section also prints after all the streams, whatever order you wrote it in.

## Inputs

Public files, no account needed. Download them into one folder and run the commands there.

- [`in.mp4`](https://cdn.rendobar.com/examples/get-video-info/in.mp4): 60 s of Sintel, 1280x546, 24 fps, H.264 and AAC.
- [`in.mkv`](https://cdn.rendobar.com/examples/get-video-info/in.mkv): The same streams in a Matroska file.
- [`phone.mp4`](https://cdn.rendobar.com/examples/get-video-info/phone.mp4): 5 s stored as 1280x720 with a 90 degree rotation, like a phone video.

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/get-video-info/in.mp4 \
  -o in.mkv https://cdn.rendobar.com/examples/get-video-info/in.mkv \
  -o phone.mp4 https://cdn.rendobar.com/examples/get-video-info/phone.mp4
```

## See the output

The pictures of each output are on the full page: [https://rendobar.com/ffmpeg/recipes/get-video-info/](https://rendobar.com/ffmpeg/recipes/get-video-info/)

## Related

- [Trim a video with FFmpeg](trim-video.md)
- [Rotate a video with FFmpeg](rotate-video.md)
- [Change video frame rate with FFmpeg](change-frame-rate.md)
- [Remove and edit metadata with FFmpeg](strip-metadata.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0.

# FFprobe commands for video info, streams and JSON

`ffprobe` is the inspection tool that ships with FFmpeg. It reads a file's container and stream headers and prints them without decoding the picture. `-show_format -show_streams -of json` prints everything as JSON, `-show_entries` picks the fields you name and `-of csv=p=0` prints a bare value. Every command below ran on the same 60-second clip, and each result is what it printed.

Measured 2026-11-19. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### Everything: Show the format and every stream as JSON <a id="task-full"></a>

You want the whole report, or you do not know yet which fields you need.

```sh
ffprobe -v error -show_format -show_streams -of json in.mp4
```

**Result:** 139 lines of JSON: a `streams` array, 37 keys for the video stream and 26 for the audio, then `format` with `duration` `60.000000`, `size` `17637003`, `bit_rate` `2351600` and the container tags. _(read-only, 64 ms)_

- Sections: streams, format
- Video stream: 37 keys

### Chosen fields: Get duration, size, codecs, resolution, fps and frame count as JSON <a id="task-json"></a>

You know the fields your code reads. It prints those and nothing else.

```sh
ffprobe -v error -show_entries format=duration,size,bit_rate:stream=codec_type,codec_name,width,height,r_frame_rate,nb_frames,sample_rate,channels -of json in.mp4
```

**Result:** 659 bytes of JSON: h264 1280x546 at `24/1` with 1440 frames, aac at 48000 Hz in 2 channels, duration `60.000000`, size `17637003`, bit rate `2351600`. _(read-only, 74 ms)_

- Streams: h264 1280x546, aac 48 kHz
- Frames: 1440 at 24/1

## Variants

### Get the duration in seconds <a id="task-duration"></a>

```sh
ffprobe -v error -show_entries format=duration -of csv=p=0 in.mp4
```

**Result:** Prints `60.000000` and nothing else, ready for a script. The video stream keeps its own duration, and [container vs stream duration in ffprobe](https://rendobar.com/blog/ffprobe-video-duration/) shows when the two disagree. _(read-only, 86 ms)_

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

### Show only the audio streams <a id="task-audio"></a>

```sh
ffprobe -v error -select_streams a -show_entries stream=index,codec_name,sample_rate,channels,channel_layout -of csv=p=0 in.mp4
```

**Result:** Prints `1,aac,48000,2,stereo`: stream 1, AAC at 48000 Hz in two channels. `a` matches every audio stream, one line each, and `a:0` the first only. _(read-only, 61 ms)_

### Get the profile, pixel format and bit depth <a id="task-pixel-format"></a>

```sh
ffprobe -v error -select_streams v:0 -show_entries stream=profile,pix_fmt,bits_per_raw_sample -of csv=p=0 in.mp4
```

**Result:** Prints `High,yuv420p,8`: H.264 High profile, 4:2:0 chroma, 8 bits per sample. _(read-only, 60 ms)_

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

### Print fields as key=value lines <a id="task-key-value"></a>

```sh
ffprobe -v error -select_streams v:0 -show_entries stream=codec_name,width,height -of default=nw=1 in.mp4
```

**Result:** Prints `codec_name=h264`, `width=1280` and `height=546` on three lines. `nw=1` drops the `[STREAM]` wrapper, so a shell loop can split each line at the `=`. _(read-only, 58 ms)_

### Get the rotation of a phone video <a id="task-rotation"></a>

```sh
ffprobe -v error -select_streams v:0 -show_entries stream=width,height:stream_side_data=rotation -of json phone.mp4
```

**Result:** Returns `width` 1280, `height` 720 and a `side_data_list` entry with `rotation` 90. Players show it 720x1280. _(read-only, 77 ms)_

## Gotchas

### Why does plain ffprobe print nothing to my script? <a id="stdout"></a>

With no `-show_` flag and no `-show_entries`, ffprobe writes its summary to stderr and leaves stdout empty:

```sh
ffprobe in.mp4
```

**Result:** 0 bytes on stdout. The banner, `Duration: 00:01:00.00, start: 0.000000, bitrate: 2351 kb/s` and one line per stream all went to stderr, which a script reading stdout never sees.

Ask for a section and pick a writer, as every command on this page does, and the report lands on stdout. `-v error` then keeps stderr empty unless something is wrong.

### Why does the JSON have empty programs and stream_groups arrays? <a id="json-shape"></a>

ffprobe 8.0 adds both arrays, empty, when the command uses `-show_entries`. The chosen-fields command above printed them. The full report from `-show_format -show_streams` printed only `streams` and `format`. Read the keys you asked for and ignore the rest.

Most numbers arrive as strings. `duration`, `size`, `bit_rate` and `nb_frames` are quoted (`"60.000000"`), while `width`, `height`, `channels` and `nb_streams` are plain integers. Parse each field to the type you need.

[Picking an ffprobe output format](https://rendobar.com/blog/ffprobe-commands-compared/) runs json, csv, flat and default on one file, including what csv does with a comma inside a value.

### Why does ffprobe return empty JSON and no error? <a id="quiet"></a>

`-v quiet` hides the error along with the banner. On a text file renamed to fake.mp4:

```sh
ffprobe -v quiet -show_format -show_streams -of json fake.mp4
```

**Result:** An empty object, `{}`, and exit code 1. Nothing says why.

```sh
ffprobe -v error -show_format -show_streams -of json fake.mp4
```

**Result:** The same empty object and exit code 1, and stderr says `moov atom not found` and `Invalid data found when processing input`.

To get the reason inside the JSON, add `-show_error`:

```sh
ffprobe -v quiet -show_error -of json fake.mp4
```

**Result:** An `error` object with `code` -1094995529 and `string` `Invalid data found when processing input`.

Check the exit code before you parse anything, and use `-v error` in scripts so a bad file explains itself. [Validating uploads with ffprobe](https://rendobar.com/blog/ffprobe-validate-uploads/) turns these checks into one job that rejects a renamed file.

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

On MP4s with sound the container and the video stream disagree too. [Container vs stream duration in ffprobe](https://rendobar.com/blog/ffprobe-video-duration/) measures that gap and says which number to cut against.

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

- [Check a video file for corruption with FFmpeg](check-video-corruption.md)
- [Trim a video with FFmpeg](trim-video.md)
- [Rotate a video with FFmpeg](rotate-video.md)
- [Change video frame rate with FFmpeg](change-frame-rate.md)
- [Remove and edit metadata with FFmpeg](strip-metadata.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0.

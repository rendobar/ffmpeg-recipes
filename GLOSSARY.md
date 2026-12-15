# FFmpeg flags used in these recipes

The flags the recipes use, what each one does and the recipe that shows it with a measured result.

## Command shape

`ffmpeg [global options] [input options] -i input [output options] output`

Options apply to the next file named after them. `-ss 10 -i in.mp4` seeks in the input; `-i in.mp4 -ss 10 out.mp4` makes the output start 10 s in. Several `-i` give several inputs, counted from 0.

| Flag | What it does |
|---|---|
| `-i FILE` | An input: a file, a URL or an HLS playlist. |
| `-y` / `-n` | Overwrite outputs without asking / never overwrite. Without either, FFmpeg asks, and stops when it can't ask. |
| `-nostdin` | Don't read the keyboard. Needed when FFmpeg runs inside a shell loop, or it swallows the loop's input. See [Batch convert](recipes/batch-convert-videos.md). |
| `-hide_banner` | Skip the build information printed at the start. |
| `-v error` | Print errors only. `ffprobe -v error` is the usual start of a script-friendly probe. |
| `-f FORMAT` | Force the container, for an output with no extension or a pipe. `-f null -` decodes and discards, for tests and two-pass encodes. |

## Streams

| Flag | What it does |
|---|---|
| `0:v`, `1:a`, `0:a:1` | Stream specifiers: input 0's video, input 1's audio, input 0's second audio track. Counting starts at 0. |
| `-map 0:v -map 1:a` | Pick exactly which streams go into the output. Once any `-map` is given, unmapped streams are dropped. |
| `-map 0:a?` | The `?` makes the stream optional, so the command also works on files without audio. See [Errors](ERRORS.md#stream-map-matches-no-streams). |
| `-an` / `-vn` / `-sn` | Drop audio / video / subtitles. See [Remove audio](recipes/remove-audio.md) and [Extract audio](recipes/extract-audio.md). |
| `-shortest` | End the output when its shortest stream ends. Needed when one input loops or is longer. See [Image and audio to video](recipes/image-to-video.md). |

## Codecs and quality

| Flag | What it does |
|---|---|
| `-c copy` | Copy streams without re-encoding: fast, no quality loss, no filters. Cuts snap to keyframes. See [Trim a video](recipes/trim-video.md). |
| `-c:v`, `-c:a`, `-c:s` | Codec for video, audio or subtitles only, such as `-c:v libx264 -c:a copy`. |
| `-crf N` | Constant quality for libx264, libx265 and VP9. Lower is better and bigger. libx264 defaults to 23, libx265 to 28. On the compress test, CRF 28 cut the file to a third at VMAF 93.5. See [Compress a video](recipes/compress-video.md). |
| `-preset` | Encoding speed against file size for libx264 and libx265, from `ultrafast` to `veryslow`. The default is `medium`. |
| `-b:v`, `-b:a` | Target bitrate. Use it with two passes to hit a file size. See [Compress a video](recipes/compress-video.md#task-target-size). |
| `-pix_fmt yuv420p` | The pixel format nearly every player supports. From RGB sources such as PNGs, libx264 otherwise keeps full-colour 4:4:4, which many players can't decode. See [Web-playable MP4](recipes/web-playable-mp4.md). |
| `-movflags +faststart` | Move the MP4 index to the front, so playback starts before the download finishes. See [Web-playable MP4](recipes/web-playable-mp4.md). |
| `-tag:v hvc1` | Mark H.265 the way Apple players expect. See [Encode H.264 and H.265](recipes/encode-h264.md). |

## Time

| Flag | What it does |
|---|---|
| `-ss T` before `-i` | Seek in the input. Fast. With `-c copy` the cut starts at the keyframe before T; when re-encoding it starts exactly at T. |
| `-ss T` after `-i` | Decode from the start and discard everything before T. Exact but slow on long files. |
| `-t D` / `-to T` | Stop after D seconds / at time T. |
| `-stream_loop N` | Play an input N more times; `-1` loops forever. Goes before `-i`. See [Loop a video](recipes/loop-video.md). |
| `-r 30`, `fps=30` | Output frame rate. See [Change frame rate](recipes/change-frame-rate.md). |

## Filters

| Flag | What it does |
|---|---|
| `-vf`, `-af` | A filter chain for one video or audio stream, such as `-vf scale=1280:-2`. Filters are separated by commas. |
| `-filter_complex` | A graph with several inputs or outputs, such as overlays, stacks and audio mixes. Name streams in brackets, `[0:v]`, and send results out with `-map "[label]"`. See [Picture in picture](recipes/picture-in-picture.md). |
| `scale=W:-2` | Resize to width W and keep the shape. `-2` rounds the height to an even number, which H.264 needs. See [Resize a video](recipes/resize-video.md). |
| `crop=w:h:x:y` | Keep a w×h box whose top-left corner sits at x,y. See [Crop a video](recipes/crop-video.md). |
| `overlay=x:y` | Draw the second input on the first; `W`, `H` are the main video's size and `w`, `h` the overlay's. See [Add a watermark](recipes/add-watermark.md). |
| `setpts`, `atempo` | Change video speed / audio speed. See [Change video speed](recipes/change-video-speed.md). |
| `-f lavfi -i ...` | Generate an input instead of reading one: `color` for a blank picture, `anullsrc` for silence. See [Create a blank video](recipes/create-blank-video.md). |

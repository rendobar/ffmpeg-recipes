# FFmpeg errors and how to fix them

Each message below was reproduced with FFmpeg 8.0 and copied from its output. The `[libx264 @ 0x...]` prefix and the address in it change from run to run, so search for the text after it. Older FFmpeg versions word some of these differently.

- [height not divisible by 2](#height-not-divisible-by-2)
- [moov atom not found](#moov-atom-not-found)
- [misdetection possible](#misdetection-possible)
- [No such file or directory](#no-such-file-or-directory)
- [Unknown encoder](#unknown-encoder)
- [Could not find tag for codec subrip](#could-not-find-tag-for-codec)
- [Simple and complex filtering cannot be used together](#simple-and-complex-filtering-cannot-be-used-together)
- [Stream specifier ':a' in filtergraph description matches no streams](#stream-specifier-in-filtergraph-matches-no-streams)
- [Stream map '' matches no streams](#stream-map-matches-no-streams)
- [Unable to choose an output format](#unable-to-choose-an-output-format)
- [File already exists. Exiting.](#file-already-exists-exiting)
- [FFmpeg cannot edit existing files in-place](#ffmpeg-cannot-edit-existing-files-in-place)
- [Error parsing filterchain](#error-parsing-filterchain)
- [Unrecognized option](#unrecognized-option)
- [At least one output file must be specified](#at-least-one-output-file-must-be-specified)
- [Specified sample rate is not supported by the libopus encoder](#sample-rate-not-supported-by-libopus)
- [does not contain an image sequence pattern](#does-not-contain-an-image-sequence-pattern)

## height not divisible by 2

```
[libx264 @ 0x...] height not divisible by 2 (500x281)
[out#0/mp4 @ 0x...] Nothing was written into output file, because at least one of its streams received no packets.
```

H.264 and H.265 in the usual `yuv420p` pixel format need an even width and height. `scale=500:-1` keeps the shape and computed 281 from a 640x360 input. The same happens with `width not divisible by 2` and with odd `crop` sizes.

Use `-2` instead of `-1`. It keeps the shape and rounds to an even number:

```sh
ffmpeg -i in.mp4 -vf scale=500:-2 -c:v libx264 out.mp4
```

That wrote 500x282. More in [Resize a video](recipes/resize-video.md).

## moov atom not found

```
[mov,mp4,m4a,3gp,3g2,mj2 @ 0x...] moov atom not found
[in#0 @ 0x...] Error opening input: Invalid data found when processing input
```

The MP4 is incomplete. An MP4 keeps its index (the `moov` box) at the end unless it was written with `+faststart`, so a download that stopped early, a recording that crashed or a file still being uploaded has no index and FFmpeg can't read it. Get the complete file.

For recordings that may be cut off, write a fragmented MP4. It stays readable up to the point it stopped:

```sh
ffmpeg -i in.mp4 -c copy -movflags +frag_keyframe+empty_moov out.mp4
```

A fragmented file cut to its first 30 KB still converted and gave 1.56 s of video. MKV behaves the same way.

## misdetection possible

```
[mov,mp4,m4a,3gp,3g2,mj2 @ 0x...] Format mov,mp4,m4a,3gp,3g2,mj2 detected only with low score of 1, misdetection possible!
[mov,mp4,m4a,3gp,3g2,mj2 @ 0x...] moov atom not found
```

The file isn't media at all, only its name ends in `.mp4`. Often it is an HTML error page or a JSON response that a script saved under a video name. Open it in a text editor, or run `file in.mp4` on Linux and macOS. With `curl`, add `-f` so a 404 fails instead of being saved.

## No such file or directory

```
[in#0 @ 0x...] Error opening input: No such file or directory
Error opening input file missing.mp4.
```

The path is wrong, or it is relative to a different folder than the one you run FFmpeg from. Paths with spaces need quotes: `ffmpeg -i "my clip.mp4" out.mp4`.

## Unknown encoder

```
[aost#0:1 @ 0x...] Unknown encoder 'libfdk_aac'
[aost#0:1 @ 0x...] Error selecting an encoder
Error opening output files: Encoder not found
```

Your FFmpeg build doesn't include that encoder. `libfdk_aac` is missing from prebuilt downloads because a build that includes it can't be redistributed. Use the built-in one, `-c:a aac`, or list what your build has with `ffmpeg -encoders`.

## Could not find tag for codec

```
[mp4 @ 0x...] Could not find tag for codec subrip in stream #2, codec not currently supported in container
```

The output container can't hold that stream as it is. Here an SRT subtitle went into an MP4 with `-c copy`. Convert the subtitles to `mov_text`, the MP4 subtitle format, and copy the rest:

```sh
ffmpeg -i in.mp4 -i subs.srt -map 0 -map 1 -c:v copy -c:a copy -c:s mov_text out.mp4
```

Or keep SRT and write MKV. More in [Add subtitles](recipes/add-subtitles.md).

## Simple and complex filtering cannot be used together

```
[vost#0:0/libx264 @ 0x...] Filtergraph 'scale=320:-2' was specified for a stream fed from a complex filtergraph. Simple and complex filtering cannot be used together for the same stream.
```

The command has `-vf` and `-filter_complex` on the same output stream. Move the `-vf` filters into the complex graph:

```sh
ffmpeg -i in.mp4 -filter_complex "[0:v]hflip,scale=320:-2[v]" -map "[v]" -map 0:a out.mp4
```

## Stream specifier in filtergraph matches no streams

```
[fc#0 @ 0x...] Stream specifier ':a' in filtergraph description [0:a]volume=2[a] matches no streams.
Error binding filtergraph inputs/outputs: Invalid argument
```

The filter graph reads `[0:a]`, but the first input has no audio stream. Check with `ffprobe -v error -show_entries stream=codec_type -of csv=p=0 in.mp4`. If the video is silent and the graph needs audio, feed it silence with `-f lavfi -i anullsrc=r=48000:cl=stereo` and use that input instead.

## Stream map matches no streams

```
Stream map '' matches no streams.
To ignore this, add a trailing '?' to the map.
Failed to set value '0:a' for option 'map': Invalid argument
```

`-map 0:a` asked for an audio stream the input doesn't have. FFmpeg 8.0 prints empty quotes in the first line; the third line names the map. Add `?` to make the stream optional, so the same command works on files with and without audio:

```sh
ffmpeg -i in.mp4 -map 0:v -map 0:a? -c copy out.mp4
```

## Unable to choose an output format

```
[AVFormatContext @ 0x...] Unable to choose an output format for 'out'; use a standard extension for the filename or specify the format manually.
```

FFmpeg picks the container from the output's extension, and this one has none. Add an extension (`out.mp4`) or name the format with `-f mp4`.

## File already exists. Exiting.

```
File 'out.mp4' already exists. Exiting.
Error opening output file out.mp4.
```

FFmpeg asks before it overwrites a file, and when it can't ask, because it runs from a script or with `-nostdin`, it stops. Add `-y` to overwrite, or `-n` to skip files that already exist. Put either one at the start of the command, before the first `-i`.

## FFmpeg cannot edit existing files in-place

```
FFmpeg cannot edit existing files in-place.
Error opening output file in.mp4.
```

The output name is the same as the input's. FFmpeg reads the input while it writes the output, so write to a new file and rename it afterwards.

## Error parsing filterchain

```
[AVFilterGraph @ 0x...] No option name near '320:-2'
[AVFilterGraph @ 0x...] Error parsing filterchain 'scal=320:-2' around:
```

The filter name is misspelled, `scal` instead of `scale`. FFmpeg 8.0 reports the options it couldn't attach rather than the unknown filter. List the filters your build has with `ffmpeg -filters`.

## Unrecognized option

```
Unrecognized option 'foo'.
Error splitting the argument list: Option not found
```

FFmpeg doesn't know the option: a typo, an option from a newer version, or an encoder option written without its value. Check the spelling against `ffmpeg -h full`.

## At least one output file must be specified

```
At least one output file must be specified
```

The command has inputs and no output name. To look at a file without converting it, use `ffprobe in.mp4` instead. More in [FFprobe video info](recipes/get-video-info.md).

## Sample rate not supported by libopus

```
[libopus @ 0x...] Specified sample rate 44100 is not supported by the libopus encoder
[libopus @ 0x...] Supported sample rates:
[libopus @ 0x...]   48000
```

Opus only takes 48, 24, 16, 12 or 8 kHz. Use `-ar 48000`.

## does not contain an image sequence pattern

```
[image2 @ 0x...] The specified filename 'out.jpg' does not contain an image sequence pattern or a pattern is invalid.
[image2 @ 0x...] Use a pattern such as %03d for an image sequence or use the -update option (with -frames:v 1 if needed) to write a single image.
```

A warning, and the image is still written. Add `-update 1` when you want one image, or put `%03d` in the name for numbered frames:

```sh
ffmpeg -i in.mp4 -frames:v 1 -update 1 out.jpg
```

More in [Extract a thumbnail](recipes/video-thumbnail.md) and [Extract frames](recipes/video-to-frames.md).

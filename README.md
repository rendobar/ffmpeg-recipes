# FFmpeg cheat sheet: tested recipes

[![check](https://github.com/rendobar/ffmpeg-recipes/actions/workflows/check.yml/badge.svg)](https://github.com/rendobar/ffmpeg-recipes/actions/workflows/check.yml)

45 FFmpeg recipes with 376 tested commands for converting, compressing, cutting, captioning and mixing audio. Each command was run on real footage and is listed with what it produced, such as the file size, the run time and a VMAF quality score. A weekly CI job reruns them on the latest FFmpeg 8 and 9 builds. The test files are public, so you can run every command as written.

- **Find a command:** use the [cheat sheet](#cheat-sheet) below, or press Ctrl+F.
- **Fix an error:** [ERRORS.md](ERRORS.md) has FFmpeg error messages with their cause and fix.
- **Look up a flag:** [GLOSSARY.md](GLOSSARY.md) explains `-c copy`, `-crf`, `-ss`, `-map` and the other flags the recipes use.
- **Get a test file:** [SAMPLES.md](SAMPLES.md) lists 170 public sample videos, audio files, images and subtitles.
- **Use it with an LLM or agent:** [see below](#use-it-with-an-llm-or-agent).

## What a result looks like

Frames from two measured outputs. Each recipe's page on rendobar.com shows the rest.

**A cut that should start at 1:05**, from [Trim a video](recipes/trim-video.md):

| -c copy, -ss before -i | Re-encode, -ss before -i |
| --- | --- |
| ![First frame stored in the stream-copied cut: timecode 1:00.000, frame 1440](https://cdn.rendobar.com/examples/trim-video/fast-raw.jpg) | ![First frame of the re-encoded cut: timecode 1:05.000, frame 1560](https://cdn.rendobar.com/examples/trim-video/exact.jpg) |
| Starts on the keyframe before: 1:00 | Starts on the frame you asked for: 1:05 |

**One frame before and after compression**, from [Compress a video](recipes/compress-video.md):

| in.mp4 | -crf 28 |
| --- | --- |
| ![Alley with stone blocks and the girl, from the uncompressed input](https://cdn.rendobar.com/examples/compress-video/input.jpg) | ![The same alley frame after CRF 28, texture on the stones mostly intact](https://cdn.rendobar.com/examples/compress-video/crf28.jpg) |
| 34.6 MB | Hard to tell apart at a glance: 11.9 MB |

## Contents

- **Convert and compress:** [Batch convert a folder](#batch-convert-a-folder), [Compress a video](#compress-a-video), [Convert to MP4](#convert-to-mp4), [Convert to WebM](#convert-to-webm), [Encode H.264 and H.265](#encode-h264-and-h265), [Convert HLS to MP4](#convert-hls-to-mp4), [Convert MP4 to HLS](#convert-mp4-to-hls), [Web-playable MP4](#web-playable-mp4)
- **Cut, join and reshape:** [Blurred background](#blurred-background), [Change frame rate](#change-frame-rate), [Change video speed](#change-video-speed), [Merge videos](#merge-videos), [Create a blank video](#create-a-blank-video), [Crop a video](#crop-a-video), [Loop a video](#loop-a-video), [Resize a video](#resize-a-video), [Rotate a video](#rotate-a-video), [Split a video](#split-a-video), [Stack videos](#stack-videos), [Trim a video](#trim-a-video)
- **Text, logos and fades:** [Add subtitles](#add-subtitles), [Add text to a video](#add-text-to-a-video), [Add a watermark](#add-a-watermark), [Fade in and out](#fade-in-and-out), [Picture in picture](#picture-in-picture)
- **Frames, images and GIFs:** [Image and audio to video](#image-and-audio-to-video), [Images to video](#images-to-video), [MP4 to GIF](#mp4-to-gif), [Extract a thumbnail](#extract-a-thumbnail), [Extract frames](#extract-frames), [Contact sheet](#contact-sheet)
- **Audio:** [Add audio to a video](#add-audio-to-a-video), [Convert audio formats](#convert-audio-formats), [Extract audio](#extract-audio), [Mix audio tracks](#mix-audio-tracks), [Mute a section](#mute-a-section), [Normalize audio](#normalize-audio), [Remove audio](#remove-audio), [Remove silence](#remove-silence)
- **Inspect and clean up:** [Check a video for errors](#check-a-video-for-errors), [Extract subtitles](#extract-subtitles), [FFprobe video info](#ffprobe-video-info), [Make FFmpeg quieter](#make-ffmpeg-quieter), [Remove duplicate frames](#remove-duplicate-frames), [Strip metadata](#strip-metadata)

## Use it with an LLM or agent

- **Any chat or agent:** give it [`llms-full.txt`](https://raw.githubusercontent.com/rendobar/ffmpeg-recipes/main/llms-full.txt): the cheat sheet, the glossary and the errors in one plain-text file, about 55 KB. Paste the text or give it the URL. [`llms.txt`](https://raw.githubusercontent.com/rendobar/ffmpeg-recipes/main/llms.txt) links every recipe file with its variants and gotchas.
- **Claude Code:** install the skill as a plugin, and Claude reads the matching recipe before it writes an FFmpeg command.

  ```
  /plugin marketplace add rendobar/ffmpeg-recipes
  /plugin install ffmpeg-recipes@rendobar
  ```

- **Other agents that read `SKILL.md` files:** copy [`skills/ffmpeg-recipes/`](skills/ffmpeg-recipes/) into the agent's skills folder.
- **Code:** [`recipes.json`](recipes.json) holds every recipe as data.

## Sample files

Public test files on `cdn.rendobar.com`. They need no account, so use them in your own commands, tests, tutorials and bug reports. FFmpeg reads a URL the same way as a local file:

```sh
ffmpeg -i https://cdn.rendobar.com/samples/sintel-720p-20s.mp4 -t 5 -c copy clip.mp4
```

| File | What it is | Size |
|---|---|---|
| [`sintel-720p-20s.mp4`](https://cdn.rendobar.com/samples/sintel-720p-20s.mp4) | 20 s, 1280x720, 24 fps, H.264 and AAC stereo | 6.4 MB |
| [`sintel-360p-10s.mp4`](https://cdn.rendobar.com/samples/sintel-360p-10s.mp4) | 10 s, 640x360, 24 fps, H.264 and AAC stereo | 1.9 MB |
| [`sintel-1920x818-10s.mp4`](https://cdn.rendobar.com/samples/sintel-1920x818-10s.mp4) | 10 s, 1920x818, 24 fps, H.264 and AAC stereo | 13.2 MB |
| [`sintel-vertical-720x1280-8s.mp4`](https://cdn.rendobar.com/samples/sintel-vertical-720x1280-8s.mp4) | 8 s cropped to 9:16, 720x1280, 24 fps, H.264 and AAC stereo | 3.3 MB |
| [`sintel-1280x546-40s.mp4`](https://cdn.rendobar.com/samples/sintel-1280x546-40s.mp4) | The first 40 s of the film, 1280x546, 24 fps, H.264 and AAC stereo | 7.8 MB |
| [`sintel-1280x546-40s.srt`](https://cdn.rendobar.com/samples/sintel-1280x546-40s.srt) | English subtitles for that 40 s clip, 10 cues, SubRip in UTF-8 | 656 B |
| [`sintel-1280x546-30s.webm`](https://cdn.rendobar.com/samples/sintel-1280x546-30s.webm) | 30 s, 1280x546, 24 fps, VP9 and Opus | 2.0 MB |
| [`master.m3u8`](https://cdn.rendobar.com/examples/hls-to-mp4/master.m3u8) | HLS master playlist: 36 s in two renditions, 1280x546 and 640x272, as 6 s MPEG-TS segments | 267 B |
| [`sintel-soundtrack-20s.wav`](https://cdn.rendobar.com/samples/sintel-soundtrack-20s.wav) | 20 s of the soundtrack, 16-bit PCM WAV, 48 kHz stereo | 3.8 MB |
| [`sintel-soundtrack-20s.mp3`](https://cdn.rendobar.com/samples/sintel-soundtrack-20s.mp3) | The same 20 s as MP3 at 192 kb/s | 482 KB |
| [`sintel-dialogue-60s.mp3`](https://cdn.rendobar.com/samples/sintel-dialogue-60s.mp3) | 60 s of dialogue, MP3 at 128 kb/s, 48 kHz stereo | 961 KB |
| [`sintel-frame-1280x720.jpg`](https://cdn.rendobar.com/samples/sintel-frame-1280x720.jpg) | One frame of the film, 1280x720 JPEG | 163 KB |
| [`sintel-frame-1280x546.png`](https://cdn.rendobar.com/samples/sintel-frame-1280x546.png) | One frame of the film, 1280x546 PNG | 849 KB |
| [`rendobar-logo-white-512x512.png`](https://cdn.rendobar.com/samples/rendobar-logo-white-512x512.png) | The Rendobar logo, white on transparent, 512x512 RGBA PNG, for overlay tests | 13 KB |

[SAMPLES.md](SAMPLES.md) lists all 170 files, grouped by recipe. The footage is Sintel by the Blender Foundation, CC BY 3.0, so keep that credit when you publish something made from these files.

## Cheat sheet

Each recipe starts with one `curl` call that downloads its test files. Run it in an empty folder, then run the commands there.

### Convert and compress

#### Batch convert a folder

FFmpeg converts one file per command, so wrap it in a bash `for` loop.

Get the test files:

```sh
curl --create-dirs \
  -o shaman.mp4 https://cdn.rendobar.com/examples/batch-convert-videos/shaman.mp4 \
  -o rooftops.mp4 https://cdn.rendobar.com/examples/batch-convert-videos/rooftops.mp4 \
  -o alley.mp4 https://cdn.rendobar.com/examples/batch-convert-videos/alley.mp4 \
  -o girl.mp4 https://cdn.rendobar.com/examples/batch-convert-videos/girl.mp4 \
  -o dragon.mov https://cdn.rendobar.com/examples/batch-convert-videos/dragon.mov \
  -o more/scales.mp4 https://cdn.rendobar.com/examples/batch-convert-videos/more/scales.mp4
```

**Quick:** One line for a folder you convert once. Writes every output into out/.

```sh
mkdir -p out; for f in *.mp4; do ffmpeg -i "$f" "out/${f%.mp4}.mp3"; done
```

Result: 4 MP3s in `out/`, each named after its MP4: `alley.mp3`, `girl.mp3`, `rooftops.mp3`, `shaman.mp3`. 6.02 s each at 128 kb/s, the MP3 default. `dragon.mov` and `more/scales.mp4` were not touched.

**Careful:** For a folder you come back to. Skips finished files and never leaves a broken one under the final name.

```sh
mkdir -p out; for f in *.mp4; do o="out/${f%.mp4}.mp3"; [ -e "$o" ] || { ffmpeg -nostdin -y -i "$f" -f mp3 "$o.part" && mv "$o.part" "$o"; }; done
```

Result: The same 4 MP3s, byte for byte. Run it again and it converts nothing, because every output exists. A file it was stopped in the middle of stays a `.part` and is converted again on the next run.

[Variants, gotchas and test files](recipes/batch-convert-videos.md)

#### Compress a video

Re-encode with `-crf 28`. Higher CRF means a smaller file and a softer picture, and on the test clip 28 cut the size to a third.

Get the test files:

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/compress-video/in.mp4
```

**Smaller:** You want a smaller file and the exact size does not matter.

```sh
ffmpeg -i in.mp4 -c:v libx264 -crf 28 -c:a copy out.mp4
```

Result: 34.6 MB down to 11.9 MB, a third of the size. VMAF 93.5 against the input. Audio copied as it was.

**Target size:** The file has to fit an upload or attachment limit.

```sh
ffmpeg -y -i in.mp4 -c:v libx264 -b:v 1424k -pass 1 -an -f null - && ffmpeg -y -i in.mp4 -c:v libx264 -b:v 1424k -pass 2 -c:a aac -b:a 128k out.mp4
```

Result: 7.91 MB, under the 8 MB line. VMAF 89.7. The bitrate is 8 MB over 40 s, cut by 3%, minus 128k for audio.

[Variants, gotchas and test files](recipes/compress-video.md)

#### Convert to MP4

If the file already holds H.264 or H.265 video and AAC audio, run `ffmpeg -i in.mov -c copy out.mp4`.

Get the test files:

```sh
curl --create-dirs \
  -o in.mov https://cdn.rendobar.com/examples/convert-to-mp4/in.mov \
  -o in.webm https://cdn.rendobar.com/examples/convert-to-mp4/in.webm \
  -o in.mkv https://cdn.rendobar.com/examples/convert-to-mp4/in.mkv \
  -o in.avi https://cdn.rendobar.com/examples/convert-to-mp4/in.avi
```

**Remux:** The codecs already fit MP4. Nothing is re-encoded, so nothing is lost.

```sh
ffmpeg -i in.mov -c copy out.mp4
```

Result: H.264 and AAC moved into MP4 untouched. The video and audio packets hash the same as in the MOV.

**Re-encode:** The source is VP9, Opus, MPEG-4 Part 2 or anything else you need as H.264 and AAC.

```sh
ffmpeg -i in.webm -c:v libx264 -crf 23 -c:a aac out.mp4
```

Result: VP9 became H.264 and Opus became AAC at 128 kb/s. 3.2 MB out of a 2.0 MB WebM.

[Variants, gotchas and test files](recipes/convert-to-mp4.md)

#### Convert to WebM

Run `ffmpeg -i in.mp4 -c:v libvpx-vp9 -crf 31 -b:v 0 -row-mt 1 -c:a libopus out.webm`.

Get the test files:

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/convert-to-webm/in.mp4 \
  -o logo.png https://cdn.rendobar.com/examples/convert-to-webm/logo.png
```

**VP9:** The usual WebM. Smaller than H.264 at the same quality.

```sh
ffmpeg -i in.mp4 -c:v libvpx-vp9 -crf 31 -b:v 0 -row-mt 1 -c:a libopus out.webm
```

Result: VMAF 97.8. 7.3 MB of video, 9% less than H.264 at CRF 23 (VMAF 97.6) on the same clip. libopus picked about 84 kb/s.

**AV1:** The smallest file for the same quality, for players that decode AV1.

```sh
ffmpeg -i in.mp4 -c:v libaom-av1 -crf 30 -cpu-used 6 -row-mt 1 -c:a libopus out.webm
```

Result: VMAF 97.7, level with VP9, in 4.3 MB of video: 41% smaller than the VP9 file.

[Variants, gotchas and test files](recipes/convert-to-webm.md)

#### Encode H.264 and H.265

For H.264, run `ffmpeg -i in.mp4 -c:v libx264 -crf 23 -c:a copy out.mp4`.

Get the test files:

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/encode-h264/in.mp4
```

**H.264:** Plays on every device. CRF 23 and the default `medium` preset are a sound start.

```sh
ffmpeg -i in.mp4 -c:v libx264 -crf 23 -c:a copy out.mp4
```

Result: VMAF 97.6, SSIM 0.981. 8.7 MB for 30 s of 1280x546, about a third of the CRF 14 input.

**H.265:** Less than half the size of H.264 CRF 23, with a small quality loss. Slower to encode.

```sh
ffmpeg -i in.mp4 -c:v libx265 -crf 28 -tag:v hvc1 -c:a copy out.mp4
```

Result: VMAF 94.9 at 4.1 MB. The video track is tagged `hvc1`. Without the flag it is `hev1`.

[Variants, gotchas and test files](recipes/encode-h264.md)

#### Convert HLS to MP4

Run `ffmpeg -i in.m3u8 -c copy out.mp4`.

Get the test files:

```sh
curl --create-dirs \
  -o in.m3u8 https://cdn.rendobar.com/examples/hls-to-mp4/in.m3u8 \
  -o in0.ts https://cdn.rendobar.com/examples/hls-to-mp4/in0.ts \
  -o in1.ts https://cdn.rendobar.com/examples/hls-to-mp4/in1.ts \
  -o in2.ts https://cdn.rendobar.com/examples/hls-to-mp4/in2.ts \
  -o in3.ts https://cdn.rendobar.com/examples/hls-to-mp4/in3.ts \
  -o in4.ts https://cdn.rendobar.com/examples/hls-to-mp4/in4.ts \
  -o in5.ts https://cdn.rendobar.com/examples/hls-to-mp4/in5.ts \
  -o master.m3u8 https://cdn.rendobar.com/examples/hls-to-mp4/master.m3u8 \
  -o v1.m3u8 https://cdn.rendobar.com/examples/hls-to-mp4/v1.m3u8 \
  -o v1_0.ts https://cdn.rendobar.com/examples/hls-to-mp4/v1_0.ts \
  -o v1_1.ts https://cdn.rendobar.com/examples/hls-to-mp4/v1_1.ts \
  -o v1_2.ts https://cdn.rendobar.com/examples/hls-to-mp4/v1_2.ts \
  -o v1_3.ts https://cdn.rendobar.com/examples/hls-to-mp4/v1_3.ts \
  -o v1_4.ts https://cdn.rendobar.com/examples/hls-to-mp4/v1_4.ts \
  -o v1_5.ts https://cdn.rendobar.com/examples/hls-to-mp4/v1_5.ts \
  -o fmp4.m3u8 https://cdn.rendobar.com/examples/hls-to-mp4/fmp4.m3u8 \
  -o init.mp4 https://cdn.rendobar.com/examples/hls-to-mp4/init.mp4 \
  -o fmp4_0.m4s https://cdn.rendobar.com/examples/hls-to-mp4/fmp4_0.m4s \
  -o fmp4_1.m4s https://cdn.rendobar.com/examples/hls-to-mp4/fmp4_1.m4s \
  -o fmp4_2.m4s https://cdn.rendobar.com/examples/hls-to-mp4/fmp4_2.m4s \
  -o fmp4_3.m4s https://cdn.rendobar.com/examples/hls-to-mp4/fmp4_3.m4s \
  -o fmp4_4.m4s https://cdn.rendobar.com/examples/hls-to-mp4/fmp4_4.m4s \
  -o fmp4_5.m4s https://cdn.rendobar.com/examples/hls-to-mp4/fmp4_5.m4s \
  -o enc.m3u8 https://cdn.rendobar.com/examples/hls-to-mp4/enc.m3u8 \
  -o enc.key https://cdn.rendobar.com/examples/hls-to-mp4/enc.key \
  -o enc0.ts https://cdn.rendobar.com/examples/hls-to-mp4/enc0.ts \
  -o enc1.ts https://cdn.rendobar.com/examples/hls-to-mp4/enc1.ts \
  -o enc2.ts https://cdn.rendobar.com/examples/hls-to-mp4/enc2.ts \
  -o enc3.ts https://cdn.rendobar.com/examples/hls-to-mp4/enc3.ts \
  -o enc4.ts https://cdn.rendobar.com/examples/hls-to-mp4/enc4.ts \
  -o enc5.ts https://cdn.rendobar.com/examples/hls-to-mp4/enc5.ts
```

**Copy:** The playlist lists the segments directly. Every segment is copied, nothing is re-encoded.

```sh
ffmpeg -i in.m3u8 -c copy out.mp4
```

Result: All 6 segments in one MP4: 864 video frames, 36.0 s. 3.3% smaller than the 10.7 MB of .ts files, which carry MPEG-TS packet overhead.

**One rendition:** The playlist is a master with several qualities and you want a specific one.

```sh
ffmpeg -i master.m3u8 -map 0:p:1 -c copy out.mp4
```

Result: The 640x272 rendition with its own audio, 864 frames. `0:p:1` is the second program, the second variant in the master.

[Variants, gotchas and test files](recipes/hls-to-mp4.md)

#### Convert MP4 to HLS

Run `ffmpeg -i in.mp4 -c copy -hls_time 6 -hls_playlist_type vod out.m3u8` to turn an MP4 into an HLS playlist and `.ts` segments without re-encoding.

Get the test files:

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/mp4-to-hls/in.mp4 \
  -o enc.keyinfo https://cdn.rendobar.com/examples/mp4-to-hls/enc.keyinfo \
  -o enc.key https://cdn.rendobar.com/examples/mp4-to-hls/enc.key
```

**Fast:** Copies the streams, so it finishes at once. Segment lengths follow the keyframes already in the MP4.

```sh
ffmpeg -i in.mp4 -c copy -hls_time 6 -hls_playlist_type vod out.m3u8
```

Result: `out.m3u8` and 10 MPEG-TS segments, `out0.ts` to `out9.ts`, holding all 1440 frames. The segments run 1.1 s to 11.6 s, because a copy can only cut where the MP4 already has a keyframe.

**Exact:** Every segment the length you set, aligned across qualities. Re-encodes, so it takes longer.

```sh
ffmpeg -i in.mp4 -c:v libx264 -crf 23 -g 48 -sc_threshold 0 -c:a aac -b:a 128k -hls_time 6 -hls_playlist_type vod out.m3u8
```

Result: 10 segments of exactly 6.000 s each and a playlist with `#EXT-X-TARGETDURATION:6`. `-g 48` puts a keyframe every 2 s at 24 fps, and `-sc_threshold 0` stops x264 adding extra ones on scene cuts.

[Variants, gotchas and test files](recipes/mp4-to-hls.md)

#### Web-playable MP4

Encode with `-c:v libx264 -profile:v high -pix_fmt yuv420p -c:a aac -movflags +faststart`.

Get the test files:

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/web-playable-mp4/in.mp4 \
  -o in.mov https://cdn.rendobar.com/examples/web-playable-mp4/in.mov \
  -o odd.mp4 https://cdn.rendobar.com/examples/web-playable-mp4/odd.mp4
```

**Fix in place:** The file is already H.264 and AAC and only needs to start faster. No re-encode.

```sh
ffmpeg -i in.mp4 -c copy -movflags +faststart out.mp4
```

Result: Same size, same packets: the stream MD5 is identical before and after. The moov box moved from byte 12,591,177 to byte 40.

**Full encode:** The source is a camera or editor file, 10-bit, 4:2:2 or 4:4:4, PCM audio, or you are not sure.

```sh
ffmpeg -i in.mov -c:v libx264 -crf 23 -profile:v high -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart out.mp4
```

Result: H.264 High at level 3.1, 8-bit 4:2:0, AAC at 128 kb/s, moov at byte 40. From a 23.9 MB MOV of 4:2:2 10-bit video and PCM audio.

[Variants, gotchas and test files](recipes/web-playable-mp4.md)

### Cut, join and reshape

#### Blurred background

Split the video in two. Scale one copy to fill the whole frame, crop it and blur it, scale the other to fit, then overlay it in the middle.

Get the test files:

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/blurred-background-video/in.mp4 \
  -o vertical.mp4 https://cdn.rendobar.com/examples/blurred-background-video/vertical.mp4
```

**To 9:16:** A landscape video for Shorts, Reels or TikTok.

```sh
ffmpeg -i in.mp4 -filter_complex "[0:v]split[a][b];[a]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=40[bg];[b]scale=1080:-2[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2,setsar=1[v]" -map "[v]" -map 0:a -c:v libx264 -crf 20 -c:a copy out.mp4
```

Result: 1080x1920 for Shorts, Reels and TikTok. The 1280x720 clip sits in the middle at 1080x608, with a zoomed, blurred copy of itself in the 656 px above and below.

**To 16:9:** A phone video for YouTube or a landscape player.

```sh
ffmpeg -i vertical.mp4 -filter_complex "[0:v]split[a][b];[a]scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,boxblur=40[bg];[b]scale=-2:1080[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2,setsar=1[v]" -map "[v]" -map 0:a -c:v libx264 -crf 20 -c:a copy out.mp4
```

Result: 1920x1080. The 720x1280 phone clip is scaled to 608x1080 in the centre, and the blurred sides are the same clip zoomed to 1920 wide.

[Variants, gotchas and test files](recipes/blurred-background-video.md)

#### Change frame rate

Use `-vf fps=30`. FFmpeg repeats or drops frames to hit the new rate and the video keeps its length and speed.

Get the test files:

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/change-frame-rate/in.mp4 \
  -o in60.mp4 https://cdn.rendobar.com/examples/change-frame-rate/in60.mp4
```

**Same length:** Normal playback at a new rate, for a platform or an edit timeline.

```sh
ffmpeg -i in.mp4 -vf fps=30 -c:a copy out.mp4
```

Result: 300 frames over 10.0 s, at 30 fps. Every fifth frame is a repeat of the one before, and the sound is untouched.

**Same frames:** Every frame must survive, as in a timelapse or a high-speed clip.

```sh
ffmpeg -i in.mp4 -vf setpts=0.8*PTS -r 30 -af atempo=1.25 out.mp4
```

Result: All 240 frames, none added or dropped, now 8.0 s long. `atempo=1.25` speeds the sound up by the same amount so it stays in sync.

[Variants, gotchas and test files](recipes/change-frame-rate.md)

#### Change video speed

Divide the timestamps with `setpts` to change the picture speed, and set `atempo` to the same factor so the sound keeps up.

Get the test files:

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/change-video-speed/in.mp4
```

**Faster:** Speed up picture and sound together. The voice keeps its pitch.

```sh
ffmpeg -i in.mp4 -vf setpts=PTS/2 -af atempo=2 out.mp4
```

Result: 10.08 s with sound. 242 frames at 24 fps: FFmpeg dropped every other frame to keep the frame rate.

**Slower:** Slow down picture and sound together. No frames are invented.

```sh
ffmpeg -i in.mp4 -vf setpts=2*PTS -af atempo=0.5 out.mp4
```

Result: 40.01 s with sound. All 480 frames, each held twice as long, so the file is 12 fps.

[Variants, gotchas and test files](recipes/change-video-speed.md)

#### Merge videos

Write the files into `list.txt` as `file 'a.mp4'` lines and run `ffmpeg -f concat -i list.txt -c copy out.mp4`.

Get the test files:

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

**Fast:** Every clip came from the same camera or the same encoder settings. Nothing is re-encoded.

```sh
ffmpeg -f concat -i list.txt -c copy out.mp4
```

Result: a.mp4 then b.mp4, 20.02 s, both streams copied. The output is 920 bytes smaller than the two inputs together.

**Any inputs:** The clips differ in size, frame rate, sample rate or channels. Re-encodes everything.

```sh
ffmpeg -i a.mp4 -i phone.mp4 -filter_complex "[1:v]scale=1280:546:force_original_aspect_ratio=decrease,pad=1280:546:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=24[v1];[1:a]aresample=48000,aformat=channel_layouts=stereo[a1];[0:v][0:a][v1][a1]concat=n=2:v=1:a=1[v][a]" -map "[v]" -map "[a]" -c:v libx264 -crf 20 -c:a aac out.mp4
```

Result: 14.0 s at 1280x546, 24 fps, AAC 48 kHz stereo. The vertical clip sits in the middle with black bars on both sides.

[Variants, gotchas and test files](recipes/concat-videos.md)

#### Create a blank video

Use `-f lavfi -i color=c=black:s=1920x1080:r=30` for the picture, `-f lavfi -i anullsrc` for silent audio and `-t` for the length.

Get the test files:

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/create-blank-video/in.mp4 \
  -o mute.mp4 https://cdn.rendobar.com/examples/create-blank-video/mute.mp4 \
  -o Inter.ttf https://cdn.rendobar.com/examples/create-blank-video/Inter.ttf
```

**Black:** Black with silent audio at any size, frame rate and length you type.

```sh
ffmpeg -f lavfi -i color=c=black:s=1920x1080:r=30 -f lavfi -i anullsrc=r=48000:cl=stereo -t 10 -c:v libx264 -c:a aac out.mp4
```

Result: 10.0 s of black at 1920x1080 and 30 fps, 300 frames, with a silent stereo AAC track that measures -91 dB, the floor of the meter. `-t 10` ends both sources.

**Matching:** Black that joins another video, with its size, frame rate and audio format.

```sh
ffmpeg -i in.mp4 -t 5 -vf "drawbox=c=black:t=fill" -af "volume=0" out.mp4
```

Result: 5.0 s of black at in.mp4's 1280x546 and 24 fps, 120 frames, with 48 kHz stereo silence. Joined after in.mp4 with the concat demuxer and `-c copy`, it played on to 15.0 s with picture and sound in step.

[Variants, gotchas and test files](recipes/create-blank-video.md)

#### Crop a video

Use `-vf crop=w:h:x:y`. The first two numbers are the size to keep, the last two are where its top-left corner sits.

Get the test files:

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/crop-video/in.mp4 \
  -o letterbox.mp4 https://cdn.rendobar.com/examples/crop-video/letterbox.mp4
```

**Region:** You know the exact rectangle to keep, in pixels.

```sh
ffmpeg -i in.mp4 -vf crop=480:270:560:40 -c:a copy out.mp4
```

Result: 480x270, the area that starts 560 px from the left and 40 px from the top. Audio copied.

**Vertical:** You need a 9:16 clip for phones out of a wide video.

```sh
ffmpeg -i in.mp4 -vf crop=ih*9/16:ih:640:0 -c:a copy out.mp4
```

Result: 306x546, full height, starting 640 px in where the girl stands. `ih*9/16` is 307.1, and crop rounded it to 306.

[Variants, gotchas and test files](recipes/crop-video.md)

#### Loop a video

Put `-stream_loop` before `-i`: `-stream_loop 3` plays the file four times, `-stream_loop -1` forever until `-t` or `-shortest` stops it.

Get the test files:

```sh
curl --create-dirs \
  -o clip.mp4 https://cdn.rendobar.com/examples/loop-video/clip.mp4 \
  -o voice.m4a https://cdn.rendobar.com/examples/loop-video/voice.m4a \
  -o in.mp4 https://cdn.rendobar.com/examples/loop-video/in.mp4 \
  -o bed.m4a https://cdn.rendobar.com/examples/loop-video/bed.m4a
```

**Fast:** Copies the clip as many times as you ask. Each pass comes out 21 ms long.

```sh
ffmpeg -stream_loop 3 -i clip.mp4 -c copy out.mp4
```

Result: Four plays in one file, 384 frames, copied. `3` means three more passes after the first. Each pass runs 4.021 s, not 4.000.

**Exact:** Every pass starts on the exact frame. Re-encodes, so it takes longer.

```sh
ffmpeg -i clip.mp4 -filter_complex "[0:v]loop=loop=3:size=96[v];[0:a]aloop=loop=3:size=192000[a]" -map "[v]" -map "[a]" -c:v libx264 -crf 20 -c:a aac out.mp4
```

Result: Four plays, video exactly 16.000 s. The passes start at 4.000, 8.000 and 12.000.

[Variants, gotchas and test files](recipes/loop-video.md)

#### Resize a video

Use `-vf scale=1280:-2`. FFmpeg sets the width to 1280 and picks the height that keeps the shape, rounded to an even number so H.264 accepts it.

Get the test files:

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/resize-video/in.mp4
```

**Keep shape:** You want a smaller (or larger) copy and the height can be whatever fits.

```sh
ffmpeg -i in.mp4 -vf scale=1280:-2 -c:a copy out.mp4
```

Result: 1280x546. The exact height would be 545.33, and `-2` rounds it to the nearest even number. Audio copied untouched.

**Exact box:** The player, platform or template needs one exact frame size.

```sh
ffmpeg -i in.mp4 -vf "scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2" -c:a copy out.mp4
```

Result: 1280x720. The picture is 1280x545 in the middle, with black bars above and below. Nothing stretched, nothing cut.

[Variants, gotchas and test files](recipes/resize-video.md)

#### Rotate a video

Use `-vf transpose=1` to turn the picture 90 degrees clockwise, or `transpose=2` for counterclockwise.

Get the test files:

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/rotate-video/in.mp4 \
  -o phone.mp4 https://cdn.rendobar.com/examples/rotate-video/phone.mp4
```

**Re-encode:** The rotation must hold in every player, editor and upload pipeline.

```sh
ffmpeg -i in.mp4 -vf transpose=1 -c:a copy out.mp4
```

Result: 546x1280. The pixels are turned, so every player and editor shows it upright.

**Instant:** You want it fast and lossless, and the file plays in a player that reads the flag.

```sh
ffmpeg -display_rotation -90 -i in.mp4 -c copy out.mp4
```

Result: Still 1280x546 inside, with a rotation of -90 in the header. Chrome played it as 546x1280, turned clockwise.

[Variants, gotchas and test files](recipes/rotate-video.md)

#### Split a video

Use the segment muxer. `-f segment -segment_time 25` with `-c copy` writes numbered parts in one pass, each starting on a keyframe.

Get the test files:

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/split-video/in.mp4 \
  -o chapters.mp4 https://cdn.rendobar.com/examples/split-video/chapters.mp4
```

**Fast:** Instant and lossless. Each part starts on a keyframe, so lengths follow the keyframes.

```sh
ffmpeg -i in.mp4 -c copy -map 0 -f segment -segment_time 25 -reset_timestamps 1 part_%03d.mp4
```

Result: Five parts of 30, 20, 30, 20 and 20 s, not 25. With `-c copy` each cut waits for the next keyframe, and this clip has one every 10 s.

**Exact:** Every part is the length you asked for. Re-encodes, so it takes longer.

```sh
ffmpeg -i in.mp4 -c:v libx264 -crf 20 -force_key_frames "expr:gte(t,n_forced*25)" -c:a aac -map 0 -f segment -segment_time 25 -reset_timestamps 1 part_%03d.mp4
```

Result: Five parts of 25, 25, 25, 25 and 20 s, starting on frames 0, 600, 1200, 1800 and 2400. The forced keyframes put a cut exactly every 25 s.

[Variants, gotchas and test files](recipes/split-video.md)

#### Stack videos

Use `hstack` for side by side, `vstack` for top and bottom and `xstack` for a grid.

Get the test files:

```sh
curl --create-dirs \
  -o a.mp4 https://cdn.rendobar.com/examples/stack-videos/a.mp4 \
  -o b.mp4 https://cdn.rendobar.com/examples/stack-videos/b.mp4 \
  -o c.mp4 https://cdn.rendobar.com/examples/stack-videos/c.mp4 \
  -o d.mp4 https://cdn.rendobar.com/examples/stack-videos/d.mp4 \
  -o phone.mp4 https://cdn.rendobar.com/examples/stack-videos/phone.mp4
```

**Same size:** The clips share a height. Nothing to prepare.

```sh
ffmpeg -i a.mp4 -i b.mp4 -filter_complex "[0:v][1:v]hstack=inputs=2[v]" -map "[v]" -map 0:a -c:v libx264 -crf 20 -c:a copy out.mp4
```

Result: 1280x272, 10.0 s, 240 frames. a.mp4 on the left, b.mp4 on the right, sound from a.mp4.

**Any size:** The clips differ in height, frame rate or length. Scale and retime the odd one first.

```sh
ffmpeg -i a.mp4 -i phone.mp4 -filter_complex "[1:v]scale=-2:272,fps=24[p];[0:v][p]hstack=inputs=2[v]" -map "[v]" -map 0:a -c:v libx264 -crf 20 -c:a copy out.mp4
```

Result: 794x272 at a steady 24 fps. The vertical clip is scaled to 154x272 and holds its last frame after its 4 s run out.

[Variants, gotchas and test files](recipes/stack-videos.md)

#### Trim a video

Put `-ss` before `-i`. Add `-c copy` for an instant cut that starts on the nearest keyframe, or re-encode for a cut that starts on the exact frame.

Get the test files:

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/trim-video/in.mp4
```

**Fast:** Instant and lossless. Starts on the nearest keyframe, which players hide.

```sh
ffmpeg -ss 65 -i in.mp4 -t 30 -c copy out.mp4
```

Result: Plays from 1:05. The file also holds the 5 s back to the 1:00 keyframe, hidden by an edit list.

**Exact:** Starts on the exact frame everywhere. Re-encodes, so it takes longer.

```sh
ffmpeg -ss 65 -i in.mp4 -t 30 -c:v libx264 -crf 20 -c:a aac out.mp4
```

Result: Starts on frame 1560, exactly 1:05.000, and runs exactly 30.000 s.

[Variants, gotchas and test files](recipes/trim-video.md)

### Text, logos and fades

#### Add subtitles

For a track viewers can turn off, mux the SRT in with `-c copy -c:s mov_text`.

Get the test files:

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/add-subtitles/in.mp4 \
  -o subs.srt https://cdn.rendobar.com/examples/add-subtitles/subs.srt \
  -o in.mkv https://cdn.rendobar.com/examples/add-subtitles/in.mkv \
  -o Inter.ttf https://cdn.rendobar.com/examples/add-subtitles/Inter.ttf
```

**Soft:** Viewers can switch the subtitles on and off. No re-encode.

```sh
ffmpeg -i in.mp4 -i subs.srt -map 0 -map 1 -c copy -c:s mov_text -metadata:s:s:0 language=eng out.mp4
```

Result: Video and audio copied, a third stream of `mov_text` tagged `eng` and on by default.

**Burned in:** The text has to show everywhere, including players and sites with no subtitle support.

```sh
ffmpeg -i in.mp4 -vf subtitles=subs.srt -c:a copy out.mp4
```

Result: All ten lines drawn into the picture in white with a black outline. The video is re-encoded, the audio copied.

[Variants, gotchas and test files](recipes/add-subtitles.md)

#### Add text to a video

Use the `drawtext` filter with a font file, the text, a size, a colour and a position: `x=(w-tw)/2` centers it.

Get the test files:

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/add-text-to-video/in.mp4 \
  -o Inter.ttf https://cdn.rendobar.com/examples/add-text-to-video/Inter.ttf \
  -o text.txt https://cdn.rendobar.com/examples/add-text-to-video/text.txt
```

**Centered:** A title or label in the middle of the frame.

```sh
ffmpeg -i in.mp4 -vf "drawtext=fontfile=Inter.ttf:text='Sintel':fontsize=64:fontcolor=white:x=(w-tw)/2:y=(h-th)/2" -c:a copy out.mp4
```

Result: White 64 px text centered on every frame. `tw` and `th` are the width and height of the rendered text.

**Caption:** Text over moving footage that has to stay readable on any background.

```sh
ffmpeg -i in.mp4 -vf "drawtext=fontfile=Inter.ttf:text='The dragon wakes up':fontsize=36:fontcolor=white:box=1:boxcolor=black@0.5:boxborderw=16:x=(w-tw)/2:y=h-th-48" -c:a copy out.mp4
```

Result: The line sits 48 px above the bottom on a half-transparent black box with 16 px of padding. It stays readable on the bright shots and the dark ones.

[Variants, gotchas and test files](recipes/add-text-to-video.md)

#### Add a watermark

Feed the logo in as a second input and draw it with `overlay=W-w-24:H-h-24` for the bottom-right corner with a 24 px margin.

Get the test files:

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/add-watermark/in.mp4 \
  -o logo.png https://cdn.rendobar.com/examples/add-watermark/logo.png \
  -o logo.jpg https://cdn.rendobar.com/examples/add-watermark/logo.jpg \
  -o photo.jpg https://cdn.rendobar.com/examples/add-watermark/photo.jpg \
  -o Inter.ttf https://cdn.rendobar.com/examples/add-watermark/Inter.ttf
```

**Fixed size:** You know the video size and want the logo at an exact pixel size.

```sh
ffmpeg -i in.mp4 -i logo.png -filter_complex "[1:v]scale=96:-1[logo];[0:v][logo]overlay=W-w-24:H-h-24" -c:a copy out.mp4
```

Result: A 96x96 logo 24 px in from the right and bottom edges on all 720 frames. The audio is copied untouched.

**Relative size:** Videos of different sizes go through the same command and the logo should keep its share of the frame.

```sh
ffmpeg -i in.mp4 -i logo.png -filter_complex "[1:v][0:v]scale=rw/10:-1,format=rgba,colorchannelmixer=aa=0.6[logo];[0:v][logo]overlay=W-w-24:H-h-24" -c:a copy out.mp4
```

Result: The logo is 128 px wide, a tenth of the 1280 px frame, at 60% opacity. The same command on a 3840x2160 video drew it 384 px wide.

[Variants, gotchas and test files](recipes/add-watermark.md)

#### Fade in and out

Use `fade` for the picture and `afade` for the sound, with `d` for the length and `st` for the start time.

Get the test files:

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/fade-in-out/in.mp4 \
  -o a.mp4 https://cdn.rendobar.com/examples/fade-in-out/a.mp4 \
  -o b.mp4 https://cdn.rendobar.com/examples/fade-in-out/b.mp4
```

**Fade in:** The clip should start from black. Nothing to work out.

```sh
ffmpeg -i in.mp4 -vf fade=t=in:d=1 -af afade=t=in:d=1 out.mp4
```

Result: Frame 0 is black. The picture reaches full brightness at 1.0 s and the sound rises with it over the same second.

**In and out:** Both ends fade. You need the clip length for the fade out.

```sh
ffmpeg -i in.mp4 -vf "fade=t=in:d=1,fade=t=out:st=9:d=1" -af "afade=t=in:d=1,afade=t=out:st=9:d=1" out.mp4
```

Result: In from black over 0 to 1 s, out to black over 9 to 10 s, sound faded in step. 240 frames, same as the input.

[Variants, gotchas and test files](recipes/fade-in-out.md)

#### Picture in picture

For picture in picture, scale the second video with `scale` and place it on the first with `overlay=W-w-24:H-h-24` for the bottom-right corner.

Get the test files:

```sh
curl --create-dirs \
  -o main.mp4 https://cdn.rendobar.com/examples/picture-in-picture/main.mp4 \
  -o inset.mp4 https://cdn.rendobar.com/examples/picture-in-picture/inset.mp4
```

**Corner:** The inset plays from the start in the bottom-right corner.

```sh
ffmpeg -i main.mp4 -i inset.mp4 -filter_complex "[1:v]scale=320:-2[pip];[0:v][pip]overlay=W-w-24:H-h-24:eof_action=pass[v]" -map "[v]" -map 0:a -c:v libx264 -crf 20 -c:a copy out.mp4
```

Result: 20.0 s at 1280x720. The 640x360 inset shrinks to 320x180, 24 px from the right and bottom edges, plays from 0:00 to 0:10 and then leaves the main video clear.

**Timed:** The inset starts later and gets a border.

```sh
ffmpeg -i main.mp4 -i inset.mp4 -filter_complex "[1:v]scale=320:-2,pad=iw+8:ih+8:4:4:white,setpts=PTS-STARTPTS+5/TB[pip];[0:v][pip]overlay=W-w-24:H-h-24:eof_action=pass[v]" -map "[v]" -map 0:a -c:v libx264 -crf 20 -c:a copy out.mp4
```

Result: The corner is empty until 0:05.000, then the inset plays from its first frame inside 4 px of white. Its last frame shows at 0:14.958 and it is gone at 0:15.000.

[Variants, gotchas and test files](recipes/picture-in-picture.md)

### Frames, images and GIFs

#### Image and audio to video

Loop the image with `-loop 1`, add the audio as a second input and stop at the end of the audio with `-shortest`.

Get the test files:

```sh
curl --create-dirs \
  -o cover.jpg https://cdn.rendobar.com/examples/image-to-video/cover.jpg \
  -o art.png https://cdn.rendobar.com/examples/image-to-video/art.png \
  -o audio.mp3 https://cdn.rendobar.com/examples/image-to-video/audio.mp3
```

**Fast:** Keeps the audio as it is. The MP3 goes into the MP4 untouched.

```sh
ffmpeg -loop 1 -i cover.jpg -i audio.mp3 -c:v libx264 -tune stillimage -pix_fmt yuv420p -c:a copy -shortest out.mp4
```

Result: 60.00 s, 1500 frames at 25 fps. Picture and sound end together. The MP3 audio is copied as it was.

**AAC:** Re-encodes the sound to AAC, the audio most players expect in an MP4, and still ends on time.

```sh
ffmpeg -loop 1 -i cover.jpg -i audio.mp3 -filter_complex "[0:v]format=yuv420p[v];[1:a]anull[a]" -map "[v]" -map "[a]" -c:v libx264 -tune stillimage -c:a aac -b:a 192k -shortest out.mp4
```

Result: 60.00 s of picture and 60.00 s of AAC sound. Routing both streams through one filter graph makes `-shortest` stop on time.

[Variants, gotchas and test files](recipes/image-to-video.md)

#### Images to video

Name your images `img001.png`, `img002.png` and so on, set how long each one shows with `-framerate`, and add `-pix_fmt yuv420p` so the video plays everywhere.

Get the test files:

```sh
curl --create-dirs \
  -o img001.png https://cdn.rendobar.com/examples/images-to-video/img001.png \
  -o img002.png https://cdn.rendobar.com/examples/images-to-video/img002.png \
  -o img003.png https://cdn.rendobar.com/examples/images-to-video/img003.png \
  -o img004.png https://cdn.rendobar.com/examples/images-to-video/img004.png \
  -o img005.png https://cdn.rendobar.com/examples/images-to-video/img005.png \
  -o img006.png https://cdn.rendobar.com/examples/images-to-video/img006.png \
  -o list.txt https://cdn.rendobar.com/examples/images-to-video/list.txt \
  -o list-plain.txt https://cdn.rendobar.com/examples/images-to-video/list-plain.txt \
  -o odd001.png https://cdn.rendobar.com/examples/images-to-video/odd001.png \
  -o odd002.png https://cdn.rendobar.com/examples/images-to-video/odd002.png \
  -o odd003.png https://cdn.rendobar.com/examples/images-to-video/odd003.png \
  -o music.m4a https://cdn.rendobar.com/examples/images-to-video/music.m4a
```

**Sequence:** Every image shows for the same time. Set it with -framerate: 1 is one second each, 1/2 is two.

```sh
ffmpeg -framerate 1 -i img%03d.png -c:v libx264 -r 30 -pix_fmt yuv420p out.mp4
```

Result: 6.000 s at 30 fps, 180 frames. The picture changes at exactly 1, 2, 3, 4 and 5 s.

**Per image:** Each image needs its own duration. The concat list sets them, with one trick for the last image.

```sh
ffmpeg -f concat -i list.txt -vf fps=30 -c:v libx264 -pix_fmt yuv420p out.mp4
```

Result: 10.000 s. Slides change at exactly 3, 4, 6, 7 and 8 s, and the last one holds its full 2 s.

[Variants, gotchas and test files](recipes/images-to-video.md)

#### MP4 to GIF

Cut the clip with `-ss` and `-t`, lower the frame rate and width, and build a palette from the clip itself with `palettegen` and `paletteuse` in one command.

Get the test files:

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/mp4-to-gif/in.mp4
```

**Best quality:** The default choice. A palette made from your clip, error-diffusion dithering, no colour cast.

```sh
ffmpeg -ss 78 -t 3 -i in.mp4 -vf "fps=10,scale=480:-1:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse" out.gif
```

Result: 480x205, 30 frames, loops forever. A 256-colour palette built from this clip.

**Smaller:** The file has a size limit. Fewer colours and ordered dithering compress better.

```sh
ffmpeg -ss 78 -t 3 -i in.mp4 -vf "fps=10,scale=480:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=64[p];[b][p]paletteuse=dither=bayer" out.gif
```

Result: Same size and frame rate, 64 colours, 35% smaller than the 256-colour GIF. A fine crosshatch shows in flat areas.

[Variants, gotchas and test files](recipes/mp4-to-gif.md)

#### Extract a thumbnail

Put `-ss` before `-i`, then `-frames:v 1` and `-q:v 2` for a sharp JPEG: `ffmpeg -ss 65 -i in.mp4 -frames:v 1 -q:v 2 out.jpg`.

Get the test files:

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/video-thumbnail/in.mp4
```

**At a time:** You know the moment you want. Exact to the frame and only decodes from the keyframe before it.

```sh
ffmpeg -ss 65 -i in.mp4 -frames:v 1 -q:v 2 out.jpg
```

Result: One 1280x546 JPEG of frame 1560, exactly 1:05.000.

**Representative:** You want a frame that looks typical of a stretch of video, not a fixed moment.

```sh
ffmpeg -ss 60 -i in.mp4 -vf thumbnail=240 -frames:v 1 -q:v 2 out.jpg
```

Result: Frame 1488 (1:02.000), the dragon on the roof. The filter scored all 240 frames of the window and kept the one closest to their average.

[Variants, gotchas and test files](recipes/video-thumbnail.md)

#### Extract frames

Use the `fps` filter with a numbered file name: `ffmpeg -i in.mp4 -vf fps=1:round=up -q:v 2 frame_%04d.jpg`.

Get the test files:

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/video-to-frames/in.mp4
```

**Per second:** A frame at each second, for previews, datasets or picking a still.

```sh
ffmpeg -i in.mp4 -vf fps=1:round=up -q:v 2 frame_%04d.jpg
```

Result: 120 JPEGs, `frame_0001.jpg` to `frame_0120.jpg`. Each is the frame exactly on the second: 0:00.000, 0:01.000, 0:02.000 and on.

**Every frame:** You need all of them, for frame-by-frame work. Mind the disk space.

```sh
ffmpeg -i in.mp4 -q:v 2 frame_%04d.jpg
```

Result: 2880 JPEGs, one per frame, 336 MB from a 30 MB video.

[Variants, gotchas and test files](recipes/video-to-frames.md)

#### Contact sheet

Sample frames with `fps` or `select`, shrink them with `scale`, and lay them out with `tile`: `ffmpeg -i in.mp4 -vf "fps=1/10,scale=320:-2,tile=4x3" -frames:v 1 -q:v 2 out.jpg`.

Get the test files:

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/video-to-images-grid/in.mp4 \
  -o Inter.ttf https://cdn.rendobar.com/examples/video-to-images-grid/Inter.ttf
```

**Quick:** A preview of the whole video in one image.

```sh
ffmpeg -i in.mp4 -vf "fps=1/10,scale=320:-2,tile=4x3" -frames:v 1 -q:v 2 out.jpg
```

Result: One 1280x408 JPEG, 12 tiles of 320x136. The frames come from 0:04.958, 0:14.958 and so on to 1:54.958.

**Labelled:** You need to know where each tile comes from, or want gaps between tiles.

```sh
ffmpeg -i in.mp4 -vf "select='eq(mod(n\,240)\,120)',scale=320:-2,drawtext=fontfile=Inter.ttf:text='%{pts\:hms}':x=8:y=8:fontsize=16:fontcolor=white:box=1:boxcolor=black@0.6:boxborderw=4,tile=4x3:padding=4:margin=4" -frames:v 1 -q:v 2 out.jpg
```

Result: 1300x424 with a 4 px gap and border. Frames from the middle of each 10 s, 0:05 to 1:55, each labelled with its real time.

[Variants, gotchas and test files](recipes/video-to-images-grid.md)

### Audio

#### Add audio to a video

Run `ffmpeg -i in.mp4 -i audio.m4a -map 0:v -map 1:a -c copy -shortest out.mp4`.

Get the test files:

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/add-audio-to-video/in.mp4 \
  -o audio.m4a https://cdn.rendobar.com/examples/add-audio-to-video/audio.m4a \
  -o audio.wav https://cdn.rendobar.com/examples/add-audio-to-video/audio.wav \
  -o audio.mp3 https://cdn.rendobar.com/examples/add-audio-to-video/audio.mp3 \
  -o silent.mp4 https://cdn.rendobar.com/examples/add-audio-to-video/silent.mp4
```

**Fast:** The new audio is AAC or MP3. Both streams are copied, so nothing changes in quality.

```sh
ffmpeg -i in.mp4 -i audio.m4a -map 0:v -map 1:a -c copy -shortest out.mp4
```

Result: 30.0 s: the video from in.mp4 and the first 30 s of audio.m4a. The old soundtrack is gone. Nothing re-encoded.

**Any format:** The new audio is WAV, FLAC, Opus or anything else. The video is copied and the audio becomes AAC.

```sh
ffmpeg -i in.mp4 -i audio.wav -map 0:v -map 1:a -c:v copy -c:a aac out.mp4
```

Result: Video copied, WAV encoded to AAC. 30.0 s long, with sound for the first 20 s, the length of the WAV.

[Variants, gotchas and test files](recipes/add-audio-to-video.md)

#### Convert audio formats

Name the encoder and a quality: `-c:a libmp3lame -q:a 2` turns WAV, FLAC or M4A into a variable-bitrate MP3, and the tags come across on their own.

Get the test files:

```sh
curl --create-dirs \
  -o in.wav https://cdn.rendobar.com/examples/convert-audio-format/in.wav \
  -o in.flac https://cdn.rendobar.com/examples/convert-audio-format/in.flac \
  -o in.m4a https://cdn.rendobar.com/examples/convert-audio-format/in.m4a
```

**MP3:** The usual choice. `-q:a 2` sets a quality and lets the bitrate follow the sound.

```sh
ffmpeg -i in.wav -c:a libmp3lame -q:a 2 out.mp3
```

Result: Variable-bitrate MP3 at 172.8 kb/s average, a ninth of the WAV. All seven tags came across.

**Keep tags:** For a music library. Keeps every tag and the cover picture as they were.

```sh
ffmpeg -i in.flac -c:a libmp3lame -q:a 2 -c:v copy -id3v2_version 3 out.mp3
```

Result: All seven tags written as ID3v2.3, and the cover is the original JPEG, byte for byte.

[Variants, gotchas and test files](recipes/convert-audio-format.md)

#### Extract audio

Run `ffmpeg -i in.mp4 -vn -c:a copy out.m4a`.

Get the test files:

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/extract-audio/in.mp4 \
  -o tracks.mkv https://cdn.rendobar.com/examples/extract-audio/tracks.mkv
```

**Copy:** Lossless and instant. The extension has to match the codec, AAC in most MP4 files.

```sh
ffmpeg -i in.mp4 -vn -c:a copy out.m4a
```

Result: 120.0 s of AAC, no video. The audio packets are the source's, byte for byte.

**MP3:** For players and tools that only take MP3. Re-encodes, so it is a second lossy copy.

```sh
ffmpeg -i in.mp4 -vn -c:a libmp3lame -q:a 2 out.mp3
```

Result: MP3 at 169 kb/s average, 48 kHz stereo. Slightly larger than the copied AAC.

[Variants, gotchas and test files](recipes/extract-audio.md)

#### Mix audio tracks

Lower the music with `volume`, then mix it with the dialogue using `amix=inputs=2:duration=first:normalize=0`.

Get the test files:

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/mix-audio/in.mp4 \
  -o voice.m4a https://cdn.rendobar.com/examples/mix-audio/voice.m4a \
  -o music.m4a https://cdn.rendobar.com/examples/mix-audio/music.m4a
```

**Simple:** Music at one steady level under the whole video.

```sh
ffmpeg -i in.mp4 -i music.m4a -filter_complex "[1:a]volume=0.3[m];[0:a][m]amix=inputs=2:duration=first:normalize=0[a]" -map 0:v -map "[a]" -c:v copy -c:a aac out.mp4
```

Result: 30.0 s, the video's length. The dialogue keeps its level and the music sits under it at 0.3, about 10.5 dB down.

**Ducked:** Music that stays up between lines and drops under speech, without editing levels by hand.

```sh
ffmpeg -i in.mp4 -i music.m4a -filter_complex "[0:a]asplit=2[voice][key];[1:a][key]sidechaincompress=threshold=0.005:ratio=10:attack=20:release=300[ducked];[voice][ducked]amix=inputs=2:duration=first:normalize=0[a]" -map 0:v -map "[a]" -c:v copy -c:a aac out.mp4
```

Result: The music stays within 2 dB of its own level between lines and drops while the dialogue track is loud. 30.0 s, video copied.

[Variants, gotchas and test files](recipes/mix-audio.md)

#### Mute a section

Set `volume=0` with an `enable` range in seconds, `between(t,17,19.5)`, and copy the video with `-c:v copy`.

Get the test files:

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/mute-audio-section/in.mp4
```

**Mute:** Silences one range and leaves the rest of the sound and all of the picture as they were.

```sh
ffmpeg -i in.mp4 -af "volume=enable='between(t,17,19.5)':volume=0" -c:v copy out.mp4
```

Result: Silent from 17.019 to 19.520 s, untouched everywhere else. The video stream is identical to the input's.

[Variants, gotchas and test files](recipes/mute-audio-section.md)

#### Normalize audio

Run `loudnorm` with a target, add `-ar 48000`, and keep the picture with `-c:v copy`.

Get the test files:

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/normalize-audio/in.mp4
```

**One pass:** One command, nothing to measure first. Lands short of the target on audio with a wide range.

```sh
ffmpeg -i in.mp4 -c:v copy -af loudnorm=I=-16:TP=-1.5:LRA=11 -ar 48000 -c:a aac -b:a 192k out.mp4
```

Result: -18.1 LUFS, loudness range 8.6 LU, true peak -1.2 dBTP. 2 LU short of the target.

**Two pass:** Measure, then normalize with the measured values. The closest to -16 of any loudnorm run here.

```sh
ffmpeg -i in.mp4 -c:v copy -af loudnorm=I=-16:TP=-1.5:LRA=11:measured_I=-31.89:measured_TP=-7.19:measured_LRA=16.20:measured_thresh=-43.77:offset=2.05:linear=true -ar 48000 -c:a aac -b:a 192k out.mp4
```

Result: -16.7 LUFS, loudness range 7.8 LU, true peak -1.0 dBTP. The measured values come from the pass-1 command below.

[Variants, gotchas and test files](recipes/normalize-audio.md)

#### Remove audio

Add `-an` to drop the audio and `-c:v copy` to keep the video as it is.

Get the test files:

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/remove-audio/in.mp4 \
  -o in.mkv https://cdn.rendobar.com/examples/remove-audio/in.mkv
```

**All audio:** Drops every audio track and copies the video untouched.

```sh
ffmpeg -i in.mp4 -an -c:v copy out.mp4
```

Result: Video only. The video stream is identical to the input's (same md5).

**Keep the rest:** Drops the audio and keeps every other stream, subtitles included.

```sh
ffmpeg -i in.mkv -map 0 -map -0:a -c copy out.mkv
```

Result: Both audio tracks gone. The video and the subtitle track are still there, copied.

[Variants, gotchas and test files](recipes/remove-audio.md)

#### Remove silence

For audio, use `silenceremove`: `start_periods=1` trims the silence at the start, `stop_periods=-1` shortens every pause after it, and `stop_duration` is how much of each pause stays.

Get the test files:

```sh
curl --create-dirs \
  -o in.mp3 https://cdn.rendobar.com/examples/remove-silence/in.mp3 \
  -o in.mp4 https://cdn.rendobar.com/examples/remove-silence/in.mp4
```

**Audio:** Trims the start and shortens every pause over 0.5 s to 0.5 s. One filter, for audio files.

```sh
ffmpeg -i in.mp3 -af "silenceremove=start_periods=1:start_threshold=-50dB:stop_periods=-1:stop_threshold=-50dB:stop_duration=0.5" out.mp3
```

Result: 37.0 s in, 29.51 s out. The 2.5 s of silence at the start is gone and the 3 s gaps in the middle and at the end are 0.52 s and 0.51 s long. The MP3 is re-encoded at the 128 kb/s default.

**Video:** Finds the pauses with silencedetect and cuts them from picture and sound together. Re-encodes.

```sh
ffmpeg -i in.mp4 -filter_complex "$(ffmpeg -nostats -i in.mp4 -af silencedetect=n=-35dB:d=1 -f null - 2>&1 | awk '/Duration/{split($2,h,":");D=h[1]*3600+h[2]*60+h[3]} /silence_start/{s=$NF} /silence_end/{if(s>p)K[n++]=p+0":"s;p=$5} END{if(D>p)K[n++]=p":"D;for(i=0;i<n;i++){printf "[0:v]trim=%s,setpts=PTS-STARTPTS[v%d];[0:a]atrim=%s,asetpts=PTS-STARTPTS[a%d];",K[i],i,K[i],i;c=c"[v"i"][a"i"]"}printf "%sconcat=n=%d:v=1:a=1[v][a]",c,n}')" -map "[v]" -map "[a]" out.mp4
```

Result: 40.0 s in, 26.70 s out. silencedetect found 9 pauses of 1 s or more under -35 dB, 13.34 s in all, and both streams lost them: the picture ends at 26.67 s and the sound at 26.70 s.

[Variants, gotchas and test files](recipes/remove-silence.md)

### Inspect and clean up

#### Check a video for errors

Decode the whole file to nowhere: `ffmpeg -v warning -i in.mp4 -f null -`.

Get the test files:

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/check-video-corruption/in.mp4 \
  -o truncated.mp4 https://cdn.rendobar.com/examples/check-video-corruption/truncated.mp4 \
  -o damaged.mp4 https://cdn.rendobar.com/examples/check-video-corruption/damaged.mp4 \
  -o no-moov.mp4 https://cdn.rendobar.com/examples/check-video-corruption/no-moov.mp4 \
  -o frag-cut.mp4 https://cdn.rendobar.com/examples/check-video-corruption/frag-cut.mp4
```

**Fast:** Reads every packet without decoding. Finds files that stop early or will not open, not damaged pictures.

```sh
ffmpeg -v warning -i truncated.mp4 -c copy -f null -
```

Result: Printed 5 lines ending in `stream 1, offset 0x4935c8: partial file`: the file stops partway through. The clean `in.mp4` printed nothing.

**Thorough:** Decodes every frame, so it also finds damaged pictures. Takes as long as a decode of the whole file.

```sh
ffmpeg -v warning -i damaged.mp4 -f null -
```

Result: Printed one line, `corrupt decoded frame`, for the 4 KiB of zeros at 0:08. The same command with `-v error` printed nothing.

[Variants, gotchas and test files](recipes/check-video-corruption.md)

#### Extract subtitles

Run `ffmpeg -i in.mkv -map 0:s:0 -c copy out.srt` to extract the first subtitle track from an MKV as an SRT file.

Get the test files:

```sh
curl --create-dirs \
  -o in.mkv https://cdn.rendobar.com/examples/extract-subtitles/in.mkv \
  -o in.mp4 https://cdn.rendobar.com/examples/extract-subtitles/in.mp4 \
  -o subs.srt https://cdn.rendobar.com/examples/extract-subtitles/subs.srt \
  -o latin1.srt https://cdn.rendobar.com/examples/extract-subtitles/latin1.srt
```

**First track:** The file has one subtitle track, or you already know which one you want.

```sh
ffmpeg -i in.mkv -map 0:s:0 -c copy out.srt
```

Result: All 13 English cues, 0:00.000 to 1:54.250. The file is byte for byte the SRT that went into the MKV.

**By language:** The file has several languages and you want one by its tag, wherever it sits.

```sh
ffmpeg -i in.mkv -map 0:s:m:language:spa -c copy out.srt
```

Result: The Spanish track, 13 cues in UTF-8, picked by its `spa` tag. It is the same file `-map 0:3` gives, without looking up where the track sits.

[Variants, gotchas and test files](recipes/extract-subtitles.md)

#### FFprobe video info

`ffprobe` is the inspection tool that ships with FFmpeg.

Get the test files:

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/get-video-info/in.mp4 \
  -o in.mkv https://cdn.rendobar.com/examples/get-video-info/in.mkv \
  -o phone.mp4 https://cdn.rendobar.com/examples/get-video-info/phone.mp4
```

**Everything:** You want the whole report, or you do not know yet which fields you need.

```sh
ffprobe -v error -show_format -show_streams -of json in.mp4
```

Result: 139 lines of JSON: a `streams` array, 37 keys for the video stream and 26 for the audio, then `format` with `duration` `60.000000`, `size` `17637003`, `bit_rate` `2351600` and the container tags.

**Chosen fields:** You know the fields your code reads. It prints those and nothing else.

```sh
ffprobe -v error -show_entries format=duration,size,bit_rate:stream=codec_type,codec_name,width,height,r_frame_rate,nb_frames,sample_rate,channels -of json in.mp4
```

Result: 659 bytes of JSON: h264 1280x546 at `24/1` with 1440 frames, aac at 48000 Hz in 2 channels, duration `60.000000`, size `17637003`, bit rate `2351600`.

[Variants, gotchas and test files](recipes/get-video-info.md)

#### Make FFmpeg quieter

Put `-loglevel error` before the input. A command that works then prints nothing, and one that fails still prints why.

Get the test files:

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/crop-video/in.mp4
```

**Silent:** Scripts and jobs. Success prints nothing and a failure prints its error.

```sh
ffmpeg -loglevel error -i in.mp4 -c:v libx264 -crf 23 -c:a copy out.mp4
```

Result: Nothing on stderr, 0 bytes, and exit code 0. The output file is the same size as the one the default command wrote.

**Progress only:** You want to watch a long encode and nothing else.

```sh
ffmpeg -loglevel error -stats -i in.mp4 -c:v libx264 -crf 23 -c:a copy out.mp4
```

Result: 237 bytes on stderr: one running update and the final progress line, and nothing else. The running update ends in a carriage return, so on a terminal the next one overwrites it.

[Variants, gotchas and test files](recipes/quiet-ffmpeg-output.md)

#### Remove duplicate frames

Run `-vf mpdecimate -fps_mode vfr` and copy the audio.

Get the test files:

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/remove-duplicate-frames/in.mp4 \
  -o clean.mp4 https://cdn.rendobar.com/examples/remove-duplicate-frames/clean.mp4
```

**Keep timing:** Drops every repeat and keeps the sound in sync. The file keeps its length.

```sh
ffmpeg -i in.mp4 -vf mpdecimate -fps_mode vfr -c:a copy out.mp4
```

Result: Kept 241 of 720 frames, exactly the 241 distinct pictures. Each kept frame keeps its timestamp, so the copied audio stays in sync and the file still runs 12.0 s.

**Shorter:** A shorter file at one steady frame rate, freezes cut out. Video only.

```sh
ffmpeg -i in.mp4 -vf "mpdecimate,setpts=N/24/TB" -r 24 -an out.mp4
```

Result: 241 frames at a constant 24 fps, 10.04 s. The repeats and the 2 s freeze are gone. The audio is left out because it no longer lines up with the picture.

[Variants, gotchas and test files](recipes/remove-duplicate-frames.md)

#### Strip metadata

`-map_metadata -1` drops the tags, `-map_chapters -1` drops the chapters, and `-c copy` keeps the video and audio untouched.

Get the test files:

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/strip-metadata/in.mp4 \
  -o chapters.txt https://cdn.rendobar.com/examples/strip-metadata/chapters.txt \
  -o cover.jpg https://cdn.rendobar.com/examples/strip-metadata/cover.jpg \
  -o song.mp3 https://cdn.rendobar.com/examples/strip-metadata/song.mp3
```

**Tags:** Removes what a person or a camera wrote. Instant, the streams are copied.

```sh
ffmpeg -i in.mp4 -map_metadata -1 -map_chapters -1 -c copy out.mp4
```

Result: Title, artist, comment, date, GPS and chapters gone. `encoder=Lavf62.3.100` is still there, written by FFmpeg itself.

**Everything:** Also removes FFmpeg's own tag and the encoder settings stored in the video stream.

```sh
ffmpeg -i in.mp4 -map_metadata -1 -map_chapters -1 -fflags +bitexact -bsf:v filter_units=remove_types=6 -c copy out.mp4
```

Result: Only the file-type tags and the track handler names are left. The x264 settings string inside the video stream is gone too, and every frame decodes the same.

[Variants, gotchas and test files](recipes/strip-metadata.md)

## Run a command locally

1. Install FFmpeg 8.0 or newer with `ffmpeg` and `ffprobe` on your PATH. Check with `ffmpeg -version`.
2. Make an empty folder and run the recipe's `curl` call from the [cheat sheet](#cheat-sheet) in it. It downloads that recipe's test files, which are public and need no account.
3. Run the command in that folder. The output lands next to the inputs, under the name the command gives it.

The commands are written for a POSIX shell such as bash or zsh. FFmpeg asks before it overwrites a file, so add `-y` after `ffmpeg` to rerun a command in the same folder.

## Test

`node scripts/check.mjs` downloads each recipe's inputs into a temp folder, runs its answer commands in bash with your local `ffmpeg`, and fails if a command exits with an error or writes no output. Add `--all` to run the variants too, or name recipes to run only those: `node scripts/check.mjs trim-video crop-video`. It needs Node 22.18 or newer and bash. CI runs `--all` every Monday on FFmpeg 8.1 and 9.1.

## Run any of these as an API call

Rendobar runs the same FFmpeg command as a job. Send the command with the URLs of its inputs and the job returns a hosted output file. It needs a Rendobar API key in `RENDOBAR_API_KEY`.

The [trim a video](recipes/trim-video.md) command `ffmpeg -ss 65 -i in.mp4 -t 30 -c:v libx264 -crf 20 -c:a aac out.mp4` as a job:

```sh
curl https://api.rendobar.com/jobs \
  -H "Authorization: Bearer $RENDOBAR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
  "type": "ffmpeg",
  "inputs": {
    "in.mp4": "https://cdn.rendobar.com/examples/trim-video/in.mp4"
  },
  "params": {
    "command": "ffmpeg -ss 65 -i in.mp4 -t 30 -c:v libx264 -crf 20 -c:a aac out.mp4"
  }
}'
```

With the `@rendobar/sdk` package:

```ts
import { createClient, outputUrl } from "@rendobar/sdk";

const rb = createClient({ apiKey: process.env.RENDOBAR_API_KEY });

const job = await rb.jobs.run({
  type: "ffmpeg",
  inputs: {
    "in.mp4": "https://cdn.rendobar.com/examples/trim-video/in.mp4",
  },
  params: {
    command: "ffmpeg -ss 65 -i in.mp4 -t 30 -c:v libx264 -crf 20 -c:a aac out.mp4",
  },
});

console.log(outputUrl(job));
```

More on the [FFmpeg API](https://rendobar.com/ffmpeg/).

## How this repo is built

`scripts/generate.mjs` builds this README, `SAMPLES.md`, the files under `recipes/`, `recipes.json`, `llms.txt`, `llms-full.txt` and `skills/ffmpeg-recipes/` from the recipe data behind [rendobar.com/ffmpeg/recipes](https://rendobar.com/ffmpeg/recipes/). `ERRORS.md` and `GLOSSARY.md` are written by hand, and so is the list of general-purpose samples in `scripts/samples.json`.

## Credits

The footage is [Sintel](https://durian.blender.org/) by the Blender Foundation, licensed CC BY 3.0. Each recipe notes how its clips were cut or changed for the test. The font in the text recipes is [Inter](https://rsms.me/inter/), under the SIL Open Font License.

## License

MIT for the commands, scripts and text. The footage keeps its CC BY 3.0 license and the font its SIL Open Font License.

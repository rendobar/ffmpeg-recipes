# FFmpeg cheat sheet: tested recipes

[![check](https://github.com/rendobar/ffmpeg-recipes/actions/workflows/check.yml/badge.svg)](https://github.com/rendobar/ffmpeg-recipes/actions/workflows/check.yml)

44 FFmpeg recipes and 506 commands for converting, compressing, cutting, captioning and mixing audio. Each command was run on real footage and is listed with what it produced, such as the file size, the run time and a VMAF quality score. A weekly CI job reruns the answers and variants on the latest FFmpeg 8 and 9 builds.

- **Find a command:** use the [cheat sheet](#cheat-sheet) below, or press Ctrl+F.
- **Fix an error:** [ERRORS.md](ERRORS.md) has FFmpeg error messages with their cause and fix.
- **Look up a flag:** [GLOSSARY.md](GLOSSARY.md) explains `-c copy`, `-crf`, `-ss`, `-map` and the other flags the recipes use.
- **Use it with an LLM or agent:** [see below](#use-it-with-an-llm-or-agent).

## Contents

- **Convert and compress:** [Batch convert a folder](#batch-convert-a-folder), [Compress a video](#compress-a-video), [Convert to MP4](#convert-to-mp4), [Convert to WebM](#convert-to-webm), [Encode H.264 and H.265](#encode-h264-and-h265), [Convert HLS to MP4](#convert-hls-to-mp4), [Convert MP4 to HLS](#convert-mp4-to-hls), [Web-playable MP4](#web-playable-mp4)
- **Cut, join and reshape:** [Blurred background](#blurred-background), [Change frame rate](#change-frame-rate), [Change video speed](#change-video-speed), [Merge videos](#merge-videos), [Create a blank video](#create-a-blank-video), [Crop a video](#crop-a-video), [Loop a video](#loop-a-video), [Resize a video](#resize-a-video), [Rotate a video](#rotate-a-video), [Split a video](#split-a-video), [Stack videos](#stack-videos), [Trim a video](#trim-a-video)
- **Text, logos and fades:** [Add subtitles](#add-subtitles), [Add text to a video](#add-text-to-a-video), [Add a watermark](#add-a-watermark), [Fade in and out](#fade-in-and-out), [Picture in picture](#picture-in-picture)
- **Frames, images and GIFs:** [Image and audio to video](#image-and-audio-to-video), [Images to video](#images-to-video), [MP4 to GIF](#mp4-to-gif), [Extract a thumbnail](#extract-a-thumbnail), [Extract frames](#extract-frames), [Contact sheet](#contact-sheet)
- **Audio:** [Add audio to a video](#add-audio-to-a-video), [Convert audio formats](#convert-audio-formats), [Extract audio](#extract-audio), [Mix audio tracks](#mix-audio-tracks), [Mute a section](#mute-a-section), [Normalize audio](#normalize-audio), [Remove audio](#remove-audio), [Remove silence](#remove-silence)
- **Inspect and clean up:** [Check a video for errors](#check-a-video-for-errors), [Extract subtitles](#extract-subtitles), [FFprobe video info](#ffprobe-video-info), [Remove duplicate frames](#remove-duplicate-frames), [Strip metadata](#strip-metadata)

## Use it with an LLM or agent

- **Any chat or agent:** give it [`llms-full.txt`](https://raw.githubusercontent.com/rendobar/ffmpeg-recipes/main/llms-full.txt): the cheat sheet, the glossary and the errors in one plain-text file, about 55 KB. Paste the text or give it the URL. [`llms.txt`](https://raw.githubusercontent.com/rendobar/ffmpeg-recipes/main/llms.txt) links every recipe file with its variants and gotchas.
- **Claude Code:** install the skill as a plugin, and Claude reads the matching recipe before it writes an FFmpeg command.

  ```
  /plugin marketplace add rendobar/ffmpeg-recipes
  /plugin install ffmpeg-recipes@rendobar
  ```

- **Other agents that read `SKILL.md` files:** copy [`skills/ffmpeg-recipes/`](skills/ffmpeg-recipes/) into the agent's skills folder.
- **Code:** [`recipes.json`](recipes.json) holds every recipe as data.

## Cheat sheet

### Convert and compress

#### Batch convert a folder

FFmpeg converts one file per command, so wrap it in a bash `for` loop.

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

**Soft:** Viewers can switch the subtitles on and off. No re-encode.

```sh
ffmpeg -i in.mp4 -i subs.srt -map 0 -map 1 -c copy -c:s mov_text -metadata:s:s:0 language=eng out.mp4
```

Result: Video and audio copied, a third stream of `mov_text` tagged `eng` and on by default. The file grew by 1,219 bytes.

**Burned in:** The text has to show everywhere, including players and sites with no subtitle support.

```sh
ffmpeg -i in.mp4 -vf subtitles=subs.srt -c:a copy out.mp4
```

Result: All ten lines drawn into the picture in white with a black outline. The video is re-encoded, the audio copied.

[Variants, gotchas and test files](recipes/add-subtitles.md)

#### Add text to a video

Use the `drawtext` filter with a font file, the text, a size, a colour and a position: `x=(w-tw)/2` centers it.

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

Name both files, then pick the streams: `-map 0:v -map 1:a` keeps the video of the first file and the audio of the second.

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

Add `-vn` to drop the video and `-c:a copy` to keep the audio exactly as it is, in a file type that fits its codec (`.m4a` for the AAC inside most MP4 files).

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

**Mute:** Silences one range and leaves the rest of the sound and all of the picture as they were.

```sh
ffmpeg -i in.mp4 -af "volume=enable='between(t,17,19.5)':volume=0" -c:v copy out.mp4
```

Result: Silent from 17.019 to 19.520 s, untouched everywhere else. The video stream is identical to the input's.

[Variants, gotchas and test files](recipes/mute-audio-section.md)

#### Normalize audio

Run `loudnorm` with a target, add `-ar 48000`, and keep the picture with `-c:v copy`.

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

#### Remove duplicate frames

Run `-vf mpdecimate -fps_mode vfr` and copy the audio.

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
2. Open a recipe and download the files listed under **Inputs** into one folder. They are public URLs and need no account. Each recipe ends with a `curl` line that fetches all of them.
3. Run the command from that folder. The output lands next to the inputs, under the name the command gives it.

The commands are written for a POSIX shell such as bash or zsh. FFmpeg asks before it overwrites a file, so add `-y` after `ffmpeg` to rerun a command in the same folder.

## Test

`node scripts/check.mjs` downloads each recipe's inputs into a temp folder, runs its answer commands in bash with your local `ffmpeg`, and fails if a command exits with an error or writes no output. Add `--all` to run the variants too, or name recipes to run only those: `node scripts/check.mjs trim-video crop-video`. It needs Node 22.18 or newer and bash. CI runs `--all` every Monday on FFmpeg 8.1 and 9.1. Commands with known-broken inputs are listed in `SKIP` at the top of the script and printed with the reason.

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

`scripts/generate.mjs` builds this README, the files under `recipes/`, `recipes.json`, `llms.txt`, `llms-full.txt` and `skills/ffmpeg-recipes/` from the recipe data behind [rendobar.com/ffmpeg/recipes](https://rendobar.com/ffmpeg/recipes/). `ERRORS.md` and `GLOSSARY.md` are written by hand.

## Credits

The footage is [Sintel](https://durian.blender.org/) by the Blender Foundation, licensed CC BY 3.0. Each recipe notes how its clips were cut or changed for the test.

## License

MIT for the commands, scripts and text. The footage keeps its CC BY 3.0 license.

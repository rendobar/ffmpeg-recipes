# Sample media files for FFmpeg

170 public test files: video, audio, images, subtitles and HLS playlists. They are served from `cdn.rendobar.com` and need no account. Use them in your own commands, tests, tutorials and bug reports. The URLs are permanent.

FFmpeg reads a URL the same way as a local file:

```sh
ffmpeg -i https://cdn.rendobar.com/samples/sintel-720p-20s.mp4 -t 5 -c copy clip.mp4
```

## General-purpose files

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

The HLS playlist reads its segments from the folder it sits in, so give FFmpeg the URL. A downloaded copy of the playlist alone has no segments to read.

## Files by recipe

Each [recipe](README.md#cheat-sheet) was measured on the files below, and each recipe page has one `curl` call that downloads them. File names such as `in.mp4` repeat between recipes while the files differ, so copy the full URL.

### Convert and compress

#### [Batch convert a folder](recipes/batch-convert-videos.md)

| File | What it is | Size |
|---|---|---|
| [`shaman.mp4`](https://cdn.rendobar.com/examples/batch-convert-videos/shaman.mp4) | 6 s of Sintel, the shaman by the fire, 1280x546, H.264 and AAC | 692 KB |
| [`rooftops.mp4`](https://cdn.rendobar.com/examples/batch-convert-videos/rooftops.mp4) | 6 s of Sintel, the town from above, 1280x546, H.264 and AAC | 1.1 MB |
| [`alley.mp4`](https://cdn.rendobar.com/examples/batch-convert-videos/alley.mp4) | 6 s of Sintel, a run down an alley, 1280x546, H.264 and AAC | 2.3 MB |
| [`girl.mp4`](https://cdn.rendobar.com/examples/batch-convert-videos/girl.mp4) | 6 s of Sintel, a close-up of the girl, 1280x546, H.264 and AAC | 2.8 MB |
| [`dragon.mov`](https://cdn.rendobar.com/examples/batch-convert-videos/dragon.mov) | 6 s of Sintel, the baby dragon, the same codecs in a MOV file | 2.1 MB |
| [`more/scales.mp4`](https://cdn.rendobar.com/examples/batch-convert-videos/more/scales.mp4) | 6 s of Sintel in a subfolder, the dragon by the fire, 1280x546, H.264 and AAC | 1.7 MB |

#### [Compress a video](recipes/compress-video.md)

| File | What it is | Size |
|---|---|---|
| [`in.mp4`](https://cdn.rendobar.com/examples/compress-video/in.mp4) | 40 s of Sintel, 1920x818, 24 fps, H.264 and AAC, 34.6 MB | 34.6 MB |

#### [Convert to MP4](recipes/convert-to-mp4.md)

| File | What it is | Size |
|---|---|---|
| [`in.mov`](https://cdn.rendobar.com/examples/convert-to-mp4/in.mov) | 30 s of Sintel in MOV, H.264 + AAC, 1280x546 | 4.5 MB |
| [`in.webm`](https://cdn.rendobar.com/examples/convert-to-mp4/in.webm) | The same 30 s in WebM, VP9 + Opus | 2.0 MB |
| [`in.mkv`](https://cdn.rendobar.com/examples/convert-to-mp4/in.mkv) | The same 30 s in MKV: H.264, an AAC and an AC-3 audio track, English SRT subtitles | 5.2 MB |
| [`in.avi`](https://cdn.rendobar.com/examples/convert-to-mp4/in.avi) | The same 30 s in AVI, MPEG-4 Part 2 (Xvid) + MP3 | 6.0 MB |

#### [Convert to WebM](recipes/convert-to-webm.md)

| File | What it is | Size |
|---|---|---|
| [`in.mp4`](https://cdn.rendobar.com/examples/convert-to-webm/in.mp4) | 30 s of Sintel, 1280x546, 24 fps, H.264 at CRF 14 (26.4 MB), AAC stereo | 26.4 MB |
| [`logo.png`](https://cdn.rendobar.com/examples/convert-to-webm/logo.png) | The Rendobar mark, 512x512 PNG with a transparent background | 13 KB |

#### [Encode H.264 and H.265](recipes/encode-h264.md)

| File | What it is | Size |
|---|---|---|
| [`in.mp4`](https://cdn.rendobar.com/examples/encode-h264/in.mp4) | 30 s of Sintel, 1280x546, 24 fps, H.264 at CRF 14 (26.4 MB), AAC stereo | 26.4 MB |

#### [Convert HLS to MP4](recipes/hls-to-mp4.md)

| File | What it is | Size |
|---|---|---|
| [`in.m3u8`](https://cdn.rendobar.com/examples/hls-to-mp4/in.m3u8) | VOD playlist of 36 s of Sintel, six 6 s MPEG-TS segments (in0.ts to in5.ts), 1280x546, H.264 + AAC | 263 B |
| [`in0.ts`](https://cdn.rendobar.com/examples/hls-to-mp4/in0.ts) | Segment 1 of in.m3u8 | 1.9 MB |
| [`in1.ts`](https://cdn.rendobar.com/examples/hls-to-mp4/in1.ts) | Segment 2 of in.m3u8 | 2.5 MB |
| [`in2.ts`](https://cdn.rendobar.com/examples/hls-to-mp4/in2.ts) | Segment 3 of in.m3u8 | 1.6 MB |
| [`in3.ts`](https://cdn.rendobar.com/examples/hls-to-mp4/in3.ts) | Segment 4 of in.m3u8 | 1.8 MB |
| [`in4.ts`](https://cdn.rendobar.com/examples/hls-to-mp4/in4.ts) | Segment 5 of in.m3u8 | 1.8 MB |
| [`in5.ts`](https://cdn.rendobar.com/examples/hls-to-mp4/in5.ts) | Segment 6 of in.m3u8 | 1.1 MB |
| [`master.m3u8`](https://cdn.rendobar.com/examples/hls-to-mp4/master.m3u8) | Master playlist with two variants: in.m3u8 (1280x546) and v1.m3u8 (640x272) | 267 B |
| [`v1.m3u8`](https://cdn.rendobar.com/examples/hls-to-mp4/v1.m3u8) | The 640x272 rendition, six 6 s MPEG-TS segments (v1_0.ts to v1_5.ts), H.264 + AAC | 269 B |
| [`v1_0.ts`](https://cdn.rendobar.com/examples/hls-to-mp4/v1_0.ts) | Segment 1 of v1.m3u8 | 728 KB |
| [`v1_1.ts`](https://cdn.rendobar.com/examples/hls-to-mp4/v1_1.ts) | Segment 2 of v1.m3u8 | 665 KB |
| [`v1_2.ts`](https://cdn.rendobar.com/examples/hls-to-mp4/v1_2.ts) | Segment 3 of v1.m3u8 | 515 KB |
| [`v1_3.ts`](https://cdn.rendobar.com/examples/hls-to-mp4/v1_3.ts) | Segment 4 of v1.m3u8 | 686 KB |
| [`v1_4.ts`](https://cdn.rendobar.com/examples/hls-to-mp4/v1_4.ts) | Segment 5 of v1.m3u8 | 578 KB |
| [`v1_5.ts`](https://cdn.rendobar.com/examples/hls-to-mp4/v1_5.ts) | Segment 6 of v1.m3u8 | 480 KB |
| [`fmp4.m3u8`](https://cdn.rendobar.com/examples/hls-to-mp4/fmp4.m3u8) | The 1280x546 rendition with fragmented-MP4 segments: init.mp4 and fmp4_0.m4s to fmp4_5.m4s | 313 B |
| [`init.mp4`](https://cdn.rendobar.com/examples/hls-to-mp4/init.mp4) | Initialization segment of fmp4.m3u8 | 1 KB |
| [`fmp4_0.m4s`](https://cdn.rendobar.com/examples/hls-to-mp4/fmp4_0.m4s) | Segment 1 of fmp4.m3u8 | 1.9 MB |
| [`fmp4_1.m4s`](https://cdn.rendobar.com/examples/hls-to-mp4/fmp4_1.m4s) | Segment 2 of fmp4.m3u8 | 2.4 MB |
| [`fmp4_2.m4s`](https://cdn.rendobar.com/examples/hls-to-mp4/fmp4_2.m4s) | Segment 3 of fmp4.m3u8 | 1.5 MB |
| [`fmp4_3.m4s`](https://cdn.rendobar.com/examples/hls-to-mp4/fmp4_3.m4s) | Segment 4 of fmp4.m3u8 | 1.7 MB |
| [`fmp4_4.m4s`](https://cdn.rendobar.com/examples/hls-to-mp4/fmp4_4.m4s) | Segment 5 of fmp4.m3u8 | 1.7 MB |
| [`fmp4_5.m4s`](https://cdn.rendobar.com/examples/hls-to-mp4/fmp4_5.m4s) | Segment 6 of fmp4.m3u8 | 1.1 MB |
| [`enc.m3u8`](https://cdn.rendobar.com/examples/hls-to-mp4/enc.m3u8) | The 1280x546 rendition encrypted with AES-128, key in enc.key next to it | 347 B |
| [`enc.key`](https://cdn.rendobar.com/examples/hls-to-mp4/enc.key) | The 16-byte AES-128 key enc.m3u8 points at | 16 B |
| [`enc0.ts`](https://cdn.rendobar.com/examples/hls-to-mp4/enc0.ts) | Segment 1 of enc.m3u8 | 1.9 MB |
| [`enc1.ts`](https://cdn.rendobar.com/examples/hls-to-mp4/enc1.ts) | Segment 2 of enc.m3u8 | 2.5 MB |
| [`enc2.ts`](https://cdn.rendobar.com/examples/hls-to-mp4/enc2.ts) | Segment 3 of enc.m3u8 | 1.6 MB |
| [`enc3.ts`](https://cdn.rendobar.com/examples/hls-to-mp4/enc3.ts) | Segment 4 of enc.m3u8 | 1.8 MB |
| [`enc4.ts`](https://cdn.rendobar.com/examples/hls-to-mp4/enc4.ts) | Segment 5 of enc.m3u8 | 1.8 MB |
| [`enc5.ts`](https://cdn.rendobar.com/examples/hls-to-mp4/enc5.ts) | Segment 6 of enc.m3u8 | 1.1 MB |

#### [Convert MP4 to HLS](recipes/mp4-to-hls.md)

| File | What it is | Size |
|---|---|---|
| [`in.mp4`](https://cdn.rendobar.com/examples/mp4-to-hls/in.mp4) | 60 s of Sintel, 1280x546, 24 fps, H.264 and AAC, keyframes on scene cuts (x264 defaults) | 9.3 MB |
| [`enc.keyinfo`](https://cdn.rendobar.com/examples/mp4-to-hls/enc.keyinfo) | Two lines: the key URI to write into the playlist (enc.key), then the key file to read (enc.key) | 16 B |
| [`enc.key`](https://cdn.rendobar.com/examples/mp4-to-hls/enc.key) | 16 random bytes, the AES-128 key | 16 B |

#### [Web-playable MP4](recipes/web-playable-mp4.md)

| File | What it is | Size |
|---|---|---|
| [`in.mp4`](https://cdn.rendobar.com/examples/web-playable-mp4/in.mp4) | 30 s of Sintel, 1280x546, H.264 High + AAC, written the default way with the moov box at the end | 12.6 MB |
| [`in.mov`](https://cdn.rendobar.com/examples/web-playable-mp4/in.mov) | The same 30 s as a MOV with H.264 4:2:2 10-bit (High 4:2:2) and 16-bit PCM audio | 23.9 MB |
| [`odd.mp4`](https://cdn.rendobar.com/examples/web-playable-mp4/odd.mp4) | 6 s at 853x481, H.264 4:4:4, an odd size | 1.6 MB |

### Cut, join and reshape

#### [Blurred background](recipes/blurred-background-video.md)

| File | What it is | Size |
|---|---|---|
| [`in.mp4`](https://cdn.rendobar.com/examples/blurred-background-video/in.mp4) | 12 s of Sintel cropped to 16:9, 1280x720, 24 fps: the girl on the roof and the baby dragon | 6.5 MB |
| [`vertical.mp4`](https://cdn.rendobar.com/examples/blurred-background-video/vertical.mp4) | 8.5 s of Sintel cropped to 9:16, 720x1280, 24 fps: the girl in the alley | 2.9 MB |

#### [Change frame rate](recipes/change-frame-rate.md)

| File | What it is | Size |
|---|---|---|
| [`in.mp4`](https://cdn.rendobar.com/examples/change-frame-rate/in.mp4) | 10 s of Sintel, 1280x546, 24 fps, timecode and frame number burned in | 3.2 MB |
| [`in60.mp4`](https://cdn.rendobar.com/examples/change-frame-rate/in60.mp4) | The same 10 s at 60 fps, 600 frames, with a 60 fps frame counter | 5.0 MB |

#### [Change video speed](recipes/change-video-speed.md)

| File | What it is | Size |
|---|---|---|
| [`in.mp4`](https://cdn.rendobar.com/examples/change-video-speed/in.mp4) | 20 s of Sintel, 1280x546, 24 fps, 480 frames, H.264 and AAC | 7.4 MB |

#### [Merge videos](recipes/concat-videos.md)

| File | What it is | Size |
|---|---|---|
| [`a.mp4`](https://cdn.rendobar.com/examples/concat-videos/a.mp4) | 10 s of Sintel, 1280x546, 24 fps, AAC 48 kHz stereo | 2.2 MB |
| [`b.mp4`](https://cdn.rendobar.com/examples/concat-videos/b.mp4) | Another 10 s of Sintel with the same settings as a.mp4 | 3.7 MB |
| [`phone.mp4`](https://cdn.rendobar.com/examples/concat-videos/phone.mp4) | A 4 s vertical clip, 720x1280, 30 fps, AAC 44.1 kHz mono | 2.6 MB |
| [`mute.mp4`](https://cdn.rendobar.com/examples/concat-videos/mute.mp4) | b.mp4 with its audio track removed | 3.5 MB |
| [`list.txt`](https://cdn.rendobar.com/examples/concat-videos/list.txt) | Two lines: file 'a.mp4' and file 'b.mp4' | 26 B |
| [`list-mixed.txt`](https://cdn.rendobar.com/examples/concat-videos/list-mixed.txt) | Two lines: file 'a.mp4' and file 'phone.mp4' | 30 B |
| [`list-find.txt`](https://cdn.rendobar.com/examples/concat-videos/list-find.txt) | The same files written as ./a.mp4 and ./b.mp4 | 30 B |

#### [Create a blank video](recipes/create-blank-video.md)

| File | What it is | Size |
|---|---|---|
| [`in.mp4`](https://cdn.rendobar.com/examples/create-blank-video/in.mp4) | 10 seconds of Sintel, 1280x546, 24 fps, AAC 48 kHz stereo | 4.1 MB |
| [`mute.mp4`](https://cdn.rendobar.com/examples/create-blank-video/mute.mp4) | The same 10 seconds with no audio track | 3.9 MB |
| [`Inter.ttf`](https://cdn.rendobar.com/examples/create-blank-video/Inter.ttf) | Inter, an open-licence font for the title card | 877 KB |

#### [Crop a video](recipes/crop-video.md)

| File | What it is | Size |
|---|---|---|
| [`in.mp4`](https://cdn.rendobar.com/examples/crop-video/in.mp4) | 10 s of Sintel, 1280x546, 24 fps, H.264 and AAC | 3.1 MB |
| [`letterbox.mp4`](https://cdn.rendobar.com/examples/crop-video/letterbox.mp4) | The same clip inside a 1280x720 frame with black bars above and below | 3.0 MB |

#### [Loop a video](recipes/loop-video.md)

| File | What it is | Size |
|---|---|---|
| [`clip.mp4`](https://cdn.rendobar.com/examples/loop-video/clip.mp4) | 4 s of Sintel with timecode and frame number burned in, 1280x546, 24 fps, AAC 48 kHz | 1.6 MB |
| [`voice.m4a`](https://cdn.rendobar.com/examples/loop-video/voice.m4a) | 30 s of dialogue from Sintel, AAC | 506 KB |
| [`in.mp4`](https://cdn.rendobar.com/examples/loop-video/in.mp4) | 30 s of Sintel, 1280x546, picture only | 5.4 MB |
| [`bed.m4a`](https://cdn.rendobar.com/examples/loop-video/bed.m4a) | 6 s of the Sintel score, AAC | 98 KB |

#### [Resize a video](recipes/resize-video.md)

| File | What it is | Size |
|---|---|---|
| [`in.mp4`](https://cdn.rendobar.com/examples/resize-video/in.mp4) | 10 s of Sintel, 1920x818, 24 fps, H.264 and AAC | 13.2 MB |

#### [Rotate a video](recipes/rotate-video.md)

| File | What it is | Size |
|---|---|---|
| [`in.mp4`](https://cdn.rendobar.com/examples/rotate-video/in.mp4) | 10 s of Sintel, 1280x546, 24 fps, H.264 and AAC | 6.4 MB |
| [`phone.mp4`](https://cdn.rendobar.com/examples/rotate-video/phone.mp4) | A portrait clip stored like a phone recording: 960x540 on its side, with a -90 rotation flag | 4.3 MB |

#### [Split a video](recipes/split-video.md)

| File | What it is | Size |
|---|---|---|
| [`in.mp4`](https://cdn.rendobar.com/examples/split-video/in.mp4) | 2 minutes of Sintel, 1280x546, 24 fps, timecode burned in, a keyframe every 10 s | 29.9 MB |
| [`chapters.mp4`](https://cdn.rendobar.com/examples/split-video/chapters.mp4) | The same 2 minutes at 640x274 with chapters at 0:00, 0:30 and 1:20 | 6.3 MB |

#### [Stack videos](recipes/stack-videos.md)

| File | What it is | Size |
|---|---|---|
| [`a.mp4`](https://cdn.rendobar.com/examples/stack-videos/a.mp4) | 10 s of Sintel, the girl with the fruit, 640x272, 24 fps | 725 KB |
| [`b.mp4`](https://cdn.rendobar.com/examples/stack-videos/b.mp4) | 10 s of Sintel, the dragon on the roof, 640x272, 24 fps | 1.2 MB |
| [`c.mp4`](https://cdn.rendobar.com/examples/stack-videos/c.mp4) | 10 s of Sintel, the city and an alley, 640x272, 24 fps | 750 KB |
| [`d.mp4`](https://cdn.rendobar.com/examples/stack-videos/d.mp4) | 10 s of Sintel, the rooftops, 640x272, 24 fps | 1.3 MB |
| [`phone.mp4`](https://cdn.rendobar.com/examples/stack-videos/phone.mp4) | A 4 s vertical clip, 360x640, 30 fps | 814 KB |

#### [Trim a video](recipes/trim-video.md)

| File | What it is | Size |
|---|---|---|
| [`in.mp4`](https://cdn.rendobar.com/examples/trim-video/in.mp4) | 2 minutes of Sintel, 1280x546, 24 fps, a keyframe every 10 s | 29.9 MB |

### Text, logos and fades

#### [Add subtitles](recipes/add-subtitles.md)

| File | What it is | Size |
|---|---|---|
| [`in.mp4`](https://cdn.rendobar.com/examples/add-subtitles/in.mp4) | The first 40 seconds of Sintel, 1280x546, 24 fps, H.264 and AAC | 7.8 MB |
| [`subs.srt`](https://cdn.rendobar.com/examples/add-subtitles/subs.srt) | The film's English subtitles for those 40 seconds, 10 cues, UTF-8 | 656 B |
| [`in.mkv`](https://cdn.rendobar.com/examples/add-subtitles/in.mkv) | in.mp4 with subs.srt already inside as a SubRip track | 7.8 MB |
| [`Inter.ttf`](https://cdn.rendobar.com/examples/add-subtitles/Inter.ttf) | Inter, an open-licence font, loaded by the styled commands through fontsdir | 877 KB |

#### [Add text to a video](recipes/add-text-to-video.md)

| File | What it is | Size |
|---|---|---|
| [`in.mp4`](https://cdn.rendobar.com/examples/add-text-to-video/in.mp4) | 20 seconds of Sintel, 1280x546, 24 fps, H.264 and AAC | 8.4 MB |
| [`Inter.ttf`](https://cdn.rendobar.com/examples/add-text-to-video/Inter.ttf) | Inter, an open-licence font. Every command loads it with fontfile | 877 KB |
| [`text.txt`](https://cdn.rendobar.com/examples/add-text-to-video/text.txt) | Two lines of text with a colon and an apostrophe | 33 B |

#### [Add a watermark](recipes/add-watermark.md)

| File | What it is | Size |
|---|---|---|
| [`in.mp4`](https://cdn.rendobar.com/examples/add-watermark/in.mp4) | 30 seconds of Sintel, 1280x546, 24 fps, H.264 and AAC | 12.4 MB |
| [`logo.png`](https://cdn.rendobar.com/examples/add-watermark/logo.png) | The Rendobar mark, white on transparent, 512x512 RGBA PNG | 13 KB |
| [`logo.jpg`](https://cdn.rendobar.com/examples/add-watermark/logo.jpg) | The same mark on black, saved as JPEG, so it has no alpha channel | 8 KB |
| [`photo.jpg`](https://cdn.rendobar.com/examples/add-watermark/photo.jpg) | One frame of the film, 1280x546 JPEG | 126 KB |
| [`Inter.ttf`](https://cdn.rendobar.com/examples/add-watermark/Inter.ttf) | Inter, an open-licence font, for the text watermark | 877 KB |

#### [Fade in and out](recipes/fade-in-out.md)

| File | What it is | Size |
|---|---|---|
| [`in.mp4`](https://cdn.rendobar.com/examples/fade-in-out/in.mp4) | 10 seconds of Sintel, one shot, 1280x546, 24 fps, AAC 48 kHz | 2.4 MB |
| [`a.mp4`](https://cdn.rendobar.com/examples/fade-in-out/a.mp4) | 4 seconds of Sintel, a wide shot over the city, same format | 953 KB |
| [`b.mp4`](https://cdn.rendobar.com/examples/fade-in-out/b.mp4) | 4 seconds of Sintel, the girl and the dragon, same format | 1.6 MB |

#### [Picture in picture](recipes/picture-in-picture.md)

| File | What it is | Size |
|---|---|---|
| [`main.mp4`](https://cdn.rendobar.com/examples/picture-in-picture/main.mp4) | 20 s of Sintel, 1280x720, 24 fps: the city from above, the alley, the girl | 6.4 MB |
| [`inset.mp4`](https://cdn.rendobar.com/examples/picture-in-picture/inset.mp4) | 10 s of Sintel, 640x360, 24 fps: the baby dragon and the girl | 1.9 MB |

### Frames, images and GIFs

#### [Image and audio to video](recipes/image-to-video.md)

| File | What it is | Size |
|---|---|---|
| [`cover.jpg`](https://cdn.rendobar.com/examples/image-to-video/cover.jpg) | A 1280x720 frame of Sintel, JPEG | 163 KB |
| [`art.png`](https://cdn.rendobar.com/examples/image-to-video/art.png) | A 999x999 square PNG of the same frame, odd-sized on purpose | 1.4 MB |
| [`audio.mp3`](https://cdn.rendobar.com/examples/image-to-video/audio.mp3) | 60 s of dialogue from Sintel, MP3 128k | 961 KB |

#### [Images to video](recipes/images-to-video.md)

| File | What it is | Size |
|---|---|---|
| [`img001.png`](https://cdn.rendobar.com/examples/images-to-video/img001.png) | Still from Sintel, 1280x546 PNG (img002.png to img006.png are five more) | 849 KB |
| [`img002.png`](https://cdn.rendobar.com/examples/images-to-video/img002.png) | Still from Sintel, 1280x546 PNG | 1.2 MB |
| [`img003.png`](https://cdn.rendobar.com/examples/images-to-video/img003.png) | Still from Sintel, 1280x546 PNG | 990 KB |
| [`img004.png`](https://cdn.rendobar.com/examples/images-to-video/img004.png) | Still from Sintel, 1280x546 PNG | 1.5 MB |
| [`img005.png`](https://cdn.rendobar.com/examples/images-to-video/img005.png) | Still from Sintel, 1280x546 PNG | 862 KB |
| [`img006.png`](https://cdn.rendobar.com/examples/images-to-video/img006.png) | Still from Sintel, 1280x546 PNG | 1.0 MB |
| [`list.txt`](https://cdn.rendobar.com/examples/images-to-video/list.txt) | Concat list: six stills at 3, 1, 2, 1, 1 and 2 s | 192 B |
| [`list-plain.txt`](https://cdn.rendobar.com/examples/images-to-video/list-plain.txt) | The same list written the obvious way | 174 B |
| [`odd001.png`](https://cdn.rendobar.com/examples/images-to-video/odd001.png) | Three stills cropped to 1279x545 (odd001 to odd003) | 846 KB |
| [`odd002.png`](https://cdn.rendobar.com/examples/images-to-video/odd002.png) | Still cropped to 1279x545 | 1.1 MB |
| [`odd003.png`](https://cdn.rendobar.com/examples/images-to-video/odd003.png) | Still cropped to 1279x545 | 987 KB |
| [`music.m4a`](https://cdn.rendobar.com/examples/images-to-video/music.m4a) | 15 s of the film's soundtrack, AAC | 362 KB |

#### [MP4 to GIF](recipes/mp4-to-gif.md)

| File | What it is | Size |
|---|---|---|
| [`in.mp4`](https://cdn.rendobar.com/examples/mp4-to-gif/in.mp4) | 2 minutes of Sintel, 1280x546, 24 fps, H.264 | 36.7 MB |

#### [Extract a thumbnail](recipes/video-thumbnail.md)

| File | What it is | Size |
|---|---|---|
| [`in.mp4`](https://cdn.rendobar.com/examples/video-thumbnail/in.mp4) | 2 minutes of Sintel, 1280x546, 24 fps, timecode and frame number burned in | 29.9 MB |

#### [Extract frames](recipes/video-to-frames.md)

| File | What it is | Size |
|---|---|---|
| [`in.mp4`](https://cdn.rendobar.com/examples/video-to-frames/in.mp4) | 2 minutes of Sintel, 1280x546, 24 fps, timecode and frame number burned in, a keyframe every 10 s | 29.9 MB |

#### [Contact sheet](recipes/video-to-images-grid.md)

| File | What it is | Size |
|---|---|---|
| [`in.mp4`](https://cdn.rendobar.com/examples/video-to-images-grid/in.mp4) | 2 minutes of Sintel, 1280x546, 24 fps | 36.7 MB |
| [`Inter.ttf`](https://cdn.rendobar.com/examples/video-to-images-grid/Inter.ttf) | Inter, an open font (SIL OFL), for the timestamps | 877 KB |

### Audio

#### [Add audio to a video](recipes/add-audio-to-video.md)

| File | What it is | Size |
|---|---|---|
| [`in.mp4`](https://cdn.rendobar.com/examples/add-audio-to-video/in.mp4) | 30 s of Sintel, 1280x546, 24 fps, with its own soundtrack | 7.7 MB |
| [`audio.m4a`](https://cdn.rendobar.com/examples/add-audio-to-video/audio.m4a) | 40 s of Sintel's soundtrack from a later scene, AAC 48 kHz stereo | 655 KB |
| [`audio.wav`](https://cdn.rendobar.com/examples/add-audio-to-video/audio.wav) | 20 s of Sintel's soundtrack, 16-bit PCM WAV, 48 kHz stereo | 3.8 MB |
| [`audio.mp3`](https://cdn.rendobar.com/examples/add-audio-to-video/audio.mp3) | The same 20 s as audio.wav, MP3 at 192 kb/s | 482 KB |
| [`silent.mp4`](https://cdn.rendobar.com/examples/add-audio-to-video/silent.mp4) | in.mp4 with no audio track | 7.2 MB |

#### [Convert audio formats](recipes/convert-audio-format.md)

| File | What it is | Size |
|---|---|---|
| [`in.wav`](https://cdn.rendobar.com/examples/convert-audio-format/in.wav) | 60 s of the Sintel soundtrack, 16-bit PCM, 48 kHz stereo, 7 tags | 11.5 MB |
| [`in.flac`](https://cdn.rendobar.com/examples/convert-audio-format/in.flac) | The same 60 s as 16-bit FLAC, 7 tags and a 600x600 JPEG cover | 3.5 MB |
| [`in.m4a`](https://cdn.rendobar.com/examples/convert-audio-format/in.m4a) | The same 60 s as AAC at 165 kb/s, 7 tags | 1.3 MB |

#### [Extract audio](recipes/extract-audio.md)

| File | What it is | Size |
|---|---|---|
| [`in.mp4`](https://cdn.rendobar.com/examples/extract-audio/in.mp4) | 2 minutes of Sintel, 1280x546, AAC stereo 48 kHz at 165 kb/s | 22.6 MB |
| [`tracks.mkv`](https://cdn.rendobar.com/examples/extract-audio/tracks.mkv) | The first 60 s with two audio tracks: the stereo AAC and a mono AC-3 mix of it | 9.2 MB |

#### [Mix audio tracks](recipes/mix-audio.md)

| File | What it is | Size |
|---|---|---|
| [`in.mp4`](https://cdn.rendobar.com/examples/mix-audio/in.mp4) | 30 s of Sintel by the fire, 1280x546, with eight lines of dialogue over a quiet score | 3.8 MB |
| [`voice.m4a`](https://cdn.rendobar.com/examples/mix-audio/voice.m4a) | The audio track of in.mp4 on its own, -31.7 LUFS | 506 KB |
| [`music.m4a`](https://cdn.rendobar.com/examples/mix-audio/music.m4a) | 45 s of Sintel's soundtrack from a stretch with no dialogue: score and sound effects, -30.8 LUFS. The film has no separate music track. | 743 KB |

#### [Mute a section](recipes/mute-audio-section.md)

| File | What it is | Size |
|---|---|---|
| [`in.mp4`](https://cdn.rendobar.com/examples/mute-audio-section/in.mp4) | 40 s of Sintel dialogue, 1280x546, AAC stereo at 165 kb/s | 4.7 MB |

#### [Normalize audio](recipes/normalize-audio.md)

| File | What it is | Size |
|---|---|---|
| [`in.mp4`](https://cdn.rendobar.com/examples/normalize-audio/in.mp4) | 2 minutes of Sintel, 1280x546, film mix at -31.7 LUFS with 16.1 LU of range | 22.6 MB |

#### [Remove audio](recipes/remove-audio.md)

| File | What it is | Size |
|---|---|---|
| [`in.mp4`](https://cdn.rendobar.com/examples/remove-audio/in.mp4) | 60 s of Sintel, 1280x546, one AAC stereo track | 8.4 MB |
| [`in.mkv`](https://cdn.rendobar.com/examples/remove-audio/in.mkv) | The same 60 s with stereo AAC (default), a mono AC-3 track and English subtitles | 9.2 MB |

#### [Remove silence](recipes/remove-silence.md)

| File | What it is | Size |
|---|---|---|
| [`in.mp3`](https://cdn.rendobar.com/examples/remove-silence/in.mp3) | 37 s of Sintel dialogue with digital silence put in: 2.5 s before, 3 s in the middle, 3 s after. MP3, stereo, 48 kHz | 1.0 MB |
| [`in.mp4`](https://cdn.rendobar.com/examples/remove-silence/in.mp4) | 40 s of Sintel dialogue, 1280x546, AAC stereo at 165 kb/s. Its pauses hold fire and room tone, not digital silence | 4.7 MB |

### Inspect and clean up

#### [Check a video for errors](recipes/check-video-corruption.md)

| File | What it is | Size |
|---|---|---|
| [`in.mp4`](https://cdn.rendobar.com/examples/check-video-corruption/in.mp4) | 30 s of Sintel, 1280x546, 24 fps, H.264 and AAC, undamaged | 9.5 MB |
| [`truncated.mp4`](https://cdn.rendobar.com/examples/check-video-corruption/truncated.mp4) | The first half of in.mp4's bytes, like a download that stopped | 4.8 MB |
| [`damaged.mp4`](https://cdn.rendobar.com/examples/check-video-corruption/damaged.mp4) | in.mp4 with 4 KiB of zeros written into the keyframe at 0:08 | 9.5 MB |
| [`no-moov.mp4`](https://cdn.rendobar.com/examples/check-video-corruption/no-moov.mp4) | The same clip with its index (moov atom) at the end, cut in half | 4.8 MB |
| [`frag-cut.mp4`](https://cdn.rendobar.com/examples/check-video-corruption/frag-cut.mp4) | The same clip as fragmented MP4, cut in half | 4.8 MB |

#### [Extract subtitles](recipes/extract-subtitles.md)

| File | What it is | Size |
|---|---|---|
| [`in.mkv`](https://cdn.rendobar.com/examples/extract-subtitles/in.mkv) | 2 minutes of Sintel, 854x364, with three subtitle tracks: English SRT, a Spanish SRT test track we translated, English ASS with a styled font | 7.2 MB |
| [`in.mp4`](https://cdn.rendobar.com/examples/extract-subtitles/in.mp4) | The same 2 minutes with the English and Spanish cues as mov_text, the text subtitle format MP4 holds | 7.2 MB |
| [`subs.srt`](https://cdn.rendobar.com/examples/extract-subtitles/subs.srt) | The film's English subtitles for those 2 minutes, 13 cues, UTF-8 | 821 B |
| [`latin1.srt`](https://cdn.rendobar.com/examples/extract-subtitles/latin1.srt) | The Spanish test track saved as ISO-8859-1 (Latin-1), the way older subtitle files often are | 823 B |

#### [FFprobe video info](recipes/get-video-info.md)

| File | What it is | Size |
|---|---|---|
| [`in.mp4`](https://cdn.rendobar.com/examples/get-video-info/in.mp4) | 60 s of Sintel, 1280x546, 24 fps, H.264 and AAC | 17.6 MB |
| [`in.mkv`](https://cdn.rendobar.com/examples/get-video-info/in.mkv) | The same streams in a Matroska file | 17.6 MB |
| [`phone.mp4`](https://cdn.rendobar.com/examples/get-video-info/phone.mp4) | 5 s stored as 1280x720 with a 90 degree rotation, like a phone video | 2.9 MB |

#### [Make FFmpeg quieter](recipes/quiet-ffmpeg-output.md)

| File | What it is | Size |
|---|---|---|
| [`in.mp4`](https://cdn.rendobar.com/examples/crop-video/in.mp4) | 10 s of Sintel, 1280x546, 24 fps, H.264 and AAC | 3.1 MB |

#### [Remove duplicate frames](recipes/remove-duplicate-frames.md)

| File | What it is | Size |
|---|---|---|
| [`in.mp4`](https://cdn.rendobar.com/examples/remove-duplicate-frames/in.mp4) | 12 s of Sintel, 1280x546, 60 fps made by repeating 24 fps frames, a 2 s freeze at 5 s, frame numbers drawn on | 6.4 MB |
| [`clean.mp4`](https://cdn.rendobar.com/examples/remove-duplicate-frames/clean.mp4) | 10 s of Sintel at its own 24 fps, no repeated frames | 6.1 MB |

#### [Strip metadata](recipes/strip-metadata.md)

| File | What it is | Size |
|---|---|---|
| [`in.mp4`](https://cdn.rendobar.com/examples/strip-metadata/in.mp4) | 30 s of Sintel, 1280x546, with a title, artist, comment, date, GPS location and three chapters | 3.3 MB |
| [`chapters.txt`](https://cdn.rendobar.com/examples/strip-metadata/chapters.txt) | Three named chapters in FFmpeg's metadata file format | 203 B |
| [`cover.jpg`](https://cdn.rendobar.com/examples/strip-metadata/cover.jpg) | A 600x600 JPEG still of the baby dragon | 52 KB |
| [`song.mp3`](https://cdn.rendobar.com/examples/strip-metadata/song.mp3) | 30 s of MP3 with ID3 title, artist, album and that cover embedded | 533 KB |

## Credits and license

The footage and audio are from [Sintel](https://durian.blender.org/), © Blender Foundation, licensed [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). You may use and change these files for any purpose if you keep that credit. `Inter.ttf` is [Inter](https://rsms.me/inter/) under the SIL Open Font License. The logo files show the Rendobar mark.

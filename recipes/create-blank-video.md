# Create a blank video with FFmpeg

Use `-f lavfi -i color=c=black:s=1920x1080:r=30` for the picture, `-f lavfi -i anullsrc` for silent audio and `-t` for the length. To join the black to a video, draw it over that video instead, so the size, frame rate and audio format match. Every command below was run and its output measured.

Measured 2026-11-16. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### Black: Create a black video with silent audio <a id="task-black"></a>

Black with silent audio at any size, frame rate and length you type.

```sh
ffmpeg -f lavfi -i color=c=black:s=1920x1080:r=30 -f lavfi -i anullsrc=r=48000:cl=stereo -t 10 -c:v libx264 -c:a aac out.mp4
```

**Result:** 10.0 s of black at 1920x1080 and 30 fps, 300 frames, with a silent stereo AAC track that measures -91 dB, the floor of the meter. `-t 10` ends both sources. _(re-encode, 636 ms, 38 KB, 10 s long)_

- Video: 1920x1080, 30 fps, 300 frames
- Audio: Silent stereo AAC, 48 kHz

### Matching: Create black that matches another video <a id="task-match"></a>

Black that joins another video, with its size, frame rate and audio format.

```sh
ffmpeg -i in.mp4 -t 5 -vf "drawbox=c=black:t=fill" -af "volume=0" out.mp4
```

**Result:** 5.0 s of black at in.mp4's 1280x546 and 24 fps, 120 frames, with 48 kHz stereo silence. Joined after in.mp4 with the concat demuxer and `-c copy`, it played on to 15.0 s with picture and sound in step. _(re-encode, 413 ms, 11 KB, 5 s long)_

- Matches: 1280x546, 24 fps, 48 kHz stereo
- Joined with -c copy: 15.0 s, in step

## Variants

### Make a solid colour video <a id="task-color"></a>

```sh
ffmpeg -f lavfi -i color=c=0x10b981:s=1280x720:r=30:d=5 -c:v libx264 out.mp4
```

**Result:** 5.0 s of solid green at 1280x720, 150 frames. `c` takes a name like `black` or a hex value. `d` sets the length, so no `-t` is needed. _(re-encode, 216 ms, 10 KB, 5 s long)_

### Add a silent audio track to a video <a id="task-silent-track"></a>

```sh
ffmpeg -i mute.mp4 -f lavfi -i anullsrc=r=48000:cl=stereo -c:v copy -c:a aac -shortest out.mp4
```

**Result:** The video is copied untouched and a silent stereo track is added. `-shortest` ended the file with the video: 10.0 s of video, 9.984 s of audio. _(re-encode, 100 ms, 3.9 MB, 10 s long)_

### Create a silent MP3 <a id="task-silent-mp3"></a>

```sh
ffmpeg -f lavfi -i anullsrc=r=44100:cl=mono -t 10 -c:a libmp3lame -b:a 32k out.mp3
```

**Result:** 10.0 s of mono silence at 32 kb/s, 40,350 bytes. Change `-t` for the length and `cl=stereo` for two channels. _(re-encode, 79 ms, 40 KB, 10 s long)_

### Make a test pattern video <a id="task-test-pattern"></a>

```sh
ffmpeg -f lavfi -i testsrc2=s=1280x720:r=30:d=10 -c:v libx264 out.mp4
```

**Result:** 300 frames of moving bars with the time and frame number drawn in a corner. testsrc2 comes out as yuv420p, so it plays without `-pix_fmt`. _(re-encode, 701 ms, 3.9 MB, 10 s long)_

### Make colour bars with a 1 kHz tone <a id="task-bars-tone"></a>

```sh
ffmpeg -f lavfi -i smptehdbars=s=1920x1080:r=30:d=10 -f lavfi -i sine=f=1000:r=48000:d=10 -c:v libx264 -c:a aac out.mp4
```

**Result:** 10.0 s of HD colour bars and a 1 kHz tone. The tone is mono and peaks at -13.2 dB. _(re-encode, 620 ms, 128 KB, 10 s long)_

### Make a title card with text <a id="task-title-card"></a>

```sh
ffmpeg -f lavfi -i color=c=black:s=1920x1080:r=30:d=5 -f lavfi -i anullsrc=r=48000:cl=stereo -vf "drawtext=fontfile=Inter.ttf:text='Chapter 1':fontsize=120:fontcolor=white:x=(w-tw)/2:y=(h-th)/2" -t 5 -c:v libx264 -c:a aac out.mp4
```

**Result:** "Chapter 1" in 120 px white Inter, centered on black, 5.0 s with a silent stereo track. The font is a file next to the command, so it renders the same on any machine. _(re-encode, 399 ms, 25 KB, 5 s long)_

### Add black seconds before a video <a id="task-lead-in"></a>

```sh
ffmpeg -i in.mp4 -vf "tpad=start_duration=2:color=black" -af "adelay=2s:all=1" -c:v libx264 -crf 20 -c:a aac out.mp4
```

**Result:** 2 s of black, then the 10 s clip: 12.0 s. The first 48 frames are black and the audio is silent until 2.0 s, then both start together. _(re-encode, 959 ms, 3.9 MB, 12 s long)_

### Make TV static <a id="task-noise"></a>

```sh
ffmpeg -f lavfi -i nullsrc=s=1280x720:r=30:d=5 -f lavfi -i anoisesrc=r=48000:a=0.1:d=5 -vf "geq=random(1)*255:128:128" -c:v libx264 -c:a aac out.mp4
```

**Result:** 5.0 s of grey static with white noise. Random pixels do not compress: 52.4 MB, 5,517 times the size of the 5 s green clip at the same size. _(re-encode, 2.8 s, 52.4 MB, 5 s long)_

## Gotchas

### Why won't my FFmpeg test pattern video play? <a id="pix-fmt"></a>

You probably used `testsrc`. On FFmpeg 8.0 it still comes out in 4:4:4 colour, and libx264 keeps it, so the file needs a decoder for the High 4:4:4 profile:

```sh
ffmpeg -f lavfi -i testsrc=s=1280x720:r=30:d=5 out.mp4
```

**Result:** ffprobe reports `yuv444p` and profile `High 4:4:4 Predictive`.

Add `-pix_fmt yuv420p`, or use `testsrc2`. `testsrc2`, `color`, `smptehdbars` and `nullsrc` with `geq` all came out as yuv420p and profile High with no flag, which is why the commands above leave it out.

### Why does my command never finish? <a id="never-ends"></a>

A lavfi source has no end unless you give it one. Add silent audio without `-shortest` or `-t` and FFmpeg keeps writing silence after the video stops:

```sh
ffmpeg -i mute.mp4 -f lavfi -i anullsrc=r=48000:cl=stereo -c:v copy -c:a aac out.mp4
```

**Result:** We stopped it with `q` after a few seconds. The file held 10.0 s of video and 895.9 s of silent audio.

Give every source an end: `d=` on the source, `-t` on the output, or `-shortest` to stop with the shortest stream. With `-shortest` the same command ended at 10.0 s.

### Why does my black clip break concat? <a id="concat"></a>

Joining with `-c copy` only works when the clips match: size, frame rate, timebase, audio rate and channels. The first answer's 1920x1080, 30 fps black clip, joined after the 1280x546, 24 fps in.mp4 with a list.txt that names both:

```sh
ffmpeg -f concat -i list.txt -c copy out.mp4
```

**Result:** 25.0 s of video against 20.0 s of audio, and the frames switch to 1920x1080 halfway through a file whose header says 1280x546.

Make the black from the video itself, as in the second answer. `drawbox` keeps every property of in.mp4 and `volume=0` keeps its audio format. That clip joined with `-c copy` and ran 15.0 s with picture and sound in step.

## Inputs

Public files, no account needed. Download them into one folder and run the commands there.

- [`in.mp4`](https://cdn.rendobar.com/examples/create-blank-video/in.mp4): 10 seconds of Sintel, 1280x546, 24 fps, AAC 48 kHz stereo.
- [`mute.mp4`](https://cdn.rendobar.com/examples/create-blank-video/mute.mp4): The same 10 seconds with no audio track.
- [`Inter.ttf`](https://cdn.rendobar.com/examples/create-blank-video/Inter.ttf): Inter, an open-licence font for the title card.

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/create-blank-video/in.mp4 \
  -o mute.mp4 https://cdn.rendobar.com/examples/create-blank-video/mute.mp4 \
  -o Inter.ttf https://cdn.rendobar.com/examples/create-blank-video/Inter.ttf
```

## See the output

The pictures of each output are on the full page: [https://rendobar.com/ffmpeg/recipes/create-blank-video/](https://rendobar.com/ffmpeg/recipes/create-blank-video/)

## Related

- [Merge and concatenate videos with FFmpeg](concat-videos.md)
- [Add text to a video with FFmpeg](add-text-to-video.md)
- [Remove audio from a video with FFmpeg](remove-audio.md)
- [Turn an image and audio into a video with FFmpeg](image-to-video.md)
- [Fade video in and out with FFmpeg](fade-in-out.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0.

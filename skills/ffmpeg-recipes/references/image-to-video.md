# Turn an image and audio into a video with FFmpeg

Loop the image with `-loop 1`, add the audio as a second input and stop at the end of the audio with `-shortest`. Add `-pix_fmt yuv420p` so players can decode it. If you re-encode the audio, send both streams through one `-filter_complex`, or the picture runs on past the sound.

Measured 2026-11-15. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### Fast: Turn an image and an MP3 into an MP4, fast <a id="task-fast"></a>

Keeps the audio as it is. The MP3 goes into the MP4 untouched.

```sh
ffmpeg -loop 1 -i cover.jpg -i audio.mp3 -c:v libx264 -tune stillimage -pix_fmt yuv420p -c:a copy -shortest out.mp4
```

**Result:** 60.00 s, 1500 frames at 25 fps. Picture and sound end together. The MP3 audio is copied as it was. _(re-encode, 3.7 s, 2.2 MB, 60 s long)_

- Length: 60.00 s, same as the audio
- Audio: MP3, copied

### AAC: Turn an image and audio into an MP4 with AAC sound <a id="task-aac"></a>

Re-encodes the sound to AAC, the audio most players expect in an MP4, and still ends on time.

```sh
ffmpeg -loop 1 -i cover.jpg -i audio.mp3 -filter_complex "[0:v]format=yuv420p[v];[1:a]anull[a]" -map "[v]" -map "[a]" -c:v libx264 -tune stillimage -c:a aac -b:a 192k -shortest out.mp4
```

**Result:** 60.00 s of picture and 60.00 s of AAC sound. Routing both streams through one filter graph makes `-shortest` stop on time. _(re-encode, 3.6 s, 2.8 MB, 60 s long)_

- Length: 60.00 s, same as the audio
- Audio: AAC 192k

## Variants

### Make a video from one image for 10 seconds <a id="task-duration"></a>

```sh
ffmpeg -loop 1 -i cover.jpg -t 10 -c:v libx264 -tune stillimage -pix_fmt yuv420p out.mp4
```

**Result:** 10.00 s, 250 frames at 25 fps, no sound. With no audio to end on, `-t` sets the length. _(re-encode, 691 ms, 215 KB, 10 s long)_

### Make the file smaller with 1 frame per second <a id="task-one-fps"></a>

```sh
ffmpeg -loop 1 -framerate 1 -i cover.jpg -i audio.mp3 -filter_complex "[0:v]format=yuv420p[v];[1:a]anull[a]" -map "[v]" -map "[a]" -c:v libx264 -tune stillimage -c:a aac -b:a 192k -shortest out.mp4
```

**Result:** 60.00 s with 60 frames instead of 1500. 1.97 MB against 2.77 MB at 25 fps, with the same sound. _(re-encode, 1.3 s, 2.0 MB, 60 s long)_

### Fit a square image into a 1920x1080 video <a id="task-fit-1080"></a>

```sh
ffmpeg -loop 1 -i art.png -i audio.mp3 -filter_complex "[0:v]scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,boxblur=20[bg];[0:v]scale=-2:1080[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2,format=yuv420p[v];[1:a]anull[a]" -map "[v]" -map "[a]" -c:v libx264 -tune stillimage -c:a aac -b:a 192k -shortest out.mp4
```

**Result:** 1920x1080, 60.00 s. The square sits in the middle at 1080x1080 over a blurred copy of itself. The scaling also fixes the odd 999 size. _(re-encode, 16.7 s, 3.8 MB, 60 s long)_

### Add a moving waveform of the audio <a id="task-audiogram"></a>

```sh
ffmpeg -loop 1 -i cover.jpg -i audio.mp3 -filter_complex "[1:a]asplit[a][w];[w]showwaves=s=1280x200:mode=cline:scale=sqrt:colors=0x10b981[wave];[0:v][wave]overlay=0:H-h,format=yuv420p[v]" -map "[v]" -map "[a]" -c:v libx264 -c:a aac -b:a 192k -shortest out.mp4
```

**Result:** 60.00 s with a 200 px waveform across the bottom. `asplit` sends the audio both to the waveform and to the output. _(re-encode, 5.5 s, 18.7 MB, 60 s long)_

### Use an image with odd width or height <a id="task-odd-size"></a>

```sh
ffmpeg -loop 1 -i art.png -i audio.mp3 -vf "scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p" -c:v libx264 -tune stillimage -c:a copy -shortest out.mp4
```

**Result:** 998x998, 60.00 s. The scale rounds each side down to an even number, which 4:2:0 video needs. _(re-encode, 4.8 s, 2.7 MB, 60 s long)_

## Gotchas

### Why is my video longer than the audio with -shortest? <a id="longer"></a>

The command most answers give re-encodes the audio and ends a little late:

```sh
ffmpeg -loop 1 -i cover.jpg -i audio.mp3 -c:v libx264 -tune stillimage -pix_fmt yuv420p -c:a aac -b:a 192k -shortest out.mp4
```

**Result:** 60.00 s of audio and 61.96 to 62.44 s of picture over four runs. The overshoot changed from run to run. With `-framerate 1` on the image it wrote 134 s of picture.

`-shortest` stops when the audio ends, but by then the video encoder already holds frames it has not written, and they still go into the file. The fix older answers give no longer runs:

```sh
ffmpeg -loop 1 -i cover.jpg -i audio.mp3 -c:v libx264 -tune stillimage -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -fflags +shortest -max_interleave_delta 100M out.mp4
```

**Result:** Fails on FFmpeg 8.0 with `Unable to parse option value "shortest"` and writes nothing.

- **Copy the audio** with `-c:a copy`, as in the Fast answer. It ended at 60.00 s.
- **Send both streams through one `-filter_complex`**, as in the AAC answer. `anull` passes the audio through unchanged. It ended at 60.00 s, byte for byte the same file as cutting with `-t 60`.

### How do I fix "width not divisible by 2"? <a id="divisible"></a>

`-pix_fmt yuv420p` stores colour at half the width and half the height, so both sides must be even. The 999x999 PNG fails at once:

```sh
ffmpeg -loop 1 -i art.png -i audio.mp3 -c:v libx264 -tune stillimage -pix_fmt yuv420p -c:a copy -shortest out.mp4
```

**Result:** `width not divisible by 2 (999x999)`, then `Conversion failed!`. No file.

Round each side to an even number with `scale=trunc(iw/2)*2:trunc(ih/2)*2`, as in the odd-size task. It gave 998x998. Scaling to a fixed size such as 1920x1080 fixes it too.

### Why add -pix_fmt yuv420p? <a id="pix-fmt"></a>

Without it, libx264 keeps as much colour as the image has. From an RGB PNG that is full 4:4:4:

```sh
ffmpeg -loop 1 -i art.png -i audio.mp3 -c:v libx264 -c:a copy -shortest out.mp4
```

**Result:** It runs, even at 999x999, and writes `yuv444p` in profile `High 4:4:4 Predictive`.

That profile is outside what most browsers and phones decode, so the file can play as sound only or not at all. With `yuv420p` the same image came out in profile `High`. From cover.jpg, a 4:2:0 JPEG, the output reads `yuvj420p`: the same 4:2:0 layout, flagged as full range.

### Does -tune stillimage make the file smaller? <a id="stillimage"></a>

Not here. It tunes the encoder for detail in a picture that does not move. With the AAC answer's command, `-tune stillimage` gave 2.77 MB and the same command without it gave 2.63 MB, with the same 192k sound.

To make the file smaller, lower the frame rate. `-framerate 1` on the image input cut the file to 1.97 MB, since the encoder has 60 frames to write instead of 1500.

[What each x264 -tune value costs](https://rendobar.com/blog/ffmpeg-tune-presets-measured/) finds the same on moving footage, where `stillimage` added 24% to the file at CRF 23.

## Inputs

Public files, no account needed. Download them into one folder and run the commands there.

- [`cover.jpg`](https://cdn.rendobar.com/examples/image-to-video/cover.jpg): A 1280x720 frame of Sintel, JPEG.
- [`art.png`](https://cdn.rendobar.com/examples/image-to-video/art.png): A 999x999 square PNG of the same frame, odd-sized on purpose.
- [`audio.mp3`](https://cdn.rendobar.com/examples/image-to-video/audio.mp3): 60 s of dialogue from Sintel, MP3 128k.

```sh
curl --create-dirs \
  -o cover.jpg https://cdn.rendobar.com/examples/image-to-video/cover.jpg \
  -o art.png https://cdn.rendobar.com/examples/image-to-video/art.png \
  -o audio.mp3 https://cdn.rendobar.com/examples/image-to-video/audio.mp3
```

## See the output

The pictures of each output are on the full page: [https://rendobar.com/ffmpeg/recipes/image-to-video/](https://rendobar.com/ffmpeg/recipes/image-to-video/)

## Related

- [Make a video from images with FFmpeg](images-to-video.md)
- [Add audio to a video with FFmpeg](add-audio-to-video.md)
- [Resize a video with FFmpeg](resize-video.md)
- [Encode H.264 and H.265 with FFmpeg](encode-h264.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0. Stills and audio taken from the film by us.

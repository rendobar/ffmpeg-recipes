# Mute part of a video with FFmpeg

Set `volume=0` with an `enable` range in seconds, `between(t,17,19.5)`, and copy the video with `-c:v copy`. Only the audio is re-encoded. On the test clip the silence ran from 17.019 to 19.520 s and the picture stayed byte-identical.

Measured 2026-11-15. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### Mute: Mute 17 to 19.5 seconds <a id="task-mute"></a>

Silences one range and leaves the rest of the sound and all of the picture as they were.

```sh
ffmpeg -i in.mp4 -af "volume=enable='between(t,17,19.5)':volume=0" -c:v copy out.mp4
```

**Result:** Silent from 17.019 to 19.520 s, untouched everywhere else. The video stream is identical to the input's. _(re-encode, 752 ms, 4.5 MB, 40 s long)_

- Silent: 17.019 to 19.520 s
- Video: Copied, same md5

## Variants

### Mute several sections <a id="task-several"></a>

```sh
ffmpeg -i in.mp4 -af "volume=enable='between(t,17,19.5)+between(t,25.4,27)':volume=0" -c:v copy out.mp4
```

**Result:** Silent from 17.019 to 19.520 and from 25.409 to 27.007 s. `+` means or. Add as many ranges as you need. _(re-encode, 721 ms, 4.4 MB, 40 s long)_

### Lower the volume of a section instead of muting it <a id="task-lower"></a>

```sh
ffmpeg -i in.mp4 -af "volume=enable='between(t,17,19.5)':volume=0.2" -c:v copy out.mp4
```

**Result:** The range plays at a fifth of its level: -47.2 dB RMS against -33.1 dB in the input. _(re-encode, 782 ms, 4.5 MB, 40 s long)_

### Mute from a time to the end <a id="task-to-end"></a>

```sh
ffmpeg -i in.mp4 -af "volume=enable='gte(t,30)':volume=0" -c:v copy out.mp4
```

**Result:** Silent from 30.018 s to the end. `gte` means greater than or equal, so you never need the duration. _(re-encode, 638 ms, 4.3 MB, 40 s long)_

### Mute the first 5 seconds <a id="task-first"></a>

```sh
ffmpeg -i in.mp4 -af "volume=enable='lt(t,5)':volume=0" -c:v copy out.mp4
```

**Result:** Silent from 0 to 5.013 s, sound from there on. _(re-encode, 687 ms, 4.4 MB, 40 s long)_

### Mute a section and keep the audio quality <a id="task-bitrate"></a>

```sh
ffmpeg -i in.mp4 -af "volume=enable='between(t,17,19.5)':volume=0" -c:v copy -c:a aac -b:a 192k out.mp4
```

**Result:** AAC at 185.6 kb/s, above the 165 kb/s source. Without `-b:a` the re-encode came out at 124.7 kb/s. _(re-encode, 844 ms, 4.8 MB, 40 s long)_

### Bleep a section instead of muting it <a id="task-bleep"></a>

```sh
ffmpeg -i in.mp4 -f lavfi -i sine=f=1000:r=48000 -filter_complex "[0:a]volume=enable='between(t,17,19.5)':volume=0[a];[1:a]volume=enable='not(between(t,17,19.5))':volume=0[b];[a][b]amix=inputs=2:duration=first:normalize=0[out]" -map 0:v -map "[out]" -c:v copy out.mp4
```

**Result:** A 1 kHz tone over 17 to 19.5 s, peak -21.1 dB. The tone is muted everywhere else, and `normalize=0` keeps the dialogue at its level. Without it, `amix` lowered everything by 6 dB. _(re-encode, 767 ms, 4.5 MB, 40 s long)_

## Gotchas

### Can I mute a section without re-encoding? <a id="reencode"></a>

The video, yes. The audio, no. A filter has to decode the sound to change it, so the audio is always re-encoded, and `-c:v copy` keeps the picture out of it.

On the test clip the video stream came out with the same md5 as the input. The audio dropped from 165 kb/s to 124.7 kb/s, what the AAC encoder gives when no bitrate is set. Add `-c:a aac -b:a 192k` to stay above the source.

### Why do I get "Error parsing filterchain"? <a id="parse-error"></a>

Two usual causes. The first is a comma inside `between()` with no single quotes around it. FFmpeg reads that comma as the end of the filter:

```sh
ffmpeg -i in.mp4 -af "volume=enable=between(t,17,19.5):volume=0" -c:v copy out.mp4
```

**Result:** `No option name near '0'`, then `Error parsing filterchain`. No file written.

The second is a time written as minutes and seconds. The expression only knows numbers:

```sh
ffmpeg -i in.mp4 -af "volume=enable='between(t,0:17,0:19.5)':volume=0" -c:v copy out.mp4
```

**Result:** `Error parsing filterchain`. Write 17, or `1*60+17` for 1:17.

Keep double quotes around the whole filter and single quotes around the expression, as in every command on this page.

### How exact is the muted range? <a id="exact"></a>

To the audio frame. The filter checks `t` once per frame, at the frame's start, and the frames in this file are 1,024 samples, 21.3 ms at 48 kHz. A frame that starts inside the range is muted whole.

```sh
ffmpeg -i in.mp4 -vn -af "volume=enable='between(t,17,19.5)':volume=0" out.wav
```

**Result:** Silent from 17.003 to 19.520 s, two frame edges. In the AAC version the silence starts at 17.019 s, because the encoder blends across the edge.

To check your own output, list its silences:

```sh
ffmpeg -i out.mp4 -vn -af silencedetect=n=-80dB:d=0.3 -f null -
```

**Result:** On the muted MP4: `silence_start: 17.018687`, `silence_end: 19.519938`.

## Inputs

Public files, no account needed. Download them into one folder and run the commands there.

- [`in.mp4`](https://cdn.rendobar.com/examples/mute-audio-section/in.mp4): 40 s of Sintel dialogue, 1280x546, AAC stereo at 165 kb/s.

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/mute-audio-section/in.mp4
```

## See the output

The pictures of each output are on the full page: [https://rendobar.com/ffmpeg/recipes/mute-audio-section/](https://rendobar.com/ffmpeg/recipes/mute-audio-section/)

## Related

- [Remove audio from a video with FFmpeg](remove-audio.md)
- [Normalize audio loudness with FFmpeg](normalize-audio.md)
- [Mix two audio tracks with FFmpeg](mix-audio.md)
- [Trim a video with FFmpeg](trim-video.md)
- [Remove silence from audio and video with FFmpeg](remove-silence.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0.

# Normalize audio loudness with FFmpeg

Run `loudnorm` with a target, add `-ar 48000`, and keep the picture with `-c:v copy`. For a result closer to the target, measure first and feed the numbers into a second pass. On this quiet film mix (-31.7 LUFS) one pass reached -18.1 LUFS and two passes -16.7, both measured on the output file.

Measured 2026-11-15. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### One pass: Normalize to -16 LUFS in one pass <a id="task-one-pass"></a>

One command, nothing to measure first. Lands short of the target on audio with a wide range.

```sh
ffmpeg -i in.mp4 -c:v copy -af loudnorm=I=-16:TP=-1.5:LRA=11 -ar 48000 -c:a aac -b:a 192k out.mp4
```

**Result:** -18.1 LUFS, loudness range 8.6 LU, true peak -1.2 dBTP. 2 LU short of the target. _(re-encode, 2.5 s, 23.1 MB, 120 s long)_

- Loudness: -18.1 LUFS, from -31.7
- True peak: -1.2 dBTP

### Two pass: Normalize to -16 LUFS in two passes <a id="task-two-pass"></a>

Measure, then normalize with the measured values. The closest to -16 of any loudnorm run here.

```sh
ffmpeg -i in.mp4 -c:v copy -af loudnorm=I=-16:TP=-1.5:LRA=11:measured_I=-31.89:measured_TP=-7.19:measured_LRA=16.20:measured_thresh=-43.77:offset=2.05:linear=true -ar 48000 -c:a aac -b:a 192k out.mp4
```

**Result:** -16.7 LUFS, loudness range 7.8 LU, true peak -1.0 dBTP. The measured values come from the pass-1 command below. _(re-encode, 6.6 s, 23.0 MB, 120 s long)_

- Loudness: -16.7 LUFS, target -16
- True peak: -1.0 dBTP

## Variants

### Measure loudness <a id="task-measure"></a>

```sh
ffmpeg -i in.mp4 -vn -af ebur128=peak=true -f null -
```

**Result:** Prints integrated loudness -31.7 LUFS, range 16.1 LU, true peak -7.2 dBFS. Writes no file. _(read-only, 356 ms)_

### Get the values for pass 2 <a id="task-pass-1"></a>

```sh
ffmpeg -i in.mp4 -vn -af loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json -f null -
```

**Result:** JSON with `input_i` -31.89, `input_tp` -7.19, `input_lra` 16.20, `input_thresh` -43.77 and `target_offset` 2.05. These go into pass 2 as `measured_I`, `measured_TP`, `measured_LRA`, `measured_thresh` and `offset`. _(read-only, 2.2 s)_

### Normalize to -14 LUFS <a id="task-minus-14"></a>

```sh
ffmpeg -i in.mp4 -c:v copy -af loudnorm=I=-14:TP=-1:LRA=11 -ar 48000 -c:a aac -b:a 192k out.mp4
```

**Result:** -16.5 LUFS, true peak -0.7 dBTP. One pass falls 2.5 LU short here too. _(re-encode, 2.5 s, 23.0 MB, 120 s long)_

### Hit the target by allowing less range <a id="task-tight"></a>

```sh
ffmpeg -i in.mp4 -c:v copy -af loudnorm=I=-16:TP=-1.5:LRA=7:measured_I=-31.89:measured_TP=-7.19:measured_LRA=16.20:measured_thresh=-43.77:offset=2.05:linear=true -ar 48000 -c:a aac -b:a 192k out.mp4
```

**Result:** -16.3 LUFS, range 6.6 LU. Closest to -16 on this page, at the cost of more compression. _(re-encode, 2.7 s, 23.0 MB, 120 s long)_

### Even out the volume with dynaudnorm <a id="task-dynaudnorm"></a>

```sh
ffmpeg -i in.mp4 -c:v copy -af dynaudnorm -c:a aac -b:a 192k out.mp4
```

**Result:** -19.8 LUFS, range 16.7 LU, true peak -0.6 dBTP. Louder, with no target to aim at. _(re-encode, 1.9 s, 23.0 MB, 120 s long)_

### Find the peak level <a id="task-volumedetect"></a>

```sh
ffmpeg -i in.mp4 -vn -af volumedetect -f null -
```

**Result:** `max_volume: -7.3 dB`, `mean_volume: -37.0 dB`. The highest sample sits 7.3 dB below full scale. _(read-only, 138 ms)_

### Raise the volume by a fixed amount <a id="task-volume"></a>

```sh
ffmpeg -i in.mp4 -c:v copy -af volume=6dB -c:a aac -b:a 192k out.mp4
```

**Result:** -25.8 LUFS, true peak -1.3 dBTP. Every sample 6 dB up, the range unchanged at 16.1 LU. _(re-encode, 1.9 s, 23.0 MB, 120 s long)_

## Gotchas

### Why is my normalized file 96 kHz? <a id="96khz"></a>

`loudnorm` outputs 192 kHz audio. Without `-ar`, FFmpeg hands that to the encoder, and AAC takes the highest rate it supports.

```sh
ffmpeg -i in.mp4 -c:v copy -af loudnorm=I=-16:TP=-1.5:LRA=11 out.mp4
```

**Result:** AAC at 96,000 Hz, and a true peak of -0.1 dBTP against the -1.5 asked for. The same command with `-ar 48000` gave 48,000 Hz and -1.2 dBTP.

Always add `-ar` with `loudnorm`. Use the input's rate, 48000 for this file.

### Why doesn't my file land on -16 LUFS? <a id="not-minus-16"></a>

On quiet audio with a wide range, `loudnorm` cannot apply one fixed gain. This mix needed +15.9 dB, which would have pushed its peaks past +8 dBTP. So it falls back to dynamic mode, compresses, and undershoots. Pass 2 says so in its summary:

```sh
ffmpeg -i in.mp4 -vn -af loudnorm=I=-16:TP=-1.5:LRA=11:measured_I=-31.89:measured_TP=-7.19:measured_LRA=16.20:measured_thresh=-43.77:offset=2.05:linear=true:print_format=summary -f null -
```

**Result:** `Normalization Type: Dynamic`, `Output Integrated: -16.7 LUFS`, even with `linear=true`.

In dynamic mode the measured values change nothing on their own. Only `offset` does. Pass 2 without `offset=2.05` produced a file byte-identical to the one-pass result, at -18.1 LUFS.

- **Copy `target_offset` from pass 1 into `offset`.** It moved this file from -18.1 to -16.7 LUFS.
- **Allow less range.** `LRA=7` reached -16.3 LUFS with 6.6 LU of range left.

### loudnorm, dynaudnorm or volume? <a id="which-filter"></a>

They do different jobs. On the same file:

- **loudnorm** aims at a LUFS target and limits peaks: -16.7 LUFS with two passes. Use it when a platform or spec names a loudness.
- **dynaudnorm** evens out level over time with no target: -19.8 LUFS, range kept at 16.7 LU.
- **volume** applies one fixed gain: +6 dB gave -25.8 LUFS. Run `volumedetect` first so the gain does not push the peak past 0 dB.

## Inputs

Public files, no account needed. Download them into one folder and run the commands there.

- [`in.mp4`](https://cdn.rendobar.com/examples/normalize-audio/in.mp4): 2 minutes of Sintel, 1280x546, film mix at -31.7 LUFS with 16.1 LU of range.

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/normalize-audio/in.mp4
```

## See the output

The pictures of each output are on the full page: [https://rendobar.com/ffmpeg/recipes/normalize-audio/](https://rendobar.com/ffmpeg/recipes/normalize-audio/)

## Related

- [Mix two audio tracks with FFmpeg](mix-audio.md)
- [Convert audio formats with FFmpeg](convert-audio-format.md)
- [Mute part of a video with FFmpeg](mute-audio-section.md)
- [Extract audio from a video with FFmpeg](extract-audio.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0.

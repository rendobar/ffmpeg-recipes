# Remove silence from audio and video with FFmpeg

For audio, use `silenceremove`: `start_periods=1` trims the silence at the start, `stop_periods=-1` shortens every pause after it, and `stop_duration` is how much of each pause stays. For a video, find the pauses with `silencedetect` and cut picture and sound together with `trim`, `atrim` and `concat`. Every command below ran on a 37 s voice track and a 40 s dialogue scene, and the results are what came out.

Measured 2026-11-16. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### Audio: Remove silence from an audio file <a id="task-audio"></a>

Trims the start and shortens every pause over 0.5 s to 0.5 s. One filter, for audio files.

```sh
ffmpeg -i in.mp3 -af "silenceremove=start_periods=1:start_threshold=-50dB:stop_periods=-1:stop_threshold=-50dB:stop_duration=0.5" out.mp3
```

**Result:** 37.0 s in, 29.51 s out. The 2.5 s of silence at the start is gone and the 3 s gaps in the middle and at the end are 0.52 s and 0.51 s long. The MP3 is re-encoded at the 128 kb/s default. _(re-encode, 380 ms, 473 KB, 29.51 s long)_

- Removed: 7.49 s of 37.0 s
- Gaps left: 0.52 s and 0.51 s

### Video: Remove the silent parts of a video <a id="task-video"></a>

Finds the pauses with silencedetect and cuts them from picture and sound together. Re-encodes.

```sh
ffmpeg -i in.mp4 -filter_complex "$(ffmpeg -nostats -i in.mp4 -af silencedetect=n=-35dB:d=1 -f null - 2>&1 | awk '/Duration/{split($2,h,":");D=h[1]*3600+h[2]*60+h[3]} /silence_start/{s=$NF} /silence_end/{if(s>p)K[n++]=p+0":"s;p=$5} END{if(D>p)K[n++]=p":"D;for(i=0;i<n;i++){printf "[0:v]trim=%s,setpts=PTS-STARTPTS[v%d];[0:a]atrim=%s,asetpts=PTS-STARTPTS[a%d];",K[i],i,K[i],i;c=c"[v"i"][a"i"]"}printf "%sconcat=n=%d:v=1:a=1[v][a]",c,n}')" -map "[v]" -map "[a]" out.mp4
```

**Result:** 40.0 s in, 26.70 s out. silencedetect found 9 pauses of 1 s or more under -35 dB, 13.34 s in all, and both streams lost them: the picture ends at 26.67 s and the sound at 26.70 s. _(re-encode, 2.4 s, 3.5 MB, 26.7 s long)_

- Pauses cut: 9, 13.34 s in all
- Picture, sound: 26.67 s, 26.70 s

## Variants

### Trim silence from the start and end <a id="task-ends"></a>

```sh
ffmpeg -i in.mp3 -af "silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse" out.mp3
```

**Result:** 31.48 s from 37.0 s: 2.50 s cut at the start and 3.01 s at the end, the 3 s gap in the middle untouched. `areverse` turns the end into a start so the same filter can trim it. _(re-encode, 1.3 s, 505 KB, 31.48 s long)_

### Trim silence from the start only <a id="task-start"></a>

```sh
ffmpeg -i in.mp3 -af "silenceremove=start_periods=1:start_threshold=-50dB" out.mp3
```

**Result:** 34.50 s: the first 2.50 s are gone and nothing after the first sound changes. Byte for byte the output of `silenceremove=1:0:-50dB`, the short form in the accepted Stack Overflow answer. _(re-encode, 374 ms, 553 KB, 34.5 s long)_

### Trim silence from the end only <a id="task-end"></a>

```sh
ffmpeg -i in.mp3 -af "areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse" out.mp3
```

**Result:** 33.99 s: the last 3.01 s are gone and the silence at the start stays. _(re-encode, 413 ms, 545 KB, 33.99 s long)_

### Trim the ends but keep half a second <a id="task-keep"></a>

```sh
ffmpeg -i in.mp3 -af "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.5,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.5,areverse" out.mp3
```

**Result:** 32.48 s, with 0.50 s of silence before the first word and 0.49 s after the last. `start_silence` is how much of the trimmed silence is kept. _(re-encode, 398 ms, 521 KB, 32.48 s long)_

### List the silent parts <a id="task-detect"></a>

```sh
ffmpeg -i in.mp4 -af silencedetect=n=-35dB:d=1 -f null -
```

**Result:** 9 pairs of `silence_start` and `silence_end` lines on stderr, the first from 3.156 to 4.846 s, 13.34 s of pauses in all. Nothing is written to disk. _(read-only, 246 ms)_

### Cut given pauses out of a video <a id="task-by-hand"></a>

```sh
ffmpeg -i in.mp4 -filter_complex "[0:v]trim=0:3.16,setpts=PTS-STARTPTS[v0];[0:a]atrim=0:3.16,asetpts=PTS-STARTPTS[a0];[0:v]trim=4.85:6.06,setpts=PTS-STARTPTS[v1];[0:a]atrim=4.85:6.06,asetpts=PTS-STARTPTS[a1];[0:v]trim=7.32,setpts=PTS-STARTPTS[v2];[0:a]atrim=7.32,asetpts=PTS-STARTPTS[a2];[v0][a0][v1][a1][v2][a2]concat=n=3:v=1:a=1[v][a]" -map "[v]" -map "[a]" out.mp4
```

**Result:** The first two pauses silencedetect listed, 3.16 to 4.85 s and 6.06 to 7.32 s, cut from both streams. 37.06 s left, picture and sound within 15 ms of each other. Keep the parts between the pauses, one trim pair each. _(re-encode, 2.5 s, 4.3 MB, 37.06 s long)_

### Split audio at every pause <a id="task-split"></a>

```sh
ffmpeg -i in.mp4 -vn -c:a copy -f segment -segment_times "$(ffmpeg -nostats -i in.mp4 -af silencedetect=n=-35dB:d=1 -f null - 2>&1 | awk '/silence_end/{printf "%s%.2f",c,$5-$8/2;c=","}')" -reset_timestamps 1 part_%02d.m4a
```

**Result:** 10 files, `part_00.m4a` to `part_09.m4a`, 2.26 to 7.55 s each and 40.02 s together. Each split falls in the middle of a pause, and the audio is copied, not re-encoded. _(stream copy, 339 ms, 867 KB, 40.02 s long)_

## Gotchas

### Why did silenceremove cut my file down to almost nothing? <a id="stop-periods"></a>

`stop_periods=1` does not mean trim the end. It means stop at the first silence and drop everything after it. The start-and-end command in the accepted Stack Overflow answer does that on FFmpeg 8.0:

```sh
ffmpeg -i in.mp3 -af silenceremove=1:0:-50dB:stop_periods=1:stop_duration=0:stop_threshold=-50dB out.mp3
```

**Result:** 0.41 s left of 37.0 s. With `stop_duration=0`, the first brief dip under -50 dB inside the first line counted as the end.

With `stop_duration=1` it stops at the first full second of silence instead, and that gave 17.41 s: everything after the gap in the middle was lost. To trim the end, reverse the audio, trim its start and reverse it back:

```sh
ffmpeg -i in.mp3 -af "silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse" out.mp3
```

**Result:** 31.48 s. Both ends trimmed, the middle gap kept.

### What dB threshold counts as silence? <a id="threshold"></a>

A level under your quietest words and over the noise in your pauses. Digital silence passes any threshold. A recorded pause does not: in the test scene the pauses carry fire and room tone that peaks at -36 to -38 dB, and the speech peaks at -14 to -18 dB.

`silencedetect` counts a stretch as silent only when every sample in it is under the level, so measure before you cut. This counts the pauses of 1 s or more at four levels:

```sh
for n in -50 -40 -35 -30; do ffmpeg -nostats -i in.mp4 -af silencedetect=n=${n}dB:d=1 -f null - 2>&1 | grep -c silence_end; done
```

**Result:** 0, 1, 9 and 11. The 9 pauses at -35 dB add up to 13.34 s. The 11 at -30 dB add up to 22.04 s, more than half the 40 s clip.

-50 dB, the level in the accepted Stack Overflow answer, found the three inserted silences in `in.mp3` and nothing at all in the film scene. Start there for clean voice tracks, and raise it toward the noise in your pauses for anything recorded in a room.

### Why is my video out of sync after removing silence? <a id="sync"></a>

`silenceremove` is an audio filter. Run it on a video and the sound gets shorter while the picture keeps every frame:

```sh
ffmpeg -i in.mp4 -af "silenceremove=start_periods=1:start_threshold=-35dB:stop_periods=-1:stop_threshold=-35dB:stop_duration=0.5" -c:v copy out.mp4
```

**Result:** Video 40.0 s, audio 17.80 s. After the first pause every line plays over the wrong picture.

The `select` and `aselect` pair that many guides show fails the other way on FFmpeg 8.0. `select` drops the video frames, but `aselect` let all 1,875 audio frames through, and did the same with `aselect=0`:

```sh
ffmpeg -i in.mp4 -vf "select='not(between(t,3.16,4.85))',setpts=N/FRAME_RATE/TB" -af "aselect='not(between(t,3.16,4.85))',asetpts=N/SR/TB" out.mp4
```

**Result:** Video 38.29 s, audio 40.0 s.

Cut both streams with `trim` and `atrim` and join them with `concat`, as the video commands on this page do. Each kept part gets a video trim and an audio trim with the same times, so the two cannot drift.

### Why is there still silence left after silenceremove? <a id="stop-duration"></a>

Because `stop_duration` is the length of pause that stays, not the shortest pause that goes. With `stop_periods=-1:stop_duration=1` each 3 s gap in the test file came out 1.02 s long. With `stop_duration=0.5` it came out 0.52 s.

Set it to 0 and the gaps go completely, along with more than you asked for:

```sh
ffmpeg -i in.mp3 -af "silenceremove=start_periods=1:start_threshold=-50dB:stop_periods=-1:stop_threshold=-50dB:stop_duration=0" out.mp3
```

**Result:** 23.32 s. The inserted silence adds up to 8.5 s, so 5.18 s more came out of the dialogue itself.

Keep a short pause, like the 0.5 s in the first command on this page, so the cuts never reach into the words.

## Inputs

Public files, no account needed. Download them into one folder and run the commands there.

- [`in.mp3`](https://cdn.rendobar.com/examples/remove-silence/in.mp3): 37 s of Sintel dialogue with digital silence put in: 2.5 s before, 3 s in the middle, 3 s after. MP3, stereo, 48 kHz.
- [`in.mp4`](https://cdn.rendobar.com/examples/remove-silence/in.mp4): 40 s of Sintel dialogue, 1280x546, AAC stereo at 165 kb/s. Its pauses hold fire and room tone, not digital silence.

```sh
curl --create-dirs \
  -o in.mp3 https://cdn.rendobar.com/examples/remove-silence/in.mp3 \
  -o in.mp4 https://cdn.rendobar.com/examples/remove-silence/in.mp4
```

## See the output

The pictures of each output are on the full page: [https://rendobar.com/ffmpeg/recipes/remove-silence/](https://rendobar.com/ffmpeg/recipes/remove-silence/)

## Related

- [Mute part of a video with FFmpeg](mute-audio-section.md)
- [Split a video into parts with FFmpeg](split-video.md)
- [Trim a video with FFmpeg](trim-video.md)
- [Normalize audio loudness with FFmpeg](normalize-audio.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0. Silence inserted by us in in.mp3.

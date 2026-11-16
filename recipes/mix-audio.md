# Mix two audio tracks with FFmpeg

Lower the music with `volume`, then mix it with the dialogue using `amix=inputs=2:duration=first:normalize=0`. `duration=first` ends the mix with the first input, and `normalize=0` stops amix from cutting every input's level. To dip the music only while someone talks, run it through `sidechaincompress` keyed by the dialogue before the mix.

Measured 2026-11-15. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### Simple: Put music under a video's dialogue <a id="task-simple"></a>

Music at one steady level under the whole video.

```sh
ffmpeg -i in.mp4 -i music.m4a -filter_complex "[1:a]volume=0.3[m];[0:a][m]amix=inputs=2:duration=first:normalize=0[a]" -map 0:v -map "[a]" -c:v copy -c:a aac out.mp4
```

**Result:** 30.0 s, the video's length. The dialogue keeps its level and the music sits under it at 0.3, about 10.5 dB down. _(re-encode, 570 ms, 3.8 MB, 30.02 s long)_

- Loudness: -31.8 LUFS, dialogue alone -31.7
- Length: 30.0 s, ends with the video

### Ducked: Lower the music only while someone speaks <a id="task-ducked"></a>

Music that stays up between lines and drops under speech, without editing levels by hand.

```sh
ffmpeg -i in.mp4 -i music.m4a -filter_complex "[0:a]asplit=2[voice][key];[1:a][key]sidechaincompress=threshold=0.005:ratio=10:attack=20:release=300[ducked];[voice][ducked]amix=inputs=2:duration=first:normalize=0[a]" -map 0:v -map "[a]" -c:v copy -c:a aac out.mp4
```

**Result:** The music stays within 2 dB of its own level between lines and drops while the dialogue track is loud. 30.0 s, video copied. _(re-encode, 541 ms, 3.8 MB, 30.02 s long)_

- Music under speech: 15.0 dB lower on average
- Music between lines: 2.0 dB lower

## Variants

### Mix two audio files into one <a id="task-two-files"></a>

```sh
ffmpeg -i voice.m4a -i music.m4a -filter_complex "[1:a]volume=0.3[m];[0:a][m]amix=inputs=2:duration=first:normalize=0" out.m4a
```

**Result:** One 30.0 s AAC file. A filter graph with one unlabelled output goes to the output file without `-map`. _(re-encode, 561 ms, 500 KB, 30.02 s long)_

### Mix and keep the longer track to its end <a id="task-longest"></a>

```sh
ffmpeg -i voice.m4a -i music.m4a -filter_complex "amix=inputs=2:duration=longest:normalize=0" out.m4a
```

**Result:** 45.0 s, the length of the music. After 0:30 only the music plays. _(re-encode, 785 ms, 744 KB, 45.01 s long)_

### Fade the music out at the end <a id="task-fade-out"></a>

```sh
ffmpeg -i in.mp4 -i music.m4a -filter_complex "[1:a]volume=0.3,afade=t=out:st=27:d=3[m];[0:a][m]amix=inputs=2:duration=first:normalize=0[a]" -map 0:v -map "[a]" -c:v copy -c:a aac out.mp4
```

**Result:** The music fades over the last 3 s, from 0:27 to 0:30. Its last half second measures -76.6 dB. _(re-encode, 584 ms, 3.8 MB, 30.02 s long)_

### Start the music 5 seconds in <a id="task-delay"></a>

```sh
ffmpeg -i in.mp4 -i music.m4a -filter_complex "[1:a]volume=0.3,adelay=5s:all=1[m];[0:a][m]amix=inputs=2:duration=first:normalize=0[a]" -map 0:v -map "[a]" -c:v copy -c:a aac out.mp4
```

**Result:** Dialogue only for the first 5 s, then the music comes in. `silencedetect` puts the end of the music's silence at exactly 5 s. _(re-encode, 557 ms, 3.8 MB, 30.02 s long)_

## Gotchas

### Why is my amix output quieter than the inputs? <a id="quieter"></a>

amix divides every input by the number of inputs unless you pass `normalize=0`. Mixing the dialogue with plain silence shows it with nothing else in the way:

```sh
ffmpeg -i voice.m4a -f lavfi -i anullsrc=r=48000:cl=stereo -filter_complex "amix=inputs=2:duration=first" out.m4a
```

**Result:** -37.8 LUFS against -31.7 for the dialogue alone. Two inputs, so each came out at half level: 6.1 dB down.

Pass `normalize=0` and set each level yourself with `volume`. Without any `volume`, both tracks at full level summed to -28.2 LUFS with a peak of -6.4 dB, louder than either input. Leave headroom when your sources are hotter than these.

### Why does the mixed video run past the end of the picture? <a id="too-long"></a>

amix runs until its longest input ends. With 45 s of music under a 30 s video:

```sh
ffmpeg -i in.mp4 -i music.m4a -filter_complex "[0:a][1:a]amix=inputs=2[a]" -map 0:v -map "[a]" -c:v copy -c:a aac out.mp4
```

**Result:** 45.0 s file. The picture ends at 0:30 and the music plays on for 15 s.

Put the video's audio first and add `duration=first`. Every command at the top of the page does.

### My ducking command made a 4-channel file. Why? <a id="amerge-ducking"></a>

A widely copied ducking answer ends with `amerge`, which does not mix. It stacks the channels of its inputs, so two stereo inputs become one 4-channel track:

```sh
ffmpeg -i music.m4a -i voice.m4a -filter_complex "[1:a]asplit=2[sc][mix];[0:a][sc]sidechaincompress=threshold=0.003:ratio=20[bg]; [bg][mix]amerge[final]" -map "[final]" out.m4a
```

**Result:** One audio stream with 4 channels, 29.78 s long, where you wanted a stereo mix.

Use `amix` to put the ducked music and the dialogue in the same two channels, as in the Ducked command above.

## Inputs

Public files, no account needed. Download them into one folder and run the commands there.

- [`in.mp4`](https://cdn.rendobar.com/examples/mix-audio/in.mp4): 30 s of Sintel by the fire, 1280x546, with eight lines of dialogue over a quiet score.
- [`voice.m4a`](https://cdn.rendobar.com/examples/mix-audio/voice.m4a): The audio track of in.mp4 on its own, -31.7 LUFS.
- [`music.m4a`](https://cdn.rendobar.com/examples/mix-audio/music.m4a): 45 s of Sintel's soundtrack from a stretch with no dialogue: score and sound effects, -30.8 LUFS. The film has no separate music track.

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/mix-audio/in.mp4 \
  -o voice.m4a https://cdn.rendobar.com/examples/mix-audio/voice.m4a \
  -o music.m4a https://cdn.rendobar.com/examples/mix-audio/music.m4a
```

## See the output

The pictures of each output are on the full page: [https://rendobar.com/ffmpeg/recipes/mix-audio/](https://rendobar.com/ffmpeg/recipes/mix-audio/)

## Related

- [Add audio to a video with FFmpeg](add-audio-to-video.md)
- [Normalize audio loudness with FFmpeg](normalize-audio.md)
- [Fade video in and out with FFmpeg](fade-in-out.md)
- [Extract audio from a video with FFmpeg](extract-audio.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0. The music track is part of the film's own soundtrack.

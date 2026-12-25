# Add audio to a video with FFmpeg

Run `ffmpeg -i in.mp4 -i audio.m4a -map 0:v -map 1:a -c copy -shortest out.mp4`. It keeps the video of the first file, replaces its sound with the audio of the second and stops when the shorter of the two ends. Nothing is re-encoded. Without `-map`, and with a stereo track in both files, FFmpeg keeps the old soundtrack and ignores your new file.

Measured 2026-12-25. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### Fast: Replace the audio with an AAC or MP3 file <a id="task-replace"></a>

The new audio is AAC or MP3. Both streams are copied, so nothing changes in quality.

```sh
ffmpeg -i in.mp4 -i audio.m4a -map 0:v -map 1:a -c copy -shortest out.mp4
```

**Result:** 30.0 s: the video from in.mp4 and the first 30 s of audio.m4a. The old soundtrack is gone. Nothing re-encoded. _(stream copy, 233 ms, 7.7 MB, 30 s long)_

- Length: 30.0 s, the video's length
- Audio kept: audio.m4a only

### Any format: Add a WAV, FLAC or other audio file <a id="task-wav"></a>

The new audio is WAV, FLAC, Opus or anything else. The video is copied and the audio becomes AAC.

```sh
ffmpeg -i in.mp4 -i audio.wav -map 0:v -map 1:a -c:v copy -c:a aac out.mp4
```

**Result:** Video copied, WAV encoded to AAC. 30.0 s long, with sound for the first 20 s, the length of the WAV. _(re-encode, 447 ms, 7.6 MB, 30 s long)_

- Length: 30.0 s video, 20 s of sound
- Audio: AAC at 130 kb/s, made from the WAV

## Variants

### Keep the original audio and add a second track <a id="task-second-track"></a>

```sh
ffmpeg -i in.mp4 -i audio.m4a -map 0 -map 1:a -c copy -shortest -disposition:a:1 0 out.mp4
```

**Result:** One video track and two audio tracks. The original stays the default and the new one is the alternate a player can switch to. _(stream copy, 199 ms, 8.2 MB, 30 s long)_

### Add audio to a video that has none <a id="task-silent"></a>

```sh
ffmpeg -i silent.mp4 -i audio.m4a -c copy -shortest out.mp4
```

**Result:** The same bytes as the replace command. With one video and one audio stream in the inputs, FFmpeg needs no `-map`. _(stream copy, 175 ms, 7.7 MB, 30 s long)_

### Add an MP3 to an MP4 without re-encoding <a id="task-mp3"></a>

```sh
ffmpeg -i in.mp4 -i audio.mp3 -map 0:v -map 1:a -c copy out.mp4
```

**Result:** MP3 copied into the MP4 as it is. 30 s of video with 20.0 s of sound. _(stream copy, 67 ms, 7.7 MB, 30 s long)_

### Start the audio 2 seconds in, without re-encoding <a id="task-itsoffset"></a>

```sh
ffmpeg -i in.mp4 -itsoffset 2 -i audio.m4a -map 0:v -map 1:a -c copy -shortest out.mp4
```

**Result:** The audio track's first packet sits at 1.979 s. That first 21 ms packet is AAC encoder delay, so the sound itself starts at 2 s. _(stream copy, 215 ms, 7.7 MB, 30 s long)_

### Start the audio 2 seconds in, with real silence <a id="task-adelay"></a>

```sh
ffmpeg -i in.mp4 -i audio.m4a -filter_complex "[1:a]adelay=2s:all=1[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -shortest out.mp4
```

**Result:** The audio track starts at 0:00 with 2.000 s of silence, then audio.m4a. Video copied, audio re-encoded. _(re-encode, 344 ms, 7.7 MB, 30 s long)_

### Loop a short audio file to the video's length <a id="task-loop"></a>

```sh
ffmpeg -i in.mp4 -stream_loop -1 -i audio.mp3 -map 0:v -map 1:a -c copy -shortest out.mp4
```

**Result:** The 20 s MP3 plays one and a half times and stops with the video at 30.0 s. `-stream_loop -1` goes before the `-i` it repeats. _(stream copy, 189 ms, 8.0 MB, 30 s long)_

## Gotchas

### Why does my output still have the old audio? <a id="old-audio"></a>

Because you left out `-map`. Without it FFmpeg picks one audio stream for the output by itself, and with two stereo tracks of the same kind it took the one from the first input:

```sh
ffmpeg -i in.mp4 -i audio.m4a -c copy out.mp4
```

**Result:** 30.0 s, one audio track, and its packets hash the same as in.mp4's audio. audio.m4a is not in the file.

Name the streams you want: `-map 0:v -map 1:a`. As soon as one `-map` is given, FFmpeg writes only the mapped streams.

### Why is the output longer than the video? <a id="longer-than-video"></a>

The new audio is longer and nothing told FFmpeg to stop. The output runs until the last stream ends:

```sh
ffmpeg -i in.mp4 -i audio.m4a -map 0:v -map 1:a -c copy out.mp4
```

**Result:** 40.0 s file. The video track still holds 720 frames, 30.0 s, so the picture stops at 0:30 while the sound plays 10 s more.

Add `-shortest`. With stream copy on this build it cut this one to 30.000 s, with the audio ending at 29.995 s.

### I added a second audio track. Which one plays? <a id="default-track"></a>

Check the default flag. With `-map 0 -map 1:a -c copy` and nothing else, FFmpeg marked both audio tracks as default, so the choice is left to the player.

Add `-disposition:a:1 0` to clear the flag on the second audio track, as in the task above. ffprobe then reports `default=1` on the original and `default=0` on the new one. To make the new track the one that plays, swap the values:

```sh
ffmpeg -i in.mp4 -i audio.m4a -map 0 -map 1:a -c copy -shortest -disposition:a:0 0 -disposition:a:1 default out.mp4
```

**Result:** ffprobe reports `default=0` on the original track and `default=1` on audio.m4a. Same 8,224,798 bytes.

## Inputs

Public files, no account needed. Download them into one folder and run the commands there.

- [`in.mp4`](https://cdn.rendobar.com/examples/add-audio-to-video/in.mp4): 30 s of Sintel, 1280x546, 24 fps, with its own soundtrack.
- [`audio.m4a`](https://cdn.rendobar.com/examples/add-audio-to-video/audio.m4a): 40 s of Sintel's soundtrack from a later scene, AAC 48 kHz stereo.
- [`audio.wav`](https://cdn.rendobar.com/examples/add-audio-to-video/audio.wav): 20 s of Sintel's soundtrack, 16-bit PCM WAV, 48 kHz stereo.
- [`audio.mp3`](https://cdn.rendobar.com/examples/add-audio-to-video/audio.mp3): The same 20 s as audio.wav, MP3 at 192 kb/s.
- [`silent.mp4`](https://cdn.rendobar.com/examples/add-audio-to-video/silent.mp4): in.mp4 with no audio track.

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/add-audio-to-video/in.mp4 \
  -o audio.m4a https://cdn.rendobar.com/examples/add-audio-to-video/audio.m4a \
  -o audio.wav https://cdn.rendobar.com/examples/add-audio-to-video/audio.wav \
  -o audio.mp3 https://cdn.rendobar.com/examples/add-audio-to-video/audio.mp3 \
  -o silent.mp4 https://cdn.rendobar.com/examples/add-audio-to-video/silent.mp4
```

## See the output

The pictures of each output are on the full page: [https://rendobar.com/ffmpeg/recipes/add-audio-to-video/](https://rendobar.com/ffmpeg/recipes/add-audio-to-video/)

## Related

- [Mix two audio tracks with FFmpeg](mix-audio.md)
- [Extract audio from a video with FFmpeg](extract-audio.md)
- [Remove audio from a video with FFmpeg](remove-audio.md)
- [Convert audio formats with FFmpeg](convert-audio-format.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0.

# Extract audio from a video with FFmpeg

Run `ffmpeg -i in.mp4 -vn -c:a copy out.m4a`. The `-vn` drops the video and `-c:a copy` keeps the audio exactly as it is, in a file type that fits its codec (`.m4a` for the AAC inside most MP4 files). Re-encode with `libmp3lame` when something needs MP3. Every command below ran on the same 2-minute clip.

Measured 2026-12-19. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### Copy: Extract the audio without re-encoding <a id="task-copy"></a>

Lossless and instant. The extension has to match the codec, AAC in most MP4 files.

```sh
ffmpeg -i in.mp4 -vn -c:a copy out.m4a
```

**Result:** 120.0 s of AAC, no video. The audio packets are the source's, byte for byte. _(stream copy, 90 ms, 2.5 MB, 120 s long)_

- Audio: AAC 165 kb/s, packets unchanged

### MP3: Convert the audio to MP3 <a id="task-mp3"></a>

For players and tools that only take MP3. Re-encodes, so it is a second lossy copy.

```sh
ffmpeg -i in.mp4 -vn -c:a libmp3lame -q:a 2 out.mp3
```

**Result:** MP3 at 169 kb/s average, 48 kHz stereo. Slightly larger than the copied AAC. _(re-encode, 680 ms, 2.5 MB, 120 s long)_

- Bitrate: 169 kb/s VBR, 48 kHz

## Variants

### Extract the audio to WAV <a id="task-wav"></a>

```sh
ffmpeg -i in.mp4 -vn -c:a pcm_s16le out.wav
```

**Result:** 16-bit PCM, 48 kHz stereo. Uncompressed, so 9.2 times the size of the copied AAC. _(re-encode, 180 ms, 23.0 MB, 120 s long)_

### Extract 16 kHz mono WAV for speech-to-text <a id="task-speech"></a>

```sh
ffmpeg -i in.mp4 -vn -ac 1 -ar 16000 -c:a pcm_s16le out.wav
```

**Result:** One channel at 16 kHz, 16-bit. A sixth of the stereo 48 kHz WAV. _(re-encode, 160 ms, 3.8 MB, 120 s long)_

### Convert to MP3 at a fixed bitrate <a id="task-cbr"></a>

```sh
ffmpeg -i in.mp4 -vn -c:a libmp3lame -b:a 192k out.mp3
```

**Result:** Constant 192 kb/s. Use `-b:a` only when something asks for a fixed rate. _(re-encode, 1.1 s, 2.9 MB, 120 s long)_

### Extract the audio to FLAC <a id="task-flac"></a>

```sh
ffmpeg -i in.mp4 -vn -c:a flac out.flac
```

**Result:** Lossless FLAC of the decoded AAC. It cannot restore what AAC removed, and it is 7 times larger. _(re-encode, 260 ms, 17.7 MB, 120 s long)_

### Extract the audio to Opus <a id="task-opus"></a>

```sh
ffmpeg -i in.mp4 -vn -c:a libopus -b:a 96k out.opus
```

**Result:** Opus at 90 kb/s average, 48 kHz stereo. 1.4 MB against the 2.5 MB of the copied AAC. _(re-encode, 760 ms, 1.4 MB, 120 s long)_

### Extract 30 seconds of audio from 1:05 <a id="task-part"></a>

```sh
ffmpeg -ss 65 -i in.mp4 -t 30 -vn -c:a libmp3lame -q:a 2 out.mp3
```

**Result:** 1:05 to 1:35 as MP3, exactly 30.0 s. _(re-encode, 190 ms, 616 KB, 30 s long)_

### Extract the second audio track <a id="task-second-track"></a>

```sh
ffmpeg -i tracks.mkv -map 0:a:1 -c:a copy out.ac3
```

**Result:** The mono AC-3 track at 96 kb/s, copied. `0:a:1` means the second audio track. _(stream copy, 110 ms, 720 KB, 60 s long)_

### Extract every audio track into one file <a id="task-all-tracks"></a>

```sh
ffmpeg -i tracks.mkv -map 0:a -c:a copy out.mka
```

**Result:** Both tracks, AAC stereo and AC-3 mono, copied into one Matroska audio file. _(stream copy, 140 ms, 2.0 MB, 60.03 s long)_

## Gotchas

### Why does -c:a copy fail when I save as .mp3? <a id="copy-to-mp3"></a>

Copy keeps the codec. An MP4 almost always holds AAC, and an `.mp3` file can only hold MP3.

```sh
ffmpeg -i in.mp4 -vn -c:a copy out.mp3
```

**Result:** Fails with `Invalid audio stream. Exactly one MP3 audio stream is required.` and leaves a 0-byte `out.mp3` behind.

Read the codec first, then pick the extension: `.m4a` for AAC, `.ac3` for AC-3, `.mka` for anything. Or re-encode to MP3.

```sh
ffprobe -v error -select_streams a -show_entries stream=codec_name -of csv=p=0 in.mp4
```

**Result:** `aac`, so the copy goes into `.m4a`.

### Which audio track does FFmpeg take when a file has several? <a id="which-track"></a>

Without `-map`, only one. FFmpeg picks the track with the most channels.

```sh
ffmpeg -i tracks.mkv -vn -c:a copy out.mka
```

**Result:** Only the stereo AAC track came out, 1.3 MB. The mono AC-3 track was left behind.

List the tracks, then name the one you want with `-map 0:a:N` (audio tracks count from 0) or take all of them with `-map 0:a`.

```sh
ffprobe -v error -select_streams a -show_entries stream=index,codec_name,channels -of csv=p=0 tracks.mkv
```

**Result:** `1,aac,2` and `2,ac3,1`. The first number is the stream index in the file, not the audio track number.

### Should I save copied AAC as .aac or .m4a? <a id="aac-or-m4a"></a>

Use `.m4a`. Both hold the same audio, but a raw `.aac` file has no index, so tools estimate its length.

```sh
ffmpeg -i in.mp4 -vn -c:a copy out.aac
```

**Result:** The same 5,626 audio packets as `out.m4a`, but ffprobe reports 119.297 s instead of 120.000 s.

## Inputs

Public files, no account needed. Download them into one folder and run the commands there.

- [`in.mp4`](https://cdn.rendobar.com/examples/extract-audio/in.mp4): 2 minutes of Sintel, 1280x546, AAC stereo 48 kHz at 165 kb/s.
- [`tracks.mkv`](https://cdn.rendobar.com/examples/extract-audio/tracks.mkv): The first 60 s with two audio tracks: the stereo AAC and a mono AC-3 mix of it.

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/extract-audio/in.mp4 \
  -o tracks.mkv https://cdn.rendobar.com/examples/extract-audio/tracks.mkv
```

## See the output

The pictures of each output are on the full page: [https://rendobar.com/ffmpeg/recipes/extract-audio/](https://rendobar.com/ffmpeg/recipes/extract-audio/)

## Related

- [Convert audio formats with FFmpeg](convert-audio-format.md)
- [Remove audio from a video with FFmpeg](remove-audio.md)
- [Normalize audio loudness with FFmpeg](normalize-audio.md)
- [Trim a video with FFmpeg](trim-video.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0. Second audio track (mono AC-3) made by us.

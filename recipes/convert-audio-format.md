# Convert audio formats with FFmpeg

Name the encoder and a quality: `-c:a libmp3lame -q:a 2` turns WAV, FLAC or M4A into a variable-bitrate MP3, and the tags come across on their own. Add `-c:v copy` when the source has cover art, or FFmpeg re-encodes the picture. Every command below ran on the same 60-second track.

Measured 2026-11-15. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### MP3: Convert WAV to MP3 <a id="task-wav-to-mp3"></a>

The usual choice. `-q:a 2` sets a quality and lets the bitrate follow the sound.

```sh
ffmpeg -i in.wav -c:a libmp3lame -q:a 2 out.mp3
```

**Result:** Variable-bitrate MP3 at 172.8 kb/s average, a ninth of the WAV. All seven tags came across. _(re-encode, 518 ms, 1.3 MB, 60 s long)_

- Bitrate: 172.8 kb/s average

### Keep tags: Convert FLAC to MP3, keeping tags and cover art <a id="task-flac-to-mp3"></a>

For a music library. Keeps every tag and the cover picture as they were.

```sh
ffmpeg -i in.flac -c:a libmp3lame -q:a 2 -c:v copy -id3v2_version 3 out.mp3
```

**Result:** All seven tags written as ID3v2.3, and the cover is the original JPEG, byte for byte. _(re-encode, 502 ms, 1.3 MB, 60 s long)_

- Cover: JPEG, 42 KB, unchanged

## Variants

### Convert WAV to MP3 at a fixed bitrate <a id="task-cbr"></a>

```sh
ffmpeg -i in.wav -c:a libmp3lame -b:a 192k out.mp3
```

**Result:** Constant 192 kb/s. Use it when a player or spec asks for a fixed rate. _(re-encode, 582 ms, 1.4 MB, 60 s long)_

### Convert M4A to MP3 <a id="task-m4a-to-mp3"></a>

```sh
ffmpeg -i in.m4a -c:a libmp3lame -q:a 2 out.mp3
```

**Result:** 173.4 kb/s, a little larger than the 165 kb/s AAC it came from. Lossy to lossy adds no quality. _(re-encode, 498 ms, 1.3 MB, 60.01 s long)_

### Convert WAV to FLAC <a id="task-wav-to-flac"></a>

```sh
ffmpeg -i in.wav -c:a flac out.flac
```

**Result:** Lossless at 30% of the WAV's size, tags kept. _(re-encode, 142 ms, 3.5 MB, 60 s long)_

### Convert FLAC to WAV <a id="task-flac-to-wav"></a>

```sh
ffmpeg -i in.flac -c:a pcm_s16le out.wav
```

**Result:** Byte-identical to the WAV the FLAC was made from. _(re-encode, 79 ms, 11.5 MB, 60 s long)_

### Change the sample rate to 44.1 kHz <a id="task-sample-rate"></a>

```sh
ffmpeg -i in.wav -ar 44100 -c:a libmp3lame -q:a 2 out.mp3
```

**Result:** MP3 at 44,100 Hz. Without `-ar` it stays at the input's 48,000 Hz. _(re-encode, 493 ms, 1.3 MB, 60 s long)_

### Convert stereo to mono <a id="task-mono"></a>

```sh
ffmpeg -i in.wav -ac 1 -c:a libmp3lame -q:a 2 out.mp3
```

**Result:** One channel at 96.9 kb/s. `-ac 1` mixes left and right together. _(re-encode, 286 ms, 727 KB, 60 s long)_

### Convert WAV to AAC (M4A) <a id="task-aac"></a>

```sh
ffmpeg -i in.wav -c:a aac -b:a 192k out.m4a
```

**Result:** AAC at 198.7 kb/s in an M4A, tags kept. _(re-encode, 1.2 s, 1.5 MB, 60 s long)_

### Convert WAV to Opus <a id="task-opus"></a>

```sh
ffmpeg -i in.wav -c:a libopus -b:a 96k out.opus
```

**Result:** 85.7 kb/s average. The smallest file on this page that keeps both channels. _(re-encode, 420 ms, 643 KB, 60.01 s long)_

## Gotchas

### -q:a or -b:a for MP3? <a id="q-or-b"></a>

`-q:a` sets a quality, lower is better, and lets the bitrate move with the sound. `-b:a` fixes the bitrate. Here is what each gave on the 60 s WAV:

- `-q:a 0`: 236.6 kb/s, 1.8 MB
- `-q:a 2`: 172.8 kb/s, 1.3 MB
- `-q:a 4`: 135.4 kb/s, 1.0 MB
- `-q:a 6`: 91.2 kb/s, 684 KB
- `-b:a 128k`: 128 kb/s, 961 KB
- `-b:a 192k`: 192 kb/s, 1.4 MB
- `-b:a 320k`: 320 kb/s, 2.4 MB

Use `-q:a` unless something requires a fixed rate. The `-q:a` bitrates are for this track. Another track lands elsewhere at the same setting.

### How do I keep the tags and the cover art? <a id="tags-cover"></a>

Tags come across without any flag. All seven survived WAV, FLAC and M4A to MP3 with no `-map_metadata 0`. The cover picture is the catch:

```sh
ffmpeg -i in.flac -c:a libmp3lame -q:a 2 out.mp3
```

**Result:** FFmpeg re-encoded the 42 KB JPEG cover as a 326 KB PNG. The MP3 grew from 1.3 MB to 1.6 MB.

Add `-c:v copy` to keep the picture as it is. FFmpeg writes ID3v2.4 tags by default. Add `-id3v2_version 3` to write ID3v2.3 instead.

### Why is my MP3 48 kHz and not 44.1 kHz? <a id="sample-rate"></a>

FFmpeg keeps the input's sample rate. Audio taken from video is usually 48 kHz, so the MP3 is too. Set it with `-ar`:

```sh
ffmpeg -i in.wav -ar 44100 -c:a libmp3lame -q:a 2 out.mp3
```

**Result:** 44,100 Hz, 1,288,863 bytes against 1,296,344 at 48 kHz. Resampling changed the size by under 1%.

## Inputs

Public files, no account needed. Download them into one folder and run the commands there.

- [`in.wav`](https://cdn.rendobar.com/examples/convert-audio-format/in.wav): 60 s of the Sintel soundtrack, 16-bit PCM, 48 kHz stereo, 7 tags.
- [`in.flac`](https://cdn.rendobar.com/examples/convert-audio-format/in.flac): The same 60 s as 16-bit FLAC, 7 tags and a 600x600 JPEG cover.
- [`in.m4a`](https://cdn.rendobar.com/examples/convert-audio-format/in.m4a): The same 60 s as AAC at 165 kb/s, 7 tags.

```sh
curl --create-dirs \
  -o in.wav https://cdn.rendobar.com/examples/convert-audio-format/in.wav \
  -o in.flac https://cdn.rendobar.com/examples/convert-audio-format/in.flac \
  -o in.m4a https://cdn.rendobar.com/examples/convert-audio-format/in.m4a
```

## See the output

The pictures of each output are on the full page: [https://rendobar.com/ffmpeg/recipes/convert-audio-format/](https://rendobar.com/ffmpeg/recipes/convert-audio-format/)

## Related

- [Extract audio from a video with FFmpeg](extract-audio.md)
- [Normalize audio loudness with FFmpeg](normalize-audio.md)
- [Mix two audio tracks with FFmpeg](mix-audio.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0. Soundtrack excerpt, tags and cover crop added by us.

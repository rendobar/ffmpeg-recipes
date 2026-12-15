# Check a video file for corruption with FFmpeg

Decode the whole file to nowhere: `ffmpeg -v warning -i in.mp4 -f null -`. No output means every frame decoded. Use `-v warning`, not the usual `-v error`, which missed 4 of the 20 damaged files we tested. Every command below ran on one clean clip and four copies we broke on purpose.

Measured 2026-11-16. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### Fast: Check that a file is complete, without decoding <a id="task-fast"></a>

Reads every packet without decoding. Finds files that stop early or will not open, not damaged pictures.

```sh
ffmpeg -v warning -i truncated.mp4 -c copy -f null -
```

**Result:** Printed 5 lines ending in `stream 1, offset 0x4935c8: partial file`: the file stops partway through. The clean `in.mp4` printed nothing. _(read-only, 90 ms)_

- Damaged keyframes found: 1 of 20

### Thorough: Decode every frame and report damage <a id="task-full"></a>

Decodes every frame, so it also finds damaged pictures. Takes as long as a decode of the whole file.

```sh
ffmpeg -v warning -i damaged.mp4 -f null -
```

**Result:** Printed one line, `corrupt decoded frame`, for the 4 KiB of zeros at 0:08. The same command with `-v error` printed nothing. _(read-only, 325 ms)_

- Damaged keyframes found: 20 of 20
- Clean file: No output

## Variants

### Get a pass or fail exit code for a script <a id="task-exit-code"></a>

```sh
ffmpeg -v warning -xerror -i damaged.mp4 -f null -; echo $?
```

**Result:** Prints `183` and stops at the first damaged frame. The clean `in.mp4` prints `0`. Without `-xerror`, `damaged.mp4` also printed `0`. _(read-only, 153 ms)_

### Read the duration from the header only <a id="task-header"></a>

```sh
ffprobe -v error -show_entries format=duration -of csv=p=0 truncated.mp4
```

**Result:** Prints `30.000000` and exits 0, though half the file is gone. A header check only proves the file opens. _(read-only, 79 ms)_

### Compare the frames a file promises with the frames it holds <a id="task-count"></a>

```sh
ffprobe -v error -count_packets -show_entries stream=codec_type,nb_frames,nb_read_packets -of json truncated.mp4
```

**Result:** The video promises 720 frames (`nb_frames`) and holds 483 (`nb_read_packets`). The audio promises 1408 and holds 939. Fewer packets than promised means the file was cut short. _(read-only, 79 ms)_

### Check only the last second <a id="task-tail"></a>

```sh
ffmpeg -v warning -sseof -1 -i truncated.mp4 -f null -
```

**Result:** Prints `Output file is empty, nothing was encoded`: the last second of the 30 s file is missing. With `-v error` it printed nothing. _(read-only, 88 ms)_

### Check every file in a folder <a id="task-folder"></a>

```sh
for f in *.mp4; do ffmpeg -v warning -xerror -i "$f" -f null - 2>/dev/null || echo "$f"; done
```

**Result:** Printed `damaged.mp4`, `frag-cut.mp4`, `no-moov.mp4` and `truncated.mp4`, the four broken files. The clean `in.mp4` passed. _(read-only, 917 ms)_

### Save the playable part of a cut-off file <a id="task-salvage"></a>

```sh
ffmpeg -v error -fflags +discardcorrupt -i truncated.mp4 -c copy fixed.mp4
```

**Result:** `fixed.mp4` holds the first 20.08 s, 482 frames, and decodes with no warnings. `+discardcorrupt` drops the half-written frame at the cut. _(stream copy, 77 ms, 4.7 MB, 20.08 s long)_

## Gotchas

### Why does -v error find nothing in a damaged file? <a id="v-error"></a>

FFmpeg reports some damage as a warning, not an error. We wrote 4 KiB of zeros into the middle of a different keyframe of `in.mp4` 20 times. A decode at `-v error` flagged 16 of the 20 files. A decode at `-v warning` flagged all 20, and each one had between 5 and 48 damaged frames.

```sh
ffmpeg -v error -i damaged.mp4 -f null -
```

**Result:** No output and exit code 0, yet 2 s of this file are smeared green (the second picture above). At `-v warning` it prints `corrupt decoded frame`.

On the clean `in.mp4`, `-v warning` printed nothing, so the lower log level added no noise.

### Why does FFmpeg exit with 0 on a broken file? <a id="exit-code"></a>

A decoding error does not fail the run. FFmpeg conceals the damage, carries on and exits 0. Every check on `damaged.mp4` and `truncated.mp4` exited 0 unless it had `-xerror`, so a script that only tests the exit code passes both.

```sh
ffmpeg -v warning -xerror -i truncated.mp4 -f null -; echo $?
```

**Result:** `183`. `-xerror` turns the first error into a failed run. A file FFmpeg cannot open at all, like `no-moov.mp4`, exits 183 without it.

### Can FFmpeg fix "moov atom not found"? <a id="moov-atom"></a>

No. The moov atom is the MP4's index: where each frame sits and how long it lasts. FFmpeg writes it at the end of the file unless you ask for `+faststart`, so a file cut off before the end loses it, and nothing can read what is left:

```sh
ffprobe -v error -show_entries format=duration -of csv=p=0 no-moov.mp4
```

**Result:** `moov atom not found`, then `Invalid data found when processing input`, exit code 1. `ffmpeg -i no-moov.mp4 -c copy` fails the same way, so none of it can be saved.

Where the index sits decides what survives. We cut three copies of the same clip at the same byte, halfway through:

- **Index at the end** (`no-moov.mp4`, the MP4 default): unreadable.
- **Index at the front** (`truncated.mp4`, written with `-movflags +faststart`): 20.08 s saved by the salvage command above.
- **Fragmented** (`frag-cut.mp4`, written with `-movflags +frag_keyframe+empty_moov`): 20.2 s saved with `-c copy`.

`+faststart` moves the index to the front only after the file is finished. For a recording that might be cut off, write fragmented MP4.

### Is -map 0:1 from the top Stack Overflow answer enough? <a id="map-0-1"></a>

No. `-map 0:1` checks the second stream only, which is the audio in most MP4 files, so the video goes unchecked:

```sh
ffmpeg -v warning -i damaged.mp4 -map 0:1 -f null -
```

**Result:** No output, though 48 video frames are damaged. Leave `-map` out and FFmpeg decodes the video and the audio.

## Inputs

Public files, no account needed. Download them into one folder and run the commands there.

- [`in.mp4`](https://cdn.rendobar.com/examples/check-video-corruption/in.mp4): 30 s of Sintel, 1280x546, 24 fps, H.264 and AAC, undamaged.
- [`truncated.mp4`](https://cdn.rendobar.com/examples/check-video-corruption/truncated.mp4): The first half of in.mp4's bytes, like a download that stopped.
- [`damaged.mp4`](https://cdn.rendobar.com/examples/check-video-corruption/damaged.mp4): in.mp4 with 4 KiB of zeros written into the keyframe at 0:08.
- [`no-moov.mp4`](https://cdn.rendobar.com/examples/check-video-corruption/no-moov.mp4): The same clip with its index (moov atom) at the end, cut in half.
- [`frag-cut.mp4`](https://cdn.rendobar.com/examples/check-video-corruption/frag-cut.mp4): The same clip as fragmented MP4, cut in half.

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/check-video-corruption/in.mp4 \
  -o truncated.mp4 https://cdn.rendobar.com/examples/check-video-corruption/truncated.mp4 \
  -o damaged.mp4 https://cdn.rendobar.com/examples/check-video-corruption/damaged.mp4 \
  -o no-moov.mp4 https://cdn.rendobar.com/examples/check-video-corruption/no-moov.mp4 \
  -o frag-cut.mp4 https://cdn.rendobar.com/examples/check-video-corruption/frag-cut.mp4
```

## See the output

The pictures of each output are on the full page: [https://rendobar.com/ffmpeg/recipes/check-video-corruption/](https://rendobar.com/ffmpeg/recipes/check-video-corruption/)

## Related

- [FFprobe commands for video info, streams and JSON](get-video-info.md)
- [Make an MP4 that plays everywhere with FFmpeg](web-playable-mp4.md)
- [Convert MOV, MKV, WebM or AVI to MP4 with FFmpeg](convert-to-mp4.md)
- [Split a video into parts with FFmpeg](split-video.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0. Damage added by us.

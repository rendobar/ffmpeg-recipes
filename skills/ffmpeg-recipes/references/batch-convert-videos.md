# Batch convert all files in a folder with FFmpeg

FFmpeg converts one file per command, so wrap it in a bash `for` loop. `for f in *.mp4; do ffmpeg -i "$f" "out/${f%.mp4}.mp3"; done` converts every MP4 in the folder to MP3 and keeps each name: `${f%.mp4}` strips the extension, the quotes keep a name with spaces in one piece, and `out/` keeps the new files away from the old ones. Every loop below ran on the same folder of six clips.

Measured 2026-11-16. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### Quick: Convert all MP4 files in a folder to MP3 <a id="task-quick"></a>

One line for a folder you convert once. Writes every output into out/.

```sh
mkdir -p out; for f in *.mp4; do ffmpeg -i "$f" "out/${f%.mp4}.mp3"; done
```

**Result:** 4 MP3s in `out/`, each named after its MP4: `alley.mp3`, `girl.mp3`, `rooftops.mp3`, `shaman.mp3`. 6.02 s each at 128 kb/s, the MP3 default. `dragon.mov` and `more/scales.mp4` were not touched. _(re-encode, 523 ms, 388 KB, 24.06 s long)_

- Files: 4 of 4 MP4s, names kept
- Each: 6.02 s at 128 kb/s

### Careful: Convert a folder and skip files already done <a id="task-careful"></a>

For a folder you come back to. Skips finished files and never leaves a broken one under the final name.

```sh
mkdir -p out; for f in *.mp4; do o="out/${f%.mp4}.mp3"; [ -e "$o" ] || { ffmpeg -nostdin -y -i "$f" -f mp3 "$o.part" && mv "$o.part" "$o"; }; done
```

**Result:** The same 4 MP3s, byte for byte. Run it again and it converts nothing, because every output exists. A file it was stopped in the middle of stays a `.part` and is converted again on the next run. _(re-encode, 565 ms, 388 KB, 24.06 s long)_

- Second run: 0 files converted
- Stopped run: leaves a .part file only

## Variants

### Convert several formats in one loop <a id="task-several"></a>

```sh
mkdir -p out; for f in *.mp4 *.mov; do ffmpeg -i "$f" "out/${f%.*}.mp3"; done
```

**Result:** 5 MP3s, `dragon.mp3` included. `${f%.*}` strips any extension, so one line names the output for every format. _(re-encode, 629 ms, 486 KB, 30.08 s long)_

### Re-encode every video to H.264 at 640 wide <a id="task-h264"></a>

```sh
mkdir -p out; for f in *.mp4 *.mov; do ffmpeg -i "$f" -vf scale=640:-2 -c:v libx264 -crf 23 -c:a aac "out/${f%.*}.mp4"; done
```

**Result:** 5 MP4s at 640x274, 2.9 MB together against 9.0 MB of input. The MOV comes out as `dragon.mp4`. _(re-encode, 1.7 s, 2.9 MB, 30.08 s long)_

### Change the container without re-encoding <a id="task-remux"></a>

```sh
mkdir -p out; for f in *.mp4; do ffmpeg -i "$f" -c copy "out/${f%.mp4}.mkv"; done
```

**Result:** 4 MKVs with the same H.264 and AAC streams, copied. Each MKV is 1.4 to 1.6 KB smaller than its MP4. _(stream copy, 312 ms, 6.8 MB, 24.08 s long)_

### Convert files in subfolders too <a id="task-subfolders"></a>

```sh
find . -name '*.mp4' -not -path './out/*' -exec sh -c 'mkdir -p "out/${1%/*}" && ffmpeg -nostdin -i "$1" "out/${1%.mp4}.mp3"' _ {} \;
```

**Result:** 5 MP3s, `more/scales.mp4` included, written to `out/more/scales.mp3`. The folder tree is copied into `out/`, so two files with the same name in different folders never collide. _(re-encode, 786 ms, 486 KB, 30.08 s long)_

### Convert several files at once <a id="task-parallel"></a>

```sh
mkdir -p out; printf '%s\0' *.mp4 *.mov | xargs -0 -n 1 -P 4 sh -c 'ffmpeg -nostdin -i "$1" -vf scale=640:-2 -c:v libx264 -crf 23 -c:a aac "out/${1%.*}.mp4"' _
```

**Result:** The same 5 files as the H.264 loop above, byte for byte, with up to 4 ffmpeg processes running at a time. Compare the two run times. _(re-encode, 1.3 s, 2.9 MB, 30.08 s long)_

## Gotchas

### Why does my loop skip files or say No such file? <a id="while-read"></a>

A `while read` loop gets its file names from stdin, and ffmpeg reads stdin too: it listens for key presses while it encodes. It eats the start of the next name, and the loop asks for a file that does not exist.

```sh
mkdir -p out; find . -name '*.mp4' -not -path './out/*' | while read f; do ffmpeg -i "$f" -vf scale=640:-2 "out/$(basename "${f%.mp4}").mp4"; done
```

**Result:** 3 of the 5 files converted, in each of three runs. The other names reached ffmpeg with their leading `.` gone.

Add `-nostdin` and ffmpeg leaves stdin alone:

```sh
mkdir -p out; find . -name '*.mp4' -not -path './out/*' | while read f; do ffmpeg -nostdin -i "$f" -vf scale=640:-2 "out/$(basename "${f%.mp4}").mp4"; done
```

**Result:** 5 of 5, every run.

A short job can finish before ffmpeg checks for keys, so a quick test hides the bug. Extracting MP3s from the same clips got all 5 without the flag. The re-encode, which runs longer, did not.

### Why does ffmpeg try to open a file called *.mkv? <a id="nullglob"></a>

When a pattern matches nothing, bash passes the pattern on as it is. This folder has no MKV files:

```sh
mkdir -p out; for f in *.mp4 *.mkv; do ffmpeg -i "$f" "out/${f%.*}.mp3"; done
```

**Result:** The 4 MP4s converted, then ffmpeg was asked to open a file named `*.mkv` and failed.

Turn on `nullglob` and a pattern that matches nothing drops out of the list:

```sh
shopt -s nullglob; mkdir -p out; for f in *.mp4 *.mkv; do ffmpeg -i "$f" "out/${f%.*}.mp3"; done
```

**Result:** 4 MP3s, no error.

### What happens if I stop the loop halfway? <a id="stopped"></a>

The file ffmpeg was writing stays behind, and it is not a working file. We killed ffmpeg 2 s into `girl.mp4`:

```sh
mkdir -p out; timeout -s KILL 2 ffmpeg -nostdin -readrate 1 -i girl.mp4 out/girl.mp3
```

**Result:** `out/girl.mp3` was left at 0 bytes, and ffprobe could not read it.

A loop that skips every output that exists would skip that file on every later run. The careful loop writes to `out/girl.mp3.part` and renames it only after ffmpeg succeeds, so a stopped run leaves the `.part` file and the next run converts `girl.mp4` again.

Keep the `-y`. Without it, ffmpeg 8.0 found the old `.part` file, printed `already exists. Exiting.` and still exited with status 0, so `mv` renamed the leftover file to `out/girl.mp3`.

### Can I convert the files in parallel? <a id="parallel"></a>

On your machine, `xargs -P 4` runs four ffmpeg processes at a time and wrote the same five files, byte for byte, as the loop. The loop converts one file after another, so its run time is every file's time added up. Compare the run times of the H.264 loop and the parallel command above.

On Rendobar a batch is not a loop. Each file is its own job: you send one job per file, all at once, and they run side by side up to your plan's limit on concurrent jobs. The **Run it on Rendobar** block shows one of those jobs, the command for `rooftops.mp4`. Send it once per file with that file's name.

## Inputs

Public files, no account needed. Download them into one folder and run the commands there.

- [`shaman.mp4`](https://cdn.rendobar.com/examples/batch-convert-videos/shaman.mp4): 6 s of Sintel, the shaman by the fire, 1280x546, H.264 and AAC.
- [`rooftops.mp4`](https://cdn.rendobar.com/examples/batch-convert-videos/rooftops.mp4): 6 s of Sintel, the town from above, 1280x546, H.264 and AAC.
- [`alley.mp4`](https://cdn.rendobar.com/examples/batch-convert-videos/alley.mp4): 6 s of Sintel, a run down an alley, 1280x546, H.264 and AAC.
- [`girl.mp4`](https://cdn.rendobar.com/examples/batch-convert-videos/girl.mp4): 6 s of Sintel, a close-up of the girl, 1280x546, H.264 and AAC.
- [`dragon.mov`](https://cdn.rendobar.com/examples/batch-convert-videos/dragon.mov): 6 s of Sintel, the baby dragon, the same codecs in a MOV file.
- [`more/scales.mp4`](https://cdn.rendobar.com/examples/batch-convert-videos/more/scales.mp4): 6 s of Sintel in a subfolder, the dragon by the fire, 1280x546, H.264 and AAC.

```sh
curl --create-dirs \
  -o shaman.mp4 https://cdn.rendobar.com/examples/batch-convert-videos/shaman.mp4 \
  -o rooftops.mp4 https://cdn.rendobar.com/examples/batch-convert-videos/rooftops.mp4 \
  -o alley.mp4 https://cdn.rendobar.com/examples/batch-convert-videos/alley.mp4 \
  -o girl.mp4 https://cdn.rendobar.com/examples/batch-convert-videos/girl.mp4 \
  -o dragon.mov https://cdn.rendobar.com/examples/batch-convert-videos/dragon.mov \
  -o more/scales.mp4 https://cdn.rendobar.com/examples/batch-convert-videos/more/scales.mp4
```

## See the output

The pictures of each output are on the full page: [https://rendobar.com/ffmpeg/recipes/batch-convert-videos/](https://rendobar.com/ffmpeg/recipes/batch-convert-videos/)

## Related

- [Extract audio from a video with FFmpeg](extract-audio.md)
- [Convert MOV, MKV, WebM or AVI to MP4 with FFmpeg](convert-to-mp4.md)
- [Resize a video with FFmpeg](resize-video.md)
- [Convert audio formats with FFmpeg](convert-audio-format.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0.

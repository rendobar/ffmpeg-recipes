# Remove and edit metadata with FFmpeg

`-map_metadata -1` drops the tags, `-map_chapters -1` drops the chapters, and `-c copy` keeps the video and audio untouched. Add `-fflags +bitexact` to stop FFmpeg writing its own encoder tag. Every command below ran on a test file loaded with a title, a date, a GPS location and chapters.

Measured 2026-11-15. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### Tags: Remove all tags and chapters <a id="task-tags"></a>

Removes what a person or a camera wrote. Instant, the streams are copied.

```sh
ffmpeg -i in.mp4 -map_metadata -1 -map_chapters -1 -c copy out.mp4
```

**Result:** Title, artist, comment, date, GPS and chapters gone. `encoder=Lavf62.3.100` is still there, written by FFmpeg itself. _(stream copy, 89 ms, 3.3 MB, 30 s long)_

- Removed: title, artist, comment, date, GPS, chapters
- Left: encoder=Lavf62.3.100

### Everything: Remove everything FFmpeg can remove <a id="task-everything"></a>

Also removes FFmpeg's own tag and the encoder settings stored in the video stream.

```sh
ffmpeg -i in.mp4 -map_metadata -1 -map_chapters -1 -fflags +bitexact -bsf:v filter_units=remove_types=6 -c copy out.mp4
```

**Result:** Only the file-type tags and the track handler names are left. The x264 settings string inside the video stream is gone too, and every frame decodes the same. _(stream copy, 85 ms, 3.3 MB, 30 s long)_

- Left: major_brand, handler_name
- Pictures: every frame identical

## Variants

### View the metadata of a file <a id="task-view"></a>

```sh
ffprobe -v error -show_entries format_tags -of default=nw=1 in.mp4
```

**Result:** Ten lines, among them `TAG:title=Sintel, the shaman scene`, `TAG:creation_time=2026-11-02T09:14:00.000000Z` and `TAG:location=+48.8584+002.2945/`, a GPS position. _(read-only, 89 ms)_

### List the chapters <a id="task-chapters"></a>

```sh
ffprobe -v error -show_entries chapter=start_time,end_time:chapter_tags=title -of csv=p=0 in.mp4
```

**Result:** `0.000000,8.000000,Part 1`, then Part 2 from 8 s and Part 3 from 17 s to 30 s. _(read-only, 84 ms)_

### Set the title <a id="task-title"></a>

```sh
ffmpeg -i in.mp4 -c copy -metadata title="The shaman scene" out.mp4
```

**Result:** `title=The shaman scene`. Artist, comment, GPS and chapters are kept. The creation date is not: FFmpeg drops it on every remux. _(stream copy, 79 ms, 3.3 MB, 30 s long)_

### Remove only the GPS location <a id="task-gps"></a>

```sh
ffmpeg -i in.mp4 -c copy -metadata location= -metadata location-eng= out.mp4
```

**Result:** Both location tags gone, title, artist, comment and chapters kept. An empty value deletes a tag. _(stream copy, 81 ms, 3.3 MB, 30 s long)_

### Add or replace chapters from a file <a id="task-add-chapters"></a>

```sh
ffmpeg -i in.mp4 -i chapters.txt -map 0:v -map 0:a -map_chapters 1 -c copy out.mp4
```

**Result:** The chapters now read The warning, The question and A dragon at 0, 8 and 17 s, taken from chapters.txt. _(stream copy, 75 ms, 3.3 MB, 30 s long)_

### Add cover art to an MP4 <a id="task-add-cover"></a>

```sh
ffmpeg -i in.mp4 -i cover.jpg -map 0:v -map 0:a -map 1 -c copy -disposition:v:1 attached_pic out.mp4
```

**Result:** A second video stream, `mjpeg`, with `attached_pic=1`. The file grew by the 52 KB of the JPEG. _(stream copy, 76 ms, 3.4 MB, 30 s long)_

### Remove the cover art from an MP3 <a id="task-mp3-cover"></a>

```sh
ffmpeg -i song.mp3 -map 0:a -c copy out.mp3
```

**Result:** 533,089 bytes down to 480,882. The picture is gone, the title, artist and album tags stay. _(stream copy, 72 ms, 481 KB, 30 s long)_

### Remove all tags and the cover from an MP3 <a id="task-mp3-all"></a>

```sh
ffmpeg -i song.mp3 -map 0:a -map_metadata -1 -fflags +bitexact -c copy out.mp3
```

**Result:** No ID3 tags left. ffprobe still shows `encoder=Lavf`, read from the MP3's Xing header. Add `-write_xing 0` and it goes too. _(stream copy, 76 ms, 481 KB, 30 s long)_

## Gotchas

### Why are the chapters still there after -map_metadata -1? <a id="chapters-left"></a>

Chapters are a separate list, and `-map_metadata -1` only empties their names:

```sh
ffmpeg -i in.mp4 -map_metadata -1 -c copy out.mp4
```

**Result:** The three chapters stay at 0, 8 and 17 s with empty titles. The format tags drop to the file-type tags plus `encoder=Lavf62.3.100`.

Add `-map_chapters -1` to drop the chapters, and `-fflags +bitexact` to stop FFmpeg writing its encoder tag. The same trap works the other way: `-map_metadata -1` in a command that adds chapters leaves them without names.

### Does stripping metadata remove the encoder settings? <a id="encoder-string"></a>

No. x264 writes its version and every setting it used into the video stream itself, in an SEI message, and copying the stream copies it:

```sh
grep -a -c "x264 - core" out.mp4
```

**Result:** 1 after the Tags answer, 0 after the Everything answer.

`-bsf:v filter_units=remove_types=6` drops SEI messages from H.264 without re-encoding. Every decoded frame was identical before and after (framemd5 of all 720). SEI can also carry captions and HDR data, so leave it on a file that uses either.

### Why does ffprobe still show handler_name and vendor_id? <a id="handler"></a>

The MP4 muxer writes them for every track it creates: `VideoHandler`, `SoundHandler` and a vendor of four zero bytes. They come from FFmpeg, not from your source. Setting them empty does not remove them:

```sh
ffmpeg -i in.mp4 -map_metadata -1 -metadata:s handler_name= -c copy out.mp4
```

**Result:** `handler_name` still reads `VideoHandler` and `SoundHandler`.

The same goes for `major_brand`, `minor_version` and `compatible_brands`, which describe the file type.

### Can I edit metadata without writing a new file? <a id="in-place"></a>

No. FFmpeg always writes a new file. With `-c copy` that is a copy of the bytes, not a re-encode: setting the title took a 3,347,913 byte file to 3,347,905 bytes, and the pictures and sound are the same.

A remux also drops `creation_time` unless you set it again. The title task lost it. To keep the date, pass it back with `-metadata creation_time=2026-11-02T09:14:00Z`.

Avoid `-map 0` on an MP4 with chapters. It copies the chapter track as a data stream, then the muxer writes its own, and the output had two `bin_data` streams.

## Inputs

Public files, no account needed. Download them into one folder and run the commands there.

- [`in.mp4`](https://cdn.rendobar.com/examples/strip-metadata/in.mp4): 30 s of Sintel, 1280x546, with a title, artist, comment, date, GPS location and three chapters.
- [`chapters.txt`](https://cdn.rendobar.com/examples/strip-metadata/chapters.txt): Three named chapters in FFmpeg's metadata file format.
- [`cover.jpg`](https://cdn.rendobar.com/examples/strip-metadata/cover.jpg): A 600x600 JPEG still of the baby dragon.
- [`song.mp3`](https://cdn.rendobar.com/examples/strip-metadata/song.mp3): 30 s of MP3 with ID3 title, artist, album and that cover embedded.

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/strip-metadata/in.mp4 \
  -o chapters.txt https://cdn.rendobar.com/examples/strip-metadata/chapters.txt \
  -o cover.jpg https://cdn.rendobar.com/examples/strip-metadata/cover.jpg \
  -o song.mp3 https://cdn.rendobar.com/examples/strip-metadata/song.mp3
```

## See the output

The pictures of each output are on the full page: [https://rendobar.com/ffmpeg/recipes/strip-metadata/](https://rendobar.com/ffmpeg/recipes/strip-metadata/)

## Related

- [FFprobe commands for video info, streams and JSON](get-video-info.md)
- [Convert audio formats with FFmpeg](convert-audio-format.md)
- [Add subtitles to a video with FFmpeg](add-subtitles.md)
- [Make an MP4 that plays everywhere with FFmpeg](web-playable-mp4.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0. Tags, chapters and cover added by us.

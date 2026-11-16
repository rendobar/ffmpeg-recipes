# Convert MP4 to HLS with FFmpeg

Run `ffmpeg -i in.mp4 -c copy -hls_time 6 -hls_playlist_type vod out.m3u8` to turn an MP4 into an HLS playlist and `.ts` segments without re-encoding. A copy can only cut on the keyframes the MP4 already has, so on our clip the segments came out 1.1 s to 11.6 s long. Re-encode with a keyframe every 2 seconds for segments of exactly 6 s, the shape an adaptive bitrate ladder needs.

Measured 2026-11-16. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### Fast: Convert an MP4 to HLS without re-encoding <a id="task-fast"></a>

Copies the streams, so it finishes at once. Segment lengths follow the keyframes already in the MP4.

```sh
ffmpeg -i in.mp4 -c copy -hls_time 6 -hls_playlist_type vod out.m3u8
```

**Result:** `out.m3u8` and 10 MPEG-TS segments, `out0.ts` to `out9.ts`, holding all 1440 frames. The segments run 1.1 s to 11.6 s, because a copy can only cut where the MP4 already has a keyframe. _(stream copy, 96 ms, 9.7 MB, 60 s long)_

- Segments: 10, from 1.1 s to 11.6 s
- Frames: 1440 of 1440

### Exact: Convert an MP4 to HLS with exact 6-second segments <a id="task-exact"></a>

Every segment the length you set, aligned across qualities. Re-encodes, so it takes longer.

```sh
ffmpeg -i in.mp4 -c:v libx264 -crf 23 -g 48 -sc_threshold 0 -c:a aac -b:a 128k -hls_time 6 -hls_playlist_type vod out.m3u8
```

**Result:** 10 segments of exactly 6.000 s each and a playlist with `#EXT-X-TARGETDURATION:6`. `-g 48` puts a keyframe every 2 s at 24 fps, and `-sc_threshold 0` stops x264 adding extra ones on scene cuts. _(re-encode, 4.4 s, 10.6 MB, 60 s long)_

- Segments: 10, each 6.000 s
- Keyframes: every 2 s (48 frames)

## Variants

### Build an adaptive bitrate ladder with a master playlist <a id="task-ladder"></a>

```sh
ffmpeg -i in.mp4 -filter_complex "[0:v]split=3[v0][v1][v2];[v1]scale=854:-2[v1s];[v2]scale=640:-2[v2s]" -map "[v0]" -map "[v1s]" -map "[v2s]" -map 0:a -map 0:a -map 0:a -c:v libx264 -crf 23 -g 48 -sc_threshold 0 -c:a aac -b:a 128k -hls_time 6 -hls_playlist_type vod -master_pl_name master.m3u8 -var_stream_map "v:0,a:0 v:1,a:1 v:2,a:2" -hls_segment_filename "stream_%v/seg_%03d.ts" "stream_%v/index.m3u8"
```

**Result:** `master.m3u8` plus `stream_0/` to `stream_2/` at 1280x546, 854x364 and 640x274, each with ten 6.000 s segments that start on the same frames. FFmpeg created the three folders itself. _(re-encode, 7.3 s, 20.6 MB, 60 s long)_

### Share one audio track across the ladder <a id="task-shared-audio"></a>

```sh
ffmpeg -i in.mp4 -filter_complex "[0:v]split=3[v0][v1][v2];[v1]scale=854:-2[v1s];[v2]scale=640:-2[v2s]" -map "[v0]" -map "[v1s]" -map "[v2s]" -map 0:a -c:v libx264 -crf 23 -g 48 -sc_threshold 0 -c:a aac -b:a 128k -hls_time 6 -hls_playlist_type vod -master_pl_name master.m3u8 -var_stream_map "v:0,agroup:aud v:1,agroup:aud v:2,agroup:aud a:0,agroup:aud" -hls_segment_filename "stream_%v/seg_%03d.ts" "stream_%v/index.m3u8"
```

**Result:** The audio is encoded once into `stream_3/`, and the master points every video rung at it with `#EXT-X-MEDIA:TYPE=AUDIO`. 18.4 MB in all, 2.1 MB less than the ladder with three copies of the audio. _(re-encode, 6.7 s, 18.4 MB, 60 s long)_

### Name the segment files <a id="task-naming"></a>

```sh
ffmpeg -i in.mp4 -c copy -hls_time 6 -hls_playlist_type vod -hls_segment_filename "seg_%03d.ts" out.m3u8
```

**Result:** `seg_000.ts` to `seg_009.ts`, the same 10 segments as the fast command. `%03d` pads the number to three digits so the files sort in order. _(stream copy, 86 ms, 9.7 MB, 60 s long)_

### Write fMP4 (.m4s) segments instead of .ts <a id="task-fmp4"></a>

```sh
ffmpeg -i in.mp4 -c copy -hls_time 6 -hls_playlist_type vod -hls_segment_type fmp4 out.m3u8
```

**Result:** `init.mp4` and `out0.m4s` to `out9.m4s`, with `#EXT-X-MAP` in the playlist. 9.27 MB against 9.70 MB for the `.ts` set, 4.4% less, because fragmented MP4 carries less packet overhead than MPEG-TS. _(stream copy, 86 ms, 9.3 MB, 60 s long)_

### Encrypt the segments with AES-128 <a id="task-aes"></a>

```sh
ffmpeg -i in.mp4 -c copy -hls_time 6 -hls_playlist_type vod -hls_key_info_file enc.keyinfo out.m3u8
```

**Result:** The playlist gains `#EXT-X-KEY:METHOD=AES-128,URI="enc.key"`. A segment on its own fails with "Invalid data found", and the playlist with the key decodes all 1440 frames. _(stream copy, 92 ms, 9.7 MB, 60 s long)_

### Write one .ts file instead of many segments <a id="task-single-file"></a>

```sh
ffmpeg -i in.mp4 -c copy -hls_time 6 -hls_playlist_type vod -hls_flags single_file out.m3u8
```

**Result:** One `out.ts` and a playlist that addresses the 10 segments inside it by `#EXT-X-BYTERANGE`, so there is one media file to upload instead of ten. _(stream copy, 83 ms, 9.7 MB, 60 s long)_

## Gotchas

### Why does my playlist only list the last 5 segments? <a id="last-five"></a>

Because FFmpeg's HLS muxer keeps 5 entries in the playlist unless you tell it otherwise, a default meant for live streams. With no options at all on our 60 s clip:

```sh
ffmpeg -i in.mp4 -c copy -f hls out.m3u8
```

**Result:** 14 segment files written, `out0.ts` to `out13.ts`, but the playlist starts at `#EXT-X-MEDIA-SEQUENCE:9` and plays 24.2 s of the 60.

Add `-hls_playlist_type vod`. It lists every segment and marks the playlist complete. `-hls_list_size 0` lists every segment too, and gave segments with the same MD5, but leaves out the `#EXT-X-PLAYLIST-TYPE:VOD` line.

### Why are my segments not the length I set with -hls_time? <a id="segment-length"></a>

A segment can only start on a keyframe. With `-c copy` FFmpeg uses the keyframes already in the MP4, so on our clip `-hls_time 6` gave segments from 1.1 s to 11.6 s and a `#EXT-X-TARGETDURATION` of 12.

Re-encode with a fixed keyframe interval that divides the segment length. `-g 48` alone is not enough, because x264 still adds a keyframe at each scene cut and restarts its count there:

```sh
ffmpeg -i in.mp4 -c:v libx264 -crf 23 -g 48 -c:a aac -b:a 128k -hls_time 6 -hls_playlist_type vod out.m3u8
```

**Result:** Segments from 4.25 s to 7.33 s. Adding `-sc_threshold 0` made all ten exactly 6.000 s.

### Do I need -b:v on each rung for the master playlist? <a id="bandwidth"></a>

Not on FFmpeg 8.0. The ladder above uses `-crf 23` on every rung and the master still carries `BANDWIDTH` and `AVERAGE-BANDWIDTH`, measured from the segments: 2,419,183 for the top rung, 1,295,695 and 874,575 below it. Older answers say the muxer fails with "Bandwidth info not available" without a bitrate. That no longer happens.

Setting a bitrate does not cap a rung either. We ran the same ladder with `-b:v:0 2500k -b:v:1 1200k -b:v:2 700k`:

```sh
ffmpeg -i in.mp4 -filter_complex "[0:v]split=3[v0][v1][v2];[v1]scale=854:-2[v1s];[v2]scale=640:-2[v2s]" -map "[v0]" -map "[v1s]" -map "[v2s]" -map 0:a -map 0:a -map 0:a -c:v libx264 -g 48 -sc_threshold 0 -b:v:0 2500k -b:v:1 1200k -b:v:2 700k -c:a aac -b:a 128k -hls_time 6 -hls_playlist_type vod -master_pl_name master.m3u8 -var_stream_map "v:0,a:0 v:1,a:1 v:2,a:2" -hls_segment_filename "stream_%v/seg_%03d.ts" "stream_%v/index.m3u8"
```

**Result:** 41.5 MB, twice the 20.6 MB of the CRF ladder, and the top rung peaked at 5,390,336 bits per second in the master. `-b:v` is an average target, not a ceiling.

## Inputs

Public files, no account needed. Download them into one folder and run the commands there.

- [`in.mp4`](https://cdn.rendobar.com/examples/mp4-to-hls/in.mp4): 60 s of Sintel, 1280x546, 24 fps, H.264 and AAC, keyframes on scene cuts (x264 defaults).
- [`enc.keyinfo`](https://cdn.rendobar.com/examples/mp4-to-hls/enc.keyinfo): Two lines: the key URI to write into the playlist (enc.key), then the key file to read (enc.key).
- [`enc.key`](https://cdn.rendobar.com/examples/mp4-to-hls/enc.key): 16 random bytes, the AES-128 key. Read through `enc.keyinfo`.

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/mp4-to-hls/in.mp4 \
  -o enc.keyinfo https://cdn.rendobar.com/examples/mp4-to-hls/enc.keyinfo \
  -o enc.key https://cdn.rendobar.com/examples/mp4-to-hls/enc.key
```

## See the output

The pictures of each output are on the full page: [https://rendobar.com/ffmpeg/recipes/mp4-to-hls/](https://rendobar.com/ffmpeg/recipes/mp4-to-hls/)

## Related

- [Convert HLS m3u8 to MP4 with FFmpeg](hls-to-mp4.md)
- [Encode H.264 and H.265 with FFmpeg](encode-h264.md)
- [Resize a video with FFmpeg](resize-video.md)
- [Make an MP4 that plays everywhere with FFmpeg](web-playable-mp4.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0. Cut to 60 s and packaged as HLS by us.

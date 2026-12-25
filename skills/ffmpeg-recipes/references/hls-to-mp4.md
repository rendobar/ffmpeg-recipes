# Convert HLS m3u8 to MP4 with FFmpeg

Run `ffmpeg -i in.m3u8 -c copy out.mp4`. FFmpeg reads the playlist, fetches every segment in order and writes their streams into one MP4 without re-encoding. On FFmpeg 8.0 you no longer need `-bsf:a aac_adtstoasc`: the output is the same file, byte for byte, with or without it.

Measured 2026-11-15. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### Copy: Convert an m3u8 playlist to MP4 <a id="task-copy"></a>

The playlist lists the segments directly. Every segment is copied, nothing is re-encoded.

```sh
ffmpeg -i in.m3u8 -c copy out.mp4
```

**Result:** All 6 segments in one MP4: 864 video frames, 36.0 s. 3.3% smaller than the 10.7 MB of .ts files, which carry MPEG-TS packet overhead. _(stream copy, 98 ms, 10.3 MB, 36.03 s long)_

- Frames: 864 of 864
- Segments joined: 6

### One rendition: Pick one quality from a master playlist <a id="task-rendition"></a>

The playlist is a master with several qualities and you want a specific one.

```sh
ffmpeg -i master.m3u8 -map 0:p:1 -c copy out.mp4
```

**Result:** The 640x272 rendition with its own audio, 864 frames. `0:p:1` is the second program, the second variant in the master. _(stream copy, 90 ms, 3.5 MB, 36.02 s long)_

- Picked: 640x272, variant 2 of 2
- Default pick: 1280x546, the highest

## Variants

### Make the MP4 start playing before it fully downloads <a id="task-faststart"></a>

```sh
ffmpeg -i in.m3u8 -c copy -movflags +faststart out.mp4
```

**Result:** Same size, same streams. The index (`moov`) moves from byte 10,294,728 to byte 40, ahead of the media data. _(stream copy, 90 ms, 10.3 MB, 36.03 s long)_

### Convert a master playlist with the default pick <a id="task-master-default"></a>

```sh
ffmpeg -i master.m3u8 -c copy out.mp4
```

**Result:** The 1280x546 variant. The file is byte for byte the one `in.m3u8` gave, because the master points at it. _(stream copy, 90 ms, 10.3 MB, 36.03 s long)_

### Convert HLS with fMP4 (.m4s) segments <a id="task-fmp4"></a>

```sh
ffmpeg -i fmp4.m3u8 -c copy out.mp4
```

**Result:** Same command, same 864 frames. FFmpeg reads `init.mp4` first, then the six `.m4s` segments. _(stream copy, 94 ms, 10.3 MB, 36.01 s long)_

### Convert an AES-128 encrypted HLS playlist <a id="task-aes"></a>

```sh
ffmpeg -allowed_extensions m3u8,ts,key -i enc.m3u8 -c copy out.mp4
```

**Result:** Decrypted on the fly. The MP4 has the same MD5 as the one from the unencrypted playlist. _(stream copy, 97 ms, 10.3 MB, 36.03 s long)_

### Convert with the aac_adtstoasc filter <a id="task-adtstoasc"></a>

```sh
ffmpeg -i in.m3u8 -c copy -bsf:a aac_adtstoasc out.mp4
```

**Result:** Same MD5 as the command without it. FFmpeg 8.0 applies the filter by itself when it writes AAC from TS into MP4. _(stream copy, 86 ms, 10.3 MB, 36.03 s long)_

### Re-encode while converting <a id="task-reencode"></a>

```sh
ffmpeg -i in.m3u8 -c:v libx264 -crf 23 -c:a aac out.mp4
```

**Result:** 8.6 MB of fresh H.264 and AAC, 864 frames. Only worth it when you need a different codec, size or bitrate. _(re-encode, 3.1 s, 8.6 MB, 36.04 s long)_

## Gotchas

### Do I still need -bsf:a aac_adtstoasc? <a id="adtstoasc"></a>

Not on current FFmpeg. AAC in MPEG-TS segments carries ADTS headers, and MP4 wants them gone. Older answers carry the flag because older builds stopped with "Malformed AAC bitstream detected" and asked for it. FFmpeg 8.0 adds it by itself: its verbose log says "Automatically inserted bitstream filter 'aac_adtstoasc'".

Run with and without it on the same playlist and the two MP4s have the same MD5, `475d5967...`. Adding it does no harm, so scripts that carry it keep working.

### Why does an encrypted playlist fail with "Error when loading first segment"? <a id="key-blocked"></a>

The HLS reader in FFmpeg 8.0 only opens files whose extension is on an allow list, and `.key` is not on it. The log says why one line higher:

```sh
ffmpeg -i enc.m3u8 -c copy out.mp4
```

**Result:** "Filename extension of 'enc.key' is not a common multimedia extension, blocked for security reasons." No MP4 is written.

Name the extensions the playlist needs with `-allowed_extensions`, before `-i`. With `m3u8,ts,key` FFmpeg reads the key, decrypts each segment and writes the same MP4 the unencrypted playlist gives.

### Protocol 'http' not on whitelist 'file,crypto,data' <a id="whitelist"></a>

A playlist read from disk may only open other local files. When that local m3u8 lists `http://` or `https://` segment URLs, FFmpeg refuses:

```sh
ffmpeg -i local.m3u8 -c copy out.mp4
```

**Result:** "Protocol 'http' not on whitelist 'file,crypto,data'!" then "Error when loading first segment".

Allow the network protocols for that input with `-protocol_whitelist file,http,https,tcp,tls,crypto` before `-i`. With the flag, FFmpeg passed the check and went on to connect to the segment's server.

### Which quality does FFmpeg pick from a master playlist? <a id="which-variant"></a>

The video with the highest resolution, wherever it sits in the list. We swapped the order of the two variants and FFmpeg still took the 1280x546 video. The audio is picked separately, so with variants that have different audio you can get the video of one and the sound of another.

`-map 0:p:N` takes video and audio from variant N together, counting from 0 in the order the master lists them. Run `ffprobe master.m3u8` to see the programs and their sizes first.

## Inputs

Public files, no account needed. Download them into one folder and run the commands there.

- [`in.m3u8`](https://cdn.rendobar.com/examples/hls-to-mp4/in.m3u8): VOD playlist of 36 s of Sintel, six 6 s MPEG-TS segments (in0.ts to in5.ts), 1280x546, H.264 + AAC. Read through `master.m3u8`.
- [`in0.ts`](https://cdn.rendobar.com/examples/hls-to-mp4/in0.ts): Segment 1 of in.m3u8. Read through `in.m3u8`, `master.m3u8`.
- [`in1.ts`](https://cdn.rendobar.com/examples/hls-to-mp4/in1.ts): Segment 2 of in.m3u8. Read through `in.m3u8`, `master.m3u8`.
- [`in2.ts`](https://cdn.rendobar.com/examples/hls-to-mp4/in2.ts): Segment 3 of in.m3u8. Read through `in.m3u8`, `master.m3u8`.
- [`in3.ts`](https://cdn.rendobar.com/examples/hls-to-mp4/in3.ts): Segment 4 of in.m3u8. Read through `in.m3u8`, `master.m3u8`.
- [`in4.ts`](https://cdn.rendobar.com/examples/hls-to-mp4/in4.ts): Segment 5 of in.m3u8. Read through `in.m3u8`, `master.m3u8`.
- [`in5.ts`](https://cdn.rendobar.com/examples/hls-to-mp4/in5.ts): Segment 6 of in.m3u8. Read through `in.m3u8`, `master.m3u8`.
- [`master.m3u8`](https://cdn.rendobar.com/examples/hls-to-mp4/master.m3u8): Master playlist with two variants: in.m3u8 (1280x546) and v1.m3u8 (640x272).
- [`v1.m3u8`](https://cdn.rendobar.com/examples/hls-to-mp4/v1.m3u8): The 640x272 rendition, six 6 s MPEG-TS segments (v1_0.ts to v1_5.ts), H.264 + AAC. Read through `master.m3u8`.
- [`v1_0.ts`](https://cdn.rendobar.com/examples/hls-to-mp4/v1_0.ts): Segment 1 of v1.m3u8. Read through `master.m3u8`.
- [`v1_1.ts`](https://cdn.rendobar.com/examples/hls-to-mp4/v1_1.ts): Segment 2 of v1.m3u8. Read through `master.m3u8`.
- [`v1_2.ts`](https://cdn.rendobar.com/examples/hls-to-mp4/v1_2.ts): Segment 3 of v1.m3u8. Read through `master.m3u8`.
- [`v1_3.ts`](https://cdn.rendobar.com/examples/hls-to-mp4/v1_3.ts): Segment 4 of v1.m3u8. Read through `master.m3u8`.
- [`v1_4.ts`](https://cdn.rendobar.com/examples/hls-to-mp4/v1_4.ts): Segment 5 of v1.m3u8. Read through `master.m3u8`.
- [`v1_5.ts`](https://cdn.rendobar.com/examples/hls-to-mp4/v1_5.ts): Segment 6 of v1.m3u8. Read through `master.m3u8`.
- [`fmp4.m3u8`](https://cdn.rendobar.com/examples/hls-to-mp4/fmp4.m3u8): The 1280x546 rendition with fragmented-MP4 segments: init.mp4 and fmp4_0.m4s to fmp4_5.m4s.
- [`init.mp4`](https://cdn.rendobar.com/examples/hls-to-mp4/init.mp4): Initialization segment of fmp4.m3u8. Read through `fmp4.m3u8`.
- [`fmp4_0.m4s`](https://cdn.rendobar.com/examples/hls-to-mp4/fmp4_0.m4s): Segment 1 of fmp4.m3u8. Read through `fmp4.m3u8`.
- [`fmp4_1.m4s`](https://cdn.rendobar.com/examples/hls-to-mp4/fmp4_1.m4s): Segment 2 of fmp4.m3u8. Read through `fmp4.m3u8`.
- [`fmp4_2.m4s`](https://cdn.rendobar.com/examples/hls-to-mp4/fmp4_2.m4s): Segment 3 of fmp4.m3u8. Read through `fmp4.m3u8`.
- [`fmp4_3.m4s`](https://cdn.rendobar.com/examples/hls-to-mp4/fmp4_3.m4s): Segment 4 of fmp4.m3u8. Read through `fmp4.m3u8`.
- [`fmp4_4.m4s`](https://cdn.rendobar.com/examples/hls-to-mp4/fmp4_4.m4s): Segment 5 of fmp4.m3u8. Read through `fmp4.m3u8`.
- [`fmp4_5.m4s`](https://cdn.rendobar.com/examples/hls-to-mp4/fmp4_5.m4s): Segment 6 of fmp4.m3u8. Read through `fmp4.m3u8`.
- [`enc.m3u8`](https://cdn.rendobar.com/examples/hls-to-mp4/enc.m3u8): The 1280x546 rendition encrypted with AES-128, key in enc.key next to it.
- [`enc.key`](https://cdn.rendobar.com/examples/hls-to-mp4/enc.key): The 16-byte AES-128 key enc.m3u8 points at. Read through `enc.m3u8`.
- [`enc0.ts`](https://cdn.rendobar.com/examples/hls-to-mp4/enc0.ts): Segment 1 of enc.m3u8. Read through `enc.m3u8`.
- [`enc1.ts`](https://cdn.rendobar.com/examples/hls-to-mp4/enc1.ts): Segment 2 of enc.m3u8. Read through `enc.m3u8`.
- [`enc2.ts`](https://cdn.rendobar.com/examples/hls-to-mp4/enc2.ts): Segment 3 of enc.m3u8. Read through `enc.m3u8`.
- [`enc3.ts`](https://cdn.rendobar.com/examples/hls-to-mp4/enc3.ts): Segment 4 of enc.m3u8. Read through `enc.m3u8`.
- [`enc4.ts`](https://cdn.rendobar.com/examples/hls-to-mp4/enc4.ts): Segment 5 of enc.m3u8. Read through `enc.m3u8`.
- [`enc5.ts`](https://cdn.rendobar.com/examples/hls-to-mp4/enc5.ts): Segment 6 of enc.m3u8. Read through `enc.m3u8`.

```sh
curl --create-dirs \
  -o in.m3u8 https://cdn.rendobar.com/examples/hls-to-mp4/in.m3u8 \
  -o in0.ts https://cdn.rendobar.com/examples/hls-to-mp4/in0.ts \
  -o in1.ts https://cdn.rendobar.com/examples/hls-to-mp4/in1.ts \
  -o in2.ts https://cdn.rendobar.com/examples/hls-to-mp4/in2.ts \
  -o in3.ts https://cdn.rendobar.com/examples/hls-to-mp4/in3.ts \
  -o in4.ts https://cdn.rendobar.com/examples/hls-to-mp4/in4.ts \
  -o in5.ts https://cdn.rendobar.com/examples/hls-to-mp4/in5.ts \
  -o master.m3u8 https://cdn.rendobar.com/examples/hls-to-mp4/master.m3u8 \
  -o v1.m3u8 https://cdn.rendobar.com/examples/hls-to-mp4/v1.m3u8 \
  -o v1_0.ts https://cdn.rendobar.com/examples/hls-to-mp4/v1_0.ts \
  -o v1_1.ts https://cdn.rendobar.com/examples/hls-to-mp4/v1_1.ts \
  -o v1_2.ts https://cdn.rendobar.com/examples/hls-to-mp4/v1_2.ts \
  -o v1_3.ts https://cdn.rendobar.com/examples/hls-to-mp4/v1_3.ts \
  -o v1_4.ts https://cdn.rendobar.com/examples/hls-to-mp4/v1_4.ts \
  -o v1_5.ts https://cdn.rendobar.com/examples/hls-to-mp4/v1_5.ts \
  -o fmp4.m3u8 https://cdn.rendobar.com/examples/hls-to-mp4/fmp4.m3u8 \
  -o init.mp4 https://cdn.rendobar.com/examples/hls-to-mp4/init.mp4 \
  -o fmp4_0.m4s https://cdn.rendobar.com/examples/hls-to-mp4/fmp4_0.m4s \
  -o fmp4_1.m4s https://cdn.rendobar.com/examples/hls-to-mp4/fmp4_1.m4s \
  -o fmp4_2.m4s https://cdn.rendobar.com/examples/hls-to-mp4/fmp4_2.m4s \
  -o fmp4_3.m4s https://cdn.rendobar.com/examples/hls-to-mp4/fmp4_3.m4s \
  -o fmp4_4.m4s https://cdn.rendobar.com/examples/hls-to-mp4/fmp4_4.m4s \
  -o fmp4_5.m4s https://cdn.rendobar.com/examples/hls-to-mp4/fmp4_5.m4s \
  -o enc.m3u8 https://cdn.rendobar.com/examples/hls-to-mp4/enc.m3u8 \
  -o enc.key https://cdn.rendobar.com/examples/hls-to-mp4/enc.key \
  -o enc0.ts https://cdn.rendobar.com/examples/hls-to-mp4/enc0.ts \
  -o enc1.ts https://cdn.rendobar.com/examples/hls-to-mp4/enc1.ts \
  -o enc2.ts https://cdn.rendobar.com/examples/hls-to-mp4/enc2.ts \
  -o enc3.ts https://cdn.rendobar.com/examples/hls-to-mp4/enc3.ts \
  -o enc4.ts https://cdn.rendobar.com/examples/hls-to-mp4/enc4.ts \
  -o enc5.ts https://cdn.rendobar.com/examples/hls-to-mp4/enc5.ts
```

## See the output

The pictures of each output are on the full page: [https://rendobar.com/ffmpeg/recipes/hls-to-mp4/](https://rendobar.com/ffmpeg/recipes/hls-to-mp4/)

## Related

- [Convert MOV, MKV, WebM or AVI to MP4 with FFmpeg](convert-to-mp4.md)
- [Make an MP4 that plays everywhere with FFmpeg](web-playable-mp4.md)
- [Trim a video with FFmpeg](trim-video.md)
- [Merge and concatenate videos with FFmpeg](concat-videos.md)
- [Convert MP4 to HLS with FFmpeg](mp4-to-hls.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0. Cut to 36 s and packaged as HLS by us.

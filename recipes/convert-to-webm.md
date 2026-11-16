# Convert video to WebM with FFmpeg

Run `ffmpeg -i in.mp4 -c:v libvpx-vp9 -crf 31 -b:v 0 -row-mt 1 -c:a libopus out.webm`. CRF sets the quality (0 to 63, lower is better), `-row-mt 1` lets libvpx use more threads, and Opus is the audio WebM expects. For a smaller file at the same quality, use AV1 with `libaom-av1`: on our clip it scored the same VMAF in 41% less video data.

Measured 2026-11-15. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### VP9: Convert MP4 to WebM (VP9 + Opus) <a id="task-vp9"></a>

The usual WebM. Smaller than H.264 at the same quality.

```sh
ffmpeg -i in.mp4 -c:v libvpx-vp9 -crf 31 -b:v 0 -row-mt 1 -c:a libopus out.webm
```

**Result:** VMAF 97.8. 7.3 MB of video, 9% less than H.264 at CRF 23 (VMAF 97.6) on the same clip. libopus picked about 84 kb/s. _(re-encode, 25.4 s, 7.7 MB, 30.02 s long)_

- VMAF: 97.8
- Video data: 7.3 MB

### AV1: Convert to AV1 WebM <a id="task-av1"></a>

The smallest file for the same quality, for players that decode AV1.

```sh
ffmpeg -i in.mp4 -c:v libaom-av1 -crf 30 -cpu-used 6 -row-mt 1 -c:a libopus out.webm
```

**Result:** VMAF 97.7, level with VP9, in 4.3 MB of video: 41% smaller than the VP9 file. _(re-encode, 32.7 s, 4.6 MB, 30.02 s long)_

- VMAF: 97.7
- Video data: 4.3 MB, 41% under VP9

## Variants

### Encode VP9 in two passes <a id="task-two-pass"></a>

```sh
ffmpeg -i in.mp4 -c:v libvpx-vp9 -crf 31 -b:v 0 -row-mt 1 -pass 1 -an -f null - && ffmpeg -i in.mp4 -c:v libvpx-vp9 -crf 31 -b:v 0 -row-mt 1 -pass 2 -c:a libopus out.webm
```

**Result:** VMAF 98.2 in 6.5 MB of video: smaller and better than one pass at the same CRF. Pass 1 leaves `ffmpeg2pass-0.log` next to the input. _(re-encode, 1.8 s, 6.8 MB, 30.02 s long)_

### Encode VP9 faster <a id="task-faster"></a>

```sh
ffmpeg -i in.mp4 -c:v libvpx-vp9 -crf 31 -b:v 0 -row-mt 1 -cpu-used 4 -c:a libopus out.webm
```

**Result:** VMAF 97.5 against 97.8, and 1% bigger. `-cpu-used` runs from -8 to 8 in libvpx-vp9, default 1, and higher is faster. _(re-encode, 10.5 s, 7.8 MB, 30.02 s long)_

### Encode VP9 with -crf and no -b:v <a id="task-no-bv"></a>

```sh
ffmpeg -i in.mp4 -c:v libvpx-vp9 -crf 31 -row-mt 1 -c:a libopus out.webm
```

**Result:** The same video stream as with `-b:v 0`, MD5 for MD5, on FFmpeg 8.0. _(re-encode, 25.6 s, 7.7 MB, 30.02 s long)_

### Make a WebM with a transparent background <a id="task-alpha"></a>

```sh
ffmpeg -loop 1 -t 3 -i logo.png -vf fade=in:st=0:d=1:alpha=1 -c:v libvpx-vp9 -pix_fmt yuva420p out.webm
```

**Result:** 3 s of the logo fading in over transparency, 512x512. The file is tagged `alpha_mode=1` and decodes as `yuva420p`. _(re-encode, 936 ms, 26 KB, 3 s long)_

### Make a VP8 WebM for old players <a id="task-vp8"></a>

```sh
ffmpeg -i in.mp4 -c:v libvpx -crf 10 -b:v 1M -c:a libvorbis out.webm
```

**Result:** VMAF 90.2. With VP8, `-b:v` is a ceiling and `-crf` the target inside it, so 1M decides the size here. _(re-encode, 10.0 s, 4.1 MB, 30.02 s long)_

## Gotchas

### Do I still need -b:v 0 with -crf? <a id="b-v-0"></a>

Not on FFmpeg 8.0. The VP9 wiki and older answers say `-b:v 0` is required for constant quality, and that `-crf` alone runs constrained quality under a default bitrate. On 8.0 the two commands wrote the same video stream, MD5 `8d530f4e...` both times.

Keep it in scripts anyway. It changes nothing on 8.0 and it pins the mode on builds you have not tested.

### VP9 or AV1? <a id="vp9-or-av1"></a>

AV1 gives the smaller file. At the settings above both scored VMAF 97.7 to 97.8, with 7.3 MB of VP9 video against 4.3 MB of AV1. H.264 at CRF 23 needed 8.1 MB for VMAF 97.6.

Check which AV1 encoders your FFmpeg has before you copy a command:

```sh
ffmpeg -hide_banner -encoders | grep av1
```

**Result:** This build lists `libaom-av1` and hardware encoders such as `av1_nvenc` and `av1_qsv`, and no `libsvtav1`. A command that names `libsvtav1` fails on it with "Unknown encoder 'libsvtav1'".

### Why does my transparent WebM show a black background? <a id="alpha-black"></a>

FFmpeg's built-in VP9 decoder ignores the alpha channel, so anything decoded with it loses the transparency. ffprobe reports the file as `yuv420p` for the same reason, which makes it look as if the alpha was never written.

Ask for the libvpx decoder before the input:

```sh
ffmpeg -c:v libvpx-vp9 -i out.webm -f null -
```

**Result:** The stream decodes as `yuva420p`, 655,360 bytes a frame at 512x512: the alpha plane is there. The pictures above show the difference in an overlay.

## Inputs

Public files, no account needed. Download them into one folder and run the commands there.

- [`in.mp4`](https://cdn.rendobar.com/examples/convert-to-webm/in.mp4): 30 s of Sintel, 1280x546, 24 fps, H.264 at CRF 14 (26.4 MB), AAC stereo.
- [`logo.png`](https://cdn.rendobar.com/examples/convert-to-webm/logo.png): The Rendobar mark, 512x512 PNG with a transparent background.

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/convert-to-webm/in.mp4 \
  -o logo.png https://cdn.rendobar.com/examples/convert-to-webm/logo.png
```

## See the output

The pictures of each output are on the full page: [https://rendobar.com/ffmpeg/recipes/convert-to-webm/](https://rendobar.com/ffmpeg/recipes/convert-to-webm/)

## Related

- [Encode H.264 and H.265 with FFmpeg](encode-h264.md)
- [Convert MOV, MKV, WebM or AVI to MP4 with FFmpeg](convert-to-mp4.md)
- [Compress a video with FFmpeg](compress-video.md)
- [Convert MP4 to GIF with FFmpeg](mp4-to-gif.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0. Cut to 30 s and scaled to 1280x546 by us.

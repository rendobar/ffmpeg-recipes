# ffmpeg-api

FFmpeg commands that were run on real footage, each one listed with what it produced. There are 44 recipes and 498 commands for cutting, converting, compressing, captioning and mixing audio, with the gotchas people hit and public input files to try every command on.

## Recipes

### Convert and compress

- [Batch convert a folder](recipes/batch-convert-videos.md): FFmpeg converts one file per command, so wrap it in a bash `for` loop.
- [Compress a video](recipes/compress-video.md): Re-encode with `-crf 28`. Higher CRF means a smaller file and a softer picture, and on the test clip 28 cut the size to a third.
- [Convert to MP4](recipes/convert-to-mp4.md): If the file already holds H.264 or H.265 video and AAC audio, run `ffmpeg -i in.mov -c copy out.mp4`.
- [Convert to WebM](recipes/convert-to-webm.md): Run `ffmpeg -i in.mp4 -c:v libvpx-vp9 -crf 31 -b:v 0 -row-mt 1 -c:a libopus out.webm`.
- [Encode H.264 and H.265](recipes/encode-h264.md): For H.264, run `ffmpeg -i in.mp4 -c:v libx264 -crf 23 -c:a copy out.mp4`.
- [Convert HLS to MP4](recipes/hls-to-mp4.md): Run `ffmpeg -i in.m3u8 -c copy out.mp4`.
- [Convert MP4 to HLS](recipes/mp4-to-hls.md): Run `ffmpeg -i in.mp4 -c copy -hls_time 6 -hls_playlist_type vod out.m3u8` to turn an MP4 into an HLS playlist and `.ts` segments without re-encoding.
- [Web-playable MP4](recipes/web-playable-mp4.md): Encode with `-c:v libx264 -profile:v high -pix_fmt yuv420p -c:a aac -movflags +faststart`.

### Cut, join and reshape

- [Blurred background](recipes/blurred-background-video.md): Split the video in two. Scale one copy to fill the whole frame, crop it and blur it, scale the other to fit, then overlay it in the middle.
- [Change frame rate](recipes/change-frame-rate.md): Use `-vf fps=30`. FFmpeg repeats or drops frames to hit the new rate and the video keeps its length and speed.
- [Change video speed](recipes/change-video-speed.md): Divide the timestamps with `setpts` to change the picture speed, and set `atempo` to the same factor so the sound keeps up.
- [Merge videos](recipes/concat-videos.md): Write the files into `list.txt` as `file 'a.mp4'` lines and run `ffmpeg -f concat -i list.txt -c copy out.mp4`.
- [Create a blank video](recipes/create-blank-video.md): Use `-f lavfi -i color=c=black:s=1920x1080:r=30` for the picture, `-f lavfi -i anullsrc` for silent audio and `-t` for the length.
- [Crop a video](recipes/crop-video.md): Use `-vf crop=w:h:x:y`. The first two numbers are the size to keep, the last two are where its top-left corner sits.
- [Loop a video](recipes/loop-video.md): Put `-stream_loop` before `-i`: `-stream_loop 3` plays the file four times, `-stream_loop -1` forever until `-t` or `-shortest` stops it.
- [Resize a video](recipes/resize-video.md): Use `-vf scale=1280:-2`. FFmpeg sets the width to 1280 and picks the height that keeps the shape, rounded to an even number so H.264 accepts it.
- [Rotate a video](recipes/rotate-video.md): Use `-vf transpose=1` to turn the picture 90 degrees clockwise, or `transpose=2` for counterclockwise.
- [Split a video](recipes/split-video.md): Use the segment muxer. `-f segment -segment_time 25` with `-c copy` writes numbered parts in one pass, each starting on a keyframe.
- [Stack videos](recipes/stack-videos.md): Use `hstack` for side by side, `vstack` for top and bottom and `xstack` for a grid.
- [Trim a video](recipes/trim-video.md): Put `-ss` before `-i`. Add `-c copy` for an instant cut that starts on the nearest keyframe, or re-encode for a cut that starts on the exact frame.

### Text, logos and fades

- [Add subtitles](recipes/add-subtitles.md): For a track viewers can turn off, mux the SRT in with `-c copy -c:s mov_text`.
- [Add text to a video](recipes/add-text-to-video.md): Use the `drawtext` filter with a font file, the text, a size, a colour and a position: `x=(w-tw)/2` centers it.
- [Add a watermark](recipes/add-watermark.md): Feed the logo in as a second input and draw it with `overlay=W-w-24:H-h-24` for the bottom-right corner with a 24 px margin.
- [Fade in and out](recipes/fade-in-out.md): Use `fade` for the picture and `afade` for the sound, with `d` for the length and `st` for the start time.
- [Picture in picture](recipes/picture-in-picture.md): For picture in picture, scale the second video with `scale` and place it on the first with `overlay=W-w-24:H-h-24` for the bottom-right corner.

### Frames, images and GIFs

- [Image and audio to video](recipes/image-to-video.md): Loop the image with `-loop 1`, add the audio as a second input and stop at the end of the audio with `-shortest`.
- [Images to video](recipes/images-to-video.md): Name your images `img001.png`, `img002.png` and so on, set how long each one shows with `-framerate`, and add `-pix_fmt yuv420p` so the video plays everywhere.
- [MP4 to GIF](recipes/mp4-to-gif.md): Cut the clip with `-ss` and `-t`, lower the frame rate and width, and build a palette from the clip itself with `palettegen` and `paletteuse` in one command.
- [Extract a thumbnail](recipes/video-thumbnail.md): Put `-ss` before `-i`, then `-frames:v 1` and `-q:v 2` for a sharp JPEG: `ffmpeg -ss 65 -i in.mp4 -frames:v 1 -q:v 2 out.jpg`.
- [Extract frames](recipes/video-to-frames.md): Use the `fps` filter with a numbered file name: `ffmpeg -i in.mp4 -vf fps=1:round=up -q:v 2 frame_%04d.jpg`.
- [Contact sheet](recipes/video-to-images-grid.md): Sample frames with `fps` or `select`, shrink them with `scale`, and lay them out with `tile`: `ffmpeg -i in.mp4 -vf "fps=1/10,scale=320:-2,tile=4x3" -frames:v 1 -q:v 2 out.jpg`.

### Audio

- [Add audio to a video](recipes/add-audio-to-video.md): Name both files, then pick the streams: `-map 0:v -map 1:a` keeps the video of the first file and the audio of the second.
- [Convert audio formats](recipes/convert-audio-format.md): Name the encoder and a quality: `-c:a libmp3lame -q:a 2` turns WAV, FLAC or M4A into a variable-bitrate MP3, and the tags come across on their own.
- [Extract audio](recipes/extract-audio.md): Add `-vn` to drop the video and `-c:a copy` to keep the audio exactly as it is, in a file type that fits its codec (`.m4a` for the AAC inside most MP4 files).
- [Mix audio tracks](recipes/mix-audio.md): Lower the music with `volume`, then mix it with the dialogue using `amix=inputs=2:duration=first:normalize=0`.
- [Mute a section](recipes/mute-audio-section.md): Set `volume=0` with an `enable` range in seconds, `between(t,17,19.5)`, and copy the video with `-c:v copy`.
- [Normalize audio](recipes/normalize-audio.md): Run `loudnorm` with a target, add `-ar 48000`, and keep the picture with `-c:v copy`.
- [Remove audio](recipes/remove-audio.md): Add `-an` to drop the audio and `-c:v copy` to keep the video as it is.
- [Remove silence](recipes/remove-silence.md): For audio, use `silenceremove`: `start_periods=1` trims the silence at the start, `stop_periods=-1` shortens every pause after it, and `stop_duration` is how much of each pause stays.

### Inspect and clean up

- [Check a video for errors](recipes/check-video-corruption.md): Decode the whole file to nowhere: `ffmpeg -v warning -i in.mp4 -f null -`.
- [Extract subtitles](recipes/extract-subtitles.md): Run `ffmpeg -i in.mkv -map 0:s:0 -c copy out.srt` to extract the first subtitle track from an MKV as an SRT file.
- [Get video info](recipes/get-video-info.md): Use ffprobe, which ships with FFmpeg. `-show_entries` picks the fields, `-of csv=p=0` prints a bare value and `-of json` prints JSON.
- [Remove duplicate frames](recipes/remove-duplicate-frames.md): Run `-vf mpdecimate -fps_mode vfr` and copy the audio.
- [Strip metadata](recipes/strip-metadata.md): `-map_metadata -1` drops the tags, `-map_chapters -1` drops the chapters, and `-c copy` keeps the video and audio untouched.

## Run a command locally

1. Install FFmpeg 8.0 or newer with `ffmpeg` and `ffprobe` on your PATH. Check with `ffmpeg -version`.
2. Open a recipe and download the files listed under **Inputs** into one folder. They are public URLs and need no account. Each recipe ends with a `curl` line that fetches all of them.
3. Run the command from that folder. The output lands next to the inputs, under the name the command gives it.

The commands are written for a POSIX shell such as bash or zsh. FFmpeg asks before it overwrites a file, so add `-y` after `ffmpeg` to rerun a command in the same folder.

## Test

`node scripts/check.mjs` downloads the inputs of three small recipes into a temp folder, runs their answer commands with your local `ffmpeg` and fails if any command exits with an error. It needs Node 22.18 or newer.

## Run any of these as an API call

Rendobar runs the same FFmpeg command as a job. Send the command with the URLs of its inputs and the job returns a hosted output file. It needs a Rendobar API key in `RENDOBAR_API_KEY`.

The [trim a video](recipes/trim-video.md) command `ffmpeg -ss 65 -i in.mp4 -t 30 -c:v libx264 -crf 20 -c:a aac out.mp4` as a job:

```sh
curl https://api.rendobar.com/jobs \
  -H "Authorization: Bearer $RENDOBAR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
  "type": "ffmpeg",
  "inputs": {
    "in.mp4": "https://cdn.rendobar.com/examples/trim-video/in.mp4"
  },
  "params": {
    "command": "ffmpeg -ss 65 -i in.mp4 -t 30 -c:v libx264 -crf 20 -c:a aac out.mp4"
  }
}'
```

With the `@rendobar/sdk` package:

```ts
import { createClient } from "@rendobar/sdk";

const rb = createClient({ apiKey: process.env.RENDOBAR_API_KEY });

const job = await rb.jobs.run({
  type: "ffmpeg",
  inputs: {
    "in.mp4": "https://cdn.rendobar.com/examples/trim-video/in.mp4",
  },
  params: {
    command: "ffmpeg -ss 65 -i in.mp4 -t 30 -c:v libx264 -crf 20 -c:a aac out.mp4",
  },
});

console.log(job.output.file.url);
```

More on the [FFmpeg API](https://rendobar.com/ffmpeg/).

## How this repo is built

The files under `recipes/`, this README and `recipes.json` are generated by `scripts/generate.mjs` from the recipe data behind [rendobar.com/ffmpeg/recipes](https://rendobar.com/ffmpeg/recipes/). `recipes.json` holds every recipe for use in code.

## Credits

The footage is [Sintel](https://durian.blender.org/) by the Blender Foundation, licensed CC BY 3.0. Each recipe notes how its clips were cut or changed for the test.

## License

MIT for the commands, scripts and text. The footage keeps its CC BY 3.0 license.

---
name: ffmpeg-recipes
description: FFmpeg and ffprobe commands that were run on real footage and measured. Use when the user asks for an FFmpeg or ffprobe command, or wants to convert, compress, trim, split, join, resize, crop, rotate, loop, speed up or stack videos, add text, subtitles, a watermark, fades or audio, make a GIF, thumbnails or frames, extract, mix or normalize audio, convert to or from HLS, inspect a file, or fix an FFmpeg error message.
---

# FFmpeg recipes

45 recipes, each run with FFmpeg 8.0 on real footage. Each file in `references/` holds the measured answer commands, variants, gotchas and public test inputs for one task.

## How to answer

1. Find the closest recipe below and read its file in `references/` before writing a command.
2. Start from that recipe's answer command. Change only file names and values the user gave, and keep the flags the recipe explains, such as `-pix_fmt yuv420p`, `-movflags +faststart` or the `-2` in `scale`.
3. Most recipes have two answers, usually a fast one and an exact or careful one. Say which one you picked and why, and quote its measured result so the user knows what to expect.
4. For an error message, look it up in `references/ERRORS.md`. For a flag, see `references/GLOSSARY.md`.
5. When no recipe fits, write the command from what you know and say it hasn't been measured.

## Recipes

### Convert and compress

- Batch convert a folder: `references/batch-convert-videos.md`. FFmpeg converts one file per command, so wrap it in a bash `for` loop.
- Compress a video: `references/compress-video.md`. Re-encode with `-crf 28`. Higher CRF means a smaller file and a softer picture, and on the test clip 28 cut the size to a third.
- Convert to MP4: `references/convert-to-mp4.md`. If the file already holds H.264 or H.265 video and AAC audio, run `ffmpeg -i in.mov -c copy out.mp4`.
- Convert to WebM: `references/convert-to-webm.md`. Run `ffmpeg -i in.mp4 -c:v libvpx-vp9 -crf 31 -b:v 0 -row-mt 1 -c:a libopus out.webm`.
- Encode H.264 and H.265: `references/encode-h264.md`. For H.264, run `ffmpeg -i in.mp4 -c:v libx264 -crf 23 -c:a copy out.mp4`.
- Convert HLS to MP4: `references/hls-to-mp4.md`. Run `ffmpeg -i in.m3u8 -c copy out.mp4`.
- Convert MP4 to HLS: `references/mp4-to-hls.md`. Run `ffmpeg -i in.mp4 -c copy -hls_time 6 -hls_playlist_type vod out.m3u8` to turn an MP4 into an HLS playlist and `.ts` segments without re-encoding.
- Web-playable MP4: `references/web-playable-mp4.md`. Encode with `-c:v libx264 -profile:v high -pix_fmt yuv420p -c:a aac -movflags +faststart`.

### Cut, join and reshape

- Blurred background: `references/blurred-background-video.md`. Split the video in two. Scale one copy to fill the whole frame, crop it and blur it, scale the other to fit, then overlay it in the middle.
- Change frame rate: `references/change-frame-rate.md`. Use `-vf fps=30`. FFmpeg repeats or drops frames to hit the new rate and the video keeps its length and speed.
- Change video speed: `references/change-video-speed.md`. Divide the timestamps with `setpts` to change the picture speed, and set `atempo` to the same factor so the sound keeps up.
- Merge videos: `references/concat-videos.md`. Write the files into `list.txt` as `file 'a.mp4'` lines and run `ffmpeg -f concat -i list.txt -c copy out.mp4`.
- Create a blank video: `references/create-blank-video.md`. Use `-f lavfi -i color=c=black:s=1920x1080:r=30` for the picture, `-f lavfi -i anullsrc` for silent audio and `-t` for the length.
- Crop a video: `references/crop-video.md`. Use `-vf crop=w:h:x:y`. The first two numbers are the size to keep, the last two are where its top-left corner sits.
- Loop a video: `references/loop-video.md`. Put `-stream_loop` before `-i`: `-stream_loop 3` plays the file four times, `-stream_loop -1` forever until `-t` or `-shortest` stops it.
- Resize a video: `references/resize-video.md`. Use `-vf scale=1280:-2`. FFmpeg sets the width to 1280 and picks the height that keeps the shape, rounded to an even number so H.264 accepts it.
- Rotate a video: `references/rotate-video.md`. Use `-vf transpose=1` to turn the picture 90 degrees clockwise, or `transpose=2` for counterclockwise.
- Split a video: `references/split-video.md`. Use the segment muxer. `-f segment -segment_time 25` with `-c copy` writes numbered parts in one pass, each starting on a keyframe.
- Stack videos: `references/stack-videos.md`. Use `hstack` for side by side, `vstack` for top and bottom and `xstack` for a grid.
- Trim a video: `references/trim-video.md`. Put `-ss` before `-i`. Add `-c copy` for an instant cut that starts on the nearest keyframe, or re-encode for a cut that starts on the exact frame.

### Text, logos and fades

- Add subtitles: `references/add-subtitles.md`. For a track viewers can turn off, mux the SRT in with `-c copy -c:s mov_text`.
- Add text to a video: `references/add-text-to-video.md`. Use the `drawtext` filter with a font file, the text, a size, a colour and a position: `x=(w-tw)/2` centers it.
- Add a watermark: `references/add-watermark.md`. Feed the logo in as a second input and draw it with `overlay=W-w-24:H-h-24` for the bottom-right corner with a 24 px margin.
- Fade in and out: `references/fade-in-out.md`. Use `fade` for the picture and `afade` for the sound, with `d` for the length and `st` for the start time.
- Picture in picture: `references/picture-in-picture.md`. For picture in picture, scale the second video with `scale` and place it on the first with `overlay=W-w-24:H-h-24` for the bottom-right corner.

### Frames, images and GIFs

- Image and audio to video: `references/image-to-video.md`. Loop the image with `-loop 1`, add the audio as a second input and stop at the end of the audio with `-shortest`.
- Images to video: `references/images-to-video.md`. Name your images `img001.png`, `img002.png` and so on, set how long each one shows with `-framerate`, and add `-pix_fmt yuv420p` so the video plays everywhere.
- MP4 to GIF: `references/mp4-to-gif.md`. Cut the clip with `-ss` and `-t`, lower the frame rate and width, and build a palette from the clip itself with `palettegen` and `paletteuse` in one command.
- Extract a thumbnail: `references/video-thumbnail.md`. Put `-ss` before `-i`, then `-frames:v 1` and `-q:v 2` for a sharp JPEG: `ffmpeg -ss 65 -i in.mp4 -frames:v 1 -q:v 2 out.jpg`.
- Extract frames: `references/video-to-frames.md`. Use the `fps` filter with a numbered file name: `ffmpeg -i in.mp4 -vf fps=1:round=up -q:v 2 frame_%04d.jpg`.
- Contact sheet: `references/video-to-images-grid.md`. Sample frames with `fps` or `select`, shrink them with `scale`, and lay them out with `tile`: `ffmpeg -i in.mp4 -vf "fps=1/10,scale=320:-2,tile=4x3" -frames:v 1 -q:v 2 out.jpg`.

### Audio

- Add audio to a video: `references/add-audio-to-video.md`. Run `ffmpeg -i in.mp4 -i audio.m4a -map 0:v -map 1:a -c copy -shortest out.mp4`.
- Convert audio formats: `references/convert-audio-format.md`. Name the encoder and a quality: `-c:a libmp3lame -q:a 2` turns WAV, FLAC or M4A into a variable-bitrate MP3, and the tags come across on their own.
- Extract audio: `references/extract-audio.md`. Run `ffmpeg -i in.mp4 -vn -c:a copy out.m4a`.
- Mix audio tracks: `references/mix-audio.md`. Lower the music with `volume`, then mix it with the dialogue using `amix=inputs=2:duration=first:normalize=0`.
- Mute a section: `references/mute-audio-section.md`. Set `volume=0` with an `enable` range in seconds, `between(t,17,19.5)`, and copy the video with `-c:v copy`.
- Normalize audio: `references/normalize-audio.md`. Run `loudnorm` with a target, add `-ar 48000`, and keep the picture with `-c:v copy`.
- Remove audio: `references/remove-audio.md`. Add `-an` to drop the audio and `-c:v copy` to keep the video as it is.
- Remove silence: `references/remove-silence.md`. For audio, use `silenceremove`: `start_periods=1` trims the silence at the start, `stop_periods=-1` shortens every pause after it, and `stop_duration` is how much of each pause stays.

### Inspect and clean up

- Check a video for errors: `references/check-video-corruption.md`. Decode the whole file to nowhere: `ffmpeg -v warning -i in.mp4 -f null -`.
- Extract subtitles: `references/extract-subtitles.md`. Run `ffmpeg -i in.mkv -map 0:s:0 -c copy out.srt` to extract the first subtitle track from an MKV as an SRT file.
- FFprobe video info: `references/get-video-info.md`. `ffprobe` is the inspection tool that ships with FFmpeg.
- Make FFmpeg quieter: `references/quiet-ffmpeg-output.md`. Put `-loglevel error` before the input. A command that works then prints nothing, and one that fails still prints why.
- Remove duplicate frames: `references/remove-duplicate-frames.md`. Run `-vf mpdecimate -fps_mode vfr` and copy the audio.
- Strip metadata: `references/strip-metadata.md`. `-map_metadata -1` drops the tags, `-map_chapters -1` drops the chapters, and `-c copy` keeps the video and audio untouched.

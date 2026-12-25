# Sample media files for FFmpeg

{{sampleCount}} public test files: video, audio, images, subtitles and HLS playlists. They are served from `cdn.rendobar.com` and need no account. Use them in your own commands, tests, tutorials and bug reports. The URLs are permanent.

FFmpeg reads a URL the same way as a local file:

```sh
ffmpeg -i https://cdn.rendobar.com/samples/sintel-720p-20s.mp4 -t 5 -c copy clip.mp4
```

## General-purpose files

{{general}}

The HLS playlist reads its segments from the folder it sits in, so give FFmpeg the URL. A downloaded copy of the playlist alone has no segments to read.

## Files by recipe

Each [recipe](README.md#cheat-sheet) was measured on the files below, and each recipe page has one `curl` call that downloads them. File names such as `in.mp4` repeat between recipes while the files differ, so copy the full URL.

{{byRecipe}}

## Credits and license

The footage and audio are from [Sintel](https://durian.blender.org/), © Blender Foundation, licensed [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). You may use and change these files for any purpose if you keep that credit. `Inter.ttf` is [Inter](https://rsms.me/inter/) under the SIL Open Font License. The logo files show the Rendobar mark.

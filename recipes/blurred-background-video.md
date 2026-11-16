# Add a blurred background to a video with FFmpeg

Split the video in two. Scale one copy to fill the whole frame, crop it and blur it, scale the other to fit, then overlay it in the middle. Name the output size in both `scale` filters, so a horizontal clip comes out exactly 1080x1920 for Shorts, Reels and TikTok, and a vertical clip exactly 1920x1080.

Measured 2026-11-16. Run times are the best of three runs with FFmpeg 8.0 on one desktop machine, so read them as relative.

## Answer

### To 9:16: Turn a horizontal video into 9:16 with a blurred background <a id="task-to-vertical"></a>

A landscape video for Shorts, Reels or TikTok.

```sh
ffmpeg -i in.mp4 -filter_complex "[0:v]split[a][b];[a]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=40[bg];[b]scale=1080:-2[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2,setsar=1[v]" -map "[v]" -map 0:a -c:v libx264 -crf 20 -c:a copy out.mp4
```

**Result:** 1080x1920 for Shorts, Reels and TikTok. The 1280x720 clip sits in the middle at 1080x608, with a zoomed, blurred copy of itself in the 656 px above and below. _(re-encode, 3.7 s, 6.2 MB, 12 s long)_

- Frame: 1080x1920
- Video: 1080x608, centred

### To 16:9: Turn a vertical video into 16:9 with blurred sides <a id="task-to-horizontal"></a>

A phone video for YouTube or a landscape player.

```sh
ffmpeg -i vertical.mp4 -filter_complex "[0:v]split[a][b];[a]scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,boxblur=40[bg];[b]scale=-2:1080[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2,setsar=1[v]" -map "[v]" -map 0:a -c:v libx264 -crf 20 -c:a copy out.mp4
```

**Result:** 1920x1080. The 720x1280 phone clip is scaled to 608x1080 in the centre, and the blurred sides are the same clip zoomed to 1920 wide. _(re-encode, 2.7 s, 3.7 MB, 8.5 s long)_

- Frame: 1920x1080
- Video: 608x1080, centred

## Variants

### Make a square video with a blurred background <a id="task-square"></a>

```sh
ffmpeg -i in.mp4 -filter_complex "[0:v]split[a][b];[a]scale=1080:1080:force_original_aspect_ratio=increase,crop=1080:1080,boxblur=40[bg];[b]scale=1080:-2[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2,setsar=1[v]" -map "[v]" -map 0:a -c:v libx264 -crf 20 -c:a copy out.mp4
```

**Result:** 1080x1080 for a feed post. The 1080x608 picture has 236 px of blurred fill above and below. _(re-encode, 2.1 s, 5.2 MB, 12 s long)_

### Darken the blurred background <a id="task-darker"></a>

```sh
ffmpeg -i in.mp4 -filter_complex "[0:v]split[a][b];[a]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=40,eq=brightness=-0.15[bg];[b]scale=1080:-2[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2,setsar=1[v]" -map "[v]" -map 0:a -c:v libx264 -crf 20 -c:a copy out.mp4
```

**Result:** The blurred band's average brightness drops from 130.5 to 88.6 on the 0 to 255 luma scale. `eq` runs on the background branch only, so the video in the middle is untouched. _(re-encode, 3.6 s, 6.2 MB, 12 s long)_

### Blur a small copy to save time <a id="task-small-blur"></a>

```sh
ffmpeg -i in.mp4 -filter_complex "[0:v]split[a][b];[a]scale=270:480:force_original_aspect_ratio=increase,crop=270:480,boxblur=10,scale=1080:1920[bg];[b]scale=1080:-2[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2,setsar=1[v]" -map "[v]" -map 0:a -c:v libx264 -crf 20 -c:a copy out.mp4
```

**Result:** Blurs a 270x480 copy, 1/16 of the pixels, then scales it up to 1080x1920. Against the full-size `boxblur=40`, the blurred band scored SSIM 0.997. _(re-encode, 2.6 s, 6.4 MB, 12 s long)_

### Use black bars instead of blur <a id="task-black-bars"></a>

```sh
ffmpeg -i in.mp4 -vf "scale=1080:-2,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:color=black,setsar=1" -c:v libx264 -crf 20 -c:a copy out.mp4
```

**Result:** 1080x1920 with the 1080x608 picture centred on black. `pad` needs no second copy of the video and no `-filter_complex`. _(re-encode, 1.5 s, 4.7 MB, 12 s long)_

### Use one command for any input shape <a id="task-any-shape"></a>

```sh
ffmpeg -i in.mp4 -filter_complex "[0:v]split[a][b];[a]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=40[bg];[b]scale=1080:1920:force_original_aspect_ratio=decrease:force_divisible_by=2[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2,setsar=1[v]" -map "[v]" -map 0:a -c:v libx264 -crf 20 -c:a copy out.mp4
```

**Result:** On in.mp4 the file is byte for byte the first command's. On vertical.mp4 the clip fills the 1080x1920 frame and no blur shows, so a batch of mixed clips can share it. _(re-encode, 3.6 s, 6.2 MB, 12 s long)_

## Gotchas

### Why is my output 2274x1280 instead of 1920x1080? <a id="odd-size"></a>

The accepted Stack Overflow answer sizes the background from the input with `scale=ih*16/9:-1`, so the output size follows the input. On the 720x1280 phone clip it wrote a 2274x1280 file:

```sh
ffmpeg -i vertical.mp4 -lavfi "[0:v]scale=ih*16/9:-1,boxblur=luma_radius=min(h\,w)/20:luma_power=1:chroma_radius=min(cw\,ch)/20:chroma_power=1[bg];[bg][0:v]overlay=(W-w)/2:(H-h)/2,crop=h=iw*9/16" out.mp4
```

**Result:** 2274x1280, SAR 9099:9100. For every frame it blurred a 2275x4044 layer, 4.4 times the pixels of a 1920x1080 frame, and then cropped most of it away.

Name the size you want in both `scale` filters, as the commands at the top do. `force_original_aspect_ratio=increase` plus `crop` fills the frame, `-2` keeps the video's own shape, and the output is 1920x1080 whatever the input.

### Why does my 16:9 video play as a narrow strip? <a id="squeezed"></a>

The background was stretched to the frame with a fixed `scale=W:H`. FFmpeg then writes a sample aspect ratio (SAR) that undoes the stretch, and players apply it. The second most voted answer does this:

```sh
ffmpeg -i vertical.mp4 -lavfi "[0:v]scale=1920*2:1080*2,boxblur=luma_radius=min(h\,w)/20:luma_power=1:chroma_radius=min(cw\,ch)/20:chroma_power=1[bg];[0:v]scale=-1:1080[ov];[bg][ov]overlay=(W-w)/2:(H-h)/2,crop=w=1920:h=1080" out.mp4
```

**Result:** 1920x1080 pixels with SAR 81:256, which ffprobe reports as display aspect 9:16. The file asks to be shown as a squeezed vertical frame.

Fill the frame with `force_original_aspect_ratio=increase` and `crop`, never a bare `scale=W:H`, and end the chain with `setsar=1`. Even the right command needs it: without `setsar=1` the 9:16 command above wrote SAR 10240:10239, because `scale` rounded the background's 3413.3 px width to 3413 and recorded the difference.

### "Invalid chroma_param radius value": how do I fix it? <a id="radius"></a>

`boxblur` caps the radius at half the smaller side of each plane. In yuv420p video the colour planes are half size, so a small copy hits the cap first:

```sh
ffmpeg -i in.mp4 -filter_complex "[0:v]split[a][b];[a]scale=135:240:force_original_aspect_ratio=increase,crop=135:240,boxblur=40,scale=1080:1920[bg];[b]scale=1080:-2[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2,setsar=1[v]" -map "[v]" -map 0:a -c:v libx264 -crf 20 -c:a copy out.mp4
```

**Result:** Invalid chroma_param radius value 40, must be >= 0 and <= 33. No output. The colour planes of a 135x240 copy are 67x120.

Scale the radius with the copy. At a quarter of the size, `boxblur=10` on a 270x480 copy stays inside the cap and gives the background of `boxblur=40` at full size, as the small-copy task shows.

## Inputs

Public files, no account needed. Download them into one folder and run the commands there.

- [`in.mp4`](https://cdn.rendobar.com/examples/blurred-background-video/in.mp4): 12 s of Sintel cropped to 16:9, 1280x720, 24 fps: the girl on the roof and the baby dragon.
- [`vertical.mp4`](https://cdn.rendobar.com/examples/blurred-background-video/vertical.mp4): 8.5 s of Sintel cropped to 9:16, 720x1280, 24 fps: the girl in the alley.

```sh
curl --create-dirs \
  -o in.mp4 https://cdn.rendobar.com/examples/blurred-background-video/in.mp4 \
  -o vertical.mp4 https://cdn.rendobar.com/examples/blurred-background-video/vertical.mp4
```

## See the output

The pictures of each output are on the full page: [https://rendobar.com/ffmpeg/recipes/blurred-background-video/](https://rendobar.com/ffmpeg/recipes/blurred-background-video/)

## Related

- [Resize a video with FFmpeg](resize-video.md)
- [Crop a video with FFmpeg](crop-video.md)
- [Overlay video on video with FFmpeg](picture-in-picture.md)
- [Stack videos side by side with FFmpeg](stack-videos.md)

---

Footage: [Sintel](https://durian.blender.org/) by Blender Foundation, CC BY 3.0. Cropped to 16:9 and 9:16 by us.

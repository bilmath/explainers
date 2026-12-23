---
name: math-explainer-video
description: Use when making a short explainer video or animation of a maths or operations-research concept (an MP4 for a web page, "animate this idea", "a 50-second explainer", HyperFrames) with scene data taken from a tested model, plus poster, captions and transcript.
---

# Math explainer video

A silent, roughly 50-second MP4 made with [HyperFrames](https://github.com/heygen-com/hyperframes)
(HTML rendered frame by frame). On-screen text is the narration. Needs Node 22.19+, FFmpeg, Chrome
or Chromium. Start only when the concept's model tests are green (see `math-explainer`).

## Storyboard pattern

| Beat | Time | Content (Pareto example) |
|---|---|---|
| Question | 4 s | Title and why care ("When you can't have it all") |
| Objects | 6 s | Axes and items appear; state which direction is better |
| Test | 9 s | One concrete case, decided in front of the viewer (is H any good?) |
| Result | 8 s | The test runs on everything; what survives gets a name |
| Meaning | 6 s | Walk the result and show what it costs to move |
| Twist | 8 s | The tempting method fails on a specific item (weighted sum misses C) |
| Fix | 6 s | A method that finds it |
| Takeaway | 4 s | One sentence, checked for mathematical accuracy |

One idea on screen at a time. One chart that changes beats many scenes. A line stays at least
0.5 s plus 0.3 s a word.

## Project layout

```
<Concept>/video/
  package.json      devDependency gsap (exact version); scripts check, preview, render (exact hyperframes version)
  .gitignore        node_modules/ .hyperframes/ assets/vendor/ renders/ shots/
  generate.mjs      model -> assets/scene-data.js, index.html, transcript, captions
  src/composition.src   layout and motion (not .html, so lint does not treat it as a composition)
  index.html        generated
<Concept>/assets/video/<name>.{mp4,jpg,vtt,transcript.md}
```

Start from `assets/generate.mjs` and `assets/composition.src` beside this file.

## Truth

- The generator imports the model. Positions, who beats whom, winners, names in captions: computed.
- Where a caption asserts something (`C is never picked`), compute it and `throw` if it stops holding.
- Precompute anything that would need the model at render time (for example one `[weight, score]`
  pair per frame for a tilting line).

## HyperFrames rules that matter

- Root has `data-composition-id`, `data-start`, `data-duration`, `data-width`, `data-height`.
- Timed elements: `class="clip"`, `data-start`, `data-duration`, a stable `id`, a `data-track-index`.
  Animate a child of a clip, never its `display` or `visibility`.
- One paused GSAP timeline, registered as `window.__timelines["<id>"]` after its tweens.
- Deterministic: no clock, timers, unseeded random, network or `repeat: -1`. The simplest way is one
  linear proxy tween whose `onUpdate` calls `render(tl.time())`.
- The default scaffold loads GSAP from a CDN. Copy it from `node_modules` into `assets/vendor/`.
- Use bundled fonts (Inter, JetBrains Mono) at weights 400 and 700; other weights are fetched.

## Commands

Set `HYPERFRAMES_NO_TELEMETRY=1`. Pin the version (0.10.63 is the one this was built with).

```sh
npx -y hyperframes@0.10.63 doctor      # FFmpeg and Chrome found? CHROME_PATH overrides
npm install && node generate.mjs
npx -y hyperframes@0.10.63 check --at 2,8,17,26,30,40,45,49 --snapshots
npx -y hyperframes@0.10.63 render --quality delivery --fps 30 --crf 22 -o ../assets/video/<name>.mp4
```

`check` covers lint, runtime, layout and contrast. Fix every error. Expected warnings for this
design: `film_silent` (intended) and `nested_structure_needs_subcomposition` /
`timeline_track_too_dense` (one chart carries the film).

## Web outputs

- MP4: H.264, yuv420p, 1080p, moov before mdat. A flat line-art film of 51 s came to 1.6 MB.
- Poster: `ffmpeg -ss <t> -i <name>.mp4 -frames:v 1 -q:v 3 <name>.jpg`, taken from the result scene.
- Captions (`.vtt`) and transcript (`.md`) generated from the same caption list as the video.
- On the page: `<video controls playsinline preload="none" poster=...>` with a `<track kind="captions">`
  and the transcript in `<details>`.

## Look

Near-black ground, off-white ink, one accent for the answer, one muted tone for the rejected. Never
colour alone: rejected items also become hollow. Headlines about 66 px and item labels 44 px at
1080p, so they survive a 360 px wide phone. Keep text inside x 192–1728.

## Verify (all of these)

1. `check` has no errors.
2. `ffprobe -show_entries format=duration,size:stream=codec_name,width,height,pix_fmt,r_frame_rate`.
3. Extract one frame per scene with `ffmpeg -ss` and **look at each**: cut-off text, collisions,
   orphan words, stray states from another scene.
4. Spot-check two item positions against the data using the plot's scale.
5. Check the twist and the fix frames: the missed item is unmarked by the failing method and chosen
   by the working one.

## Pitfalls hit

- Item labels crossed guide lines (dominance corner, cap line). Give the affected labels their own
  offsets and keep halos (`paint-order: stroke`).
- A highlight style leaked into an earlier scene (dashed ring). Bound every state by time on both sides.
- `check` flags text over text from a moving label (cap value); park it in an empty region.
- A long closing line left one word alone; use `text-wrap: balance`.
- A still title card trips `dead_stretch`; mark it `data-hold`.
- "Nothing beats it on every count" describes weak efficiency, not Pareto optimality. Check the
  wording of each claim against the definitions, not only the pictures.

# Video

A silent 51-second film, 1920 by 1080, made with
[HyperFrames](https://github.com/heygen-com/hyperframes) version 0.10.63. On-screen text is the
narration. The project's own notes are in [`video/README.md`](../Pareto-Boundary/video/README.md).

## Files

| File | Role |
|---|---|
| `video/generate.mjs` | Computes the scene from the model; writes the four generated files below |
| `video/src/composition.src` | Hand-written layout and motion |
| `video/index.html`, `video/assets/scene-data.js` | Generated, do not edit |
| `assets/video/pareto-frontier.transcript.md`, `.vtt` | Generated transcript and captions |
| `assets/video/pareto-frontier.mp4`, `.jpg` | Rendered film and poster frame |

## Run

From `Pareto-Boundary/video/`:

```sh
export HYPERFRAMES_NO_TELEMETRY=1
npm install        # installs GSAP, the animation library, locally
npm run generate   # prints the frontier, weight winners and the capped pick
npm run check      # passes with 0 errors; warns that the film is silent
npm run preview    # opens HyperFrames Studio
npm run render     # writes ../assets/video/pareto-frontier.mp4

cd ../assets/video
ffmpeg -y -ss 26.3 -i pareto-frontier.mp4 -frames:v 1 -q:v 3 pareto-frontier.jpg
```

`npm run check`, `preview` and `render` download HyperFrames with `npx` if it is not cached. Set
`CHROME_PATH` if the browser is not found. `preview` may report lint warnings in the Studio.

## Contract

The page shows the MP4 with its poster and a `<track>` of captions, and `build.mjs` inlines the
transcript.

## Verify

Run `check`, then `ffprobe` the MP4 (H.264, `yuv420p`, 30 frames per second), then look at one frame
per scene. Two item positions should be compared against the data.

## Known limits

- No sound.
- The storyboard is specific to this example. `generate.mjs` stops if option H is no longer beaten, or
  if there is not exactly one unsupported option that the time cap of 6 picks.
- Plot scale and timings are set by hand.

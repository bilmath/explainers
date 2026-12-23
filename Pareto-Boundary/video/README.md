# The Pareto frontier in 50 seconds

A 51-second silent explainer made with [HyperFrames](https://github.com/heygen-com/hyperframes)
0.10.63. Needs Node.js 22.19 or later, FFmpeg and Chrome or Chromium (set `CHROME_PATH` if it is not
found). Every position, highlight and on-screen name comes from `../model/`.

| File | Role |
|---|---|
| `generate.mjs` | Imports the model; writes `index.html`, `assets/scene-data.js`, the transcript and the captions |
| `src/composition.src` | Hand-written source of `index.html` (layout and motion) |
| `index.html`, `assets/scene-data.js` | Generated. Do not edit |

Run from this folder:

```sh
export HYPERFRAMES_NO_TELEMETRY=1
npm install              # GSAP, served locally so the render fetches nothing
npm run generate         # rebuild from the model
npm run check            # lint, runtime, layout and contrast
npm run preview          # HyperFrames Studio in the browser
npm run render           # ../assets/video/pareto-frontier.mp4

cd ../assets/video
ffmpeg -y -ss 26.3 -i pareto-frontier.mp4 -frames:v 1 -q:v 3 pareto-frontier.jpg   # poster
```

`check` reports warnings that are intended: the film is silent by design, and it is one composition
(not one file per scene) because a single chart carries through all of it.

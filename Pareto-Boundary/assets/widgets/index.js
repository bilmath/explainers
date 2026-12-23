// Registers the Pareto widgets. Each module is loaded only when its element comes near the viewport.
import { useStylesheet } from "./plot-kit.js";

useStylesheet(new URL("./widgets.css", import.meta.url));

const WIDGETS = [
  "pareto-dominance",
  "pareto-sweep",
  "pareto-weights",
  "pareto-schaffer",
  "pareto-dimensions",
  "pareto-edgeworth",
];

const load = (tag) =>
  import(`./${tag}.js`).catch((error) => console.warn(`Widget <${tag}> could not be loaded.`, error.message));

const wanted = new Map(WIDGETS.map((tag) => [tag, document.querySelectorAll(tag)]).filter(([, found]) => found.length));

if (!("IntersectionObserver" in window)) {
  for (const tag of wanted.keys()) load(tag);
} else {
  const near = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      const tag = target.localName;
      if (!isIntersecting || !wanted.has(tag)) continue;
      for (const element of wanted.get(tag)) near.unobserve(element);
      wanted.delete(tag);
      load(tag);
    }
  }, { rootMargin: "600px 0px" });
  for (const found of wanted.values()) for (const element of found) near.observe(element);
}

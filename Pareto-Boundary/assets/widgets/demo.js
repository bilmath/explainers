// Test page only. ?theme=dark|light forces a scheme. ?check=1 drives every control once and
// writes what the widgets reported into the console, to smoke-test without a person.
const query = new URLSearchParams(location.search);
const theme = query.get("theme");
if (theme) document.documentElement.style.colorScheme = theme;

const wait = (ms) => new Promise((done) => setTimeout(done, ms));

if (query.has("check")) {
  addEventListener("load", async () => {
    for (let k = 0; k < 100 && document.querySelectorAll(".pk-readout").length < 3; k++) await wait(100);
    await wait(300);
    const say = (name, el) => console.log(`CHECK ${name}: ${el.querySelector(".pk-readout")?.textContent}`);
    const dom = document.querySelector("pareto-dominance");
    const button = (root, key) => root.querySelector(`.pk-handle[data-key="${key}"]`);
    button(dom, "C").click();
    say("select C", dom);
    button(dom, "C").dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    console.log(`CHECK arrow focus: ${document.activeElement.dataset.key}`);
    document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", shiftKey: true, bubbles: true }));
    console.log(`CHECK shift-arrow: ${document.activeElement.getAttribute("aria-label")}`);
    for (const box of dom.querySelectorAll('input[type="checkbox"]')) box.click();
    const sense = dom.querySelector("select");
    sense.value = "max";
    sense.dispatchEvent(new Event("change"));
    say("flip cost, all toggles", dom);
    for (const b of dom.querySelectorAll(".pw-button")) if (b.textContent === "Add point") b.click();
    console.log(`CHECK handles after add: ${dom.querySelectorAll(".pk-handle").length}`);
    if (query.get("check") === "reset") for (const b of dom.querySelectorAll(".pw-button")) if (b.textContent === "Reset") b.click();

    const sweep = document.querySelector("pareto-sweep");
    const step = [...sweep.querySelectorAll(".pw-button")].find((b) => b.textContent === "Step");
    for (let k = 0; k < 5; k++) step.click();
    say("sweep step 5", sweep);

    const weights = document.querySelector("pareto-weights");
    say("weights sum", weights);
    for (const radio of weights.querySelectorAll('input[type="radio"]')) {
      radio.click();
      say(radio.value, weights);
    }
    weights.querySelector('input[value="sum"]').click();
    if (query.get("method")) weights.querySelector(`input[value="${query.get("method")}"]`).click();
    document.activeElement?.blur();

    const parent = dom.parentNode;
    const next = dom.nextSibling;
    if (query.get("check") === "reconnect") {
      dom.remove();
      parent.insertBefore(dom, next);
      await wait(100);
      console.log(`CHECK reconnect handles: ${dom.querySelectorAll(".pk-handle").length}`);
    }
    console.log(`CHECK width overflow: ${document.documentElement.scrollWidth - document.documentElement.clientWidth}`);
  });
}

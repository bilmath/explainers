// Explainer shell behaviour. Classic deferred script, so it also works from file://.
// Everything here is enhancement: the page reads fully without it.
(() => {
  "use strict";
  const root = document.documentElement;
  const KEY = "color-scheme";

  // --- Theme: system / light / dark -------------------------------------------------------
  const meta = document.querySelector('meta[name="color-scheme"]');
  const themeColors = [...document.querySelectorAll('meta[name="theme-color"]')];
  const originalColors = themeColors.map((m) => m.content);
  const prefersDark = matchMedia("(prefers-color-scheme: dark)");
  const fieldset = document.querySelector(".theme");

  const read = () => {
    try {
      const v = localStorage.getItem(KEY);
      return v === "light" || v === "dark" ? v : null;
    } catch {
      return null;
    }
  };
  const write = (value) => {
    try {
      if (value) localStorage.setItem(KEY, value);
      else localStorage.removeItem(KEY);
    } catch { /* storage blocked: the choice lasts for this page view */ }
  };

  let choice = read();
  const apply = () => {
    if (meta) meta.content = choice ?? "light dark";
    const light = choice ? choice === "light" : !prefersDark.matches;
    // Isometric figures are dark unless told otherwise.
    for (const el of document.querySelectorAll(".iso")) {
      if (light) el.setAttribute("data-theme", "light");
      else el.removeAttribute("data-theme");
    }
    themeColors.forEach((m, i) => {
      m.content = choice ? originalColors[choice === "dark" ? 1 : 0] : originalColors[i];
    });
  };
  apply();
  prefersDark.addEventListener("change", apply);
  addEventListener("storage", (e) => {
    if (e.key !== KEY && e.key !== null) return;
    choice = read();
    apply();
    check();
  });
  const check = () => {
    const input = fieldset?.querySelector(`input[value="${choice ?? "system"}"]`);
    if (input) input.checked = true;
  };
  if (fieldset) {
    fieldset.hidden = false;
    check();
    fieldset.addEventListener("change", (e) => {
      choice = e.target.value === "system" ? null : e.target.value;
      write(choice);
      apply();
    });
  }

  // --- Table of contents ------------------------------------------------------------------
  const toc = document.querySelector("nav.toc");
  const details = toc?.querySelector("details");
  const links = toc ? [...toc.querySelectorAll('a[href^="#"]')] : [];
  const currentLabel = toc?.querySelector(".toc-current");
  const wide = matchMedia("(width >= 68rem)");

  if (details) {
    const fit = () => { details.open = wide.matches; };
    fit();
    wide.addEventListener("change", fit);
    toc.addEventListener("click", (e) => {
      if (!wide.matches && e.target.closest("a")) details.open = false;
    });
    toc.addEventListener("keydown", (e) => {
      if (e.key !== "Escape" || wide.matches || !details.open) return;
      details.open = false;
      details.querySelector("summary").focus();
    });
    document.addEventListener("click", (e) => {
      if (!wide.matches && !toc.contains(e.target)) details.open = false;
    });
    toc.addEventListener("focusout", (e) => {
      if (!wide.matches && e.relatedTarget && !toc.contains(e.relatedTarget)) details.open = false;
    });
  }

  const mark = (link) => {
    for (const a of links) a.setAttribute("aria-current", String(a === link));
    if (currentLabel) currentLabel.textContent = link ? `: ${link.textContent}` : "";
  };
  if (links.length) {
    if (CSS.supports("scroll-target-group: auto")) {
      const sync = () => mark(toc.querySelector("a:target-current"));
      sync();
      if ("onscrollend" in window) document.addEventListener("scrollend", sync);
      let timer;
      addEventListener("scroll", () => {
        clearTimeout(timer);
        timer = setTimeout(sync, 120);
      }, { passive: true });
    } else {
      const observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) mark(links.find((a) => a.hash === `#${entry.target.id}`));
        }
      }, { rootMargin: "-40% 0px -60% 0px" });
      for (const a of links) {
        const target = document.getElementById(a.hash.slice(1));
        if (target) observer.observe(target);
      }
    }
  }

  // --- Scroll progress fallback -------------------------------------------------------------
  const progress = document.querySelector(".progress");
  if (progress && !CSS.supports("animation-timeline", "scroll()")) {
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let queued = false;
    const paint = () => {
      queued = false;
      if (still.matches) return;
      const scrollable = root.scrollHeight - innerHeight;
      progress.style.transform = `scaleX(${scrollable > 0 ? scrollY / scrollable : 0})`;
    };
    addEventListener("scroll", () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(paint);
    }, { passive: true });
    paint();
  }

  // --- Glossary toggletips ------------------------------------------------------------------
  // Authored as links to the glossary. Where popover exists they become click-to-open tips.
  if (Object.hasOwn(HTMLElement.prototype, "popover")) {
    let n = 0;
    for (const link of document.querySelectorAll("a.term[href^='#']")) {
      const term = document.getElementById(link.hash.slice(1));
      const definition = term?.nextElementSibling;
      if (!definition || definition.tagName !== "DD") continue;
      const id = `tip-${++n}`;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "term";
      button.textContent = link.textContent;
      button.setAttribute("popovertarget", id);
      button.setAttribute("aria-expanded", "false");
      const tip = document.createElement("span");
      tip.id = id;
      tip.className = "tip";
      tip.popover = "auto";
      tip.setAttribute("role", "note");
      const more = document.createElement("a");
      more.href = link.hash;
      more.textContent = "Glossary";
      more.addEventListener("click", () => tip.hidePopover());
      tip.append(`${definition.textContent.trim().replace(/\s+/g, " ")} `, more);
      tip.addEventListener("toggle", (e) => button.setAttribute("aria-expanded", String(e.newState === "open")));
      link.replaceWith(button, tip);
    }
  }

  // --- Print: open collapsed content ----------------------------------------------------------
  addEventListener("beforeprint", () => {
    for (const d of document.querySelectorAll("main details")) d.open = true;
  });
})();

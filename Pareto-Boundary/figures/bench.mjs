// The shared bench: a pegboard on a base plate with the twelve options standing in it as pins.
// Every figure builds on this and adds one tool. Nothing here knows about any particular tool.
//
// API (all SVG strings; K is the anatomy kit, `k` from kit.mjs; P is a projection):
//   UNIT                        world units per data unit (20)
//   worldOf([cost, time], z=0)  data -> world [x, y, z]. x = cost*UNIT, y = -time*UNIT
//   VIEW {width, height}        viewBox size shared by all figures
//   projectionOf(K)             the one camera (all figures use it)
//   Z                           heights: board, flange top, blade-safe band, stem top, head top
//   EDGE                        world limits: data square, board, ruler strips, tool band
//   benchOf(K, P) -> {
//     back     halo, feet, base plate, board, peg holes, rulers, ideal-corner datum, spare-pin
//              block, spirit level, label plate. Paint first.
//     rings    one hidden <g data-ring="A"> per pin, flat on the board. Paint after `back`.
//     flanges  every pin's flange (below z = Z.flange). Paint after `rings`.
//     pins     [{ id, at:[cost,time], world:[x,y,0], depth, stem, head }] sorted far -> near.
//              `stem` and `head` are <g data-pin="A" data-part="stem|head">.
//   }
//   setPinState(root, id, state)  "idle" | "selected" | "dominator" (rings + cap) | "optimal"
//                                 (lit: white/black edges and a solid inked disc on the head).
//                                 Self-contained: inline it in live code with .toString().
//
// Painter's order for a tool: back, rings, flanges, then stems interleaved with tool parts that
// live between Z.flange and Z.stem, then tool parts that stay under Z.head, then all heads, then
// whatever is above Z.head or nearer the viewer than the data square.
import { OPTIONS } from "../model/data.mjs";

export const UNIT = 20;
export const worldOf = ([cost, time], z = 0) => [cost * UNIT, -time * UNIT, z];
export const VIEW = { width: 600, height: 400 };
export const Z = { board: 0, flange: 1.6, stem: 14, head: 20 };
export const EDGE = {
  data: { x0: 0, x1: 10 * UNIT, y0: -10 * UNIT, y1: 0 },
  board: { x: -38, y: -214, w: 262, d: 252, r: 8 },
  costRuler: { x: -3, y: 7, w: 208, d: 8, r: 1 },
  timeRuler: { x: -15, y: -205, w: 8, d: 208, r: 1 },
  toolBand: { near: [17, 32], far: [-34, -17] }, // y range (near side), x range (far side)
};
const BASE_Z = -16;
const BASE_H = 9;
const FOOT_H = 6;

export function projectionOf(K) {
  const b = EDGE.board;
  const base = K.insetPlan(b, -8);
  return K.fitProjection(
    [...K.boxCorners(base, BASE_Z - FOOT_H, 0), [200, -200, Z.head + 4], [0, -200, Z.head + 4]],
    VIEW.width,
    VIEW.height,
    { pad: 26, azimuth: 52, elevation: 40 },
  );
}

/** Switch one pin between states. No outer references: safe to inline with toString(). */
export function setPinState(root, id, state) {
  const lit = state === "optimal";
  const strong = state !== "idle";
  for (const group of root.querySelectorAll(`[data-pin="${id}"]`)) {
    group.setAttribute("data-state", state);
    for (const solid of group.querySelectorAll(".iso-solid")) {
      solid.toggleAttribute("data-lit", lit);
      const edge = solid.querySelector(":scope > .iso-edge");
      edge.setAttribute("data-tone", strong ? "hi" : "mid");
    }
    const cap = group.querySelector("[data-cap]");
    if (cap) cap.style.display = state === "dominator" ? "" : "none";
    const lamp = group.querySelector("[data-lamp]");
    if (lamp) lamp.style.display = lit ? "" : "none";
  }
  const ring = root.querySelector(`[data-ring="${id}"]`);
  if (ring) ring.style.display = state === "dominator" ? "" : "none";
}

export function benchOf(K, P) {
  const at = (p) => K.iso(p, P);
  const S = (paths, style) => K.solidSvg(paths, style);
  const L = (d, style) => K.lineSvg(d, style);
  const D = (points, style) => K.dotsSvg(points, style);
  const slab = (plan, z, h, style = {}, bevel = 0, steps = 6) => S(K.slabOf(plan, z, h, P, steps, bevel), style);
  const byDepth = (list, point) => [...list].sort((a, b) => K.depthOf(point(a), P) - K.depthOf(point(b), P));
  const screws = (points, z, r = 2.4) =>
    L(points.map(([x, y]) => K.ring(x, y, r, z, P, 16)).join(""), { tone: "lo" }) +
    D(points.map(([x, y]) => at([x, y, z])), { size: 0.55 });

  const board = EDGE.board;
  const base = K.insetPlan(board, -8);
  const back = [];

  // base plate on feet
  back.push(`<path class="iso-halo" d="${K.haloOf(base, BASE_Z - FOOT_H, BASE_H, P)}"/>`);
  for (const [x, y] of byDepth(K.corners(base, 9), (c) => [c[0], c[1], 0])) {
    back.push(S(K.cylinder(x, y, 10, BASE_Z - FOOT_H, 2, P, 28), { tone: "lo" }));
    back.push(S(K.cylinder(x, y, 7.6, BASE_Z - FOOT_H + 2, FOOT_H - 2, P, 28), { tone: "mid" }));
  }
  back.push(slab(base, BASE_Z, BASE_H, { tone: "mid", inner: L(K.sideSeam(base, BASE_Z + 3, P, 8), { tone: "faint" }) }, 1.6, 8));
  back.push(screws(K.corners(base, 5), BASE_Z + BASE_H, 2));

  // the pegboard standing on it
  back.push(slab(board, BASE_Z + BASE_H, -(BASE_Z + BASE_H), { tone: "mid", inner: L(K.sideSeam(board, -3.5, P, 8), { tone: "faint" }) }, 1.2, 8));
  back.push(L(K.planOutline(K.insetPlan(board, 3), 0, P), { tone: "faint" }));
  back.push(screws(K.corners(board, 9), 0, 2.6));

  // peg holes every half unit, larger on whole units
  const major = [];
  const minor = [];
  for (let i = 0; i <= 20; i++)
    for (let j = 0; j <= 20; j++) (i % 2 || j % 2 ? minor : major).push(at([i * 10, -j * 10, 0]));
  back.push(D(minor, { size: 0.5, tone: "lo" }), D(major, { size: 0.85, tone: "mid" }));

  // engraved rulers along the two ideal edges: a major tick each unit, minor each 0.2
  const cr = EDGE.costRuler;
  const tr = EDGE.timeRuler;
  back.push(slab(cr, 0, 0.8, { tone: "lo", crease: "none" }, 0, 3));
  back.push(slab(tr, 0, 0.8, { tone: "lo", crease: "none" }, 0, 3));
  const costTicks = K.topTicks(0, 200, 4, 5, cr.y + 0.3, 0.8, [2.6, 5.4], P);
  const timeTicks = K.topTicks(-200, 0, 4, 5, tr.x + 0.3, 0.8, [2.6, 5.4], P, "y");
  back.push(L(costTicks.minor + timeTicks.minor, { tone: "lo" }), L(costTicks.major + timeTicks.major, { tone: "hi" }));
  back.push(D([at([cr.x + 1.6, cr.y + 4, 0.8]), at([cr.x + cr.w - 2, cr.y + 4, 0.8]), at([tr.x + 4, tr.y + 2, 0.8])], { size: 0.5 }));

  // spare-pin block along the far edge, with five pins' worth of sockets
  const rack = { x: 36, y: -212, w: 62, d: 9, r: 2 };
  back.push(slab(rack, 0, 3, { tone: "mid" }, 0.5, 3));
  for (let i = 0; i < 5; i++) {
    const x = rack.x + 9 + i * 11;
    back.push(L(K.ring(x, rack.y + 4.5, 3, 3, P, 16), { tone: "lo" }));
    if (i < 3) back.push(S(K.cylinder(x, rack.y + 4.5, 2.2, 3, 7, P, 16), { tone: "mid" }));
  }

  // spirit level in the far corner
  const [lx, ly] = [213, -205];
  back.push(S(K.cylinder(lx, ly, 6.5, 0, 3, P, 32), { tone: "mid" }));
  back.push(L(K.ring(lx, ly, 4.6, 3, P, 32), { tone: "mid" }), L(K.ring(lx, ly, 2, 3, P, 20), { tone: "lo" }));
  back.push(D([at([lx + 0.6, ly - 0.4, 3])], { size: 1, tone: "hi" }));

  // label plate on the high-cost margin: the one engraving
  const plate = { x: 208, y: -146, w: 12, d: 92, r: 1.5 };
  back.push(slab(plate, 0, 1.2, { tone: "mid" }, 0, 4));
  back.push(L(K.planOutline(K.insetPlan(plate, 1.6), 1.2, P, 3), { tone: "faint" }));
  back.push(screws([[214, -141], [214, -59]], 1.2, 1.6));
  back.push(K.faceTextSvg(K.topMatrix([216.4, -100], 1.2, P, "y"), "COST × TIME", { size: 7, tone: "mid", anchor: "middle" }));

  // the ideal corner: a brass datum stop, an L hugging (0, 0) from outside
  for (const [px, py, w, d] of [[-5, -16, 4, 17], [-5, 1, 21, 4.5]]) {
    back.push(slab({ x: px, y: py, w, d, r: 0.8 }, 0, 7, { tone: "mid", crease: "faint" }, 0.6, 2));
  }
  back.push(screws([[-3, 3.2]], 7, 1.6), screws([[-3, -12], [12, 3.2]], 7, 1.1));

  // pins
  const order = byDepth(OPTIONS, (o) => worldOf([o.cost, o.time]));
  const rings = [];
  const flanges = [];
  const pins = order.map((o) => {
    const [x, y] = worldOf([o.cost, o.time]);
    rings.push(
      `<g data-ring="${o.id}" style="display:none">${L(K.ring(x, y, 8, 0.2, P, 40), { tone: "hi" })}${L(K.ring(x, y, 10.4, 0.2, P, 48), { tone: "hi" })}</g>`,
    );
    flanges.push(S(K.cylinder(x, y, 4.8, 0, Z.flange, P, 24), { tone: "mid" }));
    const stem = [
      S(K.cylinder(x, y, 2.2, Z.flange, Z.stem - Z.flange, P, 16), { tone: "mid", crease: "none" }),
    ].join("");
    const head = [
      S(K.cylinder(x, y, 3.3, 11, 2, P, 20), { tone: "mid" }),
      S(K.cylinder(x, y, 5.6, 13, 6, P, 28, 0.6), { tone: "mid", crease: "lo" }),
      L(K.knurl(x, y, 5.6, 13, 19, 26, P, 0.8), { tone: "lo" }),
      L(K.ring(x, y, 2.9, 19, P, 20), { tone: "lo" }),
      D([at([x, y, 19])], { size: 0.8, tone: "hi" }),
      // the lamp: a solid inked disc, shown only on the pin that nothing beats
      `<path data-lamp style="display:none;fill:var(--anatomy-lit);stroke:none" d="${K.ring(x, y, 3.9, 19, P, 24)}"/>`,
      `<g data-cap style="display:none">${S(K.cylinder(x, y, 2.6, 19, 3.4, P, 20), { tone: "hi", crease: "lo" })}</g>`,
    ].join("");
    return {
      id: o.id,
      at: [o.cost, o.time],
      world: [x, y, 0],
      depth: K.depthOf([x, y, 0], P),
      stem: `<g data-pin="${o.id}" data-part="stem" data-state="idle">${stem}</g>`,
      head: `<g data-pin="${o.id}" data-part="head" data-state="idle">${head}</g>`,
    };
  });

  return { back: back.join(""), rings: rings.join(""), flanges: flanges.join(""), pins };
}

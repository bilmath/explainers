// The running example: twelve ways to make the same trip, scored on two things we want small.
// The numbers are illustrative (made up for teaching), chosen so the set shows every case:
// a staircase frontier (A-F), a frontier point in a dent that no weighted sum can find (C),
// a weakly efficient point (I: only D beats it, and only on time), and three peeling layers.

export const OBJECTIVES = [
  { key: "cost", label: "Cost", unit: "$100", sense: "min", range: [0, 10] },
  { key: "time", label: "Time", unit: "hours", sense: "min", range: [0, 10] },
];

export const SENSE = OBJECTIVES.map((o) => o.sense);

export const OPTIONS = [
  { id: "A", cost: 1.0, time: 9.0 },
  { id: "B", cost: 2.0, time: 6.5 },
  { id: "C", cost: 3.5, time: 5.6 },
  { id: "D", cost: 5.0, time: 3.0 },
  { id: "E", cost: 7.0, time: 1.6 },
  { id: "F", cost: 9.2, time: 1.0 },
  { id: "G", cost: 3.0, time: 8.0 },
  { id: "H", cost: 4.5, time: 7.0 },
  { id: "I", cost: 5.0, time: 5.0 },
  { id: "J", cost: 8.0, time: 4.0 },
  { id: "K", cost: 6.5, time: 8.5 },
  { id: "L", cost: 9.0, time: 6.0 },
];

export const POINTS = OPTIONS.map((o) => [o.cost, o.time]);
export const IDS = OPTIONS.map((o) => o.id);

/** Reference point for hypervolume: the worst corner of the plot. */
export const REFERENCE = [10, 10];

// Facts the figures and captions quote. model/pareto.test.mjs proves each one from the model.
export const FACTS = {
  frontier: ["A", "B", "C", "D", "E", "F"],
  unsupported: ["C"],
  weaklyEfficientOnly: ["I"],
  layers: [["A", "B", "C", "D", "E", "F"], ["G", "H", "I", "J"], ["K", "L"]],
  ideal: [1.0, 1.0],
  nadir: [9.2, 9.0],
  // weight on cost at which the weighted-sum winner changes: F | E | D | B | A
  weightCuts: [3 / 14, 7 / 17, 7 / 13, 5 / 7],
  weightWinners: ["F", "E", "D", "B", "A"],
  hypervolume: 52.53,
};

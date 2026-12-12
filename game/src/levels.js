// The five gardens of the Lantern Labyrinth. Each level is harder for a
// reason, not just bigger: first plain hedges, then lantern oil to find,
// then a brass key and gate, then fog that hides the far paths, and finally
// everything at once against a par clock for a time bonus.

export const LEVELS = [
  {
    name: "Dawn Hedge",
    cols: 13, rows: 10, seed: 1201,
    braid: 0.10, gems: 5, lanterns: 0, mud: 2,
    keyAndGate: false, fog: 0.30, sight: 4.2, hints: 3, parSeconds: 45,
    objective: "Reach the glowing EXIT door. Grab star gems on the way — dead ends hide them.",
  },
  {
    name: "Lantern Rows",
    cols: 17, rows: 12, seed: 2407,
    braid: 0.14, gems: 7, lanterns: 2, mud: 4,
    keyAndGate: false, fog: 0.42, sight: 3.8, hints: 3, parSeconds: 75,
    objective: "A bigger garden. Lantern oil widens your light; mud puddles cost +3 seconds.",
  },
  {
    name: "The Brass Gate",
    cols: 19, rows: 13, seed: 3613,
    braid: 0.12, gems: 8, lanterns: 2, mud: 5,
    keyAndGate: true, fog: 0.46, sight: 3.6, hints: 3, parSeconds: 105,
    objective: "The EXIT is barred by a brass gate. Find the brass key first, then come back.",
  },
  {
    name: "Fog Hollow",
    cols: 23, rows: 15, seed: 4829,
    braid: 0.16, gems: 10, lanterns: 3, mud: 8,
    keyAndGate: true, fog: 0.62, sight: 3.1, hints: 2, parSeconds: 150,
    objective: "Fog swallows the far paths — trust your minimap. Key, gate, and mud everywhere.",
  },
  {
    name: "Moonspire",
    cols: 27, rows: 17, seed: 6041,
    braid: 0.18, gems: 12, lanterns: 3, mud: 11,
    keyAndGate: true, fog: 0.68, sight: 2.9, hints: 2, parSeconds: 210,
    objective: "The whole night garden at once. Beat par for a fat time bonus and three stars.",
  },
];

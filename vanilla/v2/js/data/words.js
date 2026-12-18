(() => {
  const game = window.WordWorld;
  const define = (label, properties, color, textColor, pushable = true, solid = true) =>
    ({ label, properties, color, textColor, pushable, solid });

  game.words = {
    FIRE: define("FIRE", ["HOT", "IGNITER", "EXTINGUISHABLE"], "#A63D2F", "#FFE4C4"),
    WATER: define("WATER", ["LIQUID", "EXTINGUISHER", "HYDRATING", "FREEZABLE"], "#2458A6", "#D6ECFF"),
    TREE: define("TREE", ["FLAMMABLE", "ORGANIC"], "#285C38", "#BCE8B5", false),
    ICE: define("ICE", ["MELTABLE", "FREEZER"], "#306674", "#D6F7FF"),
    STONE: define("STONE", ["FILLER"], "#50545C", "#E5E5E5"),
    SEED: define("SEED", ["GROWABLE", "ORGANIC"], "#76602E", "#F5E3A3", false),
    ROPE: define("ROPE", ["CUTTABLE", "FLAMMABLE", "ORGANIC"], "#79553B", "#FFE2C1", false),
    BLADE: define("BLADE", ["SHARP"], "#515669", "#FFFFFF"),
    ASH: define("ASH", [], "#343434", "#B3B3B3", false, false),
    STEAM: define("STEAM", [], "#596B75", "#E5F5FF", false, false),
  };

  game.terrain = {
    FLOOR: { walkable: true, symbol: "·" },
    WALL: { walkable: false, symbol: "#" },
    PIT: { walkable: false, symbol: "PIT" },
    EXIT: { walkable: true, symbol: "EXIT" },
  };
})();

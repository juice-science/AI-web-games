(() => {
  function contact(id, priority, source, target, effect, message) {
    return {
      id, trigger: "PUSH_CONTACT", priority, source, target,
      effects: [{ type: "REMOVE_SOURCE" }, effect], message,
    };
  }

  window.WordWorld.rules = [
    contact("ignite", 100, { properties: ["IGNITER"] }, { properties: ["FLAMMABLE"] },
      { type: "TRANSFORM_TARGET", wordId: "FIRE", state: { fuel: 3, residue: "ASH" } },
      "{source} ignites {target}."),
    contact("extinguish", 100, { properties: ["EXTINGUISHER"] }, { properties: ["EXTINGUISHABLE"] },
      { type: "REMOVE_TARGET" }, "{source} extinguishes {target}."),
    {
      id: "melt", trigger: "PUSH_CONTACT", priority: 100,
      source: { properties: ["HOT"] }, target: { properties: ["MELTABLE"] },
      effects: [{ type: "COMBINE_WORDS", wordId: "WATER" }],
      message: "{source} melts {target} into WATER.",
    },
    contact("freeze", 100, { properties: ["FREEZER"] }, { properties: ["FREEZABLE"] },
      { type: "TRANSFORM_TARGET", wordId: "ICE" }, "{source} freezes {target} into ICE."),
    contact("grow", 100, { properties: ["HYDRATING"] }, { properties: ["GROWABLE"] },
      { type: "TRANSFORM_TARGET", wordId: "TREE" }, "{source} grows {target} into TREE."),
    contact("cut", 100, { properties: ["SHARP"] }, { properties: ["CUTTABLE"] },
      { type: "REMOVE_TARGET" }, "{source} cuts {target}."),
    contact("fill", 100, { properties: ["FILLER"] }, { terrain: "PIT" },
      { type: "CHANGE_TERRAIN", terrain: "FLOOR" }, "{source} fills {target}."),
  ];
})();

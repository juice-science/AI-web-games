(() => {
  function stage(id, name, description, terrain, player, entities) {
    return {
      id, name, description, width: terrain[0].length, height: terrain.length,
      terrain, player, entities, winCondition: { type: "REACH_EXIT" },
    };
  }

  window.WordWorld.levels = [
    stage(1, "SIDE SHIFT", "FIRE의 몸통을 아래로 밀고, 왼쪽에서 다시 밀어 EXIT 앞을 비우세요.", [
      "#########",
      "###.#####",
      "##......#",
      "#.......#",
      "###E#####",
      "#########",
    ], { x: 3, y: 1 }, [
      { wordId: "FIRE", x: 3, y: 2 },
    ]),
    stage(2, "CROSS CONTACT", "WATER를 한 줄 아래로 옮긴 뒤 옆에서 밀어 세로로 놓인 FIRE를 끄세요.", [
      "############",
      "#........###",
      "#......#.###",
      "#.........E#",
      "#........###",
      "#.......####",
      "############",
    ], { x: 3, y: 1 }, [
      { wordId: "WATER", x: 2, y: 2 },
      { wordId: "FIRE", x: 8, y: 1, axis: "vertical" },
    ]),
    stage(3, "CHAIN REACTION", "FIRE로 ICE를 녹이고, WATER로 세로 FIRE를 끈 뒤 STONE으로 PIT를 메우세요.", [
      "#############",
      "#...........#",
      "#...........#",
      "#...........#",
      "###########.#",
      "###########.#",
      "##E.P.......#",
      "#############",
    ], { x: 3, y: 1 }, [
      { wordId: "FIRE", x: 2, y: 2 },
      { wordId: "ICE", x: 6, y: 3 },
      { wordId: "FIRE", x: 11, y: 2, axis: "vertical" },
      { wordId: "STONE", x: 6, y: 6 },
    ]),
  ];
})();

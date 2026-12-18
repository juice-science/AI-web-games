(() => {
  const wordSymbols = { F: "FIRE", W: "WATER", T: "TREE", I: "ICE", S: "STONE", G: "SEED", R: "ROPE", B: "BLADE" };

  function stage(id, name, description, layout) {
    const entities = [];
    let player;
    const terrain = layout.map((row, y) => [...row].map((symbol, x) => {
      if (symbol === "@") {
        if (player) throw new Error("Stage " + id + ": multiple player starts");
        player = { x, y };
      } else if (wordSymbols[symbol]) {
        entities.push({ wordId: wordSymbols[symbol], x, y });
      } else {
        return symbol;
      }
      return ".";
    }).join(""));
    return {
      id, name, description, width: terrain[0].length, height: terrain.length, terrain, player, entities,
      winCondition: { type: "REACH_EXIT" },
    };
  }

  window.WordWorld.levels = [
    stage(1, "FIRST FLAME", "FIRE로 TREE를 태우고, 재가 되면 EXIT로 이동하세요.", [
      "#######",
      "#...###",
      "#@F.TE#",
      "#######",
    ]),
    stage(2, "EXTINGUISH", "WATER를 밀어 길을 막은 FIRE를 끄세요.", [
      "########",
      "#...####",
      "#@W.F.E#",
      "########",
    ]),
    stage(3, "MELTDOWN", "FIRE로 ICE를 녹이고, 만들어진 WATER로 다음 FIRE를 끄세요.", [
      "#########",
      "#....####",
      "#@FI.F.E#",
      "#...#####",
      "#########",
    ]),
    stage(4, "ONE CHANCE", "FIRE는 하나뿐입니다. 어느 TREE가 EXIT를 막고 있는지 확인하세요.", [
      "########",
      "###T####",
      "#@.F.TE#",
      "#...####",
      "########",
    ]),
    stage(5, "CROSSING", "STONE을 PIT에 밀어 넣어 건널 길을 만드세요.", [
      "#########",
      "#....####",
      "#@.S.P.E#",
      "#....####",
      "#########",
    ]),
    stage(6, "GROWTH", "WATER로 SEED를 TREE로 키우고, 아래쪽의 FIRE로 태우세요.", [
      "########",
      "#...####",
      "#@W.G.E#",
      "#...F###",
      "#....###",
      "########",
    ]),
    stage(7, "CUT THROUGH", "BLADE로 ROPE를 자르고 FIRE는 TREE를 태우는 데 쓰세요.", [
      "#########",
      "#..######",
      "#@BR.TE##",
      "#..F#####",
      "#...#####",
      "#########",
    ]),
    stage(8, "WORD CHAIN", "단어의 변화를 이어 가고, 아래 통로에서 STONE을 가져와 PIT를 메우세요.", [
      "###########",
      "#@FI.F..PE#",
      "#####..####",
      "#####.S####",
      "#####..####",
      "###########",
    ]),
  ];
})();

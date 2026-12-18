(() => {
  const game = window.WordWorld;
  const directions = { U: "up", D: "down", L: "left", R: "right" };
  const results = [];
  const solutions = [
    "DLDRD",
    "DLLDRRRRRRRRR",
    "DLLDRRRRRRRRRRRDDDLLLLLLLLL",
  ];

  function test(name, run) {
    try {
      run();
      results.push({ name });
    } catch (error) {
      results.push({ name, error: error.message });
    }
  }

  function equal(actual, expected) {
    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
      throw new Error("기대값 " + JSON.stringify(expected) + " / 결과 " + JSON.stringify(actual));
    }
  }

  function fixture(entities, player = { x: 1, y: 2 }, override = {}) {
    return {
      id: 99, name: "TEST", description: "Fixture", width: 13, height: 7,
      terrain: [
        "#############",
        "#...........#",
        "#..........E#",
        "#...........#",
        "#...........#",
        "#...........#",
        "#############",
      ],
      player, entities, winCondition: { type: "REACH_EXIT" }, ...override,
    };
  }

  function play(session, path) {
    for (const key of path) equal(session.move(directions[key]), true);
    return session.state;
  }

  function letters(state, id) {
    const entity = state.entities.find(item => item.id === id);
    return game.wordCells(entity).map(({ x, y, letter }) => [x, y, letter]);
  }

  test("스테이지 데이터 검증 및 스테이지 3개", () => {
    game.validateRegistry();
    equal(game.levels.length, 3);
  });
  test("FIRE의 글자 네 개가 서로 다른 칸을 점유", () => {
    const state = game.createState(fixture([{ wordId: "FIRE", x: 2, y: 2 }]));
    equal(letters(state, "entity_1"), [[2, 2, "F"], [3, 2, "I"], [4, 2, "R"], [5, 2, "E"]]);
  });
  test("끝 글자에서 가로로 밀면 자기 칸을 지나 한 칸 이동", () => {
    const state = play(game.createSession(fixture([{ wordId: "FIRE", x: 2, y: 2 }])), "R");
    equal(letters(state, "entity_1"), [[3, 2, "F"], [4, 2, "I"], [5, 2, "R"], [6, 2, "E"]]);
    equal(state.player, { x: 2, y: 2 });
  });
  test("중간 글자를 세로로 밀면 가로 단어가 함께 이동", () => {
    const s = game.createSession(fixture([{ wordId: "FIRE", x: 2, y: 2 }], { x: 4, y: 1 }));
    equal(letters(play(s, "D"), "entity_1"), [[2, 3, "F"], [3, 3, "I"], [4, 3, "R"], [5, 3, "E"]]);
    equal(s.state.player, { x: 4, y: 2 });
  });
  test("세로 단어 중간을 가로로 밀어도 글자 순서 보존", () => {
    const s = game.createSession(fixture([{ wordId: "FIRE", x: 2, y: 1, axis: "vertical" }]));
    equal(letters(play(s, "R"), "entity_1"), [[3, 1, "F"], [3, 2, "I"], [3, 3, "R"], [3, 4, "E"]]);
  });
  test("건드리지 않은 글자 앞에 벽이 있으면 전체 이동 실패", () => {
    const level = fixture([{ wordId: "FIRE", x: 2, y: 2 }], { x: 4, y: 1 });
    level.terrain[3] = "#....#......#";
    const s = game.createSession(level);
    const before = game.clone(s.state);
    equal(s.move("down"), false);
    equal(s.state, before);
    equal(s.canUndo, false);
  });
  test("단어 여러 글자가 같은 대상에 닿아도 반응은 한 번", () => {
    const level = fixture([
      { wordId: "WATER", x: 2, y: 2 }, { wordId: "FIRE", x: 2, y: 3 },
    ], { x: 4, y: 1 });
    const state = play(game.createSession(level), "D");
    equal(state.entities, []);
    equal(state.logs, ["WATER extinguishes FIRE."]);
  });
  test("한번에 서로 다른 단어 두 개에 닿으면 모두 유지", () => {
    const level = fixture([
      { wordId: "WATER", x: 2, y: 2 },
      { wordId: "FIRE", x: 2, y: 3, axis: "vertical" },
      { wordId: "FIRE", x: 6, y: 3, axis: "vertical" },
    ], { x: 4, y: 1 });
    level.height = 8;
    level.terrain.splice(6, 0, "#...........#");
    const s = game.createSession(level);
    const before = game.clone(s.state);
    equal(s.move("down"), false);
    equal(s.state, before);
  });
  test("WATER가 밀어낸 FIRE의 첫 글자 칸에서 시작하고 실행 취소로 복원", () => {
    const s = game.createSession(fixture([
      { wordId: "FIRE", x: 2, y: 2 }, { wordId: "ICE", x: 6, y: 2 },
    ]));
    const before = game.clone(s.state);
    const result = play(s, "R");
    equal(result.entities.map(entity => entity.wordId), ["WATER"]);
    equal(letters(result, "entity_3"), [[2, 2, "W"], [3, 2, "A"], [4, 2, "T"], [5, 2, "E"], [6, 2, "R"]]);
    equal(result.player, { x: 1, y: 2 });
    equal(result.turn, 1);
    equal(s.undo(), true);
    equal(s.state, before);
  });
  test("얼음 뒤쪽에 벽이 있어도 불이 있던 위치에서 WATER를 생성", () => {
    const level = fixture([
      { wordId: "FIRE", x: 2, y: 2 }, { wordId: "ICE", x: 6, y: 2 },
    ]);
    level.terrain[2] = "#........#.E#";
    const state = play(game.createSession(level), "R");
    equal(state.entities.map(({ wordId, x, y }) => [wordId, x, y]), [["WATER", 2, 2]]);
  });
  test("첫 글자 기준 배치가 막히면 두 재료의 중간에 생성", () => {
    const level = fixture([
      { wordId: "FIRE", x: 2, y: 2 }, { wordId: "ICE", x: 2, y: 3 },
    ], { x: 4, y: 1 });
    level.terrain[2] = "#.....#....E#";
    const result = play(game.createSession(level), "D");
    equal(letters(result, "entity_3"), [[1, 3, "W"], [2, 3, "A"], [3, 3, "T"], [4, 3, "E"], [5, 3, "R"]]);
    equal(result.player, { x: 4, y: 2 });
  });
  test("두 후보 모두 막히면 단어와 턴을 그대로 유지", () => {
    const level = fixture([
      { wordId: "FIRE", x: 2, y: 2 }, { wordId: "ICE", x: 2, y: 3 },
    ], { x: 4, y: 1 });
    level.terrain[2] = "#.....#....E#";
    level.terrain[3] = "##..........#";
    const s = game.createSession(level);
    const before = game.clone(s.state);
    equal(s.move("down"), false);
    equal(s.state, before);
    equal(s.canUndo, false);
  });
  test("세로로 배치된 단어를 밀면 결과도 세로로 생성", () => {
    const s = game.createSession(fixture([
      { wordId: "FIRE", x: 2, y: 1, axis: "vertical" },
      { wordId: "ICE", x: 3, y: 1, axis: "vertical" },
    ]));
    equal(letters(play(s, "R"), "entity_3"), [[2, 1, "W"], [2, 2, "A"], [2, 3, "T"], [2, 4, "E"], [2, 5, "R"]]);
  });
  test("단어 시작점이 달라도 중간 글자 겹침을 감지", () => {
    const level = fixture([
      { wordId: "FIRE", x: 2, y: 2 }, { wordId: "ICE", x: 4, y: 1, axis: "vertical" },
    ]);
    let message;
    try { game.validateLevel(level); } catch (error) { message = error.message; }
    equal(message, "Stage 99: overlapping letters at 4,2");
  });

  game.levels.forEach((level, index) => {
    test(level.name + " 해결 경로 " + solutions[index], () => {
      const state = play(game.createSession(level), solutions[index]);
      equal(state.won, true);
      if (level.id === 3) equal(state.logs.slice(0, 3), [
        "FIRE melts ICE into WATER.", "WATER extinguishes FIRE.", "STONE fills PIT.",
      ]);
    });
  });

  if (typeof document === "undefined") {
    const failed = results.filter(result => result.error);
    console.log(results.length - failed.length + "/" + results.length + " passed");
    for (const result of failed) console.error(result.name + " · " + result.error);
    if (failed.length) process.exitCode = 1;
    return;
  }

  const failed = results.filter(result => result.error).length;
  const summary = document.getElementById("summary");
  summary.textContent = results.length + "개 중 " + (results.length - failed) + "개 통과";
  summary.dataset.failed = failed;
  const list = document.getElementById("results");
  for (const result of results) {
    const item = document.createElement("li");
    item.textContent = result.error ? "실패 · " + result.name + " · " + result.error : "통과 · " + result.name;
    list.append(item);
  }
})();

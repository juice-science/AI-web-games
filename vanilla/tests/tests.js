(() => {
  const game = window.WordWorld;
  const results = [];
  const directions = { U: "up", D: "down", L: "left", R: "right" };
  const solutions = [
    "RRUDRR", "RRRRR", "RRRRRR", "RRRLRRR", "RRRRRR", "RRDDRULURRR",
    "RDDRULURRLRRR", "RRRRDDDRUULURRRR",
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
    const received = JSON.stringify(actual);
    const wanted = JSON.stringify(expected);
    if (received !== wanted) throw new Error("기대값 " + wanted + " / 결과 " + received);
  }

  function fixture(source, target, override = {}) {
    const terrain = ["#######", "#.....#", "#....E#", "#######"];
    if (target === "PIT") terrain[2] = "#..P.E#";
    return {
      id: 99, name: "TEST", description: "Fixture",
      width: 7, height: 4, terrain, player: { x: 1, y: 2 },
      entities: [
        ...(source ? [{ wordId: source, x: 2, y: 2 }] : []),
        ...(target && target !== "PIT" ? [{ wordId: target, x: 3, y: 2 }] : []),
      ],
      winCondition: { type: "REACH_EXIT" }, ...override,
    };
  }

  function play(session, path) {
    for (const key of path) equal(session.move(directions[key]), true);
    return session.state;
  }

  function withRules(rules, use) {
    const original = game.rules;
    game.rules = rules;
    try {
      use();
    } finally {
      game.rules = original;
    }
  }

  const makeRule = (id, priority, effects, options = {}) => ({
    id, priority, effects, trigger: "PUSH_CONTACT",
    source: { wordId: "FIRE" }, target: { wordId: "TREE" }, message: id, ...options,
  });

  test("레지스트리 및 스테이지 데이터 검증", () => game.validateRegistry());
  test("기본 플레이어 이동", () => {
    const s = game.createSession(fixture());
    equal(play(s, "R").player, { x: 2, y: 2 });
    equal(s.state.moves, 1);
  });
  test("벽 충돌은 턴과 실행 취소 기록을 만들지 않음", () => {
    const s = game.createSession(fixture());
    equal(s.move("left"), false);
    equal([s.state.turn, s.canUndo], [0, false]);
  });
  test("단어 한 칸 밀기", () => {
    const s = game.createSession(fixture("FIRE"));
    equal(play(s, "R").entities[0].x, 3);
    equal(s.state.player.x, 2);
  });
  test("밀 수 없는 TREE는 통과할 수 없음", () => {
    const s = game.createSession(fixture("TREE"));
    equal(s.move("right"), false);
    equal(s.state.player.x, 1);
  });
  test("유효하지 않은 상호작용은 상태를 보존", () => {
    const s = game.createSession(fixture("STONE", "TREE"));
    const before = game.clone(s.state);
    equal(s.move("right"), false);
    equal(s.state, before);
  });
  test("FIRE와 TREE의 접촉 및 소모", () => {
    const s = game.createSession(fixture("FIRE", "TREE"));
    const sourceId = s.state.entities[0].id;
    play(s, "R");
    equal(s.state.entities.some(entity => entity.id === sourceId), false);
    equal(s.state.entities.map(entity => [entity.wordId, entity.state.fuel]), [["FIRE", 3]]);
  });
  test("WATER가 FIRE를 소화하면 양쪽이 소모됨", () => {
    const s = game.createSession(fixture("WATER", "FIRE"));
    equal(play(s, "R").entities, []);
  });
  test("FIRE가 ICE를 WATER로 변환", () => {
    const s = game.createSession(fixture("FIRE", "ICE"));
    equal(play(s, "R").entities.map(entity => entity.wordId), ["WATER"]);
  });
  test("ICE가 WATER를 ICE로 변환", () => {
    const s = game.createSession(fixture("ICE", "WATER"));
    equal(play(s, "R").entities.map(entity => entity.wordId), ["ICE"]);
  });
  test("BLADE와 FIRE가 각각 ROPE에 작용", () => {
    equal(play(game.createSession(fixture("BLADE", "ROPE")), "R").entities, []);
    equal(play(game.createSession(fixture("FIRE", "ROPE")), "R").entities[0].state.fuel, 3);
  });
  test("녹인 WATER를 다시 사용", () => {
    const s = game.createSession(game.levels[2]);
    equal(play(s, "RRR").entities, []);
    equal(s.state.logs, ["FIRE melts ICE into WATER.", "WATER extinguishes FIRE."]);
  });
  test("연소는 생성 이후 성공한 세 턴에만 진행되고 ASH는 통과 가능", () => {
    const s = game.createSession(fixture("FIRE", "TREE"));
    play(s, "R");
    equal(s.move("down"), false);
    equal(s.state.entities[0].state.fuel, 3);
    play(s, "UD");
    equal(s.state.entities[0].state.fuel, 1);
    play(s, "LRR");
    equal([s.state.entities[0].wordId, s.state.player.x], ["ASH", 3]);
    const initial = game.createSession(fixture("FIRE"));
    equal(play(initial, "URRRD").entities[0].wordId, "FIRE");
  });
  test("STONE으로 PIT를 변환하고 통과", () => {
    const s = game.createSession(fixture("STONE", "PIT"));
    equal(play(s, "RR").terrain[2][3], "FLOOR");
    equal([s.state.player.x, s.state.entities.length], [3, 0]);
  });
  test("규칙 우선순위가 높고 ID가 앞선 유효한 규칙 하나를 선택", () => {
    const remove = [{ type: "REMOVE_SOURCE" }, { type: "REMOVE_TARGET" }];
    withRules([
      makeRule("low", 5, remove),
      makeRule("high-z", 10, remove),
      makeRule("high-a", 10, remove),
      makeRule("invalid", 50, [{ type: "REMOVE_SOURCE" }, { type: "SPAWN_ENTITY", wordId: "ICE" }]),
    ], () => {
      const s = game.createSession(fixture("FIRE", "TREE"));
      equal(play(s, "R").logs, ["high-a"]);
      equal(s.state.nextEntityId, 3);
    });
  });
  test("실패한 효과가 먼저 적용한 변경까지 원복", () => {
    withRules([makeRule("broken", 100, [
      { type: "REMOVE_SOURCE" }, { type: "ADD_LOG", message: "partial" },
      { type: "SPAWN_ENTITY", wordId: "ICE" },
    ])], () => {
      const s = game.createSession(fixture("FIRE", "TREE"));
      const before = game.clone(s.state);
      equal(s.move("right"), false);
      equal(s.state, before);
      equal(s.canUndo, false);
    });
  });
  test("명시적 대칭 매칭 및 속성·상태 동시 조건", () => {
    const level = fixture("WATER", "FIRE");
    level.entities[1].state = { fuel: 2 };
    const rule = makeRule("reverse", 100, [
      { type: "REMOVE_TARGET" }, { type: "SET_STATE", on: "source", state: { marked: true } },
      { type: "REMOVE_STATE", on: "source", keys: ["fuel"] },
    ], {
      source: { wordId: "FIRE", properties: ["HOT", "IGNITER"], state: { fuel: 2 } },
      target: { wordId: "WATER" }, symmetric: true,
    });
    withRules([{ ...rule, symmetric: false }], () => equal(game.createSession(level).move("right"), false));
    withRules([rule], () => {
      const s = game.createSession(level);
      equal(play(s, "R").entities[0].state, { marked: true });
    });
  });
  test("실행 취소로 지형·객체·로그·이동 상태 전부 복원", () => {
    const s = game.createSession(fixture("STONE", "PIT"));
    const before = game.clone(s.state);
    play(s, "R");
    equal(s.undo(), true);
    equal(s.state, before);
  });
  test("실행 취소로 생성된 단어 및 ID 카운터 복원", () => {
    withRules([makeRule("spawn", 100, [
      { type: "REMOVE_SOURCE" }, { type: "REMOVE_TARGET" }, { type: "SPAWN_ENTITY", wordId: "ASH" },
    ])], () => {
      const s = game.createSession(fixture("FIRE", "TREE"));
      const before = game.clone(s.state);
      const after = play(s, "R");
      equal(after.entities[0].id, "entity_3");
      s.undo();
      equal(s.state, before);
      equal(play(s, "R"), after);
    });
  });
  test("재시작 후 전체 초기 상태 일치", () => {
    const s = game.createSession(fixture("FIRE", "TREE"));
    const initial = game.clone(s.state);
    play(s, "RUD");
    s.restart();
    equal([s.state, s.canUndo], [initial, false]);
  });
  test("EXIT 도달 시 승리하고 승리 후에도 실행 취소 가능", () => {
    const s = game.createSession(fixture());
    equal(play(s, "RRRR").won, true);
    equal(s.move("left"), false);
    equal(s.undo(), true);
    equal([s.state.won, s.state.moves, s.state.logs], [false, 3, []]);
  });
  test("잘못된 스테이지 형식과 배치를 감지", () => {
    const invalid = [
      { width: 4 }, { terrain: ["#######", "#.....#", "#.....#", "#######"] },
      { player: { x: 0, y: 0 } },
      { entities: [{ wordId: "UNKNOWN", x: 2, y: 2 }] },
      { entities: [{ wordId: "FIRE", x: 0, y: 0 }] },
      { entities: [{ wordId: "FIRE", x: 99, y: 2 }] },
      { entities: Array(2).fill({ wordId: "FIRE", x: 2, y: 2 }) },
    ];
    for (const override of invalid) {
      let error;
      try { game.createState(fixture(null, null, override)); } catch (caught) { error = caught; }
      equal(error?.message.startsWith("Stage 99:"), true);
    }
  });
  test("동일한 입력의 결정론적 결과", () => {
    const level = game.levels[5];
    equal(play(game.createSession(level), solutions[5]), play(game.createSession(level), solutions[5]));
  });

  game.levels.forEach((level, index) => {
    test("Stage " + level.id + " " + level.name + " · " + solutions[index], () => {
      const state = play(game.createSession(level), solutions[index]);
      equal(state.won, true);
      if (level.id === 8) {
        equal(state.logs.slice(0, 3), [
          "FIRE melts ICE into WATER.", "WATER extinguishes FIRE.", "STONE fills PIT.",
        ]);
      }
    });
  });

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

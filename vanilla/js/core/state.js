// 레벨 검증과 게임 상태 생성·복사, 위치별 객체 및 지형 조회, 객체 추가, 로그 기록을 담당하는 함수들입니다.
(() => {
  const game = window.WordWorld;
  const symbols = { "#": "WALL", ".": "FLOOR", P: "PIT", E: "EXIT" };
  const owns = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
  const clone = value => JSON.parse(JSON.stringify(value));
  const sameCell = (a, b) => a.x === b.x && a.y === b.y;
  const entityAt = (state, position) => state.entities.find(entity => sameCell(entity, position));
  const terrainAt = (state, { x, y }) => state.terrain[y]?.[x];
  const hasWord = id => owns(game.words, id);
  const hasTerrain = id => owns(game.terrain, id);

  function addEntity(state, wordId, position, data = {}, createdTurn = state.turn) {
    const entity = {
      id: "entity_" + state.nextEntityId++,
      wordId, x: position.x, y: position.y, state: clone(data), createdTurn,
    };
    state.entities.push(entity);
    return entity;
  }

  function log(state, message) {
    state.logs.push(message);
    if (state.logs.length > 5) state.logs.shift();
  }

  function validateLevel(level) {
    const fail = reason => { throw new Error("Stage " + (level?.id ?? "?") + ": " + reason); };
    if (!level || !Number.isInteger(level.id) || level.id < 1 || !level.name || !level.description) {
      fail("invalid stage metadata");
    }
    const { width, height, terrain, player, entities, winCondition } = level;
    if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 ||
        !Array.isArray(terrain) || terrain.length !== height ||
        terrain.some(row => typeof row !== "string" || row.length !== width)) fail("invalid terrain dimensions");
    if (terrain.some(row => [...row].some(symbol => !owns(symbols, symbol)))) fail("unknown terrain");
    if (!terrain.some(row => row.includes("E"))) fail("missing EXIT");
    if (!owns(game.winConditions, winCondition?.type)) fail("unknown win condition");

    const inBounds = point => point && Number.isInteger(point.x) && Number.isInteger(point.y) &&
      point.x >= 0 && point.y >= 0 && point.x < width && point.y < height;
    if (!inBounds(player) || !game.terrain[symbols[terrain[player.y][player.x]]].walkable) {
      fail("invalid player start");
    }
    if (!Array.isArray(entities)) fail("missing entity data");
    const occupied = new Set();
    for (const entity of entities) {
      if (!entity || !hasWord(entity.wordId)) fail("unknown word " + entity?.wordId);
      if (!inBounds(entity)) fail("entity out of bounds");
      if (!game.terrain[symbols[terrain[entity.y][entity.x]]].walkable) fail("entity on blocked terrain");
      const key = entity.x + "," + entity.y;
      if (occupied.has(key)) fail("duplicate entity position " + key);
      if (sameCell(entity, player) && game.words[entity.wordId].solid) fail("player overlaps solid entity");
      if (entity.state !== undefined && (!entity.state || typeof entity.state !== "object" || Array.isArray(entity.state))) {
        fail("invalid entity state");
      }
      occupied.add(key);
    }
  }

  function createState(level) {
    validateLevel(level);
    const state = {
      levelId: level.id, width: level.width, height: level.height,
      terrain: level.terrain.map(row => [...row].map(symbol => symbols[symbol])),
      player: { x: level.player.x, y: level.player.y },
      entities: [], nextEntityId: 1, turn: 0, moves: 0, logs: [], won: false,
    };
    for (const entity of level.entities) addEntity(state, entity.wordId, entity, entity.state);
    return state;
  }

  Object.assign(game, { owns, clone, sameCell, entityAt, terrainAt, hasWord, hasTerrain, addEntity, log, validateLevel, createState });
})();

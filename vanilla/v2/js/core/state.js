(() => {
  const game = window.WordWorld;
  const symbols = { "#": "WALL", ".": "FLOOR", P: "PIT", E: "EXIT" };
  const owns = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
  const clone = value => JSON.parse(JSON.stringify(value));
  const sameCell = (a, b) => a.x === b.x && a.y === b.y;
  const cellKey = ({ x, y }) => x + "," + y;
  const terrainAt = (state, { x, y }) => state.terrain[y]?.[x];
  const walkable = (state, point) => game.terrain[terrainAt(state, point)]?.walkable === true;
  const hasWord = id => owns(game.words, id);
  const hasTerrain = id => owns(game.terrain, id);
  const solid = entity => entity && game.words[entity.wordId].solid;

  function wordCells({ wordId, x, y, axis = "horizontal" }) {
    const vertical = axis === "vertical";
    return [...game.words[wordId].label].map((letter, index) => ({
      x: x + (vertical ? 0 : index), y: y + (vertical ? index : 0), letter, index,
    }));
  }

  function lettersOnBoard(state) {
    const cells = new Map();
    for (const entity of state.entities) {
      for (const cell of wordCells(entity)) cells.set(cellKey(cell), { ...cell, entity });
    }
    return cells;
  }

  function canPlaceWord(state, word) {
    const cells = lettersOnBoard(state);
    return wordCells(word).every(point => {
      const occupant = cells.get(cellKey(point))?.entity;
      return walkable(state, point) && (!occupant || occupant.id === word.id) &&
        (!solid(word) || !sameCell(state.player, point));
    });
  }

  function changeWord(state, entity, wordId, data, turn) {
    const updated = { ...entity, wordId, state: clone(data), createdTurn: turn };
    if (!canPlaceWord(state, updated)) return false;
    Object.assign(entity, updated);
    return true;
  }

  function addEntity(state, wordId, position, data = {}, createdTurn = state.turn) {
    const entity = {
      id: "entity_" + state.nextEntityId++,
      wordId, x: position.x, y: position.y, axis: position.axis ?? "horizontal",
      state: clone(data), createdTurn,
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
    const open = ({ x, y }) => game.terrain[symbols[terrain[y][x]]].walkable;
    if (!inBounds(player) || !open(player)) fail("invalid player start");
    if (!Array.isArray(entities)) fail("missing entity data");
    const occupied = new Set();
    for (const entity of entities) {
      if (!entity || !hasWord(entity.wordId)) fail("unknown word " + entity?.wordId);
      if (entity.axis !== undefined && !["horizontal", "vertical"].includes(entity.axis)) fail("unknown word axis");
      if (!inBounds(entity)) fail("word anchor out of bounds");
      if (entity.state !== undefined && (!entity.state || typeof entity.state !== "object" || Array.isArray(entity.state))) {
        fail("invalid entity state");
      }
      for (const point of wordCells(entity)) {
        if (!inBounds(point)) fail(entity.wordId + " extends outside the board");
        if (!open(point)) fail(entity.wordId + " overlaps blocked terrain");
        if (occupied.has(cellKey(point))) fail("overlapping letters at " + cellKey(point));
        if (sameCell(point, player) && solid(entity)) fail("player overlaps solid word");
        occupied.add(cellKey(point));
      }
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

  Object.assign(game, {
    owns, clone, sameCell, cellKey, terrainAt, walkable, hasWord, hasTerrain, solid,
    wordCells, lettersOnBoard, canPlaceWord, changeWord, addEntity, log, validateLevel, createState,
  });
})();

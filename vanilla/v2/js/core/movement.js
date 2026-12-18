(() => {
  const game = window.WordWorld;
  const directions = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };

  function push(state, source, step, next, board) {
    const position = step(source);
    const targets = new Map();
    for (const point of game.wordCells({ ...source, ...position })) {
      const key = game.cellKey(point);
      const terrain = game.terrainAt(state, point);
      if (!terrain || terrain === "WALL") return null;
      const target = board.get(key)?.entity;
      if (target && target.id !== source.id) targets.set(target.id, target);
      else if (!game.walkable(state, point)) targets.set(key, { x: point.x, y: point.y, terrain });
    }

    if (targets.size > 1) return null;
    if (targets.size === 1) {
      const [target] = targets.values();
      return game.resolveInteraction(state, "PUSH_CONTACT", source, target, result => {
        if (!game.walkable(result, next)) return false;
        const blocker = game.lettersOnBoard(result).get(game.cellKey(next))?.entity;
        if (!game.solid(blocker)) {
          result.player = next;
          return true;
        }
        // A new word can take the cell the player would otherwise step into.
        return !state.entities.some(entity => entity.id === blocker.id);
      });
    }

    const draft = game.clone(state);
    Object.assign(draft.entities.find(entity => entity.id === source.id), position);
    draft.player = next;
    return draft;
  }

  function move(state, direction) {
    if (state.won || !game.owns(directions, direction)) return null;
    const [dx, dy] = directions[direction];
    const step = ({ x, y }) => ({ x: x + dx, y: y + dy });
    const next = step(state.player);
    if (!game.walkable(state, next)) return null;

    const board = game.lettersOnBoard(state);
    const source = board.get(game.cellKey(next))?.entity;
    if (source && game.words[source.wordId].pushable) {
      return push(state, source, step, next, board);
    }
    if (game.solid(source)) return null;
    return { ...game.clone(state), player: next };
  }

  game.move = move;
})();

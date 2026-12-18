// move는 이동할 수 있는지 확인하고 플레이어 이동, 객체 밀기, 충돌 시 상호작용을 처리합니다.
(() => {
  const game = window.WordWorld;
  const directions = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };
  const walkable = (state, point) => game.terrain[game.terrainAt(state, point)]?.walkable === true;
  const solid = entity => entity && game.words[entity.wordId].solid;

  function move(state, direction) {
    if (state.won || !game.owns(directions, direction)) return null;
    const [dx, dy] = directions[direction];
    const step = ({ x, y }) => ({ x: x + dx, y: y + dy });
    const next = step(state.player);
    if (!walkable(state, next)) return null;

    const source = game.entityAt(state, next);
    let draft;
    if (source && game.words[source.wordId].pushable) {
      const beyond = step(next);
      const terrain = game.terrainAt(state, beyond);
      if (!terrain) return null;
      const target = game.entityAt(state, beyond);
      if (target || !walkable(state, beyond)) {
        draft = game.resolveInteraction(state, "PUSH_CONTACT", source, target ?? { ...beyond, terrain },
          result => walkable(result, next) && !solid(game.entityAt(result, next)));
        if (!draft) return null;
      } else {
        draft = game.clone(state);
        Object.assign(game.entityAt(draft, next), beyond);
      }
    } else {
      if (solid(source)) return null;
      draft = game.clone(state);
    }
    draft.player = next;
    return draft;
  }

  game.move = move;
})();

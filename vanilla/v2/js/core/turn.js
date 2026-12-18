(() => {
  const game = window.WordWorld;
  const turnEvents = {
    burn(state) {
      for (const entity of state.entities) {
        const { fuel, residue } = entity.state;
        if (!Number.isInteger(fuel) || fuel < 1 || !game.hasWord(residue) ||
            entity.createdTurn >= state.turn) continue;
        if (fuel > 1) {
          entity.state.fuel--;
          continue;
        }

        const burned = game.words[entity.wordId].label;
        if (game.changeWord(state, entity, residue, {}, state.turn)) {
          game.log(state, burned + " burns out into " + game.words[residue].label + ".");
        }
      }
    },
  };

  function advanceTurn(state, direction, level) {
    const next = game.move(state, direction);
    if (!next) return null;
    next.turn++;
    next.moves++;
    for (const event of Object.values(turnEvents)) event(next);
    next.won = game.winConditions[level.winCondition.type](next, level.winCondition);
    if (next.won) game.log(next, "STAGE CLEAR.");
    return next;
  }

  Object.assign(game, { turnEvents, advanceTurn });
})();

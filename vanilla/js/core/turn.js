// advanceTurn은 이동에 성공하면 턴을 진행하고 연소 효과(burn)를 처리한 뒤 승리 여부를 확인합니다.
(() => {
  const game = window.WordWorld;
  const turnEvents = {
    burn(state) {
      for (const entity of state.entities) {
        const { fuel, residue } = entity.state;
        if (!Number.isInteger(fuel) || fuel < 1 || !game.hasWord(residue) ||
            entity.createdTurn >= state.turn) continue;
        entity.state.fuel--;
        if (entity.state.fuel > 0) continue;

        game.log(state, game.words[entity.wordId].label + " burns out into " + game.words[residue].label + ".");
        Object.assign(entity, { wordId: residue, state: {}, createdTurn: state.turn });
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

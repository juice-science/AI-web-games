(() => {
  const game = window.WordWorld;
  try {
    game.validateRegistry();
    const progress = game.loadProgress();
    const session = game.createSession(game.levels.find(level => level.id === progress.lastPlayed));
    const dialog = document.getElementById("stage-dialog");

    function select(level) {
      session.load(level);
      progress.lastPlayed = level.id;
      game.saveProgress(progress);
      game.render(session);
    }

    game.bindInput({
      move(direction) {
        const previous = session.state;
        if (!session.move(direction)) return;
        if (session.state.won) {
          game.recordClear(progress, session.level, session.state.moves);
          game.saveProgress(progress);
        }
        game.render(session, previous);
      },
      undo() {
        if (session.undo()) game.render(session);
      },
      restart() {
        session.restart();
        game.render(session);
      },
      next() {
        const next = game.levels[game.levels.indexOf(session.level) + 1];
        if (session.state.won && next) select(next);
      },
      openStages() {
        game.renderStages(progress, session.level, level => {
          select(level);
          dialog.close();
        });
        dialog.showModal();
        dialog.querySelector("[aria-current]")?.focus();
      },
    });

    game.render(session);
  } catch (error) {
    const message = document.getElementById("game-error");
    message.textContent = "게임을 시작할 수 없습니다. " + error.message;
    message.hidden = false;
    console.error(error);
  }
})();

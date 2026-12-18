// createSession은 이동 기록을 관리하고 되돌리기, 레벨 불러오기, 재시작 기능을 제공합니다.
(() => {
  const game = window.WordWorld;

  game.createSession = function createSession(initialLevel) {
    let level = initialLevel;
    let state = game.createState(level);
    let history = [];

    return {
      get level() { return level; },
      get state() { return state; },
      get canUndo() { return history.length > 0; },
      move(direction) {
        const next = game.advanceTurn(state, direction, level);
        if (!next) return false;
        history.push(state);
        state = next;
        return true;
      },
      undo() {
        if (!history.length) return false;
        state = history.pop();
        return true;
      },
      load(nextLevel) {
        state = game.createState(nextLevel);
        level = nextLevel;
        history = [];
      },
      restart() {
        this.load(level);
      },
    };
  };
})();

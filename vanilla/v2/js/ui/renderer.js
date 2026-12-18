(() => {
  const game = window.WordWorld;
  const byId = id => document.getElementById(id);
  const number = value => String(value).padStart(2, "0");

  function wordSpan({ entity, letter, index }) {
    const word = game.words[entity.wordId];
    const span = document.createElement("span");
    span.className = "keyword keyword-" + entity.wordId.toLowerCase();
    span.textContent = letter;
    span.classList.add(entity.axis);
    if (index > 0) span.classList.add("joins-before");
    if (index < [...word.label].length - 1) span.classList.add("joins-after");
    span.style.setProperty("--word-bg", word.color);
    span.style.setProperty("--word-fg", word.textColor);
    span.setAttribute("aria-hidden", "true");
    return span;
  }

  function renderBoard(board, state, previous) {
    board.style.setProperty("--columns", state.width);
    const fragment = document.createDocumentFragment();
    const words = game.lettersOnBoard(state);
    const previousWords = previous && game.lettersOnBoard(previous);
    const currentIds = new Map(state.entities.map(entity => [entity.id, entity.wordId]));
    state.terrain.forEach((row, y) => row.forEach((terrain, x) => {
      const position = { x, y };
      const cell = document.createElement("div");
      const tile = document.createElement("span");
      const key = game.cellKey(position);
      const letter = words.get(key);
      const hasPlayer = game.sameCell(state.player, position);
      cell.className = "cell tile-" + terrain.toLowerCase();
      tile.className = "terrain";
      tile.textContent = game.terrain[terrain].symbol;
      tile.setAttribute("aria-hidden", "true");
      cell.append(tile);
      if (letter) cell.append(wordSpan(letter));
      if (hasPlayer) {
        const player = document.createElement("span");
        player.className = "player";
        player.setAttribute("aria-hidden", "true");
        cell.append(player);
      }

      const labels = [terrain, letter && letter.letter + " (" + game.words[letter.entity.wordId].label + ")", hasPlayer && "플레이어"];
      cell.setAttribute("role", "img");
      cell.setAttribute("aria-label", labels.filter(Boolean).join(", "));
      if (previous) {
        const before = previousWords.get(key);
        if (before && !letter && currentIds.get(before.entity.id) !== before.entity.wordId) {
          const fading = wordSpan(before);
          fading.classList.add("fading");
          fading.addEventListener("animationend", () => fading.remove(), { once: true });
          cell.append(fading);
        }
        if (previous.terrain[y][x] !== terrain ||
            (letter && before?.entity.id === letter.entity.id && before.entity.wordId !== letter.entity.wordId)) {
          cell.classList.add("changed");
        }
      }
      fragment.append(cell);
    }));
    board.replaceChildren(fragment);
  }

  function render(session, previous) {
    const { level, state } = session;
    byId("stage-number").textContent = "STAGE " + number(game.levels.indexOf(level) + 1) + " / " + number(game.levels.length);
    byId("stage-title").textContent = level.name;
    byId("moves").textContent = number(state.moves);
    byId("objective").textContent = level.description;
    byId("undo").disabled = !session.canUndo;
    byId("clear-panel").hidden = !state.won;
    byId("next").hidden = game.levels.at(-1) === level;
    byId("clear-moves").textContent = state.won ? "· " + state.moves + "회 이동" : "";

    renderBoard(byId("board"), state, previous);

    const events = byId("events");
    const lines = state.logs.length ? state.logs : ["아직 상호작용이 없습니다."];
    if (lines.length !== events.children.length ||
        lines.some((line, index) => events.children[index].textContent !== line)) {
      const entries = lines.map(line => {
        const entry = document.createElement("li");
        entry.textContent = line;
        return entry;
      });
      events.replaceChildren(...entries);
    }
  }

  function renderStages(progress, currentLevel, select) {
    const list = byId("stage-list");
    list.replaceChildren(...game.levels.map((level, index) => {
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      const order = document.createElement("span");
      const title = document.createElement("span");
      const status = document.createElement("span");
      order.textContent = number(index + 1);
      title.textContent = level.name;
      status.className = "label";
      button.disabled = !progress.unlocked.includes(level.id);
      if (level.id === currentLevel.id) button.setAttribute("aria-current", "true");
      if (button.disabled) status.textContent = "잠김";
      else if (progress.best[level.id] !== undefined) status.textContent = "최소 " + progress.best[level.id] + "회";
      else if (progress.completed.includes(level.id)) status.textContent = "완료";
      button.append(order, title, status);
      button.addEventListener("click", () => select(level));
      item.append(button);
      return item;
    }));
  }

  Object.assign(game, { render, renderStages });
})();

(() => {
  const game = window.WordWorld;
  const key = "word-world.v2.progress";
  const version = 1;
  const hasLevel = id => game.levels.some(level => level.id === id);

  function sanitize(data) {
    const first = game.levels[0].id;
    const uniqueIds = list => Array.isArray(list) ? [...new Set(list.filter(hasLevel))] : [];
    const source = data?.version === version ? data : {};
    const completed = uniqueIds(source.completed);
    const unlocked = [...new Set([first, ...uniqueIds(source.unlocked), ...completed])];
    const best = {};
    for (const id of completed) {
      const moves = source.best?.[id];
      if (Number.isSafeInteger(moves) && moves >= 0) best[id] = moves;
    }
    return {
      version, unlocked, completed, best,
      lastPlayed: unlocked.includes(source.lastPlayed) ? source.lastPlayed : first,
    };
  }

  function loadProgress() {
    try {
      return sanitize(JSON.parse(window.localStorage.getItem(key)));
    } catch {
      return sanitize(null);
    }
  }

  function saveProgress(progress) {
    try {
      window.localStorage.setItem(key, JSON.stringify(progress));
    } catch {
      // Keep the current session playable when browser storage is unavailable.
    }
  }

  function recordClear(progress, level, moves) {
    if (!progress.completed.includes(level.id)) progress.completed.push(level.id);
    progress.best[level.id] = Math.min(progress.best[level.id] ?? Infinity, moves);
    const next = game.levels[game.levels.indexOf(level) + 1];
    if (next && !progress.unlocked.includes(next.id)) progress.unlocked.push(next.id);
  }

  Object.assign(game, { loadProgress, saveProgress, recordClear });
})();

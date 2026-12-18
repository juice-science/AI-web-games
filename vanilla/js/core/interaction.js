// validateRegistry는 게임 데이터를 검증하고 resolveInteraction은 조건에 맞는 상호작용 규칙을 우선순위에 따라 적용합니다.
(() => {
  const game = window.WordWorld;

  function formatMessage(message, { source, target }) {
    const label = item => item.terrain ?? game.words[item.wordId].label;
    return message.replace(/\{(source|target)\}/g, key => label(key === "{source}" ? source : target));
  }

  function validateSelector(selector) {
    return selector && typeof selector === "object" && !Array.isArray(selector) &&
      (selector.wordId === undefined || game.hasWord(selector.wordId)) &&
      (selector.terrain === undefined || game.hasTerrain(selector.terrain)) &&
      (selector.properties === undefined || (Array.isArray(selector.properties) &&
        selector.properties.every(property => game.properties.has(property)))) &&
      (selector.state === undefined || (selector.state && typeof selector.state === "object" &&
        !Array.isArray(selector.state)));
  }

  function validateRegistry() {
    for (const [id, word] of Object.entries(game.words)) {
      for (const property of word.properties) {
        if (!game.properties.has(property)) console.warn(id + ": unknown property " + property);
      }
    }
    const ids = new Set();
    for (const rule of game.rules) {
      if (!rule || typeof rule.id !== "string" || !rule.id || ids.has(rule.id) ||
          typeof rule.trigger !== "string" || !rule.trigger || !Number.isFinite(rule.priority) ||
          (rule.symmetric !== undefined && typeof rule.symmetric !== "boolean") ||
          !validateSelector(rule.source) || !validateSelector(rule.target) ||
          !Array.isArray(rule.effects) || !rule.effects.length || !rule.effects.every(game.validEffect) ||
          typeof rule.message !== "string") {
        throw new Error("Invalid interaction rule: " + (rule?.id ?? "?"));
      }
      ids.add(rule.id);
    }
    const levelIds = new Set();
    for (const level of game.levels) {
      game.validateLevel(level);
      if (levelIds.has(level.id)) throw new Error("Duplicate stage ID: " + level.id);
      levelIds.add(level.id);
    }
  }

  function matches(selector, item) {
    return (selector.wordId === undefined || selector.wordId === item.wordId) &&
      (selector.terrain === undefined || selector.terrain === item.terrain) &&
      (selector.properties ?? []).every(property => game.words[item.wordId]?.properties.includes(property)) &&
      Object.entries(selector.state ?? {}).every(([key, value]) =>
        item.state && game.owns(item.state, key) && Object.is(item.state[key], value));
  }

  function resolveInteraction(state, trigger, source, target, accept = () => true) {
    const ordered = game.rules.filter(rule => rule.trigger === trigger)
      .sort((a, b) => b.priority - a.priority || (a.id < b.id ? -1 : Number(a.id > b.id)));

    for (const rule of ordered) {
      const pairs = rule.symmetric ? [[source, target], [target, source]] : [[source, target]];
      for (const [actor, subject] of pairs) {
        if (!matches(rule.source, actor) || !matches(rule.target, subject)) continue;
        const context = { source: actor, target: subject, turn: state.turn + 1 };
        const draft = game.applyEffects(state, rule.effects, context);
        if (!draft || !accept(draft)) continue;
        game.log(draft, formatMessage(rule.message, context));
        return draft;
      }
    }
    return null;
  }

  Object.assign(game, { formatMessage, validateRegistry, resolveInteraction });
})();

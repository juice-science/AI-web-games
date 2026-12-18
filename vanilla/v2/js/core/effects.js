(() => {
  const game = window.WordWorld;
  const record = value => value !== null && typeof value === "object" && !Array.isArray(value);
  const entityRef = (state, ref) => ref && state.entities.find(entity => entity.id === ref.id);
  const pointAt = (effect, context, fallback) => {
    const at = effect.at ?? fallback;
    return typeof at === "string" ? context[at] : at;
  };
  const validRef = ref => ref === "source" || ref === "target";
  const transformValid = effect => game.hasWord(effect.wordId) &&
    (effect.state === undefined || record(effect.state));

  function remove(side) {
    return {
      validate: () => true,
      apply(state, effect, context) {
        const entity = entityRef(state, context[side]);
        if (!entity) return false;
        state.entities = state.entities.filter(item => item.id !== entity.id);
        return true;
      },
    };
  }

  function transform(side) {
    return {
      validate: transformValid,
      apply(state, effect, context) {
        const entity = entityRef(state, context[side]);
        if (!entity) return false;
        return game.changeWord(state, entity, effect.wordId, effect.state ?? {}, context.turn);
      },
    };
  }

  function wordCenter(word) {
    const cells = game.wordCells(word);
    const last = cells[cells.length - 1];
    return { x: (word.x + last.x) / 2, y: (word.y + last.y) / 2 };
  }

  function combineWords(state, effect, context) {
    const source = entityRef(state, context.source);
    const target = entityRef(state, context.target);
    if (!source || !target || source.id === target.id) return false;

    const pushed = context.initiator.id === target.id ? target : source;
    const word = { wordId: effect.wordId, axis: pushed.axis, x: pushed.x, y: pushed.y };
    const from = wordCenter(source);
    const to = wordCenter(target);
    const result = wordCenter(word);
    const centered = {
      ...word,
      x: Math.round((from.x + to.x) / 2 - (result.x - word.x)),
      y: Math.round((from.y + to.y) / 2 - (result.y - word.y)),
    };

    state.entities = state.entities.filter(entity => entity.id !== source.id && entity.id !== target.id);
    const placement = [word, centered].find(candidate => game.canPlaceWord(state, candidate));
    if (!placement) return false;
    game.addEntity(state, effect.wordId, placement, effect.state, context.turn);
    return true;
  }

  const effects = {
    REMOVE_SOURCE: remove("source"),
    REMOVE_TARGET: remove("target"),
    TRANSFORM_SOURCE: transform("source"),
    TRANSFORM_TARGET: transform("target"),
    COMBINE_WORDS: { validate: transformValid, apply: combineWords },
    SPAWN_ENTITY: {
      validate: effect => transformValid(effect) &&
        (effect.axis === undefined || ["horizontal", "vertical"].includes(effect.axis)) &&
        (effect.at === undefined || validRef(effect.at) ||
          (Number.isInteger(effect.at?.x) && Number.isInteger(effect.at?.y))),
      apply(state, effect, context) {
        const point = pointAt(effect, context, "target");
        const word = { x: point.x, y: point.y, axis: effect.axis ?? point.axis, wordId: effect.wordId };
        if (!game.canPlaceWord(state, word)) return false;
        game.addEntity(state, effect.wordId, word, effect.state, context.turn);
        return true;
      },
    },
    SET_STATE: {
      validate: effect => validRef(effect.on) && record(effect.state),
      apply(state, effect, context) {
        const entity = entityRef(state, context[effect.on]);
        if (!entity) return false;
        entity.state = { ...entity.state, ...game.clone(effect.state) };
        return true;
      },
    },
    REMOVE_STATE: {
      validate: effect => validRef(effect.on) && Array.isArray(effect.keys) &&
        effect.keys.every(key => typeof key === "string"),
      apply(state, effect, context) {
        const entity = entityRef(state, context[effect.on]);
        if (!entity) return false;
        for (const key of effect.keys) delete entity.state[key];
        return true;
      },
    },
    CHANGE_TERRAIN: {
      validate: effect => game.hasTerrain(effect.terrain) &&
        (effect.at === undefined || validRef(effect.at) ||
          (Number.isInteger(effect.at?.x) && Number.isInteger(effect.at?.y))),
      apply(state, effect, context) {
        const point = pointAt(effect, context, "target");
        if (!game.terrainAt(state, point)) return false;
        if (!game.terrain[effect.terrain].walkable &&
            (game.lettersOnBoard(state).has(game.cellKey(point)) || game.sameCell(state.player, point))) return false;
        state.terrain[point.y][point.x] = effect.terrain;
        return true;
      },
    },
    ADD_LOG: {
      validate: effect => typeof effect.message === "string",
      apply(state, effect, context) {
        game.log(state, game.formatMessage(effect.message, context));
        return true;
      },
    },
  };

  function validEffect(effect) {
    return effect && game.owns(effects, effect.type) && effects[effect.type].validate(effect);
  }

  function applyEffects(state, list, context) {
    if (!list.every(validEffect)) return null;
    // Run the effects on a private draft so later effects can inspect earlier changes.
    const draft = game.clone(state);
    for (const effect of list) {
      if (!effects[effect.type].apply(draft, effect, context)) return null;
    }
    return draft;
  }

  Object.assign(game, { effects, validEffect, applyEffects });
})();

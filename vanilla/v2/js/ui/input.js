(() => {
  const game = window.WordWorld;
  const keys = {
    ArrowUp: "up", w: "up", ArrowRight: "right", d: "right",
    ArrowDown: "down", s: "down", ArrowLeft: "left", a: "left",
  };

  game.bindInput = function bindInput(actions) {
    const dialog = document.getElementById("stage-dialog");
    document.addEventListener("keydown", event => {
      if (event.defaultPrevented || dialog.open || event.altKey || event.ctrlKey || event.metaKey ||
          event.target.closest?.("input, textarea, select, [contenteditable]")) return;
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      if (game.owns(keys, key)) {
        event.preventDefault();
        actions.move(keys[key]);
      } else if (key === "z" || key === "r") {
        event.preventDefault();
        if (!event.repeat) (key === "z" ? actions.undo : actions.restart)();
      }
    });

    for (const button of document.querySelectorAll("[data-direction]")) {
      button.addEventListener("click", () => actions.move(button.dataset.direction));
    }
    for (const [id, action] of Object.entries({
      undo: actions.undo, restart: actions.restart, replay: actions.restart,
      next: actions.next, "open-stages": actions.openStages,
    })) {
      document.getElementById(id).addEventListener("click", action);
    }
  };
})();

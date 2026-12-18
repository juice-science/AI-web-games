(() => {
  window.WordWorld.winConditions = {
    REACH_EXIT: state => state.terrain[state.player.y][state.player.x] === "EXIT",
  };
})();

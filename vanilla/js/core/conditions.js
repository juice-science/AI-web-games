// REACH_EXIT는 플레이어가 출구에 도착했는지 확인해 승리 여부를 판정합니다.
(() => {
  window.WordWorld.winConditions = {
    REACH_EXIT: state => state.terrain[state.player.y][state.player.x] === "EXIT",
  };
})();

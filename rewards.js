// 房間的規則：旅人第一次守住第一夜、第一次被突破時，各發一次成就（world.config.yaml 的 won / lost）
export function step(dt) {
  for (const p of having("story", "player")) {
    const s = p.story;
    if (s.won > 0 && !s.sentWon) { s.sentWon = true; spawn({ milestone: { name: "won" }, player: p.player }); }
    if (s.lost > 0 && !s.sentLost) { s.sentLost = true; spawn({ milestone: { name: "lost" }, player: p.player }); }
  }
}

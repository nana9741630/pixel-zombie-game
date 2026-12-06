// A player's life: 100. A zombie's swipe takes 12. At 0 they go down: the world holds a beat, then they stand again at the start, the wave still going.
export const schema = { hp: "f32", hurt: "time", from: "vec3f", down: "time", deaths: "u32", wins: "u32", sentLost: "bool", sentWon: "bool" };
export const starts = { hp: 100 };
export function step(t, dt) {
  if (!me || t.player !== me) return;
  const l = t.life;
  if (l.down === 0 && l.hp <= 0) { l.down = time.now; l.deaths += 1; [...having("horde")][0] && ([...having("horde")][0].horde.lost += 1); }
  if (l.down > 0 && time.now - l.down > 1.4) { l.down = 0; l.hp = 100; t.at.x = 0; t.at.z = 0; t.at.y = .9; }
  if (l.down === 0 && l.hp < 100 && time.now - l.hurt > 6) l.hp = Math.min(100, l.hp + 4 * dt); // it heals back slowly out of reach
  const h = [...having("horde")][0];
  // a move or a shot wakes the horde
  if (h && !h.horde.armed && (Math.abs(t.walk.move.right) + Math.abs(t.walk.move.forward) > .2 || t.gun.shots > 0)) h.horde.armed = true;
}
// the milestones: a room rule, for each player, the first time they go down and the first time the town is held
export function milestones(won) {
  for (const p of having("life", "player")) {
    if (p.life.deaths > 0 && !p.life.sentLost) { p.life.sentLost = true; spawn({ milestone: { name: "lost" }, player: p.player }); }
    if (won && !p.life.sentWon) { p.life.sentWon = true; spawn({ milestone: { name: "won" }, player: p.player }); }
  }
}

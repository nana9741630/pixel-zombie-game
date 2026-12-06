// One zombie: it walks after the nearest living player (way/walks), rears back and swipes when it is within reach: 12 off them, every 1.6 s (her picks).
// A shot takes 34 (gun.js): three to drop one. Its groan comes now and then.
import { sound } from "lib/sound";
export const schema = { hp: "f32", swing: "time", groan: "time" };
const REACH = 1.5, BLOW = 12, EVERY = 1.6;
export const FROZEN = true; // 創作者要求：喪屍先停住不動
export function step(z, dt) {
  const s = z.zombie;
  if (FROZEN) { if (z["way/walks"] && z["way/walks"].pace !== 0) z["way/walks"].pace = 0; if (s.hp <= 0) { destroy(z); } return; }
  if (s.hp <= 0) { const h = [...having("horde")][0]; if (h) h.horde.kills += 1; destroy(z); return; }
  let best = null, far = 1e9;
  for (const p of having("walk", "player", "life")) { if (p.life.down > 0) continue; const d = Math.hypot(p.at.x - z.at.x, p.at.z - z.at.z); if (d < far) { far = d; best = p; } }
  if (best && z["way/walks"].after !== best) z["way/walks"].after = best;
  if (best && far < REACH && time.now - s.swing > EVERY) { s.swing = time.now; best.life.hp -= BLOW; best.life.from = [z.at.x, z.at.y, z.at.z]; best.life.hurt = time.now; }
}

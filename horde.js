// The horde: the waves. A world rule: once anyone has moved or fired (`armed`), wave 1 comes 8 s later from the town's edge, a few at a time.
// Each wave is 3 + 2 per wave zombies (her pick); survive wave 5 and the town is yours. Everyone gone: it starts over.
import { height } from "lib/land";
import { milestones } from "./life.js";
export const schema = { wave: "u8", left: "u16", next: "time", trickle: "time", armed: "bool", kills: "u32", won: "time", made: "u32", lost: "u32" };
export const WAVES = 5;
const SKIN = ["#7d8a6a", "#8c917a", "#6f7a63", "#9a9580", "#77806e"], SHIRT = ["#5b5446", "#3e4a5a", "#6b3b33", "#4d5a3c", "#7a7466"], LEGS = ["#2f3238", "#3d3a30", "#283040"];
export function zombiePerson(i) {
  const k = (n) => (i * 7 + n * 13) % 5;
  return JSON.stringify({ name: "zombie", body: { tall: 1.62 + (i % 5) * .05, bulk: .8 + (i % 3) * .1 }, skin: { tone: SKIN[k(1)], over: [{ kind: "dirt", on: "all", tone: "#3b3226", much: .7, worn: true }, { kind: "blood", on: i % 2 ? "face" : "chest", tone: "#4a0c08", much: .6, worn: true }] }, face: { kind: i % 3 ? "man" : "woman", eyes: { iris: "#e8e0a0", lid: .45 } }, wear: [{ kind: "shirt", tone: SHIRT[k(2)] }, { kind: "trousers", tone: LEGS[i % 3] }] });
}
export function step(h, dt) {
  const hz = h.horde, players = [...having("walk", "player")];
  if (players.length === 0) { if (hz.armed || hz.wave) { for (const z of having("zombie")) destroy(z); hz.armed = false; hz.wave = 0; hz.left = 0; hz.won = 0; hz.next = 0; } return; }
  milestones(hz.won > 0);
  if (!hz.armed || hz.won > 0) return;
  return; // 創作者要求：先不出新喪屍
  let alive = 0; for (const z of having("zombie")) alive++;
  if (hz.left === 0 && alive === 0) {
    if (hz.next === 0) { hz.next = time.now + (hz.wave === 0 ? 8 : 10); return; }
    if (time.now < hz.next) return;
    if (hz.wave >= WAVES) { hz.won = time.now; return; }
    hz.wave += 1; hz.left = 3 + 2 * hz.wave; hz.next = 0; hz.trickle = time.now;
  }
  // one at a time, every 2.2 s, at most 8 up at once, 30-40 m out from someone, the first of wave 1 from ahead of where they woke (-z)
  if (hz.left > 0 && alive < 8 && time.now >= hz.trickle) {
    const p = players[Math.floor(Math.random() * players.length)], a = hz.wave === 1 && hz.left > 3 ? Math.PI + (Math.random() - .5) * 1.2 : Math.random() * 6.283, r = 30 + Math.random() * 10;
    hz.made += 1;
    spawn({ zombie: { hp: 100, swing: 0 }, avatar: { person: zombiePerson(hz.made) }, "way/walks": { after: p, pace: .9 + .25 * hz.wave + Math.random() * .3, near: .9 }, at: [p.at.space, p.at.x + Math.sin(a) * r, (height(p.at.space, p.at.x + Math.sin(a) * r, p.at.z + Math.cos(a) * r) ?? p.at.y - .9) + .9, p.at.z + Math.cos(a) * r], size: [.6, 1.8, .6], rotation: [0, 0, 0], matter: "skin" });
    hz.left -= 1; hz.trickle = time.now + 2.2;
  }
}

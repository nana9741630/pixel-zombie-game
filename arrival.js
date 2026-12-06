// The moment: a burning army helicopter comes in low over the player's head from behind, spinning, trailing smoke,
// and drives into the street ahead at ~5.5 s: a blast that lights the whole square, a hundred pieces flung past them.
// All of it this device's own and gone by 16 s; the wreck that stays burning is the world's (town.yml: wreck).
export const schema = "bool";
export const local = true;
let started = -1, heli = null, fire = null, done = false;
const parts = [];
const START = [0, 0, 22, 30], END = [0, 0, 1.6, -10]; // from behind and above, into the street 10 m ahead
export function step(dt) {
  if (!me || done) return;
  let own = null; for (const t of having("walk", "player")) if (t.player === me) own = t;
  if (!own) return;
  if (started < 0) {
    started = time.now;
    heli = spawn({ arrival: true, heli: true, passable: true, at: [1, START[1], START[2], START[3]], size: [14, 4, 14], rotation: [0, 0, 0], color: [.42, .06, 120], ends: time.now + 7,
      "fx/emit": { fire: 1, smoke: 1 }, "light/lamp": { intensity: 40, range: 25 } });
    return;
  }
  const s = time.now - started;
  if (s < 5.5 && heli && heli.at !== undefined) {
    const k = s / 5.5, e = k * k;
    heli.at.x = START[1] + (END[1] - START[1]) * k + Math.sin(s * 2) * 3;
    heli.at.y = START[2] + (END[2] - START[2]) * e;
    heli.at.z = START[3] + (END[3] - START[3]) * k;
    heli.rotation.y = s * 2.4; heli.rotation.x = .3 + .1 * Math.sin(s * 3); heli.rotation.z = .25;
  } else if (!fire) {
    if (heli && heli.at !== undefined) destroy(heli);
    // the blast: a flash, a fireball's light, the boom, the pieces
    fire = spawn({ arrival: true, passable: true, at: [1, END[1], END[2] + 1, END[3]], "light/lamp": { intensity: 400, range: 60 }, color: [.8, .2, 50], "fx/emit": { fire: 3, smoke: 3, push: [0, 6, 0], lasts: 3 }, ends: time.now + 9 });
    import("lib/sound").then(({ sound }) => sound("cdn/sfx-huge-helicopter-crash-explosion-metal-debris.mp3", [1, END[1], END[2], END[3]], { gain: 1.2 }));
    haptic("heavy");
    for (let i = 0; i < 110; i++) {
      const a = Math.random() * 6.283, up = 3 + Math.random() * 12, out = 6 + Math.random() * 16, big = .2 + Math.random() * Math.random() * 1.6;
      // most fly back toward the player and past them
      const vx = Math.sin(a) * out * .6, vz = Math.abs(Math.cos(a)) * out + 4;
      const hot = i % 3 === 0;
      parts.push(spawn({ arrival: true, passable: true, "shape/box": true, at: [1, END[1] + (Math.random() - .5) * 2, END[2] + 1, END[3]], size: [big, big * .4, big * .8],
        rotation: [Math.random() * 6, Math.random() * 6, 0], color: hot ? [.85, .18, 45] : [.25, .03, 110], velocity: [vx, up, vz], ends: time.now + 10,
        ...(hot ? { "light/lamp": { intensity: 3, range: 4 } } : {}) }));
    }
  } else {
    for (const p of parts) {
      if (p.at === undefined) continue;
      const v = p.velocity;
      if (p.at.y > .15) { v.y -= 9.8 * dt; p.at.x += v.x * dt; p.at.y += v.y * dt; p.at.z += v.z * dt; p.rotation.x += 6 * dt; p.rotation.z += 4 * dt; }
      else { p.at.y = .15; v.x *= .5; v.z *= .5; if (Math.abs(v.y) > 2) { v.y = -v.y * .3; p.at.y = .16; } else v.y = 0; }
    }
    if (s > 16) done = true;
  }
}

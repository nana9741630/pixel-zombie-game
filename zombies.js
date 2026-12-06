// What each device hears and sees of the zombies: groans now and then, the swipe, the thud of a hit, the fall.
import { sound } from "lib/sound";
const heard = new Map(), drops = [];
export function step(dt) {
  for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; if (d.at === undefined) { drops.splice(i, 1); continue; } d.velocity.y -= 9.8 * dt; d.at.x += d.velocity.x * dt; d.at.y += d.velocity.y * dt; d.at.z += d.velocity.z * dt; }
  for (const z of having("zombie")) {
    let h = heard.get(z); if (!h) { h = { swing: z.zombie.swing, hp: z.zombie.hp, groan: time.now + Math.random() * 4 }; heard.set(z, h); }
    if (time.now > h.groan) { h.groan = time.now + 4 + Math.random() * 6; sound("cdn/sfx-zombie-low-raspy-groan.mp3", z, { gain: .7, rate: .85 + Math.random() * .3 }); }
    if (z.zombie.swing !== h.swing) { h.swing = z.zombie.swing; sound("cdn/sfx-zombie-snarl-and-flesh-swipe.mp3", z, { gain: .9 }); }
    if (z.zombie.hp < h.hp) { sound("cdn/sfx-bullet-hitting-flesh-wet-thud.mp3", z, { gain: .8 }); for (let i = 0; i < 8; i++) drops.push(spawn({ "shape/box": true, passable: true, at: [z.at.space, z.at.x, z.at.y + .4, z.at.z], size: [.06, .06, .06], color: [.3, .15, 25], velocity: [(Math.random() - .5) * 3, 1 + Math.random() * 2, (Math.random() - .5) * 3], ends: time.now + .9 })); }
    h.hp = z.zombie.hp;
  }
  for (const z of gone("zombie")) { heard.delete(z); sound("cdn/sfx-body-collapsing-onto-dirt-ground.mp3", [z.at.space, z.at.x, z.at.y, z.at.z], { gain: .9 }); }
}

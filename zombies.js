// What each device hears and sees of the zombies: groans now and then, the swipe, the thud of a hit, the fall.
import { sound } from "lib/sound";
const heard = new Map();
export function step(dt) {
  for (const z of having("zombie")) {
    let h = heard.get(z); if (!h) { h = { swing: z.zombie.swing, hp: z.zombie.hp, groan: time.now + Math.random() * 4 }; heard.set(z, h); }
    if (time.now > h.groan) { h.groan = time.now + 4 + Math.random() * 6; sound("cdn/sfx-zombie-low-raspy-groan.mp3", z, { gain: .7, rate: .85 + Math.random() * .3 }); }
    if (z.zombie.swing !== h.swing) { h.swing = z.zombie.swing; sound("cdn/sfx-zombie-snarl-and-flesh-swipe.mp3", z, { gain: .9 }); }
    if (z.zombie.hp < h.hp) { sound("cdn/sfx-bullet-hitting-flesh-wet-thud.mp3", z, { gain: .8 }); spawn({ at: [z.at.space, z.at.x, z.at.y + .3, z.at.z], "fx/emit": { kind: "blood" }, ends: time.now + 1, passable: true }); }
    h.hp = z.zombie.hp;
  }
  for (const z of gone("zombie")) { heard.delete(z); sound("cdn/sfx-body-collapsing-onto-dirt-ground.mp3", [z.at.space, z.at.x, z.at.y, z.at.z], { gain: .9 }); }
}

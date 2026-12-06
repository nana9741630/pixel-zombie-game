// A crate of supplies on the street: walk up to it and it is yours, 15 rounds or a med kit (+40 life). It fills again 40 s later (her picks).
import { build, material } from "lib/mesh";
import { sound } from "lib/sound";
export { attributes } from "lib/mesh";
export const schema = { kind: ["ammo", "med"], ready: "time" };
export const surfaces = { wood: "cdn/texture-weathered-grey-wooden-crate-planks.png.pbr.json", metal: "cdn/texture-scratched-olive-painted-metal.png.pbr.json" };
export const shader = material(surfaces);
export function mesh(m) {
  build(m, (g) => {
    g.surface("wood", .8); g.box([-.5, -.5, -.5], [.5, .3, .5], .03);
    g.surface("metal", .5); g.box([-.52, .3, -.52], [.52, .5, .52], .03);
    g.color(.75, .18, 30); g.box([-.2, .5, -.1], [.2, .52, .1], .01); // a red mark on the lid
  }, surfaces);
}
export function step(c, dt) {
  if (!me) return;
  const s = c.supply; if (time.now < s.ready) return;
  for (const p of having("walk", "player", "gun", "life")) {
    if (p.player !== me || Math.hypot(p.at.x - c.at.x, p.at.z - c.at.z) > 1.6) continue;
    const ammo = s.kind === "ammo" || s.kind === 0;
    if (ammo) p.gun.ammo += 15; else p.life.hp = Math.min(100, p.life.hp + 40);
    s.ready = time.now + 40; p.gun.got = time.now; p.gun.gotKind = ammo ? 0 : 1;
    sound(ammo ? "cdn/sfx-picking-up-box-of-bullets-metal-rattle.mp3" : "cdn/sfx-tearing-open-medical-bandage-pack.mp3", c, { gain: .9 });
    haptic("soft");
  }
}

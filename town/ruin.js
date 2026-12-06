// A gutted two-storey brick house, the town's landmark: walls with real thickness, empty windows, the door hole, the upper floor half fallen in, roof beams charred and bare.
import { build, material } from "lib/mesh";
export { attributes } from "lib/mesh";
export const schema = "bool";
export const surfaces = {
  brick: "cdn/texture-old-soot-stained-red-brick-wall.png.pbr.json",
  wood: "cdn/texture-charred-weathered-wood-planks.png.pbr.json",
  plaster: "cdn/texture-cracked-dirty-plaster.png.pbr.json",
};
export const shader = material(surfaces);
// meters: footprint 10 x 8, two floors of 3.2, walls .35 thick. its size in town.yml is the same box
const W = 10, D = 8, F = 3.2, T = .35;
function wall(g, x0, z0, x1, z1, holes, top) {
  // a wall from (x0,z0) to (x1,z1) along one axis, cut by holes [from, to, low, high] along it
  const along = x0 === x1 ? "z" : "x", a0 = along === "x" ? x0 : z0, a1 = along === "x" ? x1 : z1;
  const box = (s, e, lo, hi) => { if (e - s < .01 || hi - lo < .01) return;
    if (along === "x") g.box([s, lo, z0 - T / 2], [e, hi, z0 + T / 2], .03); else g.box([x0 - T / 2, lo, s], [x0 + T / 2, hi, e], .03); };
  let at = a0; const cuts = holes.slice().sort((p, q) => p[0] - q[0]);
  for (const [s, e, lo, hi] of cuts) { box(at, s, 0, top(at, s)); box(s, e, 0, lo); box(s, e, hi, top(s, e)); at = e; }
  box(at, a1, 0, top(at, a1));
}
export function mesh(m) {
  build(m, (g) => {
    g.scale(1 / 10.4, 1 / 6.4, 1 / 8.4); g.translate(0, -F, 0); // in meters from here; the box's middle is its foot + F: the size is 6.4 tall
    g.surface("brick", 2);
    const hw = W / 2, hd = D / 2;
    const full = () => 2 * F, broken = (s, e) => 2 * F - Math.max(0, (s + e) / 2 + 1) * .55; // the east end crumbles away
    // front (z = +hd, faces the player): door and windows on both floors
    wall(g, -hw, hd, hw, hd, [[-.6, .6, 0, 2.3], [-3.6, -2.2, 1, 2.3], [2.2, 3.6, 1, 2.3], [-3.6, -2.2, 4.1, 5.5], [2.2, 3.6, 4.1, 5.5]], broken);
    wall(g, -hw, -hd, hw, -hd, [[-3, -1.6, 1, 2.3], [1, 2.4, 4.1, 5.5]], broken);
    wall(g, -hw, -hd, -hw, hd, [[-1, 1, 1, 2.3], [-1, 1, 4.1, 5.5]], full);
    wall(g, hw, -hd, hw, hd, [[-2.5, 1.5, 0, 4]], () => 2.4); // the east wall caved in to a stub
    // the first floor, half of it fallen: planks on the west side, a slab leaning down into the room
    g.surface("wood", 1.5);
    g.box([-hw + T / 2, F - .15, -hd + T / 2], [-.5, F + .05, hd - T / 2], .02);
    g.save(); g.translate(1.6, F / 2, 0); g.rotate(0, 0, -.62); g.box([-2.2, -.08, -3], [2.2, .08, 2.4], .02); g.restore();
    // bare roof beams, charred, two still on, one hanging
    for (let i = 0; i < 4; i++) { const x = -hw + .6 + i * 1.3; g.save(); g.translate(x, 2 * F + .9, 0); g.rotate(.5, 0, 0); g.box([-.1, -.1, -hd * .55], [.1, .1, hd * .55], .03); g.restore(); }
    g.save(); g.translate(-.8, 2 * F - .2, 1.5); g.rotate(-.9, .3, .2); g.box([-.1, -.1, -2], [.1, .1, 2], .03); g.restore();
    // rubble at the broken east end
    g.surface("brick", 1.2);
    for (let i = 0; i < 18; i++) { const x = 3 + Math.sin(i * 7.1) * 2.2, z = Math.cos(i * 3.7) * 3.2, s = .25 + (i % 5) * .08; g.save(); g.translate(x, s / 2, z); g.rotate(i, i * 2.3, i * .7); g.box([-s, -s / 2, -s * .6], [s, s / 2, s * .6], .04); g.restore(); }
    // a plaster inside skin on the west wall
    g.surface("plaster", 2); g.box([-hw + T / 2, .1, -hd + .4], [-hw + T / 2 + .03, 2 * F - .4, hd - .4], 0);
  }, surfaces);
}

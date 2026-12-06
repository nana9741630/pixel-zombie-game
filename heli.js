// A military helicopter, olive and scorched: the body, tail boom, skids, the rotor's two blades (turned by its rotation in arrival.js).
import { build, material } from "lib/mesh";
export { attributes } from "lib/mesh";
export const schema = "bool";
export const surfaces = { metal: "cdn/texture-scratched-olive-painted-metal.png.pbr.json" };
export const shader = material(surfaces);
export function mesh(m) {
  build(m, (g) => {
    g.scale(1 / 14, 1 / 4, 1 / 14);
    g.surface("metal", 1.5);
    g.capsule([0, 0, -2.2], [0, 0, 1.6], 1.2, 20);             // cabin
    g.color(.18, .03, 220); g.surface(null); g.roughness(.15); g.box([-.9, .1, -3.3], [.9, .9, -2.2], .3); // dark glass nose
    g.color(null); g.surface("metal", 1.5);
    g.cylinder([0, .3, 1.5], [0, .7, 7], .45, .2, 14);         // tail boom
    g.box([-.05, .4, 6.3], [.05, 1.9, 7.2], .03);               // fin
    g.box([-1.3, -1.5, -2], [-1.15, -1.35, 1.8], .04); g.box([1.15, -1.5, -2], [1.3, -1.35, 1.8], .04); // skids
    g.box([-.15, 1.1, -.2], [.15, 1.6, .2], .05);                // mast
    g.box([-6.8, 1.6, -.25], [6.8, 1.7, .25], .03); g.box([-.25, 1.6, -6.8], [.25, 1.7, 6.8], .03); // blades
    g.emissive(.7, .2, 50, 3); g.box([-.6, -.5, 1.2], [.6, .6, 1.7], .1); // fire in the open door
  }, surfaces);
}

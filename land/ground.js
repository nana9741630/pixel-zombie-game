// The ground, by lib/land: `column` is how high it stands at a place; its fragment function says the field's color. A rock face, a road, a shore: name a picture of the store in `surfaces` and say how much of it lies at a place: `export function lies(x, y, z, up, deep)`. Where none lies the ground is the field, and where a share runs from 0 to 1 the two meet by their pictures' heights.
import { noise2 } from "lib/noise";
export const surfaces = { road: "cdn/texture-cracked-old-asphalt-road-with-weeds.png.pbr.json" };
// the town's two streets: a cross through the square, 7 m wide, worn at its edges
export function lies(x, y, z, up) { const d = Math.min(Math.abs(x - .5), Math.abs(z + 3)); const far = Math.hypot(x, z + 3); return [Math.min(1, Math.max(0, (4 - d) / 1.2)) * Math.min(1, Math.max(0, (70 - far) / 10))]; }
function ease(a, b, x) { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
// meters round where the world begins that the ground is level. A town, a track, a deck or a battle wants more: this one number
const LEVEL = 70;
// meters the ground stands at a place: the world begins on the crown of a hill, level for LEVEL meters; the field falls away from it into a hollow and rises again in swells, and far off the swells are hills and a range of mountains behind them: land, to walk to
// east, south: where the place lies, x and z. The hills lie turned a little, so that the range is lowest where sun.yml's sun comes up
// a crest is rounded by a tenth of a wave: a crease would ask every far cube for its finest form
function ridged(x, z) { const w = noise2(x, z), n = (1 - Math.sqrt(w * w + .01)) / .9; return n * n; }
export function column(east, south) {
  const x = .98 * east + .199 * south, z = .98 * south - .199 * east;
  const far = Math.sqrt(x * x + z * z), out = Math.max(far - LEVEL, 0);
  let high = (9 * noise2(x / 170 + 3.1, z / 170) + 4 * noise2(x / 67, z / 67 + 1.7)) * ease(7, 102, out) - 11 * ease(0, 67, out) + 10 * ease(67, 222, out);
  if (far > 400) high += ease(400, 1600, far) * (40 * noise2(x / 610, z / 610) + 16);
  if (far > 1400) high += ease(1400, 3800, far) * (1 - .85 * ease(.7, .98, -(.454 * x + .891 * z) / far)) * (ridged(x / 1500 + 3.7, z / 1500) * (150 + 330 * ridged(x / 5200, z / 5200 + 8.2)) + 80 * ridged(x / 430 + 1.4, z / 430));
  return high;
}
export function land(x, y, z, column) { return column - y; }
// the field's color, as light: the land stands in it, dithered, until this file's program is made on a device. What stands on it gives the ground its own: geometry/scatter.js
const FIELD = [.075, .085, .03];
export const dye = FIELD;
export const shader = `
const field = vec3f(${FIELD[0]}, ${FIELD[1]}, ${FIELD[2]}); const rockFar = vec3f(.06, .055, .05);
fn fragment(c: VertexOutput) -> Lit {
  // the field is this land's own paint: a surface this file names lies over it, its picture 3 m across, the higher of the two showing where they meet. .5: how high the field stands against a picture's own heights
  let s = groundOver(Surface(mix(field, rockFar, smoothstep(70.0, 190.0, c.at.y)), normalize(c.normal), 1.0, 0.0, .5), c, 3.0);
  return Lit(s.color, c.at, s.normal, s.roughness, s.metalness, vec3f(0.0));
}
// under a low sun the field's own swells would shade every hollow: they cast no shadow, and what stands on them still does. A land of cliffs wants this line gone
fn castShadow(c: VertexOutput) -> bool { return false; }
`;

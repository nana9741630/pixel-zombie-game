// A player's pistol: FIRE shoots where the camera looks. Each shot: a crack, a muzzle flash that lights the street, sparks where it lands. zombies.js reads `shot` to take the hit.
import { raycast } from "lib/ray";
import { sound } from "lib/sound";
export const schema = { fire: "button", shots: "u32", hitAt: "vec3f", hitThing: "thing", heat: "f32", ammo: "u16", got: "time", gotKind: "u8" };
export const startsAmmo = 15;
export const starts = { fire: ["Mouse0", "PadRT"], ammo: 15 };
const COOL = .28; // seconds between shots: her pick
let button = null, wait = 0;
const from = [0, 0, 0, 0], way = [0, 0, 0];
export function step(t, dt) {
  if (!me || t.player !== me) return;
  if (pointer.touch) button ??= spawn({ press: {}, text: "开枪", style: `position:absolute; right:calc(env(safe-area-inset-right) + min(36vmin, 160px)); bottom:calc(env(safe-area-inset-bottom) + min(8vmin, 36px)); width:min(24vmin, 104px); height:min(24vmin, 104px); display:flex; align-items:center; justify-content:center; font:700 min(5vmin, 22px) sans-serif; color:#ffe2c0; border-radius:50%; border:2px solid rgba(255,170,90,.9); background:rgba(90,20,10,.45); &:active { background:rgba(255,140,60,.6) }` });
  else if (button) { destroy(button); button = null; }
  wait -= dt;
  const want = t.gun.fire.held || (button && button.press.held);
  if (!want || wait > 0) return;
  wait = COOL;
  if (t.gun.ammo === 0) { sound("cdn/sfx-empty-pistol-dry-fire-click.mp3", t, { gain: .7 }); return; }
  t.gun.ammo -= 1;
  const cam = mainCamera; if (!cam) return;
  const ry = cam.rotation.y, rx = cam.rotation.x;
  way[0] = -Math.sin(ry) * Math.cos(rx); way[1] = Math.sin(rx); way[2] = -Math.cos(ry) * Math.cos(rx);
  // from the chest, toward what the camera's middle meets 60 m out
  const c = [cam.at.space, cam.at.x, cam.at.y, cam.at.z];
  const aim = raycast(c, way, 80, (o) => o.player !== undefined || o.arrival === true);
  const tx = aim ? c[1] + way[0] * aim.distance : c[1] + way[0] * 80, ty = aim ? c[2] + way[1] * aim.distance : c[2] + way[1] * 80, tz = aim ? c[3] + way[2] * aim.distance : c[3] + way[2] * 80;
  from[0] = t.at.space; from[1] = t.at.x; from[2] = t.at.y + .4; from[3] = t.at.z;
  let dx = tx - from[1], dy = ty - from[2], dz = tz - from[3]; const L = Math.hypot(dx, dy, dz) || 1; dx /= L; dy /= L; dz /= L;
  t.rotation.y = Math.atan2(-dx, -dz);
  const hit = raycast(from, [dx, dy, dz], 80, (o) => o === t || o.player !== undefined);
  const hx = hit ? from[1] + dx * hit.distance : tx, hy = hit ? from[2] + dy * hit.distance : ty, hz = hit ? from[3] + dz * hit.distance : tz;
  if (hit?.thing?.zombie !== undefined) hit.thing.zombie.hp -= 34;
  t.gun.hitAt = [hx, hy, hz]; t.gun.hitThing = hit?.thing ?? null; t.gun.shots += 1;
  sound("cdn/sfx-pistol-gunshot-crack-outdoors-echo.mp3", t, { gain: .8, rate: .95 + Math.random() * .1 });
  haptic(18, .6, .8);
  // the flash at the muzzle, the tracer's spark where it lands
  spawn({ at: [from[0], from[1] + dx * .6, from[2] + dy * .6, from[3] + dz * .6], "light/lamp": { intensity: 30, range: 9 }, color: [.8, .2, 60], ends: time.now + .06, passable: true });
  spawn({ at: [from[0], hx - dx * .1, hy - dy * .1, hz - dz * .1], "shape/box": true, size: [.08, .08, .08], color: [.95, .2, 70], "light/lamp": { intensity: 6, range: 3 }, ends: time.now + .12, passable: true });
}

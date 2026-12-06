// A tool: where this device's camera (eye.js) stands and looks at each frame, behind walk.js, which has moved its player in that frame, so it goes exactly as they go. It comes in before the ground and a wall: it asks what is solid between their head and where it would stand (lib/ray). No player's body is in its way, nor what they ride. With no room behind them it rises over their head, as far as what is over them lets it, and stands before what it met. Held nearer than a meter, and than its frame asks, their own body leaves their own view (`camera/fade`), all of it 0.4 m nearer. While they ride it comes round behind what carries them.
import { raycast } from "lib/ray";
const CLEAR = .7; // meters it keeps off what is solid: over the ground's grass when it looks up from low, and before a wall
// what they ride; the way it goes, eased, and the look's turn they got on with; how far it stands now, whether it goes; whose body it left a share out of; `was`, what it was laid for and where
let ride = null, yaw = 0, held = 0, near = 0, goes = false, turnedBy = 0, dim = null;
const W = new Float64Array(7), people = (t) => t.player !== undefined || (ride !== null && (t === ride || t.at.parent === ride));
const from = [0, 0, 0, 0], way = [0, 0, 0], UP = [0, 1, 0], was = [];
on("frame", (now, dt) => {
  for (const eye of having("eye", "at", "rotation")) {
    const e = eye.eye, own = e.own, p = eye.at, r = eye.rotation;
    if (dim !== null && dim !== own) { if (dim.at !== undefined) dim["camera/fade"] = 0; dim = null; }
    if (own === null || own.at === undefined || !worldPosition(own, W)) continue;
    // a doorway that turns who goes through it turns the look with them
    const far = own["portal/turned"] ?? 0; if (far !== turnedBy) { e.look.turn += far - turnedBy; e.turn = e.look.turn; turnedBy = far; }
    if (own.at.parent !== ride) { const is = yaw + e.turn - held; ride = own.at.parent; if (ride === null) { e.look.turn = e.turn = is; yaw = held = 0; } else { yaw = is; held = e.turn; } }
    if (ride !== null) { const by = W[4] - own.rotation.y - yaw; yaw += Math.atan2(Math.sin(by), Math.cos(by)) * Math.min(1, 4 * dt); }
    // It looks past their head from behind, and rises and falls more softly than they do: a jump is theirs, not the picture's
    const turn = Math.fround(yaw + e.turn - held), tilt = e.tilt, long = e.back + (ride?.size?.z ?? 0), x = W[1], z = W[3], at = W[2] + e.over;
    // set down farther off in height than its arm is long, by a doorway or a line, it looks at them from there at once: no ease crosses a floor
    const high = Math.fround(Math.abs(at - e.high) < .001 || Math.abs(at - e.high) > long ? at : e.high + (at - e.high) * Math.min(1, 3 * dt));
    // at rest it does nothing; whatever moved it, it is laid again
    if (!goes && from[1] === x && from[2] === high && from[3] === z && was[0] === long && was[1] === tilt && was[2] === turn && p.space === W[0] && was[3] === p.x && was[4] === p.y && was[5] === p.z && was[6] === r.x && was[7] === r.y) continue;
    const c = Math.cos(tilt); e.high = high; way[0] = Math.sin(turn) * c; way[1] = -Math.sin(tilt); way[2] = Math.cos(turn) * c;
    // it stands CLEAR off a face on its way, and a tenth of a meter before one nearer than that; the ray goes on past where it would stand, so it nears one softly
    from[0] = W[0]; from[1] = x; from[2] = high; from[3] = z;
    let back = long;
    const met = raycast(from, way, back + 8, people);
    if (met && met.distance > 0) back = Math.max(Math.min(back, met.distance + CLEAR / Math.min(way[0] * met.nx + way[1] * met.ny + way[2] * met.nz, -.35)), Math.min(.3, Math.max(.02, met.distance - .1)));
    // what comes between takes it in over a tenth of a second, and it goes out over half of one; a slant face takes it no nearer than thrice CLEAR
    near = near === 0 || Math.abs(back - near) < .01 ? back : near + (back - near) * Math.min(1, (back < near ? 20 : 4) * dt); goes = near !== back; back = near;
    const fade = Math.round(16 * Math.min(1, Math.max(0, (Math.min(1, long) - back) / .4))) / 16; if ((own["camera/fade"] ?? 0) !== fade) own["camera/fade"] = fade; dim = fade > 0 ? own : null;
    let y = high + way[1] * back;
    if (back < 1.3) { const top = W[2] + own.size.y / 2 + .3, over = raycast(from, UP, top - high, people); y += Math.min(1, 1.3 - back) * ((over && over.distance > 0 ? high + over.distance - .2 : top) - y); }
    p.space = W[0]; p.x = x + way[0] * back; p.y = y; p.z = z + way[2] * back; r.x = tilt; r.y = turn;
    was[0] = long; was[1] = tilt; was[2] = turn; was[3] = p.x; was[4] = p.y; was[5] = p.z; was[6] = r.x; was[7] = r.y;
  }
});

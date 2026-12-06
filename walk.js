// A player's hand on their person (you.yml), and the step that walks them. On a phone the jump is the round button pad.js lays. The stick walks their person the way this device's camera looks, at a walk under a soft push and a run under a full one, and they turn to face the way they go. This file says where they want to go and how that feels: how quickly they set off and stop, and how a jump goes. The mover takes them there over the land and whatever stands on it, in this step.
import { move } from "lib/motion/move";
export const schema = { move: "stick", jump: "button", slow: "button" };
export const starts = { jump: ["Space", "PadA"], slow: ["ShiftLeft", "PadL3"] };
const RUN = 4.6; // meters a second at a full push: a run
const EASE = 7; // how quickly they come to the speed the stick asks, and to a stop: a second, seven times what is left
const LEAP = 6.8; // meters a second a jump leaves the ground at
const HEAVY = 11.2; // meters a second each second a fall gains over the world's gravity: a jump is 1.1 m high and lands in two thirds of a second
const LATE = .1; // seconds a press of the jump still counts before they land, and a jump still counts after they walk off an edge
const TURNS = 11; // radians a second a person turns to the way they go
const SOFT = 3, HARD = 12; // meters a second a landing is felt from in the hand that walks them, softly and hard: a jump lands at LEAP
// `wants`, `stood`: what is left of LATE for a press of the jump, and off a floor; `vx`, `vz`: m/s they go now
let pad = null, asked = false, wants = 0, stood = 0, vx = 0, vz = 0, turned = 0;
export function step(own, dt) {
  if (!me || own.player !== me) return;
  // the hand is let go of as its player walks on into another game, and while they ride a thing
  if (dt === 0 || own.at.parent !== null) { vx = vz = 0; return; }
  // a doorway that turns who goes through it, portal/turn, turns the way they go with them
  const far = own["portal/turned"] ?? 0;
  if (far !== turned) { const by = far - turned, c = Math.cos(by), s = Math.sin(by), x = vx; vx = x * c + vz * s; vz = vz * c - x * s; turned = far; }
  // two keys held push no harder than one, and `slow` held makes a full push a soft one: a walk where a hand has keys and no soft push
  const hand = own.walk, push = Math.max(1, Math.hypot(hand.move.right, hand.move.forward)) * (hand.slow.held ? 2.6 : 1), right = hand.move.right / push, forward = hand.move.forward / push;
  if (pointer.touch && !asked) { asked = true; import("./pad.js").then((file) => { pad = file; }); }
  if (pad !== null && !pointer.touch) pad.lifts();
  const go = own.motion.move;
  if (hand.jump.pressed || (pad !== null && pointer.touch && pad.pressed())) wants = LATE; else if (wants > 0) wants -= dt;
  if (!go.airborne) stood = LATE; else if (stood > 0) stood -= dt;
  if (wants <= 0 && right === 0 && forward === 0 && vx === 0 && vz === 0 && !go.airborne) return;
  const turn = mainCamera?.rotation?.y || 0, sin = Math.sin(turn), cos = Math.cos(turn);
  const wx = (right * cos - forward * sin) * RUN, wz = (-right * sin - forward * cos) * RUN, gain = 1 - Math.exp(-dt * EASE);
  vx += (wx - vx) * gain; vz += (wz - vz) * gain;
  // within a centimeter a second of what the stick asks they go as it asks
  if (Math.abs(wx - vx) < .01) vx = wx;
  if (Math.abs(wz - vz) < .01) vz = wz;
  go.x = vx; go.z = vz;
  // a key let go of early is a short jump
  if (wants > 0 && stood > 0) { go.vy = LEAP; wants = 0; stood = 0; }
  else if (go.airborne) { if (go.vy > 0 && hand.jump.released) go.vy *= .5; go.vy -= HEAVY * dt; }
  const fell = go.airborne ? -go.vy : 0;
  move(own, dt);
  if (fell > SOFT && !go.airborne) haptic(fell > HARD ? "heavy" : "soft");
  if (vx !== 0 || vz !== 0) { const to = Math.atan2(-vx, -vz), by = Math.atan2(Math.sin(to - own.rotation.y), Math.cos(to - own.rotation.y)); if (by !== 0) own.rotation.y += Math.sign(by) * Math.min(Math.abs(by), TURNS * dt); }
}

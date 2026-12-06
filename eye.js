// This device's camera, a thing of its own that is never sent. It stands behind this player's own thing, and only its `look` turns it: an aim (the mouse, a pad's right stick, a finger's drag), counted from how this glass frames them. follow.js places it by its other fields: `own`, the thing it follows; `turn` and `tilt`, where the look has it look; `back` and `over`, how this glass frames them; `high`, the height it looks at.
export const schema = { look: "aim", own: "thing", turn: "f32", tilt: "f32", back: "f32", over: "f32", high: "f32" };
export const local = true;
// Its frame: meters it stands behind them, meters over their middle it looks at, radians it looks up before a hand has turned it, how wide it sees, and meters higher it looks for each radian a hand has turned it up, so it stays off the ground. WIDE, a desk: it looks near their head, so they stand low in the picture. UPRIGHT, a phone: the thumbs are on the lowest quarter of a tall picture, so it looks well down and they stand whole over them, and it sees wider. SIDEWAYS, a phone: its picture is short, and the eye nearer. A drag by touch leaves the horizon a tenth of the picture from its top, or three from its bottom, and them whole.
const WIDE = { back: 5.6, over: .82, tilt: -.08, fov: .95, lift: 0 }, UPRIGHT = { back: 4, over: 0, tilt: -.4, fov: 1.3, lift: 1.5 }, SIDEWAYS = { back: 4.2, over: .4, tilt: -.1, fov: .95, lift: 1 };
const framed = () => (canvas.width < canvas.height ? UPRIGHT : canvas.height < 480 ? SIDEWAYS : WIDE);
// there from the first picture, over where the world begins, before its player's own thing has come
const F0 = framed();
spawn({ eye: { tilt: F0.tilt, back: F0.back, over: F0.over }, camera: F0.fov, at: [1, 0, .9 + F0.over - Math.sin(F0.tilt) * F0.back, Math.cos(F0.tilt) * F0.back], rotation: [F0.tilt, 0, 0] });
export function step(eye, dt) {
  if (!me) return;
  const e = eye.eye, look = e.look, frame = framed();
  if (e.own === null || e.own.player !== me) { let own = null; for (const t of having("walk", "player")) if (t.player === me) { own = t; break; } if (own === null) return; e.own = own; e.high = own.at.y + frame.over; if (own.rotation !== undefined) own.rotation.y = look.turn; }
  const fov = me.fov || frame.fov, half = Math.tan(fov / 2), by = pointer.touch, up = Math.fround(Math.max(0, (by ? Math.atan(.4 * half) : .45) - frame.tilt)), down = Math.fround(Math.min(0, (by ? -Math.atan(.8 * half) : -1.25) - frame.tilt));
  if (look.tilt > up) look.tilt = up; else if (look.tilt < down) look.tilt = down;
  e.turn = look.turn; e.tilt = look.tilt + frame.tilt; e.back = frame.back; e.over = frame.over + frame.lift * Math.max(0, look.tilt); eye.camera = fov;
}

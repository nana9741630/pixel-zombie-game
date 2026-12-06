// The jump on a phone's glass: a round button under the right thumb, across from the stick's ring and clear of a notch and a home bar. walk.js asks for this file where a finger is, so a hand with keys is sent none of it, nor the boxes that draw its word.
let button = null;
// pressed() -> whether a thumb pressed the button since the last step. It lays the button once, from the glass's right and bottom, so it keeps its corner when the glass turns
export function pressed() {
  button ??= spawn({ press: {}, text: "JUMP", style: `position:absolute; right:calc(env(safe-area-inset-right) + min(12vmin, 54px)); bottom:calc(env(safe-area-inset-bottom) + min(16vmin, 72px)); width:min(20vmin, 90px); height:min(20vmin, 90px); display:flex; align-items:center; justify-content:center; font:600 min(4.2vmin, 19px) sans-serif; color:rgba(244,240,222,.95); border-radius:50%; border:1.5px solid rgba(244,240,222,.9); background:rgba(0,0,0,.2); &:active { background:rgba(255,255,255,.45) }` });
  return button.press.pressed;
}
// lifts(): the hand has keys again, and the button leaves the glass
export function lifts() { if (button !== null) { destroy(button); button = null; } }

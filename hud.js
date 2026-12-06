// The screen: one plate at the top, life and the wave; a red edge when hurt and a mark toward who hit; a banner at each beat.
import { WAVES } from "./horde.js";
let ammo = null, plate = null, bar = null, words = null, edge = null, mark = null, banner = null, seenWave = -1, seenDown = 0, seenWon = 0, until = 0;
const PLATE = "position:absolute; top:calc(env(safe-area-inset-top) + 10px); left:50%; transform:translateX(-50%); width:min(70vw, 340px); padding:8px 12px; background:rgba(28,20,16,.82); border:1px solid rgba(160,110,70,.7); border-radius:6px; display:flex; flex-direction:column; gap:6px; pointer-events:none";
function say(text, color) { if (banner) destroy(banner); until = time.now + 2.6; banner = spawn({ text, style: `position:absolute; top:28%; left:0; right:0; text-align:center; font:800 min(9vw, 46px) sans-serif; color:${color}; letter-spacing:3px; text-shadow:0 3px 12px #000, 0 0 2px #000; pointer-events:none` }); }
export function step(dt) {
  if (!me) return;
  let own = null; for (const t of having("life", "player")) if (t.player === me) own = t;
  const h = [...having("horde")][0]; if (!own || !h) return;
  plate ??= spawn({ style: PLATE, children: [
    spawn({ style: "height:12px; background:#2a0d0a; border-radius:3px; overflow:hidden", children: [bar = spawn({ style: "height:100%; width:100%; background:#c0392b" })] }),
    words = spawn({ text: "", style: "font:700 15px sans-serif; color:#f3e2c8; text-align:center" }), ammo = spawn({ text: "", style: "font:600 14px sans-serif; color:#e8c48a; text-align:center" }) ] });
  edge ??= spawn({ style: "position:absolute; inset:0; pointer-events:none; box-shadow: inset 0 0 120px rgba(200,0,0,0); transition: box-shadow .5s" });
  const l = own.life, hz = h.horde; let alive = 0; for (const z of having("zombie")) alive++;
  bar.style = `height:100%; width:${Math.max(0, l.hp)}%; background:${l.hp < 30 ? "#ff3b2f" : "#c0392b"}; transition:width .2s`;
  words.text = !hz.armed ? "走动或开枪，丧尸就会来" : hz.won ? "镇子守住了" : hz.wave === 0 || (alive === 0 && hz.left === 0) ? `第 ${hz.wave + 1} 波即将来袭` : `第 ${hz.wave}/${WAVES} 波 · 丧尸 ${alive + hz.left}`;
  const g = own.gun; ammo.text = g.ammo > 0 ? `子弹 ${g.ammo}` + (time.now - g.got < 2 && g.got > 0 ? (g.gotKind ? "  · 急救包 +40" : "  · +15") : "") : "没子弹了 · 去找物资箱";
  ammo.style = `font:600 14px sans-serif; color:${g.ammo > 0 ? "#e8c48a" : "#ff6a50"}; text-align:center`;
  const hurt = time.now - l.hurt < .5 && l.hurt > 0;
  edge.style = `position:absolute; inset:0; pointer-events:none; transition: box-shadow ${hurt ? .05 : .6}s; box-shadow: inset 0 0 ${hurt || l.hp < 25 ? 140 : 0}px rgba(200,0,0,${hurt ? .75 : l.hp < 25 ? .4 : 0})`;
  // where the blow came from, for two seconds: an arrow round the middle of the glass
  if (l.hurt > 0 && time.now - l.hurt < 2 && mainCamera) {
    const dx = l.from.x - own.at.x, dz = l.from.z - own.at.z, a = Math.atan2(dx, -dz) + mainCamera.rotation.y;
    mark ??= spawn({ text: "▲", style: "" });
    mark.style = `position:absolute; left:50%; top:50%; font:900 34px sans-serif; color:rgba(255,50,40,${1 - (time.now - l.hurt) / 2}); transform: translate(-50%,-50%) rotate(${a}rad) translateY(-110px); pointer-events:none`;
  } else if (mark) { destroy(mark); mark = null; }
  if (hz.wave !== seenWave) { if (hz.wave > 0 && seenWave >= 0) say(`第 ${hz.wave} 波`, "#ff9a5a"); seenWave = hz.wave; }
  if (l.down > 0 && l.down !== seenDown) { seenDown = l.down; say("你倒下了", "#ff4433"); }
  if (hz.won > 0 && hz.won !== seenWon) { seenWon = hz.won; say("活下来了", "#ffd27a"); }
  if (banner && time.now > until) { destroy(banner); banner = null; }
}

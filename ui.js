// 暮光小鎮 · 第一章：第一天到第一夜。照創作者雛形 (pixel-zombie-game, prototype/rv-two-view) 的流程、台詞與數值，
// 畫在每台手機自己的畫面上（直式 9:16 舞台）。進度存在玩家自己的 story（story.js），離開再回來接著玩。
import { sound } from "lib/sound";
import { ART } from "./art.js";
import { STEPS, ITEMS, CARDS, SITES, NIGHT } from "./story.js";

const I = (n) => STEPS.indexOf(n);
let own = null, built = -1, bw = 0, bh = 0, dirty = false, L = 0, T = 0, W = 0, H = 0;
let els = [], btns = [], types = [], upd = null, now = 0, t0 = 0;
let sub = "", view = 0, heroU = .5, heroV = .55, goU = .5, goV = .55, pending = null, face = 1, walkT = 0;
let toastBox = null, toastUntil = 0, music = null, musicName = "", selCard = -1, reveal = -1;
const px = (v) => `${Math.round(v)}px`;
const fs = (k = 1) => px(W * .042 * k);
const hhmm = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

// ---------- 聲音 ----------
function sfx(name, gain = .8) { try { sound(`cdn/sfx-${name}.mp3`, undefined, { gain }); } catch (e) {} }
function musicFor(step) {
  const n = STEPS[step];
  const want = n === "alley" || n === "bitten" || n === "jab" ? "cdn/music-eerie-quiet-night-alley-low-drone-soft-piano-loop.mp3"
    : n === "night" ? "cdn/music-tense-night-defense-taiko-drums-low-strings-loop.mp3"
    : n === "outcome" || n === "evening" ? "cdn/music-quiet-night-campfire-music-box-lullaby-loop.mp3"
    : "cdn/music-cozy-warm-acoustic-guitar-morning-camper-lofi-loop.mp3";
  if (want === musicName) return;
  if (music) { try { music.stop(1.2); } catch (e) {} }
  musicName = want;
  try { music = sound(want, undefined, { gain: .35, loop: true }); } catch (e) { music = null; }
}

// ---------- 版面 ----------
function fit() { const cw = canvas.width, ch = canvas.height; H = Math.min(ch, cw / .5625); W = H * .5625; L = (cw - W) / 2; T = (ch - H) / 2; }
function pos(x, y, w, h) { return `position:absolute;left:${px(L + x * W)};top:${px(T + y * H)};width:${px(w * W)};height:${px(h * H)};`; }
// z-index 200 以上是介面：右邊讓出 Spawn 的工具列
const rail = (x, style) => { const m = /z-index:(\d+)/.exec(style); return m && +m[1] >= 200 && +m[1] < 900 ? `max-width:calc(100vw - env(safe-area-inset-right) - ${px(L + x * W)});` : ""; };
function el(x, y, w, h, style = "", text, press) {
  const b = spawn({ style: pos(x, y, w, h) + rail(x, style) + style, ...(text !== undefined ? { text } : {}), ...(press ? { press: {} } : {}) });
  els.push(b); return b;
}
function move(b, x, y, w, h, style) { b.style = pos(x, y, w, h) + style; }
function clear() { for (const b of els) if (b.style !== undefined) destroy(b); els = []; btns = []; types = []; upd = null; }
const BTN = {
  main: `display:flex;align-items:center;justify-content:center;text-align:center;font-weight:800;color:#4a2f1c;background:#f3e3c3;border:3px solid #6b4423;border-radius:12px;box-shadow:0 4px 0 #6b4423;&:active{transform:translateY(3px);box-shadow:0 1px 0 #6b4423}`,
  hot: `display:flex;align-items:center;justify-content:center;text-align:center;font-weight:800;color:#fff7e6;background:#c8643c;border:3px solid #7a3218;border-radius:12px;box-shadow:0 4px 0 #7a3218;&:active{transform:translateY(3px);box-shadow:0 1px 0 #7a3218}`,
  ghost: `display:flex;align-items:center;justify-content:center;text-align:center;font-weight:700;color:#f6ead2;background:rgba(40,28,20,.7);border:2px solid #c9a46a;border-radius:10px;&:active{background:rgba(120,80,40,.8)}`,
};
function button(x, y, w, h, label, fn, kind = "main", z = 420, k = 1) { const b = el(x, y, w, h, BTN[kind] + `z-index:${z};font-size:${fs(k)};font-family:sans-serif;line-height:1.2;padding:2px 6px`, label, true); btns.push([b, fn]); return b; }
function bg(img, extra = "") { return el(0, 0, 1, 1, `background:url(${img}) center/cover no-repeat;z-index:0;image-rendering:pixelated;${extra}`); }
function frame() { // 舞台外的邊
  const cw = canvas.width, ch = canvas.height;
  if (L > 1) { els.push(spawn({ style: `position:absolute;left:0;top:0;width:${px(L)};height:${px(ch)};background:#1b1410;z-index:900` })); els.push(spawn({ style: `position:absolute;right:0;top:0;width:${px(cw - L - W)};height:${px(ch)};background:#1b1410;z-index:900` })); }
}
function toast(text) { if (toastBox && toastBox.style !== undefined) destroy(toastBox); toastBox = spawn({ text, style: pos(.08, .44, .84, .08) + `display:flex;align-items:center;justify-content:center;text-align:center;font:800 ${fs(.95)} sans-serif;color:#fff3d6;background:rgba(40,26,16,.9);border:2px solid #e0b46a;border-radius:12px;z-index:950;pointer-events:none` }); toastUntil = now + 2.4; }
function go(name) { own.story.step = I(name); sfx("soft-paper-page-turn", .5); }

// 頭像
const PORTRAIT = {
  hero: () => `background:url(${ART.faces}) 0% 0%/600% 300% no-repeat`,
  heroSad: () => `background:url(${ART.faces}) 80% 0%/600% 300% no-repeat`,
  heroWow: () => `background:url(${ART.faces}) 100% 0%/600% 300% no-repeat`,
  dog: () => `background:url(${ART.dog}) center/contain no-repeat`,
  ghostdog: () => `background:url(${ART.dog}) center/contain no-repeat;opacity:.6;filter:saturate(.3) brightness(1.4) hue-rotate(160deg)`,
  police: () => `background:url(${ART.police}) center top/180% auto no-repeat`,
  chef: () => `background:url(${ART.chef}) center top/180% auto no-repeat`,
  engineer: () => `background:url(${ART.engineer}) center top/180% auto no-repeat`,
  girl: () => `background:url(${ART.girl}) center 20%/180% auto no-repeat`,
};
// 對話框：說話者、頭像、字（逐字出現）、選項
function dialog(speaker, who, text, choices) {
  const y = .7;
  el(.03, y, .94, .27, `background:rgba(40,27,18,.93);border:3px solid #c9a46a;border-radius:16px;box-shadow:0 6px 18px rgba(0,0,0,.5);z-index:400`);
  if (who && PORTRAIT[who]) el(.05, y - .1, .2, .12, `${PORTRAIT[who]()};z-index:401;border-radius:12px;background-color:#e9d6ae;border:3px solid #c9a46a`);
  el(who ? .27 : .06, y - .035, .6, .04, `font:800 ${fs(.95)} sans-serif;color:#ffd99a;text-shadow:0 2px 4px #000;z-index:402`, speaker);
  const tb = el(.07, y + .025, .86, .14, `font:500 ${fs(1)} sans-serif;line-height:1.55;color:#f6ead2;z-index:402;white-space:pre-wrap`, "");
  types.push({ b: tb, full: text, t: 0 });
  const list = choices || [["下一步 ▸", null]];
  const n = list.length, bwid = n === 1 ? .4 : (.86 - .03 * (n - 1)) / n;
  list.forEach(([label, fn], i) => button(n === 1 ? .53 : .07 + i * (bwid + .03), y + .18, bwid, .065, label, () => { const ty = types[0]; if (ty && ty.t < ty.full.length) { ty.t = ty.full.length; ty.b.text = ty.full; return; } fn && fn(); }, i === 0 && n > 1 ? "hot" : "main", 420, n > 2 ? .82 : .95));
}
// 上方狀態列：日期、時間、體力、金幣與今天的下一步
function hud(goal) {
  const s = own.story;
  el(.03, .015, .94, .055, `display:flex;align-items:center;justify-content:space-between;padding:0 12px;background:rgba(40,27,18,.85);border:2px solid #c9a46a;border-radius:12px;font:800 ${fs(.9)} sans-serif;color:#f6ead2;z-index:200`, `第 ${s.day} 日  ${hhmm(s.minute)}      ⚡${s.energy}   🪙${s.gold}   🎟${s.tickets}`);
  if (goal) el(.03, .078, .7, .045, `display:flex;align-items:center;padding:0 10px;background:rgba(255,240,205,.92);border:2px solid #6b4423;border-radius:10px;font:800 ${fs(.82)} sans-serif;color:#4a2f1c;z-index:200`, `▶ ${goal}`);
}
function icon(i, x, y, s) { return el(x, y, s, s * .5625 * 1 / .5625 * (W / H), `background:url(${ART.items}) ${(i % 4) * 33.333}% ${Math.floor(i / 4) * 33.333}%/400% 400% no-repeat;z-index:330`); }

// ---------- 房車（雙視角）----------
const FURN = [
  { k: "bed", u: .25, v: .1, w: .46, ar: 370 / 325, label: "床" },
  { k: "kitchen", u: .8, v: .2, w: .3, ar: 343 / 269, label: "小廚房" },
  { k: "plants", u: .12, v: .58, w: .32, ar: 363 / 332, label: "種植架" },
  { k: "chair", u: .74, v: .64, w: .3, ar: 366 / 295, label: "藤椅・手帳" },
  { k: "basket", u: .55, v: .92, w: .2, ar: 252 / 225, label: "物資籃" },
];
function floorXY(u, v) { if (view) { u = 1 - u; v = 1 - v; } return [.1 + .8 * u, .56 + .34 * v, .8 + .2 * v]; }
function camper(goal, door, night) {
  const tint = night ? "filter:brightness(.55) saturate(.7) hue-rotate(200deg);" : "";
  el(0, 0, 1, 1, `background:url(${view ? ART.room180 : ART.room0}) center 64%/cover no-repeat;z-index:0;${tint}`);
  const floor = el(0, .45, 1, .55, "z-index:1", undefined, true);
  btns.push([floor, () => { const fx = (pointer.x - L) / W, fy = (pointer.y - T) / H; let u = (fx - .1) / .8, v = (fy - .56) / .34; if (view) { u = 1 - u; v = 1 - v; } goU = Math.max(0, Math.min(1, u)); goV = Math.max(.25, Math.min(1, v)); pending = null; }]);
  for (const f of FURN) {
    const [x, y, k] = floorXY(f.u, f.v), w = f.w * k, h = w * f.ar * W / H;
    const b = el(x - w / 2, y - h, w, h, `background:url(${ART[f.k]}) center bottom/contain no-repeat;z-index:${10 + Math.round(y * 100)};image-rendering:pixelated;${night ? "filter:brightness(.6) hue-rotate(200deg) saturate(.7);" : ""}&:active{filter:brightness(1.25)}`, undefined, true);
    btns.push([b, () => { goU = f.u; goV = Math.min(1, f.v + (f.v < .5 ? .2 : -.12)); if (view) {} pending = f.k; }]);
  }
  const hero = el(0, 0, .1, .1, "", undefined);
  hero.isHero = true;
  if (night) el(0, 0, 1, 1, "background:radial-gradient(ellipse at 50% 30%, rgba(255,190,110,.18), rgba(10,14,40,.45));z-index:150;pointer-events:none");
  button(.76, .078, .21, .045, view ? "⟲ 正面" : "⟲ 對向", () => { view = 1 - view; dirty = true; }, "ghost", 210, .8);
  hud(goal);
  if (door) button(.55, .9, .42, .07, door[0], door[1], "hot", 220, 1);
  upd = (dt) => {
    const st = own.story.move, sr = st ? st.right : 0, sf = st ? st.forward : 0;
    if (Math.abs(sr) + Math.abs(sf) > .15) { const k = view ? -1 : 1; goU = Math.max(0, Math.min(1, heroU + sr * k * .12)); goV = Math.max(.25, Math.min(1, heroV - sf * k * .12)); pending = null; }
    const dx = goU - heroU, dy = goV - heroV, d = Math.hypot(dx, dy), sp = .55 * dt;
    let walking = false;
    if (d > .005) { walking = true; const k = Math.min(1, sp / d); heroU += dx * k; heroV += dy * k; const sx = view ? -dx : dx; if (Math.abs(sx) > .002) face = sx < 0 ? 0 : 1; }
    else if (pending) { const p = pending; pending = null; act(p); }
    walkT += dt;
    const [x, y, k] = floorXY(heroU, heroV), h = .2 * k, w = h * H / W;
    const col = walking ? (face ? (Math.floor(walkT * 7) % 2 ? 3 : 5) : (Math.floor(walkT * 7) % 2 ? 0 : 2)) : (face ? 4 : 1);
    move(hero, x - w / 2, y - h * .96, w, h, `background:url(${ART.hero}) ${col * 20}% 0%/600% 500% no-repeat;z-index:${10 + Math.round(y * 100) + 1};image-rendering:pixelated;pointer-events:none;${night ? "filter:brightness(.7) hue-rotate(200deg) saturate(.8);" : ""}filter:drop-shadow(0 4px 2px rgba(0,0,0,.35))`);
  };
}
function act(k) {
  const s = own.story, n = STEPS[s.step];
  sfx("wooden-floor-creak-soft", .4);
  if (k === "chair") { sub = "diary"; dirty = true; }
  else if (k === "basket") { sub = n === "prep" ? "supplies" : "bag"; dirty = true; }
  else if (k === "kitchen") {
    if (s.items[3] >= 2 && s.items[7] >= 1) { s.items[3] -= 2; s.items[7] -= 1; s.energy = Math.min(100, s.energy + 20); s.minute += 20; sfx("soup-bubbling-pot-stir", .7); toast("煮了一鍋蘿蔔湯 · 體力 +20"); }
    else toast("蘿蔔湯：蘿蔔 ×2 ＋ 飲水 ×1，材料不夠。");
  }
  else if (k === "bed") {
    if (n === "evening") { s.day = 2; s.minute = 480; s.energy = Math.min(100, s.energy + 30); sfx("soft-blanket-rustle-sigh", .7); go("day2"); }
    else toast(n === "prep" || n === "dayhub" ? "還不能睡，今晚得守夜。" : "才剛醒來，先看看手帳吧。");
  }
  else if (k === "plants") toast("種植架：四個空土盆。明天再播種吧。");
}
// 房車上的小窗：手帳、背包、據點管理
function overlay(title) {
  el(0, 0, 1, 1, "background:rgba(10,8,6,.55);z-index:300");
  el(.05, .13, .9, .78, "background:#f1e2c2;border:4px solid #6b4423;border-radius:16px;box-shadow:0 8px 24px rgba(0,0,0,.6);z-index:310");
  el(.09, .145, .7, .05, `font:900 ${fs(1.15)} sans-serif;color:#4a2f1c;z-index:320`, title);
  button(.8, .145, .11, .05, "✕", () => { sub = ""; dirty = true; }, "main", 330, 1);
}
function diary() {
  const s = own.story;
  overlay(`旅行手帳 · 今日情報 第 ${s.day} 日`);
  const cards = [
    ["高", "#b8432c", "入夜有感染者接近", "守備所需物資與編隊可在據點管理整理。"],
    ["中", "#b8862c", "雜貨店仍可能找到補給", "出征前查看剩餘額度與體力。"],
    ["低", "#5b7a4a", "狗店長的店還開著", "頁角的筆跡很像你自己：「去拿那支血清。」"],
  ];
  cards.forEach(([c, col, t, d], i) => {
    const y = .22 + i * .15;
    el(.09, y, .82, .13, `background:#fff8e6;border:2px solid #c9a46a;border-left:10px solid ${col};border-radius:10px;z-index:320;transform:rotate(${(i - 1) * .6}deg)`);
    el(.13, y + .015, .14, .035, `background:${col};color:#fff;font:800 ${fs(.75)} sans-serif;border-radius:6px;display:flex;align-items:center;justify-content:center;z-index:321`, `可信 ${c}`);
    el(.29, y + .012, .6, .04, `font:900 ${fs(1)} sans-serif;color:#3b2516;z-index:321`, t);
    el(.13, y + .058, .76, .07, `font:500 ${fs(.82)} sans-serif;color:#5b4330;line-height:1.45;z-index:321`, d);
  });
  if (STEPS[s.step] === "camper") button(.2, .8, .6, .075, "出門，去狗店長的店 ▸", () => { sub = ""; go("dog"); }, "hot", 330, 1.05);
}
function bag() {
  const s = own.story; overlay("背包");
  let k = 0;
  for (let i = 0; i < 13; i++) if (s.items[i] > 0) {
    const x = .1 + (k % 4) * .205, y = .22 + Math.floor(k / 4) * .14;
    el(x, y, .19, .125, "background:#fff8e6;border:2px solid #c9a46a;border-radius:10px;z-index:320");
    el(x + .035, y + .008, .12, .12 * W / H, `background:url(${ART.items}) ${(i % 4) * 33.333}% ${Math.floor(i / 4) * 33.333}%/400% 400% no-repeat;z-index:321`);
    el(x, y + .085, .19, .035, `font:700 ${fs(.72)} sans-serif;color:#4a2f1c;text-align:center;z-index:321`, `${ITEMS[i]} ×${s.items[i]}`);
    k++;
  }
}
function cardFace(i, x, y, w, h, sel, fn) {
  const c = CARDS[i], rare = c.rarity === "特別" ? "#c08a1e" : c.rarity === "稀有" ? "#4f7fae" : c.rarity === "主線" ? "#b8432c" : "#7a6a55";
  const b = el(x, y, w, h, `background:#fff8e6;border:3px solid ${sel ? "#e8902c" : rare};border-radius:10px;z-index:320;${sel ? "box-shadow:0 0 0 3px #ffd27a;" : ""}&:active{filter:brightness(1.1)}`, undefined, !!fn);
  if (fn) btns.push([b, fn]);
  if (ART[c.id]) el(x + .01, y + .005, w - .02, h * .62, `background:url(${ART[c.id]}) center top/contain no-repeat;z-index:321;pointer-events:none`);
  else el(x, y + .01, w, h * .55, `display:flex;align-items:center;justify-content:center;font:900 ${fs(2.2)} sans-serif;color:${rare};z-index:321;pointer-events:none`, c.symbol);
  el(x, y + h * .64, w, h * .18, `font:900 ${fs(.82)} sans-serif;color:#3b2516;text-align:center;z-index:321;pointer-events:none`, `${c.name}`);
  el(x, y + h * .8, w, h * .18, `font:700 ${fs(.62)} sans-serif;color:${rare};text-align:center;z-index:321;pointer-events:none`, `${c.rarity}・${c.role}`);
}
function supplies() {
  const s = own.story; overlay("據點管理 · 招募與編隊");
  el(.09, .2, .82, .04, `font:700 ${fs(.82)} sans-serif;color:#5b4330;z-index:320`, `教學招募券 ${s.tickets} 張（可以留著不抽）`);
  button(.09, .245, .4, .055, s.tickets > 0 ? "🎟 使用招募券" : "沒有招募券", () => {
    if (s.tickets === 0) return;
    let total = 0; for (const c of CARDS) if (c.weight) total += c.weight;
    let r = Math.random() * total, got = 3; for (let i = 0; i < CARDS.length; i++) { if (!CARDS[i].weight) continue; r -= CARDS[i].weight; if (r <= 0) { got = i; break; } }
    s.tickets -= 1; if (s.cards[got] > 0) toast(`${CARDS[got].name} 重複，轉為碎片`); else s.cards[got] = 1;
    reveal = got; sfx("magical-card-reveal-sparkle-chime", .8); haptic("soft"); dirty = true;
  }, s.tickets > 0 ? "hot" : "main", 330, .9);
  el(.52, .25, .4, .05, `font:500 ${fs(.65)} sans-serif;color:#7a6a55;z-index:320;line-height:1.3`, "普通 70%・稀有 25%・特別 5%\n免費測試券，沒有付費");
  el(.09, .31, .82, .035, `font:800 ${fs(.82)} sans-serif;color:#4a2f1c;z-index:320`, "隊員（點一張，再點下方的路）");
  let k = 0;
  for (let i = 0; i < CARDS.length; i++) if (s.cards[i] > 0) { cardFace(i, .09 + k * .21, .35, .19, .17, selCard === i, () => { selCard = selCard === i ? -1 : i; dirty = true; }); k++; }
  el(.09, .535, .82, .035, `font:800 ${fs(.82)} sans-serif;color:#4a2f1c;z-index:320`, "今晚三路防線（各有一座免費弩塔）");
  ["左路", "中路", "右路"].forEach((nm, l) => {
    const x = .09 + l * .28, c = s.lanes[l] - 1;
    const b = el(x, .575, .26, .16, `background:#e7d3a8;border:3px dashed #8a6a3a;border-radius:10px;z-index:320`, undefined, true);
    btns.push([b, () => { if (selCard >= 0) { for (let j = 0; j < 3; j++) if (s.lanes[j] === selCard + 1) s.lanes[j] = 0; s.lanes[l] = selCard + 1; selCard = -1; sfx("wooden-block-place-click", .6); } else s.lanes[l] = 0; dirty = true; }]);
    el(x, .58, .26, .03, `font:800 ${fs(.72)} sans-serif;color:#6b4423;text-align:center;z-index:321;pointer-events:none`, nm);
    el(x + .06, .605, .14, .07, `background:url(${ART.crossbow}) center/contain no-repeat;z-index:321;pointer-events:none`);
    el(x, .68, .26, .05, `font:800 ${fs(.72)} sans-serif;color:${c >= 0 ? "#b8432c" : "#8a7a60"};text-align:center;z-index:321;pointer-events:none;line-height:1.2`, c >= 0 ? `${CARDS[c].symbol} ${CARDS[c].name}\n${CARDS[c].skill || CARDS[c].role}` : "空位");
  });
  button(.15, .8, .7, .075, "開始守夜（18:00）▸", () => { sub = ""; s.minute = 1080; go("night"); }, "hot", 330, 1.05);
  if (reveal >= 0) {
    el(0, 0, 1, 1, "background:rgba(20,10,0,.75);z-index:600");
    el(.15, .17, .7, .06, `font:900 ${fs(1.3)} sans-serif;color:#ffd27a;text-align:center;z-index:601;text-shadow:0 0 12px #c86a1c`, "招募成功！");
    const b = el(.25, .25, .5, .4, "z-index:601;animation:pop .5s ease-out;@keyframes pop{0%{transform:scale(.2) rotate(-20deg);opacity:0}100%{transform:scale(1);opacity:1}}");
    cardFace(reveal, .27, .26, .46, .38, false, null);
    for (const e of els.slice(-4)) e.style = e.style.replace("z-index:32", "z-index:60");
    el(.1, .66, .8, .05, `font:700 ${fs(.9)} sans-serif;color:#f6ead2;text-align:center;z-index:602`, CARDS[reveal].rarity + "・" + CARDS[reveal].role + "・戰力 " + CARDS[reveal].power);
    button(.3, .73, .4, .065, "收下", () => { reveal = -1; dirty = true; }, "hot", 610, 1);
  }
}

// ---------- 各段落 ----------
const LINES = {
  alley: "實驗室的燈剛熄。巷口，一隻狗被感染者追得縮進紙箱，朝你發抖。你只來得及做一個選擇。",
  bitten: "你還是被咬了。倒數 3……2……1……視線變灰，一切轉黑。",
  waking: "……窗外還是那個早晨。口袋裡多了一本破舊手帳，頁角的筆跡很像你自己。",
  shop: "架上只剩一支血清。你一眼認出它：「這支，真的有用。」",
  dossier: "第 1 日傍晚，有三個人會被咬。血清只有一支，先救下誰？其餘隊友仍有後續救援機會。",
  girl: "小女孩抱著自製的小背包：「我……在找我姐姐。」她不是戰鬥隊員，只是需要幫忙的孩子。",
  dog_living: "「汪！我是店長！」牠叼來你的工作證。你望著牠：「奇怪，我們以前……見過嗎？」",
  dog_ghost: "「……你醒了。這裡是商城，別亂摸。」牠忽然低聲說：「你以前也沒救我——算了，當我沒說。」",
  girl_other: "她點點頭，一個人走進巷子。你記住了她的樣子。",
  girl_helped: "她把餅乾分你一半，小聲說：「謝謝。」她似乎知道一條近路。",
  girl_chef: "你繞了遠路，路邊找到一袋零錢（已收下 30 金幣）。她還在找姐姐。",
  rescued_police: "「欸，是你啊鄰居。這下欠你一頓飯了。」他又低聲補了一句：「……這次你來得比較快。」",
  rescued_chef: "「……我妹妹呢？」她醒來後，第一眼仍在找人。",
  rescued_engineer: "「我弟呢？」他勉強撐起身體，指向角落那些孩子塗鴉般的圖紙。",
  reunion_false: "廚師仍四處找妹妹。妹妹的故事還沒有結束，之後仍有重逢與修補信任的機會。",
  reunion_true: "「姐姐！！」小女孩撲了上去。兩個人抱在一起，你終於鬆了一口氣。",
  night_police: "「今晚還算安靜。……下次換我守最前面。」",
  night_chef: "「明天我煮點熱的。……妹妹她，也會餓吧。」",
  night_engineer: "「弩塔的扳機有點鬆，我明天修。……我弟最愛看這種機關。」",
  outcome: "日記角落留著一行潦草字：「別去那間藥局。」……是誰寫的？",
};
const PICK = ["", "police", "chef", "engineer"];
function zombieAt(b, x, y, h, f, extra = "") { const w = h * .744 * H / W; move(b, x - w / 2, y - h, w, h, `background:url(${ART.zombie}) ${f * 33.333}% 0%/400% 100% no-repeat;image-rendering:pixelated;pointer-events:none;${extra}`); }

const SCENE = {
  alley() { // 抵達的那一刻：喪屍從巷底晃過來，小狗在紙箱裡發抖
    const back = bg(ART.alley);
    const glow = el(.1, .1, .35, .25, "background:radial-gradient(circle, rgba(255,170,70,.55), transparent 70%);z-index:2;pointer-events:none");
    const dog = el(.7, .58, .2, .12, `background:url(${ART.dog}) center bottom/contain no-repeat;z-index:3`);
    const box = el(.72, .63, .28, .14, "z-index:4;background:linear-gradient(transparent 30%, rgba(120,85,50,.0))");
    const zs = [0, 1, 2].map(() => el(0, 0, .1, .1, "z-index:5"));
    const shade = el(0, 0, 1, 1, "z-index:6;pointer-events:none");
    let asked = false, groaned = false;
    upd = (dt) => {
      const t = now - t0;
      glow.style = pos(.08, .1, .38, .26) + `background:radial-gradient(circle, rgba(255,170,70,${Math.random() < .08 ? .1 : .55}), transparent 70%);z-index:2;pointer-events:none`;
      move(dog, .69 + Math.sin(t * 40) * .004, .585, .2, .12, `background:url(${ART.dog}) center bottom/contain no-repeat;z-index:3`);
      zs.forEach((b, i) => {
        const k = Math.min(1, Math.max(0, (t - i * .7) / 5.5)), e = 1 - (1 - k) * (1 - k);
        const x = .5 + (i - 1) * .04 + ((.38 + i * .2) - (.5 + (i - 1) * .04)) * e, y = .52 + (.86 - i * .03 - .52) * e, h = .07 + .2 * e;
        zombieAt(b, x, y, h, Math.floor(t * 5 + i) % 4, `z-index:${5 + i};filter:brightness(${.55 + .3 * e}) saturate(.8)`);
      });
      const lunge = t > 5.2 && t < 5.6;
      shade.style = pos(0, 0, 1, 1) + `z-index:9;pointer-events:none;background:radial-gradient(ellipse at 50% 55%, transparent 40%, rgba(10,5,30,.7));${lunge ? "box-shadow:inset 0 0 160px rgba(200,20,20,.8)" : ""}`;
      if (!groaned && t > .6) { groaned = true; sfx("zombie-low-raspy-groan", .8); sfx("small-dog-whimpering-scared", .6); }
      if (t > 5.2 && t < 5.25) { haptic("heavy"); sfx("zombie-snarl-lunge", .8); }
      if (!asked && t > 6) { asked = true; dialog("序章", "dog", LINES.alley, [["救下小狗", () => { own.story.dog = 1; go("bitten"); }], ["避開，先顧自己", () => { own.story.dog = 2; go("bitten"); }]]); }
    };
  },
  bitten() {
    bg(ART.alley);
    const z = el(0, 0, .1, .1, "z-index:5");
    const gray = el(0, 0, 1, 1, "z-index:8;pointer-events:none");
    const num = el(0, .3, 1, .2, `display:flex;align-items:center;justify-content:center;font:900 ${fs(5)} sans-serif;color:#fff;text-shadow:0 0 30px #c00;z-index:9;pointer-events:none`, "");
    let shown = false;
    upd = () => {
      const t = now - t0;
      zombieAt(z, .5, 1.05, .75, Math.floor(t * 4) % 4, "z-index:5;filter:brightness(.7)");
      const g = Math.min(1, t / 4);
      gray.style = pos(0, 0, 1, 1) + `z-index:8;pointer-events:none;backdrop-filter:grayscale(${g});background:rgba(0,0,0,${Math.max(0, (t - 3) / 1.5) * .92});box-shadow:inset 0 0 200px rgba(150,0,0,${.6 * (1 - g)})`;
      num.text = t < 1 ? "3" : t < 2 ? "2" : t < 3 ? "1" : "";
      if (t > .02 && t < .06) { haptic("heavy"); sfx("zombie-bite-crunch-scream", .8); }
      if (!shown && t > 4.2) { shown = true; dialog("你", "heroSad", LINES.bitten); btns[btns.length - 1][1] = () => go("waking"); }
    };
  },
  waking() {
    const room = el(0, 0, 1, 1, `background:url(${ART.room0}) center 64%/cover no-repeat;z-index:0`);
    for (const f of FURN) { const [x, y, k] = floorXY(f.u, f.v), w = f.w * k, h = w * f.ar * W / H; el(x - w / 2, y - h, w, h, `background:url(${ART[f.k]}) center bottom/contain no-repeat;z-index:${10 + Math.round(y * 100)}`); }
    const fade = el(0, 0, 1, 1, "z-index:300;background:#000;pointer-events:none");
    let shown = false;
    upd = () => { const t = now - t0; fade.style = pos(0, 0, 1, 1) + `z-index:300;pointer-events:none;background:rgba(0,0,0,${Math.max(0, 1 - t / 2.5)})`; if (!shown && t > 1.6) { shown = true; sfx("birds-chirping-morning-window", .5); dialog("你", "heroWow", LINES.waking); btns[btns.length - 1][1] = () => { heroU = .5; heroV = .55; goU = .5; goV = .55; go("camper"); }; } };
  },
  camper() { camper("走到藤椅，翻開手帳", null); if (sub === "diary") diary(); else if (sub === "bag") bag(); },
  dog() { const s = own.story; bg(ART.shop); el(.27, .3, .46, .26, `${PORTRAIT[s.dog === 2 ? "ghostdog" : "dog"]()};z-index:3`); dialog(s.dog === 2 ? "鬼狗店長" : "小狗店長", s.dog === 2 ? "ghostdog" : "dog", s.dog === 2 ? LINES.dog_ghost : LINES.dog_living); btns[btns.length - 1][1] = () => go("shop"); },
  shop() {
    const s = own.story; bg(ART.shop);
    const glow = el(.25, .38, .24, .2, "z-index:2;pointer-events:none");
    el(.5, .3, .34, .2, `${PORTRAIT[s.dog === 2 ? "ghostdog" : "dog"]()};z-index:3`);
    upd = () => { glow.style = pos(.25, .38, .24, .2) + `z-index:2;pointer-events:none;background:radial-gradient(circle, rgba(90,190,255,${.35 + .25 * Math.sin(now * 3)}), transparent 65%)`; };
    const take = () => { s.serum = 1; sfx("glass-vial-clink-pickup", .8); toast("取得血清 ×1"); go("dossier"); };
    dialog("狗店長", s.dog === 2 ? "ghostdog" : "dog", LINES.shop + `\n（血清 60 金幣，你有 ${s.gold}）`, s.gold >= 60 ? [["買下（60 金幣）", () => { s.gold -= 60; take(); }]] : [["金幣不足 · 教學援助", take]]);
  },
  dossier() {
    const s = own.story; bg(ART.shop, "filter:brightness(.5)");
    el(.05, .06, .9, .62, "background:#f1e2c2;border:4px solid #6b4423;border-radius:14px;z-index:10");
    el(.09, .08, .82, .05, `font:900 ${fs(1.15)} sans-serif;color:#4a2f1c;z-index:11`, "死者檔案 · 先救下誰？");
    el(.09, .13, .82, .1, `font:500 ${fs(.85)} sans-serif;color:#5b4330;line-height:1.45;z-index:11`, LINES.dossier);
    [0, 1, 2].forEach((i) => {
      const c = CARDS[i], x = .08 + i * .285;
      cardFace(i, x, .25, .265, .32, false, () => { s.pick = i + 1; if (s.minute < 960) s.minute = 960; sfx("soft-paper-page-turn", .6); go(i === 1 ? "girl" : "jab"); });
      el(x, .575, .265, .09, `font:600 ${fs(.62)} sans-serif;color:#6b4423;text-align:center;line-height:1.3;z-index:321`, c.skill);
    });
    el(.05, .7, .9, .06, `font:700 ${fs(.85)} sans-serif;color:#f6ead2;text-align:center;z-index:11;text-shadow:0 2px 4px #000`, "點一張卡 → 16:00 前往教學救援");
  },
  girl() {
    const s = own.story; bg(ART.alley, "filter:brightness(1.1) sepia(.2)");
    el(.3, .36, .4, .34, `background:url(${ART.girl}) center bottom/contain no-repeat;z-index:3`);
    dialog("小女孩", "girl", LINES.girl, [["分她餅乾，陪她一下", () => { s.helped = 1; go("girlres"); }], ["現在沒空，先救人", () => { s.helped = 0; if (s.pick === 2) s.gold += 30; go("girlres"); }]]);
  },
  girlres() {
    const s = own.story; bg(ART.alley, "filter:brightness(1.1) sepia(.2)");
    el(.3, .36, .4, .34, `background:url(${ART.girl}) center bottom/contain no-repeat;z-index:3;${s.helped ? "" : "opacity:.7"}`);
    dialog("小女孩", "girl", s.helped ? LINES.girl_helped : s.pick === 2 ? LINES.girl_chef : LINES.girl_other);
    btns[btns.length - 1][1] = () => go(s.pick === 2 ? "jab" : "dayhub");
  },
  jab() { // 注射：指針左右跑，停在亮色區域按下
    const s = own.story, who = PICK[s.pick], win = s.pick === 2 && !s.helped ? 7 : 10;
    bg(ART.alley, "filter:brightness(.8)");
    el(.22, .26, .56, .4, `background:url(${ART[who]}) center bottom/contain no-repeat;z-index:3;filter:saturate(.35) brightness(.85) hue-rotate(60deg);transform:rotate(-8deg)`);
    el(.05, .06, .9, .08, `display:flex;align-items:center;justify-content:center;text-align:center;font:900 ${fs(1.1)} sans-serif;color:#fff;background:rgba(40,27,18,.85);border:2px solid #c9a46a;border-radius:12px;z-index:10`, `救援 · ${CARDS[s.pick - 1].name}：看準亮色區域，按下注射`);
    const clock = el(.05, .15, .9, .05, `font:800 ${fs(1)} sans-serif;color:#ffd99a;text-align:center;z-index:10;text-shadow:0 2px 4px #000`, "");
    el(.08, .7, .84, .06, "background:#2b1d14;border:3px solid #c9a46a;border-radius:10px;z-index:10");
    el(.08 + .84 * .38, .705, .84 * .24, .05, "background:linear-gradient(#9ff0c8,#3fbf86);border-radius:6px;z-index:11;box-shadow:0 0 14px #5fe0a0");
    const needle = el(.1, .69, .02, .08, "z-index:12");
    let p = 0, dir = 1, left = win;
    button(.25, .8, .5, .09, "💉 注射", () => {
      if (p >= .38 && p <= .62) { s.cards[s.pick - 1] = Math.max(1, s.cards[s.pick - 1]); if (s.lanes[0] + s.lanes[1] + s.lanes[2] === 0) s.lanes[1] = s.pick; s.serum = 0; sfx("syringe-injection-hiss-click", .9); haptic("heavy"); go("rescued"); }
      else { sfx("soft-error-buzz", .5); toast("再靠近亮色區域一些；教學不會消耗額外血清。"); }
    }, "hot", 420, 1.4);
    upd = (dt) => {
      p += dir * dt * .9; if (p > 1) { p = 2 - p; dir = -1; } if (p < 0) { p = -p; dir = 1; }
      left -= dt; if (left <= 0) { left = win; toast("時間到了，再試一次（教學可重試）"); }
      clock.text = `剩 ${left.toFixed(1)} 秒`;
      move(needle, .08 + .84 * p - .01, .685, .02, .09, "background:#fff;border:2px solid #4a2f1c;border-radius:4px;z-index:12;box-shadow:0 0 8px #fff");
    };
  },
  rescued() {
    const s = own.story, who = PICK[s.pick];
    bg(ART.alley, "filter:brightness(1.05)");
    el(.22, .24, .56, .44, `background:url(${ART[who]}) center bottom/contain no-repeat;z-index:3;animation:up .6s ease-out;@keyframes up{0%{transform:translateY(40px) scale(.9);opacity:.3}100%{transform:none;opacity:1}}`);
    el(.05, .08, .9, .07, `display:flex;align-items:center;justify-content:center;font:900 ${fs(1.2)} sans-serif;color:#ffd27a;background:rgba(40,27,18,.85);border:2px solid #e0b46a;border-radius:12px;z-index:10`, `取得戰鬥卡：${CARDS[s.pick - 1].symbol} ${CARDS[s.pick - 1].name}`);
    dialog(CARDS[s.pick - 1].name, who, LINES["rescued_" + who]);
    btns[btns.length - 1][1] = () => go(s.pick === 2 ? "reunion" : "girl");
  },
  reunion() {
    const s = own.story;
    el(0, 0, 1, 1, `background:url(${ART.room0}) center 64%/cover no-repeat;z-index:0`);
    el(.12, .34, .4, .36, `background:url(${ART.chef}) center bottom/contain no-repeat;z-index:3`);
    if (s.helped) el(.5, .44, .3, .26, `background:url(${ART.girl}) center bottom/contain no-repeat;z-index:4;animation:hop .5s ease-out;@keyframes hop{0%{transform:translateX(80px)}100%{transform:none}}`);
    dialog("廚師", "chef", s.helped ? LINES.reunion_true : LINES.reunion_false);
    btns[btns.length - 1][1] = () => go("dayhub");
  },
  dayhub() { camper("出門搜刮一次，傍晚前回來", ["出門搜刮 ▸", () => go("expedition")]); if (sub === "diary") diary(); else if (sub === "bag") bag(); },
  expedition() {
    const s = own.story; bg(ART.road, "filter:brightness(.6)");
    hud("選一個地點搜刮（只去一次）");
    SITES.forEach((site, i) => {
      const y = .15 + i * .24;
      const b = el(.05, y, .9, .22, "background:#f1e2c2;border:3px solid #6b4423;border-radius:14px;z-index:10;&:active{filter:brightness(1.08)}", undefined, true);
      btns.push([b, () => {
        if (s.energy < site.energy) { toast("體力不夠"); return; }
        for (let j = 0; j < 13; j++) s.got[j] = 0;
        for (const [it, a, z] of site.sure) s.got[it] += a + Math.floor(Math.random() * (z - a + 1));
        for (const [it, pr, a, z] of site.drops) if (Math.random() < pr) s.got[it] += a + Math.floor(Math.random() * (z - a + 1));
        for (let j = 0; j < 13; j++) s.items[j] += s.got[j];
        s.site = i; s.minute = Math.min(1060, s.minute + site.minutes); s.energy -= site.energy;
        sfx("rummaging-through-wooden-crate", .8); go("loot");
      }]);
      el(.07, y + .012, .3, .196, `background:url(${ART[site.art]}) center/cover;border-radius:10px;z-index:11;pointer-events:none`);
      el(.4, y + .02, .53, .045, `font:900 ${fs(1.1)} sans-serif;color:#3b2516;z-index:11;pointer-events:none`, site.name);
      el(.4, y + .07, .53, .07, `font:500 ${fs(.78)} sans-serif;color:#5b4330;line-height:1.4;z-index:11;pointer-events:none`, site.text);
      el(.4, y + .15, .53, .04, `font:800 ${fs(.8)} sans-serif;color:#b8432c;z-index:11;pointer-events:none`, `⏱ ${site.minutes} 分   ⚡ -${site.energy}`);
    });
    button(.3, .88, .4, .06, "◂ 回房車", () => go("dayhub"), "ghost", 220, .9);
  },
  loot() {
    const s = own.story, site = SITES[s.site], who = PICK[s.pick];
    bg(ART[site.art]);
    el(.06, .12, .88, .5, "background:rgba(241,226,194,.96);border:4px solid #6b4423;border-radius:14px;z-index:10");
    el(.1, .14, .8, .05, `font:900 ${fs(1.15)} sans-serif;color:#4a2f1c;z-index:11`, `${site.name} · 帶回物資`);
    let k = 0;
    for (let i = 0; i < 13; i++) if (s.got[i] > 0) {
      const x = .1 + (k % 4) * .2, y = .21 + Math.floor(k / 4) * .16;
      el(x + .02, y, .14, .14 * W / H, `background:url(${ART.items}) ${(i % 4) * 33.333}% ${Math.floor(i / 4) * 33.333}%/400% 400% no-repeat;z-index:11;animation:pop .4s ${k * .12}s both;@keyframes pop{0%{transform:scale(0)}80%{transform:scale(1.15)}100%{transform:scale(1)}}`);
      el(x, y + .085, .18, .04, `font:800 ${fs(.78)} sans-serif;color:#4a2f1c;text-align:center;z-index:11`, `${ITEMS[i]} +${s.got[i]}`);
      k++;
    }
    dialog(CARDS[s.pick - 1].name, who, "「這些夠撐今晚了。天快黑了，回去整備吧。」");
    btns[btns.length - 1][1] = () => go("prep");
  },
  prep() { camper("物資籃旁：據點管理（招募與編隊）", ["據點管理 ▸", () => { sub = "supplies"; dirty = true; }]); if (sub === "diary") diary(); else if (sub === "bag") bag(); else if (sub === "supplies") supplies(); },
  night() { nightScene(); },
  report() {
    const s = own.story; bg(ART.night, "filter:brightness(.7)");
    el(.08, .14, .84, .5, "background:rgba(241,226,194,.97);border:4px solid #6b4423;border-radius:16px;z-index:10;animation:pop .5s both;@keyframes pop{0%{transform:scale(.6);opacity:0}100%{transform:none;opacity:1}}");
    el(.1, .17, .8, .07, `font:900 ${fs(1.6)} sans-serif;color:#b8432c;text-align:center;z-index:11`, "守住了！");
    el(.1, .25, .8, .04, `font:700 ${fs(.85)} sans-serif;color:#5b4330;text-align:center;z-index:11`, "第一夜 · 戰報");
    [[0, `木材 +${NIGHT.rewardWood}`], [-1, `招募券 +${NIGHT.rewardTickets}`], [-2, `金幣 +${NIGHT.rewardGold}`]].forEach(([it, t], i) => {
      const y = .31 + i * .085;
      if (it >= 0) el(.22, y, .1, .1 * W / H, `background:url(${ART.items}) 0% 0%/400% 400% no-repeat;z-index:11`);
      else el(.22, y, .1, .055, `font:900 ${fs(1.6)} sans-serif;text-align:center;z-index:11`, it === -1 ? "🎟" : "🪙");
      el(.36, y + .012, .5, .05, `font:800 ${fs(1.05)} sans-serif;color:#3b2516;z-index:11`, t);
    });
    button(.25, .55, .5, .07, "領取，回房車", () => { s.items[0] += NIGHT.rewardWood; s.tickets += NIGHT.rewardTickets; s.gold += NIGHT.rewardGold; s.won += 1; sfx("coins-and-wood-reward-jingle", .8); go("outcome"); }, "hot", 420, 1.05);
  },
  outcome() {
    const s = own.story, who = PICK[s.pick];
    el(0, 0, 1, 1, `background:url(${ART.room0}) center 64%/cover no-repeat;z-index:0;filter:brightness(.5) hue-rotate(200deg) saturate(.7)`);
    el(0, 0, 1, 1, "background:radial-gradient(ellipse at 50% 40%, rgba(255,190,110,.25), rgba(10,14,40,.5));z-index:1");
    el(.3, .36, .4, .34, `background:url(${ART[who]}) center bottom/contain no-repeat;z-index:3;filter:brightness(.85)`);
    const seq = [[CARDS[s.pick - 1].name, who, LINES["night_" + who]], ["手帳", null, "手帳上「入夜有感染者接近」那一行，墨跡慢慢變深了。預告應驗了。"], ["手帳", null, LINES.outcome]];
    let i = 0;
    const show = () => { const [sp, w, t] = seq[i]; for (const e of els.splice(3)) destroy(e); btns = []; types = []; dialog(sp, w, t); if (i === 2) el(.2, .18, .6, .12, `display:flex;align-items:center;justify-content:center;font:italic 700 ${fs(1.3)} serif;color:#3a2a20;background:#efe0bd;border-radius:6px;transform:rotate(-4deg);box-shadow:0 4px 12px rgba(0,0,0,.6);z-index:5`, "別去那間藥局。"); btns[btns.length - 1][1] = () => { i++; if (i < seq.length) { sfx("soft-paper-page-turn", .5); show(); } else go("evening"); }; };
    show();
  },
  evening() { camper("夜深了，上床睡覺", null, true); if (sub === "diary") diary(); else if (sub === "bag") bag(); },
  day2() {
    const s = own.story;
    el(0, 0, 1, 1, `background:url(${ART.room0}) center 64%/cover no-repeat;z-index:0`);
    const fade = el(0, 0, 1, 1, "z-index:2;background:#000;pointer-events:none");
    el(.08, .2, .84, .44, "background:rgba(241,226,194,.96);border:4px solid #6b4423;border-radius:16px;z-index:10");
    el(.1, .23, .8, .06, `font:900 ${fs(1.4)} sans-serif;color:#4a2f1c;text-align:center;z-index:11`, "第 2 日 08:00");
    el(.1, .3, .8, .05, `font:800 ${fs(1)} sans-serif;color:#b8432c;text-align:center;z-index:11`, "第一章 · 重生與救援　完");
    const owned = CARDS.filter((c, i) => s.cards[i] > 0).map((c) => c.name).join("、");
    el(.12, .37, .76, .18, `font:500 ${fs(.85)} sans-serif;color:#5b4330;line-height:1.6;z-index:11;white-space:pre-wrap`, `小狗：${s.dog === 1 ? "活狗店長" : "鬼狗店長"}\n小女孩：${s.helped ? "幫了她" : "沒停下"}\n隊員：${owned}\n體力 ${s.energy}・金幣 ${s.gold}・招募券 ${s.tickets}\n\n第二章（第 2～5 日）待續……`);
    button(.2, .56, .6, .06, "從序章重新開始", () => {
      Object.assign(s, { step: 0, dog: 0, pick: 0, helped: 0, serum: 0, day: 1, minute: 480, gold: 40, energy: 80, tickets: 1, site: 0, drew: 0 });
      const st = [0, 0, 0, 2, 0, 0, 1, 2, 2, 1, 1, 0, 1]; for (let j = 0; j < 13; j++) { s.items[j] = st[j]; s.got[j] = 0; } for (let j = 0; j < 9; j++) s.cards[j] = 0; for (let j = 0; j < 3; j++) s.lanes[j] = 0;
      t0 = now; dirty = true;
    }, "main", 420, .95);
    upd = () => { fade.style = pos(0, 0, 1, 1) + `z-index:2;pointer-events:none;background:rgba(0,0,0,${Math.max(0, 1 - (now - t0) / 2)})`; };
  },
};

// ---------- 第一夜：三路守備 ----------
function nightScene() {
  const s = own.story;
  bg(ART.night);
  const laneX = (l, y) => [.2, .51, .82][l] + ([-.07, .01, .04][l]) * (y - .14) / .56;
  const BASEY = .68;
  const towers = [0, 1, 2].map((l) => { const c = s.lanes[l] - 1; const x = laneX(l, .76); el(x - .075, .7, .15, .1, `background:url(${ART.crossbow}) center/contain no-repeat;z-index:80`); if (c >= 0) { if (ART[CARDS[c].id]) el(x - .05, .76, .1, .08, `background:url(${ART[CARDS[c].id]}) center top/contain no-repeat;z-index:81`); el(x - .08, .835, .16, .03, `font:800 ${fs(.7)} sans-serif;color:#ffe2a8;text-align:center;text-shadow:0 2px 3px #000;z-index:82`, `${CARDS[c].symbol}${CARDS[c].name}`); } return { l, c, cd: .5 + l * .2, card: c >= 0 ? CARDS[c] : null }; });
  const laneTap = [0, 1, 2].map((l) => { const b = el(laneX(l, .4) - .14, .12, .28, .58, "z-index:60", undefined, true); return b; });
  el(.03, .015, .94, .06, "background:rgba(20,18,40,.8);border:2px solid #8a8ac0;border-radius:12px;z-index:200");
  const waveTxt = el(.06, .022, .4, .045, `font:900 ${fs(1)} sans-serif;color:#e8e4ff;z-index:201;display:flex;align-items:center`, "");
  el(.46, .03, .3, .03, "background:#2a1416;border-radius:6px;z-index:201");
  const hpBar = el(.46, .03, .3, .03, "z-index:202");
  const hpTxt = el(.46, .028, .3, .035, `font:800 ${fs(.7)} sans-serif;color:#fff;text-align:center;z-index:203`, "");
  let speed = 1, paused = false;
  const pauseB = button(.78, .02, .085, .05, "⏸", () => { paused = !paused; pauseB.text = paused ? "▶" : "⏸"; }, "ghost", 210, .9);
  const spdB = button(.875, .02, .085, .05, "1×", () => { speed = speed === 1 ? 2 : 1; spdB.text = speed + "×"; }, "ghost", 210, .8);
  const sup = button(.25, .9, .5, .065, "", () => {}, "hot", 220, .95);
  const hint = el(.05, .085, .9, .04, `font:700 ${fs(.8)} sans-serif;color:#e8e4ff;text-align:center;text-shadow:0 2px 3px #000;z-index:200`, "弩塔自動射擊・冷卻好了點一條路支援補刀");
  const banner = el(0, .3, 1, .1, `display:flex;align-items:center;justify-content:center;font:900 ${fs(2.2)} sans-serif;color:#ffcf7a;text-shadow:0 0 18px #c84a1c, 0 3px 6px #000;z-index:250;pointer-events:none`, "");
  let base = NIGHT.base, clock = 0, supCd = 0, healT = 0, ended = 0, bannerUntil = 1.8, lost = false;
  const plan = [];
  const order = [[0, 1, 2], [0, 0, 2], [2, 2, 1]]; // 第二、三波有一路連來兩隻：弩塔來不及，要補刀
  for (let w = 0; w < NIGHT.waves; w++) for (let i = 0; i < NIGHT.perWave; i++) plan.push({ t: 2.5 + w * 15 + i * 3.2, lane: order[w][i], wave: w + 1 });
  let wave = 0, next = 0; const zs = [], fx = [];
  banner.text = "第一夜 · 18:00"; sfx("distant-zombie-horde-moans", .7);
  const strike = (l) => {
    if (supCd > 0 || ended) return;
    let best = null; for (const z of zs) if (z.lane === l && z.hp > 0 && (!best || z.y > best.y)) best = z;
    if (!best) return;
    best.hp -= NIGHT.support; best.flash = .2; supCd = NIGHT.supportEvery; haptic("soft"); sfx("heavy-melee-whack-hit", .8);
    puff(laneX(l, best.y), best.y - .08, "💥");
  };
  laneTap.forEach((b, l) => btns.push([b, () => strike(l)]));
  function puff(x, y, ch) { fx.push({ b: el(x - .06, y - .03, .12, .06, `display:flex;align-items:center;justify-content:center;font:900 ${fs(1.6)} sans-serif;z-index:120;pointer-events:none`, ch), t: 0, x, y }); }
  upd = (rdt) => {
    const dt = paused ? 0 : rdt * speed; clock += dt;
    if (bannerUntil > 0) { bannerUntil -= rdt; if (bannerUntil <= 0) banner.text = ""; }
    while (next < plan.length && clock >= plan[next].t) {
      const p = plan[next++];
      if (p.wave !== wave) { wave = p.wave; banner.text = `第 ${wave} 波`; bannerUntil = 1.6; sfx("zombie-low-raspy-groan", .7); }
      zs.push({ lane: p.lane, y: .14, hp: NIGHT.hp, b: el(0, 0, .1, .1, ""), atk: 0, flash: 0, f: Math.random() * 4 });
    }
    // 弩塔：每秒一箭打本路最前面的；隊員加成
    for (const tw of towers) {
      tw.cd -= dt; if (tw.cd > 0) continue;
      let best = null; for (const z of zs) if (z.lane === tw.l && z.hp > 0 && z.y > .18 && (!best || z.y > best.y)) best = z;
      if (!best) continue;
      tw.cd = 1;
      const dmg = NIGHT.baseDps + (tw.card ? tw.card.power * .6 : 0);
      best.hp -= dmg; best.flash = .12;
      if (tw.card && ["engineer", "mechanic", "artisan"].includes(tw.card.id)) for (const z of zs) if (z !== best && z.lane === tw.l && z.hp > 0) z.hp -= dmg * NIGHT.splash;
      fx.push({ b: el(0, 0, .012, .04, "background:linear-gradient(#fff,#c9a46a);border-radius:3px;z-index:110;pointer-events:none"), t: 0, bolt: true, x0: laneX(tw.l, .72), y0: .72, x1: laneX(tw.l, best.y), y1: best.y - .05 });
      sfx("crossbow-bolt-twang", .35);
    }
    if (towers.some((tw) => tw.card && ["chef", "medic"].includes(tw.card.id))) { healT += dt; if (healT >= NIGHT.healEvery) { healT = 0; if (base < NIGHT.base) { base += 1; puff(.5, .72, "♨"); } } }
    supCd = Math.max(0, supCd - dt);
    for (let i = zs.length - 1; i >= 0; i--) {
      const z = zs[i];
      if (z.hp <= 0) { puff(laneX(z.lane, z.y), z.y - .06, "✦"); sfx("cartoon-poof-small", .6); destroy(z.b); zs.splice(i, 1); continue; }
      const slow = towers[z.lane].card && ["police", "guard"].includes(towers[z.lane].card.id) ? NIGHT.slow : 1;
      if (z.y < BASEY) { z.y = Math.min(BASEY, z.y + dt * (BASEY - .14) / NIGHT.travel * slow); z.f += dt * 5 * slow; }
      else { z.atk -= dt; if (z.atk <= 0) { z.atk = 1.5; base -= NIGHT.damage; sfx("wooden-barricade-hit-thud", .8); haptic(30); puff(laneX(z.lane, BASEY) + .04, BASEY - .02, "💢"); } z.f += dt * 3; }
      z.flash = Math.max(0, z.flash - rdt);
      const k = .55 + .45 * (z.y - .14) / .56;
      zombieAt(z.b, laneX(z.lane, z.y), z.y, .13 * k, Math.floor(z.f) % 4, `z-index:${70 + Math.round(z.y * 10)};${z.flash > 0 ? "filter:brightness(2.2) saturate(.2);" : "filter:brightness(.9);"}`);
    }
    for (let i = fx.length - 1; i >= 0; i--) {
      const f = fx[i]; f.t += rdt;
      if (f.bolt) { const k = Math.min(1, f.t / .15); move(f.b, f.x0 + (f.x1 - f.x0) * k - .006, f.y0 + (f.y1 - f.y0) * k, .012, .04, "background:linear-gradient(#fff,#c9a46a);border-radius:3px;z-index:110;pointer-events:none;box-shadow:0 0 6px #ffe"); if (k >= 1) { destroy(f.b); fx.splice(i, 1); } }
      else { const k = f.t / .6; move(f.b, f.x - .06, f.y - .03 - k * .04, .12, .06, `display:flex;align-items:center;justify-content:center;font:900 ${fs(1.6)} sans-serif;z-index:120;pointer-events:none;opacity:${1 - k};transform:scale(${1 + k})`); if (k >= 1) { destroy(f.b); fx.splice(i, 1); } }
    }
    base = Math.max(0, base);
    waveTxt.text = `第 ${Math.max(1, wave)}/${NIGHT.waves} 波`;
    hpBar.style = pos(.46, .03, .3 * base / NIGHT.base, .03) + `background:${base < 5 ? "#ff4a3a" : "#e0703c"};border-radius:6px;z-index:202`;
    hpTxt.text = `防線 ${base}/${NIGHT.base}`;
    sup.text = supCd > 0 ? `支援補刀 ${supCd.toFixed(1)}s` : "支援補刀：點一條路！";
    if (!ended && base <= 0) { ended = clock; lost = true; paused = false; banner.text = "防線被突破"; bannerUntil = 99; sfx("sad-low-horn-defeat", .7); s.lost += 1;
      button(.2, .45, .6, .075, "調整隊伍，重試", () => { sub = "supplies"; s.minute = 1050; go("prep"); }, "hot", 420, 1);
      button(.2, .54, .6, .075, "直接重試", () => { dirty = true; }, "main", 420, 1); }
    if (!ended && next >= plan.length && zs.length === 0) { ended = clock; banner.text = "守住了！"; bannerUntil = 99; sfx("victory-fanfare-short-brass", .8); haptic("heavy"); }
    if (ended && !lost && clock - ended > 1.8) { s.minute = 1140; go("report"); }
  };
}

// ---------- 每一步 ----------
export function step(dt) {
  if (!me) return;
  if (!own || own.story === undefined || own.player !== me) { own = null; for (const t of having("story")) if (t.player === me) { own = t; break; } if (!own) return; }
  now += dt; fit();
  const s = own.story;
  if (s.step >= STEPS.length) s.step = 0;
  if (s.step !== built || canvas.width !== bw || canvas.height !== bh || dirty) {
    const stepChanged = s.step !== built;
    clear(); if (stepChanged) { t0 = now; if (!dirty) sub = sub && STEPS[s.step] === STEPS[built] ? sub : ""; }
    built = s.step; bw = canvas.width; bh = canvas.height; dirty = false;
    musicFor(s.step);
    SCENE[STEPS[s.step]]();
    frame();
  }
  for (const [b, fn] of btns) if (b.press && b.press.pressed) { fn(); break; }
  for (const ty of types) if (ty.t < ty.full.length) { ty.t = Math.min(ty.full.length, ty.t + dt * 38); ty.b.text = ty.full.slice(0, Math.floor(ty.t)); }
  if (upd) upd(Math.min(dt, .1));
  if (toastBox && now > toastUntil) { destroy(toastBox); toastBox = null; }
}
